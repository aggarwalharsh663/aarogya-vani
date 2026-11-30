const express = require('express');
const { query } = require('../config/db');
const { verifyToken, requireRole, checkSessionAccess } = require('../middleware/auth');
const { sessionLimiter } = require('../middleware/rateLimiter');
const {
  validateSessionCreate,
  validateConsentBody,
  validateTurnBody,
  validateConfirmBody
} = require('../middleware/validators');
const { encrypt, decrypt } = require('../utils/crypto');
const voiceCore = require('../utils/voiceCoreAdapter');

const router = express.Router();

/**
 * Generates atomic sequential clinical token numbers:
 *   - Real sessions: A-102, A-103, ...
 *   - Sample sessions: S-101, S-102, ...
 * Uses an atomic UPSERT ... RETURNING counter row so concurrent POST /api/sessions
 * requests never collide.
 */
async function generateNextToken(isSample = false) {
  const prefix = isSample ? 'S' : 'A';
  const res = await query(
    `INSERT INTO token_counters (prefix, last_number)
     VALUES ($1, 101)
     ON CONFLICT (prefix) DO UPDATE SET last_number = token_counters.last_number + 1
     RETURNING last_number;`,
    [prefix]
  );
  const nextNum = res.rows[0]?.last_number;
  if (!nextNum) {
    throw new Error('Failed to allocate unique token number');
  }
  return `${prefix}-${nextNum}`;
}

/**
 * Normalizes native Devanagari/Tamil text into dual representation for red flag check
 */
function normalizeTranscriptForRedFlags(text) {
  let normalized = text || '';
  if (/सीने|छाती/.test(normalized) && /दर्द|पीड़ा|जलन/.test(normalized)) {
    normalized += ' seene me dard chest pain';
  }
  if (/पसीना|पसीने/.test(normalized)) {
    normalized += ' pasina sweating';
  }
  if (/सांस|श्वास/.test(normalized) && /तकलीफ|फूल|दिक्कत/.test(normalized)) {
    normalized += ' saans lene me takleef breathing difficulty';
  }
  if (/बेहोश|चक्कर/.test(normalized)) {
    normalized += ' behosh fainting unconscious';
  }
  if (/खून|रक्त/.test(normalized) && /उल्टी|बह|ज्यादा/.test(normalized)) {
    normalized += ' khoon beh raha heavy bleeding';
  }
  return normalized;
}

/**
 * POST /api/sessions
 * Starts a new intake session (Nurse role only)
 */
router.post('/', verifyToken, requireRole(['nurse', 'admin']), validateSessionCreate, async (req, res) => {
  const { language, isSample } = req.body;
  const nurseId = req.user.id;

  try {
    const tokenNumber = await generateNextToken(Boolean(isSample));
    const result = await query(
      `INSERT INTO sessions (token_number, language, status, is_urgent, nurse_id, is_sample)
       VALUES ($1, $2, 'active', FALSE, $3, $4)
       RETURNING id, token_number, language, status, is_sample, created_at;`,
      [tokenNumber, language, nurseId, Boolean(isSample)]
    );

    const session = result.rows[0];
    return res.status(201).json({
      sessionId: session.id,
      tokenNumber: session.token_number,
      language: session.language,
      status: session.status,
      isSample: Boolean(session.is_sample),
      createdAt: session.created_at
    });
  } catch (err) {
    console.error('[SESSION ERROR] Failed to create session:', err.message);
    return res.status(500).json({ error: 'Failed to create patient session' });
  }
});

/**
 * POST /api/sessions/:id/consent
 * Records patient consent (accepted: boolean)
 */
router.post('/:id/consent', verifyToken, checkSessionAccess, validateConsentBody, async (req, res) => {
  const sessionId = req.params.id;
  const { accepted } = req.body;

  try {
    await query(
      `INSERT INTO consents (session_id, accepted, consent_type)
       VALUES ($1, $2, 'voice_tap');`,
      [sessionId, accepted]
    );

    const lang = req.sessionData?.language || 'hi';
    const langConfig = voiceCore.getLanguageConfig(lang);

    return res.status(200).json({
      sessionId,
      consentRecorded: true,
      accepted,
      greetingPrompt: langConfig.greeting
    });
  } catch (err) {
    console.error('[SESSION ERROR] Consent record failure:', err.message);
    return res.status(500).json({ error: 'Failed to record consent' });
  }
});

/**
 * POST /api/sessions/:id/turn
 * Evaluates patient voice utterance, detects red flags, returns next question
 */
router.post('/:id/turn', verifyToken, checkSessionAccess, sessionLimiter, validateTurnBody, async (req, res) => {
  const sessionId = req.params.id;
  const { text, confidence, questionId: providedQuestionId } = req.body;
  const language = req.sessionData?.language || 'hi';
  const langConfig = voiceCore.getLanguageConfig(language);

  try {
    // 1. Red flag detection across native script and transliterations
    const normalizedText = normalizeTranscriptForRedFlags(text);
    const redFlagCheck = voiceCore.detectRedFlags(normalizedText);
    const isUrgent = redFlagCheck.hasRedFlag;
    const redFlag = isUrgent ? redFlagCheck.flags[0] : null;

    if (isUrgent) {
      await query(`UPDATE sessions SET is_urgent = TRUE WHERE id = $1;`, [sessionId]);
      if (req.sessionData) {
        req.sessionData.is_urgent = true;
      }
    }

    // 2. Fetch existing turns count to determine turn_index and question_id
    const turnsRes = await query(`SELECT COUNT(*) as count FROM turns WHERE session_id = $1;`, [sessionId]);
    const turnIndex = parseInt(turnsRes.rows[0]?.count || 0, 10) + 1;
    const resolvedQuestionId = providedQuestionId
      || langConfig?.questions?.[Math.min(turnIndex - 1, (langConfig?.questions?.length || 1) - 1)]?.id
      || `q_${turnIndex}`;
    const resolvedQuestionText = langConfig?.questions?.find(q => q.id === resolvedQuestionId)?.text
      || `Intake Question ${turnIndex}`;

    // 3. Extract canonical language-neutral slot codes and encrypt both transcript & slots at rest
    const canonicalSlots = voiceCore.extractCanonicalSlots(normalizedText, language);
    const encryptedSpeech = encrypt(text);
    const encryptedSlots = encrypt(JSON.stringify(canonicalSlots));

    // 4. Save turn
    await query(
      `INSERT INTO turns (session_id, turn_index, question_id, question_text, encrypted_patient_speech, confidence, is_urgent, red_flag_id, encrypted_canonical_slots)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9);`,
      [sessionId, turnIndex, resolvedQuestionId, resolvedQuestionText, encryptedSpeech, confidence, isUrgent, redFlag ? redFlag.id : null, encryptedSlots]
    );

    // 5. Compute next question or emergency alert using agreed adapter function
    const turnResult = voiceCore.nextQuestion({
      language,
      currentQuestionIndex: turnIndex - 1,
      extractedState: { chiefComplaint: text },
      transcript: normalizedText,
      confidence
    });

    return res.status(200).json({
      sessionId,
      turnCount: turnIndex,
      urgent: isUrgent,
      redFlag: redFlag,
      alertText: isUrgent ? turnResult.alertText : null,
      extracted: {
        chiefComplaint: text,
        confidence
      },
      nextQuestion: turnResult.nextQuestion,
      completed: turnResult.completed || isUrgent
    });
  } catch (err) {
    console.error('[SESSION ERROR] Turn processing failure:', err.message);
    return res.status(500).json({ error: 'Failed to process voice turn' });
  }
});

/**
 * POST /api/sessions/:id/summary
 * Builds structured summary with encrypted clinical fields at rest
 */
router.post('/:id/summary', verifyToken, checkSessionAccess, async (req, res) => {
  const sessionId = req.params.id;
  const currentSessionRes = await query(`SELECT * FROM sessions WHERE id = $1;`, [sessionId]);
  const session = currentSessionRes.rows[0] || req.sessionData;
  const language = session?.language || 'hi';

  try {
    // Fetch and decrypt turns to assemble summary via voiceCore slot extraction
    const turnsRes = await query(
      `SELECT * FROM turns WHERE session_id = $1 ORDER BY turn_index ASC;`,
      [sessionId]
    );

    let extractedState = {};
    let qIdx = 0;
    for (let i = 0; i < turnsRes.rows.length; i++) {
      const row = turnsRes.rows[i];
      const spoken = decrypt(row.encrypted_patient_speech);
      if (!spoken) continue;
      if (!extractedState.chiefComplaint && i === 0) {
        extractedState.chiefComplaint = spoken;
      }
      const turnRes = voiceCore.nextQuestion({
        language,
        currentQuestionIndex: qIdx,
        extractedState,
        transcript: spoken,
        confidence: row.confidence || 0.95
      });
      if (turnRes && turnRes.extractedState) {
        extractedState = turnRes.extractedState;
      }
      if (turnRes && typeof turnRes.nextQuestionIndex === 'number') {
        qIdx = turnRes.nextQuestionIndex;
      } else {
        qIdx += 1;
      }
    }

    if (session.is_urgent && (!Array.isArray(extractedState.redFlags) || extractedState.redFlags.length === 0)) {
      extractedState.redFlags = [{ id: 'EMERGENCY_RED_FLAG', description: 'Urgent red flag flagged during voice intake' }];
    }

    // Use agreed buildSummary function
    const summaryData = voiceCore.buildSummary({
      language,
      extractedState,
      tokenNumber: session.token_number,
      patientId: `pat-${sessionId.slice(0, 8)}`,
      isSample: Boolean(session.is_sample)
    });

    // Save summary with encrypted fields at rest
    await query(
      `INSERT INTO summaries (
         session_id, token_number, is_urgent, is_confirmed,
         encrypted_chief_complaint, encrypted_duration, encrypted_severity,
         encrypted_location, encrypted_associated_symptoms, encrypted_medicines,
         encrypted_history, encrypted_readback
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
       ON CONFLICT (session_id) DO UPDATE SET
         is_urgent = EXCLUDED.is_urgent,
         encrypted_chief_complaint = EXCLUDED.encrypted_chief_complaint,
         encrypted_duration = EXCLUDED.encrypted_duration,
         encrypted_severity = EXCLUDED.encrypted_severity,
         encrypted_location = EXCLUDED.encrypted_location,
         encrypted_associated_symptoms = EXCLUDED.encrypted_associated_symptoms,
         encrypted_medicines = EXCLUDED.encrypted_medicines,
         encrypted_history = EXCLUDED.encrypted_history,
         encrypted_readback = EXCLUDED.encrypted_readback,
         updated_at = NOW();`,
      [
        sessionId,
        session.token_number,
        session.is_urgent || false,
        false,
        encrypt(summaryData.structuredSummary.chiefComplaint),
        encrypt(summaryData.structuredSummary.duration),
        encrypt(summaryData.structuredSummary.severity),
        encrypt(summaryData.structuredSummary.bodyLocation),
        encrypt(JSON.stringify(summaryData.structuredSummary.associatedSymptoms)),
        encrypt(summaryData.structuredSummary.medicinesTaken),
        encrypt(summaryData.structuredSummary.existingIllnesses),
        encrypt(summaryData.patientReadback)
      ]
    );

    return res.status(200).json({
      summary: summaryData.structuredSummary,
      readback: {
        spokenText: summaryData.patientReadback,
        confirmPrompt: summaryData.confirmPrompt,
        buttons: summaryData.buttons
      }
    });
  } catch (err) {
    console.error('[SESSION ERROR] Summary creation failure:', err.message);
    return res.status(500).json({ error: 'Failed to generate intake summary' });
  }
});

/**
 * POST /api/sessions/:id/confirm
 * Confirms patient readback or processes correction
 */
router.post('/:id/confirm', verifyToken, checkSessionAccess, validateConfirmBody, async (req, res) => {
  const sessionId = req.params.id;
  const { confirmed, correction } = req.body;

  try {
    if (confirmed) {
      await query(`UPDATE sessions SET status = 'completed' WHERE id = $1;`, [sessionId]);
      await query(`UPDATE summaries SET is_confirmed = TRUE WHERE session_id = $1;`, [sessionId]);

      return res.status(200).json({
        sessionId,
        status: 'confirmed',
        tokenNumber: req.sessionData?.token_number,
        readyForDoctor: true
      });
    } else {
      // Record correction
      if (correction) {
        await query(
          `UPDATE summaries SET encrypted_chief_complaint = $1 WHERE session_id = $2;`,
          [encrypt(correction), sessionId]
        );
      }
      const lang = req.sessionData?.language || 'hi';
      return res.status(200).json({
        sessionId,
        status: 'updated',
        correctionReceived: true,
        rePrompt: lang === 'ta'
          ? 'விவரங்கள் மாற்றப்பட்டுள்ளன. தயவுசெய்து மீண்டும் உறுதிப்படுத்தவும்.'
          : 'विवरण संशोधित किया गया है। कृपया पुनः पुष्टि करें।'
      });
    }
  } catch (err) {
    console.error('[SESSION ERROR] Confirm failure:', err.message);
    return res.status(500).json({ error: 'Failed to record confirmation' });
  }
});

/**
 * GET /api/sessions/:id/transcript
 * Returns decrypted conversation turns (question id, original transcript, canonical slots)
 * IDOR Rule: Only the session's owning nurse or an admin can access (enforced by checkSessionAccess).
 */
router.get('/:id/transcript', verifyToken, requireRole(['nurse', 'admin']), checkSessionAccess, async (req, res) => {
  const sessionId = req.params.id;
  const session = req.sessionData;

  try {
    const turnsRes = await query(
      `SELECT turn_index, question_id, question_text, encrypted_patient_speech, encrypted_canonical_slots, confidence, is_urgent, red_flag_id, created_at
       FROM turns WHERE session_id = $1 ORDER BY turn_index ASC;`,
      [sessionId]
    );

    const turns = turnsRes.rows.map((row) => {
      let canonicalSlots = {};
      if (row.encrypted_canonical_slots) {
        try {
          const dec = decrypt(row.encrypted_canonical_slots);
          canonicalSlots = dec && typeof dec === 'object'
            ? dec
            : (typeof dec === 'string' && dec.startsWith('{') ? JSON.parse(dec) : {});
        } catch {
          canonicalSlots = {};
        }
      }
      return {
        turnIndex: row.turn_index,
        questionId: row.question_id,
        originalTranscript: decrypt(row.encrypted_patient_speech),
        canonicalSlots,
        confidence: Number(row.confidence || 0.9),
        isUrgent: Boolean(row.is_urgent),
        redFlagId: row.red_flag_id || null,
        createdAt: row.created_at
      };
    });

    return res.status(200).json({
      sessionId,
      tokenNumber: session?.token_number,
      language: session?.language || 'hi',
      isSample: Boolean(session?.is_sample),
      isUrgent: Boolean(session?.is_urgent),
      turns
    });
  } catch (err) {
    console.error('[SESSION ERROR] Transcript fetch failure:', err.message);
    return res.status(500).json({ error: 'Failed to retrieve session transcript' });
  }
});

/**
 * DELETE /api/sessions/:id
 * Secure clinical data deletion endpoint (Admin or session nurse owner)
 */
router.delete('/:id', verifyToken, checkSessionAccess, async (req, res) => {
  const sessionId = req.params.id;

  try {
    const result = await query(`DELETE FROM sessions WHERE id = $1;`, [sessionId]);
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Session not found or already deleted' });
    }

    return res.status(200).json({
      sessionId,
      deleted: true,
      message: 'Patient intake record and clinical turns securely purged'
    });
  } catch (err) {
    console.error('[SESSION ERROR] Data deletion failure:', err.message);
    return res.status(500).json({ error: 'Failed to delete clinical record' });
  }
});

module.exports = router;
