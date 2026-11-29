import React, { useState, useEffect, useRef } from 'react';
import { Button, KeyButton, Card, StatusBanner, MicOrb3D, COLORS, TYPE_SCALE } from '../ui';
import { useVoiceSession } from '../voice/useVoiceSession';
import {
  getAuthSession,
  createSession,
  recordConsent,
  submitVoiceTurn,
  buildServerSummary,
  confirmServerSummary
} from './apiClient';

export function PatientVoiceScreen({
  language = 'hi',
  isSample = false,
  sampleKey = 'hindiFever',
  sessionMeta = null,
  onComplete,
  onUrgentAlert,
  onBackToNurse
}) {
  const [consentGiven, setConsentGiven] = useState(false);
  const [typedInput, setTypedInput] = useState('');
  const [assignedToken, setAssignedToken] = useState(sessionMeta?.tokenNumber || 'A-102');
  const sessionIdRef = useRef(sessionMeta?.sessionId || null);
  const lastSentSeqRef = useRef(null);

  const showDebug = typeof window !== 'undefined'
    && new URLSearchParams(window.location.search).get('debug') === '1';

  const {
    status,
    transcript,
    interimTranscript,
    lastHeard,
    currentQuestion,
    urgent,
    summary,
    readback,
    errorMessage,
    isOffline,
    nurseAssistMode,
    lastFinalTurn,
    hasVoice,
    textFallback,
    debugInfo,
    start,
    stop,
    answerYesNo,
    submitTyped,
    correctTranscript
  } = useVoiceSession(language);

  useEffect(() => {
    if (urgent && onUrgentAlert) {
      onUrgentAlert({
        tokenNumber: assignedToken,
        reason: transcript || 'Red flag symptom detected during voice intake',
        isSample: Boolean(isSample)
      });
    }
  }, [urgent, assignedToken, transcript, isSample, onUrgentAlert]);

  // Sync finalized voice turns to backend session API when authenticated and online
  useEffect(() => {
    const { token } = getAuthSession();
    const online = typeof navigator === 'undefined' ? true : navigator.onLine;
    if (!online || isOffline || !token || !sessionIdRef.current || !lastFinalTurn?.text) {
      return;
    }
    if (lastFinalTurn.seq === lastSentSeqRef.current) {
      return;
    }
    lastSentSeqRef.current = lastFinalTurn.seq;
    submitVoiceTurn(sessionIdRef.current, lastFinalTurn.text, lastFinalTurn.confidence || 0.92).catch(() => {});
  }, [lastFinalTurn, isOffline]);

  // Call start() synchronously inside click user gesture; run session/consent network sync in background
  const handleConsentAccept = () => {
    setConsentGiven(true);
    start(isSample ? sampleKey : undefined);

    const { token } = getAuthSession();
    const online = typeof navigator === 'undefined' ? true : navigator.onLine;
    if (token && online) {
      Promise.resolve()
        .then(async () => {
          if (!sessionIdRef.current) {
            const created = await createSession(language, Boolean(isSample));
            sessionIdRef.current = created.sessionId;
            setAssignedToken(created.tokenNumber);
          }
          await recordConsent(sessionIdRef.current, true);
        })
        .catch(() => {});
    }
  };

  const handleMicToggle = () => {
    if (status === 'listening') {
      stop();
    } else {
      start(isSample ? sampleKey : undefined);
    }
  };

  const handleConfirmYesNo = async (confirmed) => {
    answerYesNo(confirmed);
    const { token } = getAuthSession();
    const online = typeof navigator === 'undefined' ? true : navigator.onLine;
    if (confirmed && token && online && !isOffline && sessionIdRef.current) {
      try {
        await buildServerSummary(sessionIdRef.current);
        await confirmServerSummary(sessionIdRef.current, true);
      } catch {}
    }
  };

  const handleFinalSave = () => {
    const finalSummary = summary || {
      tokenNumber: assignedToken,
      chiefComplaint: transcript || 'Symptom intake recorded',
      duration: 'Not specified',
      severity: 'Not specified',
      bodyLocation: 'Not specified',
      medicinesTaken: 'None reported',
      existingIllnesses: 'None reported',
      isUrgent: urgent,
      isSample: Boolean(isSample),
      intakeLanguage: language,
      timestamp: new Date().toLocaleTimeString()
    };
    onComplete?.({
      ...finalSummary,
      isSample: Boolean(isSample),
      sessionId: sessionIdRef.current,
      tokenNumber: assignedToken,
      timestamp: new Date().toLocaleTimeString()
    });
  };

  return (
    <div style={{ maxWidth: '680px', margin: '0 auto', padding: '1.25rem', fontFamily: TYPE_SCALE.fontFamily }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', gap: '0.5rem', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '1rem', fontWeight: '800', color: COLORS.primary }}>
            Aarogya Vani ({language === 'ta' ? 'தமிழ்' : 'हिन्दी'}) • Token #{assignedToken}
          </span>
          {isSample && (
            <span
              style={{
                backgroundColor: COLORS.warning,
                color: '#FFFFFF',
                padding: '0.2rem 0.6rem',
                borderRadius: '9999px',
                fontSize: '0.8rem',
                fontWeight: '800'
              }}
            >
              SAMPLE DATA
            </span>
          )}
        </div>
        <Button variant="secondary" size="lg" onClick={onBackToNurse}>
          Nurse Control
        </Button>
      </div>

      {/* 1. Patient Consent Screen */}
      {!consentGiven && (
        <Card elevation={2} title={language === 'ta' ? 'அனுமதி மற்றும் தகவல் (Consent)' : 'सहमति एवं सूचना (Consent)'}>
          {isSample && (
            <StatusBanner status="offline" message="SAMPLE DATA — This will run a scripted sample patient, not real speech." />
          )}
          {!isSample && isOffline && (
            <StatusBanner status="offline" isOffline={true} message="Offline — Live speech recognition requires internet; nurse typing fallback will be available." />
          )}
          <p style={{ fontSize: '1.15rem', color: COLORS.textPrimary, lineHeight: 1.55, margin: '0 0 1rem 0', fontWeight: '600' }}>
            {language === 'ta'
              ? 'இது அறிகுறிகளைப் பதிவு செய்யும் உதவி மட்டுமே; மருத்துவ ஆலோசனையோ சிகிச்சையோ அல்ல.'
              : 'यह केवल आपके लक्षण दर्ज करने की सहायता है। यह डॉक्टर की सलाह या इलाज नहीं है।'}
          </p>
          <p style={{ fontSize: '1rem', color: COLORS.textSecondary, lineHeight: 1.5, margin: '0 0 1.25rem 0' }}>
            This tool is for symptom intake only, not medical advice. When using live Chrome speech recognition, voice audio is sent to Google to convert speech to text.
          </p>

          <KeyButton
            tone="yes"
            fullWidth={true}
            subLabel={isSample ? 'Start sample patient flow' : (language === 'ta' ? 'I agree — Start speaking' : 'I agree — बोलना शुरू करें')}
            onClick={handleConsentAccept}
          >
            {language === 'ta' ? 'சம்மதம் (I Agree)' : 'सहमत हूँ (I Agree)'}
          </KeyButton>
        </Card>
      )}

      {/* 2. Urgent Red-Flag Screen */}
      {consentGiven && (urgent || status === 'urgent') && (
        <Card isUrgent={true} elevation={3} title="🚨 EMERGENCY ALERT / आपातकालीन">
          <StatusBanner status="urgent" message={language === 'ta' ? 'தயவுசெய்து உடனடியாக செவிலியரிடம் தெரிவியுங்கள்.' : 'कृपया तुरंत नर्स को बताएं।'} />
          <p style={{ fontSize: '1.35rem', fontWeight: '800', color: COLORS.danger, margin: '0.75rem 0' }}>
            {language === 'ta'
              ? 'தயவுசெய்து உடனடியாக செவிலியரிடம் (Nurse) தெரிவியுங்கள்.'
              : 'कृपया तुरंत नर्स को बताएं। यह आपातकालीन लक्षण हो सकता है।'}
          </p>
          <p style={{ fontSize: '1.05rem', color: COLORS.textPrimary, marginBottom: '1.25rem' }}>
            Please tell the nurse right now. Token #{assignedToken} has been marked URGENT.
          </p>
          <Button variant="danger" size="xl" fullWidth={true} onClick={onBackToNurse}>
            Hand Back to Nurse (नर्स को दें)
          </Button>
        </Card>
      )}

      {/* 3. Read-back Confirmation Screen */}
      {consentGiven && !urgent && status === 'confirming' && (
        <Card elevation={2} title={language === 'ta' ? 'விவரங்களை உறுதிப்படுத்தவும்' : 'जानकारी की पुष्टि करें'}>
          <StatusBanner
            status="confirming"
            message={isSample ? 'SAMPLE DATA — Confirm sample summary' : undefined}
            isOffline={isOffline}
          />
          <p style={{ fontSize: '1.35rem', color: COLORS.textPrimary, lineHeight: 1.55, margin: '0 0 1.25rem 0', fontWeight: '700' }}>
            {readback?.spokenText || (language === 'ta' ? 'இந்த விவரங்கள் சரியானவையா?' : 'क्या यह जानकारी सही है?')}
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <KeyButton
              tone="yes"
              subLabel="Confirm & Save"
              onClick={() => handleConfirmYesNo(true)}
            >
              {language === 'ta' ? 'ஆம் (YES)' : 'हाँ (YES)'}
            </KeyButton>
            <KeyButton
              tone="no"
              subLabel="Change Something"
              onClick={() => handleConfirmYesNo(false)}
            >
              {language === 'ta' ? 'இல்லை (NO)' : 'नहीं (NO)'}
            </KeyButton>
          </div>
        </Card>
      )}

      {/* 4. Thank-You Screen with Token Number */}
      {consentGiven && !urgent && status === 'done' && (
        <Card elevation={2} title={language === 'ta' ? 'நன்றி (Thank You)' : 'धन्यवाद (Thank You)'}>
          <StatusBanner
            status="done"
            message={isSample ? 'SAMPLE DATA saved for preview.' : 'Your intake summary has been saved for the doctor.'}
          />
          <div
            style={{
              backgroundColor: COLORS.bgInset,
              borderRadius: '14px',
              padding: '1.5rem',
              textAlign: 'center',
              marginBottom: '1.25rem',
              border: `2px solid ${COLORS.primary}`
            }}
          >
            <div style={{ fontSize: '0.95rem', fontWeight: '700', color: COLORS.textSecondary }}>
              {language === 'ta' ? 'உங்கள் டோக்கன் எண்' : 'आपका टोकन नंबर'} (Token Number)
            </div>
            <div style={{ fontSize: '2.75rem', fontWeight: '800', color: COLORS.primary, marginTop: '0.25rem' }}>
              #{assignedToken}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <Button variant="primary" size="xl" fullWidth={true} onClick={handleFinalSave}>
              View on Doctor Screen
            </Button>
            <Button variant="secondary" size="lg" fullWidth={true} onClick={onBackToNurse}>
              Back to Nurse Station
            </Button>
          </div>
        </Card>
      )}

      {/* 5. Active Listening / Follow-up Question Screen */}
      {consentGiven && !urgent && status !== 'confirming' && status !== 'done' && (
        <Card elevation={2}>
          <StatusBanner
            status={status}
            message={errorMessage || (isSample ? 'SAMPLE DATA — running scripted sample patient' : undefined)}
            isOffline={isOffline && !isSample}
          />

          {status === 'unsupported' && (
            <div style={{ marginBottom: '1rem' }}>
              <Button variant="warning" size="lg" fullWidth={true} onClick={() => start('hindiFever')}>
                Try a sample patient (Scripted Demo)
              </Button>
            </div>
          )}

          {/* Large high-contrast question prompt (extra prominent in text-only fallback when no TTS voice exists) */}
          <div
            style={{
              textAlign: 'center',
              margin: '0.5rem 0 1rem 0',
              padding: !hasVoice || textFallback ? '1rem' : '0',
              backgroundColor: !hasVoice || textFallback ? COLORS.bgInset : 'transparent',
              borderRadius: '12px',
              border: !hasVoice || textFallback ? `2px solid ${COLORS.primary}` : 'none'
            }}
          >
            {(!hasVoice || textFallback) && (
              <span style={{ display: 'block', fontSize: '0.85rem', fontWeight: '800', color: COLORS.primary, marginBottom: '0.35rem' }}>
                Text-only prompt (no {language === 'ta' ? 'ta-IN' : 'hi-IN'} voice installed)
              </span>
            )}
            <h2 style={{ fontSize: !hasVoice || textFallback ? '1.75rem' : '1.45rem', color: COLORS.textPrimary, lineHeight: 1.45, margin: 0, fontWeight: '800' }}>
              {textFallback || currentQuestion?.text}
            </h2>
          </div>

          <MicOrb3D
            status={status}
            onClick={handleMicToggle}
            label={language === 'ta' ? 'பேச அழுத்தவும்' : 'बोलने के लिए दबाएं'}
          />

          {/* Live Interim Transcript + Final "I heard" line */}
          <div
            aria-label="Live patient transcript"
            style={{
              backgroundColor: COLORS.bgInset,
              padding: '1rem',
              borderRadius: '12px',
              minHeight: '84px',
              marginTop: '1rem',
              border: `1px solid ${COLORS.borderCard}`
            }}
          >
            <span style={{ fontSize: '0.85rem', color: COLORS.textSecondary, display: 'block', marginBottom: '0.25rem', fontWeight: '700' }}>
              {language === 'ta' ? 'நேரடி உரை (Live Interim):' : 'लाइव आवाज़ (Live Interim):'}
            </span>
            <span style={{ fontSize: '1.15rem', color: interimTranscript ? COLORS.primary : COLORS.textSecondary, fontWeight: '600', display: 'block', marginBottom: '0.5rem' }}>
              {interimTranscript || (status === 'listening' ? '...' : '—')}
            </span>

            {lastHeard && (
              <div style={{ paddingTop: '0.5rem', borderTop: `1px dashed ${COLORS.borderCard}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '1rem', color: COLORS.textPrimary, fontWeight: '700' }}>
                  I heard: &ldquo;{lastHeard}&rdquo;
                </span>
                <button
                  type="button"
                  onClick={() => setTypedInput(lastHeard)}
                  style={{
                    minHeight: '36px',
                    padding: '0.25rem 0.65rem',
                    borderRadius: '8px',
                    border: `1px solid ${COLORS.borderCard}`,
                    backgroundColor: '#FFFFFF',
                    color: COLORS.primary,
                    fontWeight: '700',
                    cursor: 'pointer'
                  }}
                >
                  Edit / Correct
                </button>
              </div>
            )}
          </div>

          {/* Nurse-Assisted Typing Fallback (REAL mode error, 2 failures, or editing "I heard") */}
          {!isSample && (nurseAssistMode || status === 'error' || typedInput) && (
            <div style={{ marginTop: '1.25rem', padding: '1rem', backgroundColor: COLORS.warningBg, borderRadius: '12px', border: `2px solid ${COLORS.warning}` }}>
              <label htmlFor="nurse-assist-input" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '800', color: COLORS.warningLip }}>
                Nurse-Assisted Typing Fallback:
              </label>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <input
                  id="nurse-assist-input"
                  type="text"
                  value={typedInput}
                  onChange={(e) => setTypedInput(e.target.value)}
                  placeholder="Nurse types or corrects patient response..."
                  style={{ flex: 1, minWidth: '200px', minHeight: '56px', padding: '0.75rem', borderRadius: '10px', border: `2px solid ${COLORS.warning}`, fontSize: '1rem' }}
                />
                <Button
                  variant="primary"
                  size="lg"
                  onClick={() => {
                    if (typedInput.trim()) {
                      submitTyped(typedInput.trim());
                      setTypedInput('');
                    }
                  }}
                >
                  Submit
                </Button>
                <Button
                  variant="secondary"
                  size="lg"
                  onClick={() => {
                    if (typedInput.trim()) {
                      correctTranscript(typedInput.trim());
                      setTypedInput('');
                    }
                  }}
                >
                  Correct
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Optional Debug Panel (?debug=1) */}
      {showDebug && (
        <section
          aria-label="Voice Debug Panel"
          style={{
            marginTop: '1rem',
            padding: '1rem',
            backgroundColor: '#FFFFFF',
            borderRadius: '12px',
            border: `2px dashed ${COLORS.borderCard}`,
            fontSize: '0.85rem',
            color: COLORS.textPrimary
          }}
        >
          <strong style={{ display: 'block', marginBottom: '0.5rem' }}>Voice Debug Panel (?debug=1)</strong>
          <ul style={{ margin: 0, paddingLeft: '1.25rem', lineHeight: 1.6 }}>
            <li><strong>Engine:</strong> {debugInfo.engine}</li>
            <li><strong>Lang in use:</strong> {debugInfo.lang}</li>
            <li><strong>SpeechRecognition support:</strong> {String(debugInfo.speechSupported)}</li>
            <li><strong>navigator.onLine:</strong> {String(debugInfo.online)}</li>
            <li><strong>Last recognition error:</strong> {debugInfo.lastError}</li>
            <li><strong>Last transcript:</strong> {debugInfo.lastTranscript || '(none)'} (confidence: {debugInfo.lastConfidence ?? 'n/a'})</li>
            <li><strong>TTS speaking:</strong> {String(debugInfo.isSpeaking)}</li>
            <li><strong>TTS voices for {debugInfo.lang}:</strong> {debugInfo.voicesForLangCount} (selected: {debugInfo.selectedVoiceName})</li>
            <li><strong>Browser:</strong> {debugInfo.browser}</li>
          </ul>
        </section>
      )}
    </div>
  );
}
