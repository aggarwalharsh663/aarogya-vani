const express = require('express');
const { query } = require('../config/db');
const { verifyToken, requireRole } = require('../middleware/auth');
const { decrypt } = require('../utils/crypto');

const router = express.Router();

function parseAssociatedSymptoms(raw) {
  const decrypted = decrypt(raw);
  if (typeof decrypted === 'string' && decrypted.startsWith('{')) {
    try {
      return JSON.parse(decrypted);
    } catch {
      return decrypted;
    }
  }
  return decrypted;
}

/**
 * GET /api/doctor/summaries
 * Lists confirmed patient summaries for doctor review, ordered by urgent flag first.
 * IDOR Rule: Doctors see ONLY confirmed summaries (is_confirmed = TRUE).
 */
router.get('/summaries', verifyToken, requireRole(['doctor', 'admin']), async (req, res) => {
  const isDoctor = req.user.role === 'doctor';

  try {
    const result = await query(
      `SELECT s.id as summary_id, s.session_id, s.token_number, s.is_urgent, s.is_confirmed,
              s.encrypted_chief_complaint, s.encrypted_duration, s.encrypted_severity,
              s.encrypted_location, s.encrypted_associated_symptoms, s.encrypted_medicines,
              s.encrypted_history, s.created_at,
              ses.language as intake_language, ses.status as session_status, ses.is_sample as is_sample
       FROM summaries s
       JOIN sessions ses ON s.session_id = ses.id
       WHERE (s.is_confirmed = TRUE OR s.is_urgent = TRUE OR $1 = 'admin')
       ORDER BY s.is_urgent DESC, s.created_at DESC;`,
      [req.user.role]
    );

    // Filter confirmed summaries for doctors (or urgent triage flags)
    const filteredRows = isDoctor
      ? result.rows.filter(row => row.is_confirmed === true || row.is_urgent === true)
      : result.rows;

    const decryptedSummaries = filteredRows.map(row => ({
      summaryId: row.summary_id,
      sessionId: row.session_id,
      tokenNumber: row.token_number,
      isUrgent: row.is_urgent,
      isConfirmed: row.is_confirmed,
      isSample: Boolean(row.is_sample),
      intakeLanguage: row.intake_language,
      chiefComplaint: decrypt(row.encrypted_chief_complaint),
      duration: decrypt(row.encrypted_duration),
      severity: decrypt(row.encrypted_severity),
      location: decrypt(row.encrypted_location),
      bodyLocation: decrypt(row.encrypted_location),
      associatedSymptoms: parseAssociatedSymptoms(row.encrypted_associated_symptoms),
      medicinesTaken: decrypt(row.encrypted_medicines),
      history: decrypt(row.encrypted_history),
      existingIllnesses: decrypt(row.encrypted_history),
      createdAt: row.created_at,
      clinicalNotice: 'PRE-CONSULTATION INTAKE RECORD ONLY - NOT A MEDICAL DIAGNOSIS OR PRESCRIPTION'
    }));

    return res.status(200).json(decryptedSummaries);
  } catch (err) {
    console.error('[DOCTOR ERROR] Failed to fetch doctor summaries:', err.message);
    return res.status(500).json({ error: 'Failed to retrieve patient summaries' });
  }
});

/**
 * GET /api/doctor/summaries/:id
 * Retrieves full clinical intake details for a specific summary or session.
 * IDOR Rule: Doctors see ONLY confirmed summaries (or active urgent triage).
 */
router.get('/summaries/:id', verifyToken, requireRole(['doctor', 'admin']), async (req, res) => {
  const targetId = req.params.id;
  const isDoctor = req.user.role === 'doctor';

  try {
    const result = await query(
      `SELECT s.*, ses.language as intake_language, ses.status as session_status, ses.is_sample as is_sample
       FROM summaries s
       JOIN sessions ses ON s.session_id = ses.id
       WHERE s.id::text = $1 OR s.session_id::text = $1 OR s.token_number = $1
       LIMIT 1;`,
      [targetId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Summary record not found' });
    }

    const row = result.rows[0];

    // IDOR Enforcement: Doctors cannot view unconfirmed non-urgent summaries
    if (isDoctor && !row.is_confirmed && !row.is_urgent) {
      return res.status(403).json({ error: 'Forbidden: Doctors can only view confirmed patient summaries' });
    }

    const turnsRes = await query(
      `SELECT turn_index, question_id, question_text, encrypted_patient_speech, encrypted_canonical_slots, confidence, is_urgent, red_flag_id, created_at
       FROM turns WHERE session_id = $1 ORDER BY turn_index ASC;`,
      [row.session_id]
    );

    const turns = turnsRes.rows.map((t) => {
      let canonicalSlots = {};
      if (t.encrypted_canonical_slots) {
        try {
          const dec = decrypt(t.encrypted_canonical_slots);
          canonicalSlots = dec && typeof dec === 'object'
            ? dec
            : (typeof dec === 'string' && dec.startsWith('{') ? JSON.parse(dec) : {});
        } catch {
          canonicalSlots = {};
        }
      }
      return {
        turnIndex: t.turn_index,
        questionId: t.question_id,
        originalTranscript: decrypt(t.encrypted_patient_speech),
        canonicalSlots,
        confidence: Number(t.confidence ?? 0.9),
        isUrgent: Boolean(t.is_urgent),
        redFlagId: t.red_flag_id || null,
        createdAt: t.created_at
      };
    });

    const summary = {
      summaryId: row.id,
      sessionId: row.session_id,
      tokenNumber: row.token_number,
      isUrgent: row.is_urgent,
      isConfirmed: row.is_confirmed,
      isSample: Boolean(row.is_sample),
      intakeLanguage: row.intake_language,
      chiefComplaint: decrypt(row.encrypted_chief_complaint),
      duration: decrypt(row.encrypted_duration),
      severity: decrypt(row.encrypted_severity),
      location: decrypt(row.encrypted_location),
      bodyLocation: decrypt(row.encrypted_location),
      associatedSymptoms: parseAssociatedSymptoms(row.encrypted_associated_symptoms),
      medicinesTaken: decrypt(row.encrypted_medicines),
      history: decrypt(row.encrypted_history),
      existingIllnesses: decrypt(row.encrypted_history),
      createdAt: row.created_at,
      clinicalNotice: 'PRE-CONSULTATION INTAKE RECORD ONLY - NOT A MEDICAL DIAGNOSIS OR PRESCRIPTION'
    };

    return res.status(200).json({ summary, turns });
  } catch (err) {
    console.error('[DOCTOR ERROR] Failed to fetch summary by ID:', err.message);
    return res.status(500).json({ error: 'Failed to retrieve patient summary' });
  }
});

module.exports = router;
