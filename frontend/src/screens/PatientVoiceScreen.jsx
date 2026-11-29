import React, { useState, useEffect, useRef } from 'react';
import { KeyButton, Button, StatusBanner, MicOrb3D, COLORS, TYPE_SCALE } from '../ui';
import { useVoiceSession } from '../voice/useVoiceSession';
import { useSpeechSynthesis } from '../voice/useSpeechSynthesis';
import {
  getAuthSession,
  createSession,
  recordConsent,
  submitVoiceTurn,
  buildServerSummary,
  confirmServerSummary
} from './apiClient';

const QUESTION_IDS = [
  'chiefComplaint',
  'duration',
  'severity',
  'bodyLocation',
  'fever',
  'vomiting',
  'medicinesTaken',
  'existingIllnesses'
];

const PATIENT_COPY = {
  hi: {
    sampleBadge: 'नमूना डेटा',
    consentTitle: 'सहमति और जानकारी',
    consentIntake: 'यह केवल आपके लक्षण दर्ज करने की सहायता है। यह डॉक्टर की सलाह या इलाज नहीं है।',
    consentGoogle: 'क्रोम में बोलने पर आपकी आवाज शब्दों में बदलने के लिए गूगल को भेजी जाती है।',
    consentAgree: '✓ सहमत हूँ',
    consentSub: 'बोलना शुरू करें',
    consentSampleNotice: 'नमूना जांच — यह केवल उदाहरण जानकारी है',
    consentOfflineNotice: 'इंटरनेट बंद है — नर्स टाइप करके मदद करेंगी',
    replayLabel: 'सवाल दोबारा सुनें',
    replayReadbackLabel: 'पूरी जानकारी दोबारा सुनें',
    textOnlyHint: 'बिना आवाज के बड़ा संदेश (टेक्स्ट मोड)',
    heardPrefix: 'सुना:',
    listeningWait: 'सुन रहे हैं...',
    confirmTitle: 'अपनी जानकारी जांचें',
    rowDurationLabel: 'कितने समय से',
    rowSeverityLabel: 'कितनी तकलीफ',
    rowLocationLabel: 'किस जगह पर',
    rowMedicineLabel: 'ली गई दवा',
    notTold: 'बताना बाकी',
    yesKey: '✓ हाँ',
    noKey: '✕ नहीं',
    yesSub: 'सही है',
    noSub: 'बदलना है',
    urgentHuge: 'अभी तुरंत नर्स को बताएं',
    urgentSub: 'यह जरूरी लक्षण हो सकता है। कृपया यहीं रुकें और नर्स को दिखाएं।',
    thankTitle: 'धन्यवाद',
    thankTokenLabel: 'आपका टोकन नंबर',
    thankGoDoctor: 'आपकी जानकारी दर्ज हो गई है। कृपया डॉक्टर के पास जाएं।'
  },
  ta: {
    sampleBadge: 'மாதிரித் தகவல்',
    consentTitle: 'அனுமதி மற்றும் தகவல்',
    consentIntake: 'இது அறிகுறிகளைப் பதிவு செய்யும் உதவி மட்டுமே. இது மருத்துவ ஆலோசனையோ சிகிச்சையோ அல்ல.',
    consentGoogle: 'குரோமில் பேசும்போது உங்கள் குரல் எழுத்தாக மாற்ற கூகிளுக்கு அனுப்பப்படும்.',
    consentAgree: '✓ சம்மதம்',
    consentSub: 'பேசத் தொடங்குங்கள்',
    consentSampleNotice: 'மாதிரிப் பதிவு — இது உதாரணத் தகவல் மட்டுமே',
    consentOfflineNotice: 'இணையம் இல்லை — செவிலியர் தட்டச்சு செய்து உதவுவார்',
    replayLabel: 'கேள்வியை மீண்டும் கேளுங்கள்',
    replayReadbackLabel: 'விவரங்களை மீண்டும் கேளுங்கள்',
    textOnlyHint: 'எழுத்து முறை (குரல் இல்லை)',
    heardPrefix: 'கேட்டது:',
    listeningWait: 'கேட்கிறது...',
    confirmTitle: 'உங்கள் விவரங்களை சரிபார்க்கவும்',
    rowDurationLabel: 'எத்தனை நாட்களாக',
    rowSeverityLabel: 'எவ்வளவு சிரமம்',
    rowLocationLabel: 'எந்த இடத்தில்',
    rowMedicineLabel: 'எடுத்த மருந்து',
    notTold: 'குறிப்பிடவில்லை',
    yesKey: '✓ ஆம்',
    noKey: '✕ இல்லை',
    yesSub: 'சரி',
    noSub: 'மாற்ற வேண்டும்',
    urgentHuge: 'உடனடியாக செவிலியரிடம் சொல்லுங்கள்',
    urgentSub: 'இது அவசர அறிகுறியாக இருக்கலாம். தயவுசெய்து உடனே செவிலியரை அணுகவும்.',
    thankTitle: 'நன்றி',
    thankTokenLabel: 'உங்கள் டோக்கன் எண்',
    thankGoDoctor: 'உங்கள் விவரங்கள் பதிவு செய்யப்பட்டுள்ளன. மருத்துவரைச் சந்திக்கவும்.'
  }
};

function localizeDurationValue(val, lang) {
  if (!val || val === 'Not specified') return PATIENT_COPY[lang]?.notTold || '';
  const m = String(val).match(/^(\d+)\s+(days?|hours?|weeks?|months?)$/i);
  if (m) {
    const n = m[1];
    const u = m[2].toLowerCase();
    if (lang === 'ta') {
      if (u.startsWith('day')) return `${n} ${n === '1' ? 'நாள்' : 'நாட்கள்'}`;
      if (u.startsWith('hour')) return `${n} மணி நேரம்`;
      if (u.startsWith('week')) return `${n} வாரம்`;
      if (u.startsWith('month')) return `${n} மாதம்`;
    } else {
      if (u.startsWith('day')) return `${n} दिन`;
      if (u.startsWith('hour')) return `${n} घंटे`;
      if (u.startsWith('week')) return `${n} हफ्ते`;
      if (u.startsWith('month')) return `${n} महीने`;
    }
  }
  if (/yesterday/i.test(val)) return lang === 'ta' ? 'நேற்று முதல்' : 'कल से';
  if (/today/i.test(val)) return lang === 'ta' ? 'இன்று முதல்' : 'आज से';
  if (/last night/i.test(val)) return lang === 'ta' ? 'நேற்று இரவு' : 'कल रात से';
  return /[^\x00-\x7F]/.test(val) && !/[A-Za-z]/.test(val) ? val : (PATIENT_COPY[lang]?.notTold || '');
}

function localizeSeverityValue(val, lang) {
  if (!val || val === 'Not specified') return PATIENT_COPY[lang]?.notTold || '';
  if (/Severe|A lot|बहुत|ज्यादा|மிக|அதிக/i.test(val)) return lang === 'ta' ? 'மிக அதிகம்' : 'बहुत ज्यादा';
  if (/Moderate|Medium|मध्यम|நடுத்தர/i.test(val)) return lang === 'ta' ? 'நடுத்தரம்' : 'मध्यम';
  if (/Mild|Little|थोड़ा|हल्का|குறை/i.test(val)) return lang === 'ta' ? 'குறைவு' : 'थोड़ा';
  return PATIENT_COPY[lang]?.notTold || '';
}

function localizeLocationValue(val, lang) {
  if (!val || val === 'Not specified') return null;
  const hiMap = {
    Head: 'सिर', Throat: 'गला', Chest: 'सीना', 'Stomach / Abdomen': 'पेट',
    Back: 'कमर', 'Whole body': 'पूरा बदन', 'Legs / Joints': 'पैर और जोड़', 'Arms / Hands': 'हाथ'
  };
  const taMap = {
    Head: 'தலை', Throat: 'தொண்டை', Chest: 'நெஞ்சு', 'Stomach / Abdomen': 'வயிறு',
    Back: 'முதுகு', 'Whole body': 'முழு உடல்', 'Legs / Joints': 'கால் மற்றும் மூட்டு', 'Arms / Hands': 'கை'
  };
  const map = lang === 'ta' ? taMap : hiMap;
  const mapped = String(val).split(',').map(p => map[p.trim()]).filter(Boolean);
  return mapped.length > 0 ? (lang === 'ta' ? mapped.join(', ') : mapped.join(' और ')) : null;
}

function localizeMedicineValue(val, lang) {
  if (!val || val === 'None reported' || val === 'Not specified') {
    return lang === 'ta' ? 'மருந்து இல்லை' : 'कोई दवा नहीं';
  }
  if (/None taken/i.test(val)) {
    return lang === 'ta' ? 'மருந்து எடுக்கவில்லை' : 'कोई दवा नहीं ली';
  }
  const hiMap = { Paracetamol: 'पैरासिटामोल', Dolo: 'डोलो', Crocin: 'क्रोसिन', Tablet: 'गोली', Syrup: 'सिरप' };
  const taMap = { Paracetamol: 'பாராசிட்டமால்', Dolo: 'டோலோ', Crocin: 'குரோசின்', Tablet: 'மாத்திரை', Syrup: 'சிரப்' };
  const map = lang === 'ta' ? taMap : hiMap;
  const found = Object.entries(map).filter(([k]) => val.toLowerCase().includes(k.toLowerCase())).map(([, v]) => v);
  return found.length > 0 ? found.join(' ') : (lang === 'ta' ? 'மருந்து எடுத்துள்ளேன்' : 'दवा ली है');
}

function RoundSpeakerButton({ onClick, ariaLabel, inverted = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className="av-speaker-btn"
      style={{
        width: '58px',
        height: '58px',
        minWidth: '58px',
        minHeight: '58px',
        borderRadius: '50%',
        backgroundColor: inverted ? '#FFFEFA' : COLORS.marigoldBg,
        color: inverted ? COLORS.danger : COLORS.marigoldText,
        border: `2px solid ${inverted ? '#FFFEFA' : COLORS.marigold}`,
        boxShadow: `inset 0 2px 0 rgba(255,255,255,0.85), 0 4px 0 ${inverted ? COLORS.dangerLip : COLORS.warningLip}, 0 6px 12px rgba(28,25,23,0.12)`,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        flexShrink: 0
      }}
    >
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
        <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
        <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
      </svg>
    </button>
  );
}

export function PatientVoiceScreen({
  language = 'hi',
  isSample = false,
  sampleKey = 'hindiFever',
  sessionMeta = null,
  onComplete,
  onUrgentAlert,
  onBackToNurse
}) {
  const copy = PATIENT_COPY[language === 'ta' ? 'ta' : 'hi'];
  const [consentGiven, setConsentGiven] = useState(false);
  const [typedInput, setTypedInput] = useState('');
  const [nurseUnlocked, setNurseUnlocked] = useState(false);
  const [holdingLock, setHoldingLock] = useState(false);
  const [assignedToken, setAssignedToken] = useState(sessionMeta?.tokenNumber || 'A-102');
  const sessionIdRef = useRef(sessionMeta?.sessionId || null);
  const lastSentSeqRef = useRef(null);
  const holdTimerRef = useRef(null);

  const showDebug = typeof window !== 'undefined'
    && new URLSearchParams(window.location.search).get('debug') === '1';

  const replaySynth = useSpeechSynthesis(language);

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

  useEffect(() => () => {
    if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
  }, []);

  useEffect(() => {
    if (urgent && onUrgentAlert) {
      onUrgentAlert({
        tokenNumber: assignedToken,
        reason: transcript || 'Red flag symptom detected during voice intake',
        isSample: Boolean(isSample)
      });
    }
  }, [urgent, assignedToken, transcript, isSample, onUrgentAlert]);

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

  // Press-and-hold 2 seconds to toggle Nurse Controls Drawer
  const handleLockPointerDown = () => {
    if (nurseUnlocked) {
      setNurseUnlocked(false);
      return;
    }
    setHoldingLock(true);
    if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
    holdTimerRef.current = setTimeout(() => {
      setHoldingLock(false);
      setNurseUnlocked(true);
    }, 2000);
  };

  const handleLockPointerCancel = () => {
    setHoldingLock(false);
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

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

  const activeQuestionIdx = Math.max(0, QUESTION_IDS.indexOf(currentQuestion?.id));
  const locText = localizeLocationValue(summary?.bodyLocation, language);
  const confirmRows = [
    {
      icon: '🕒',
      label: copy.rowDurationLabel,
      value: localizeDurationValue(summary?.duration, language)
    },
    {
      icon: '🌡️',
      label: copy.rowSeverityLabel,
      value: localizeSeverityValue(summary?.severity, language)
    },
    locText
      ? { icon: '📍', label: copy.rowLocationLabel, value: locText }
      : { icon: '💊', label: copy.rowMedicineLabel, value: localizeMedicineValue(summary?.medicinesTaken, language) }
  ];

  // Full-screen Terracotta Urgent Takeover
  if (consentGiven && (urgent || status === 'urgent')) {
    return (
      <div
        role="alert"
        aria-live="assertive"
        style={{
          minHeight: '100vh',
          backgroundColor: COLORS.danger,
          color: '#FFFDF9',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          padding: '2rem 1.25rem',
          fontFamily: TYPE_SCALE.patientFontFamily
        }}
      >
        <div style={{ maxWidth: '480px', width: '100%', textAlign: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.25rem' }}>
            <div
              className="av-urgent-pulse"
              style={{
                width: '104px',
                height: '104px',
                borderRadius: '50%',
                backgroundColor: '#FFFDF9',
                color: COLORS.danger,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: `0 6px 0 ${COLORS.dangerLip}, 0 12px 24px rgba(0,0,0,0.2)`
              }}
            >
              <svg width="54" height="54" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                <line x1="12" y1="9" x2="12" y2="13" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
            </div>
          </div>

          <div
            style={{
              display: 'inline-block',
              backgroundColor: COLORS.dangerLip,
              color: '#FFFDF9',
              padding: '0.35rem 0.9rem',
              borderRadius: '9999px',
              fontWeight: '700',
              fontSize: '0.95rem',
              marginBottom: '1rem'
            }}
          >
            #{assignedToken}
          </div>

          <h1 style={{ fontSize: 'clamp(2rem, 7vw, 2.75rem)', fontWeight: '700', lineHeight: 1.25, margin: '0 0 1rem 0' }}>
            {copy.urgentHuge}
          </h1>
          <p style={{ fontSize: '1.25rem', fontWeight: '600', lineHeight: 1.5, opacity: 0.95, margin: '0 0 2rem 0' }}>
            {copy.urgentSub}
          </p>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', alignItems: 'center' }}>
            <RoundSpeakerButton
              inverted={true}
              ariaLabel={copy.replayLabel}
              onClick={() => replaySynth.speak(copy.urgentHuge, language)}
            />
            <Button variant="secondary" size="xl" onClick={onBackToNurse}>
              Nurse Station (Hold / Tap)
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Full-height centered Patient Stage (max 480px on desktop, no header/nav, no nested cards)
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '1rem 1rem 1.5rem 1rem',
        boxSizing: 'border-box',
        fontFamily: TYPE_SCALE.patientFontFamily
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '480px',
          minHeight: 'calc(100vh - 2.5rem)',
          backgroundColor: COLORS.bgCard,
          borderRadius: '26px',
          border: `1px solid ${COLORS.borderCard}`,
          boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.95), 0 8px 0 #D5CBB8, 0 18px 36px rgba(28, 25, 23, 0.1)',
          padding: '1.25rem',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between'
        }}
      >
        {/* Minimal Top Row: Token chip + Sample chip (if sample) + 2s press-and-hold Lock */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', gap: '0.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span
                style={{
                  backgroundColor: COLORS.bgInset,
                  color: COLORS.primary,
                  border: `1px solid ${COLORS.borderCard}`,
                  padding: '0.45rem 0.9rem',
                  borderRadius: '9999px',
                  fontSize: '0.95rem',
                  fontWeight: '700'
                }}
              >
                #{assignedToken}
              </span>
              {isSample && (
                <span
                  aria-label="Sample data mode"
                  style={{
                    backgroundColor: COLORS.warning,
                    color: '#FFFFFF',
                    padding: '0.35rem 0.75rem',
                    borderRadius: '9999px',
                    fontSize: '0.8rem',
                    fontWeight: '800'
                  }}
                >
                  SAMPLE DATA
                </span>
              )}
            </div>

            <button
              type="button"
              aria-label="Hold 2 seconds for nurse controls"
              aria-expanded={nurseUnlocked}
              className="av-lock-btn"
              onPointerDown={handleLockPointerDown}
              onPointerUp={handleLockPointerCancel}
              onPointerLeave={handleLockPointerCancel}
              onPointerCancel={handleLockPointerCancel}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setNurseUnlocked(prev => !prev);
                }
              }}
              style={{
                width: '56px',
                height: '56px',
                borderRadius: '14px',
                border: `1px solid ${nurseUnlocked ? COLORS.marigold : COLORS.borderCard}`,
                backgroundColor: nurseUnlocked ? COLORS.marigoldBg : COLORS.bgInset,
                color: nurseUnlocked ? COLORS.marigoldText : COLORS.textSecondary,
                display: 'inline-flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                fontSize: '0.65rem',
                fontWeight: '700'
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                {nurseUnlocked
                  ? <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  : <><rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></>}
              </svg>
              <span>{holdingLock ? '...' : nurseUnlocked ? 'OPEN' : '2s'}</span>
            </button>
          </div>

          {/* Unlocked Nurse Controls Drawer (hidden from patient until 2s hold or error fallback) */}
          {nurseUnlocked && (
            <div style={{ marginBottom: '1rem', padding: '0.85rem', backgroundColor: COLORS.bgInset, borderRadius: '14px', border: `1px solid ${COLORS.borderCard}`, display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              <strong style={{ fontSize: '0.9rem', color: COLORS.textPrimary }}>Nurse Controls (Unlocked)</strong>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <Button variant="secondary" size="lg" onClick={onBackToNurse}>
                  Back to Nurse Dashboard
                </Button>
                {status === 'done' && (
                  <Button variant="primary" size="lg" onClick={handleFinalSave}>
                    View on Doctor Screen
                  </Button>
                )}
              </div>
            </div>
          )}

          {/* 1. Patient Consent View (pure patient language) */}
          {!consentGiven && (
            <div style={{ paddingTop: '0.5rem' }}>
              {isSample && (
                <StatusBanner status="offline" message={copy.consentSampleNotice} />
              )}
              {!isSample && isOffline && (
                <StatusBanner status="offline" isOffline={true} message={copy.consentOfflineNotice} />
              )}

              <h1 style={{ fontSize: '1.75rem', fontWeight: '700', color: COLORS.textPrimary, margin: '0 0 1rem 0', lineHeight: 1.35 }}>
                {copy.consentTitle}
              </h1>
              <p style={{ fontSize: '1.2rem', color: COLORS.textPrimary, lineHeight: 1.6, margin: '0 0 1rem 0', fontWeight: '600' }}>
                {copy.consentIntake}
              </p>
              <p style={{ fontSize: '1.05rem', color: COLORS.textSecondary, lineHeight: 1.55, margin: '0 0 1.75rem 0', fontWeight: '500' }}>
                {copy.consentGoogle}
              </p>

              <KeyButton
                tone="yes"
                fullWidth={true}
                subLabel={copy.consentSub}
                onClick={handleConsentAccept}
              >
                {copy.consentAgree}
              </KeyButton>
            </div>
          )}

          {/* 2. Confirmation Screen: 3 Icon Rows + Replay Speaker + YES/NO Keys */}
          {consentGiven && status === 'confirming' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
                <h1 style={{ fontSize: '1.5rem', fontWeight: '700', color: COLORS.textPrimary, margin: 0, lineHeight: 1.3 }}>
                  {copy.confirmTitle}
                </h1>
                <RoundSpeakerButton
                  ariaLabel={copy.replayReadbackLabel}
                  onClick={() => replaySynth.speak(readback?.spokenText, language)}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1rem' }}>
                {confirmRows.map((row, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.9rem',
                      padding: '0.9rem 1rem',
                      backgroundColor: COLORS.bgInset,
                      borderRadius: '16px',
                      border: `1px solid ${COLORS.borderCard}`
                    }}
                  >
                    <span aria-hidden="true" style={{ fontSize: '1.75rem', flexShrink: 0 }}>{row.icon}</span>
                    <div>
                      <span style={{ display: 'block', fontSize: '0.85rem', color: COLORS.textSecondary, fontWeight: '600' }}>
                        {row.label}
                      </span>
                      <strong style={{ fontSize: '1.25rem', color: COLORS.textPrimary, fontWeight: '700' }}>
                        {row.value}
                      </strong>
                    </div>
                  </div>
                ))}
              </div>

              <p style={{ fontSize: '1.15rem', color: COLORS.textPrimary, lineHeight: 1.55, margin: '0 0 1.25rem 0', fontWeight: '600' }}>
                {readback?.spokenText}
              </p>

              <div className="av-confirm-keys">
                <KeyButton tone="yes" fullWidth={true} subLabel={copy.yesSub} onClick={() => handleConfirmYesNo(true)}>
                  {copy.yesKey}
                </KeyButton>
                <KeyButton tone="no" fullWidth={true} subLabel={copy.noSub} onClick={() => handleConfirmYesNo(false)}>
                  {copy.noKey}
                </KeyButton>
              </div>
            </div>
          )}

          {/* 3. Thank-You Screen (pure patient language) */}
          {consentGiven && status === 'done' && (
            <div style={{ textAlign: 'center', padding: '1rem 0' }}>
              <h1 style={{ fontSize: '2rem', fontWeight: '700', color: COLORS.primary, margin: '0 0 1rem 0' }}>
                {copy.thankTitle}
              </h1>
              <div
                style={{
                  backgroundColor: COLORS.bgInset,
                  borderRadius: '18px',
                  padding: '1.5rem',
                  marginBottom: '1.25rem',
                  border: `2px solid ${COLORS.primary}`
                }}
              >
                <div style={{ fontSize: '1rem', fontWeight: '600', color: COLORS.textSecondary }}>
                  {copy.thankTokenLabel}
                </div>
                <div style={{ fontSize: '3rem', fontWeight: '800', color: COLORS.primary, marginTop: '0.25rem' }}>
                  #{assignedToken}
                </div>
              </div>
              <p style={{ fontSize: '1.25rem', fontWeight: '600', color: COLORS.textPrimary, lineHeight: 1.5, margin: '0 0 1.5rem 0' }}>
                {copy.thankGoDoctor}
              </p>
              {isSample && (
                <Button variant="primary" size="xl" fullWidth={true} onClick={handleFinalSave}>
                  View on Doctor Screen
                </Button>
              )}
            </div>
          )}

          {/* 4. Active Listening / Follow-up Screen */}
          {consentGiven && status !== 'confirming' && status !== 'done' && (
            <div>
              {errorMessage && (
                <StatusBanner status={status} message={errorMessage} isOffline={isOffline && !isSample} />
              )}

              {status === 'unsupported' && (
                <div style={{ marginBottom: '1rem' }}>
                  <Button variant="warning" size="lg" fullWidth={true} onClick={() => start('hindiFever')}>
                    Try a sample patient
                  </Button>
                </div>
              )}

              {/* Large Question + Round Replay Speaker Button */}
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.85rem', marginBottom: '1rem' }}>
                <div style={{ flex: 1 }}>
                  {(!hasVoice || textFallback) && (
                    <span style={{ display: 'block', fontSize: '0.85rem', fontWeight: '700', color: COLORS.marigoldText, marginBottom: '0.25rem' }}>
                      {copy.textOnlyHint}
                    </span>
                  )}
                  <h2 style={{ fontSize: 'clamp(1.45rem, 4.5vw, 1.85rem)', color: COLORS.textPrimary, lineHeight: 1.45, margin: 0, fontWeight: '600' }}>
                    {textFallback || currentQuestion?.text}
                  </h2>
                </div>
                <RoundSpeakerButton
                  ariaLabel={copy.replayLabel}
                  onClick={() => replaySynth.speak(textFallback || currentQuestion?.text, language)}
                />
              </div>

              {/* Centre: 3D Mic Orb + State Label in patient's language */}
              <MicOrb3D
                status={status}
                language={language}
                onClick={handleMicToggle}
              />

              {/* Live Transcript below orb */}
              <div
                aria-label="Live patient transcript"
                style={{
                  backgroundColor: COLORS.bgInset,
                  padding: '0.9rem 1rem',
                  borderRadius: '14px',
                  minHeight: '68px',
                  marginTop: '0.5rem',
                  border: `1px solid ${COLORS.borderCard}`
                }}
              >
                <span style={{ fontSize: '1.15rem', color: interimTranscript ? COLORS.primary : COLORS.textPrimary, fontWeight: '600', display: 'block' }}>
                  {interimTranscript || (status === 'listening' ? copy.listeningWait : (lastHeard ? `${copy.heardPrefix} ${lastHeard}` : '...'))}
                </span>
              </div>

              {/* Nurse-Assisted Typing Fallback (opens automatically on REAL mode error or when Nurse unlocks drawer) */}
              {!isSample && (nurseAssistMode || status === 'error' || nurseUnlocked) && (
                <div style={{ marginTop: '1rem', padding: '0.9rem', backgroundColor: COLORS.warningBg, borderRadius: '14px', border: `2px solid ${COLORS.warning}` }}>
                  <label htmlFor="nurse-assist-input" style={{ display: 'block', marginBottom: '0.45rem', fontWeight: '700', fontSize: '0.9rem', color: COLORS.warningLip }}>
                    Nurse Typing Fallback:
                  </label>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <input
                      id="nurse-assist-input"
                      type="text"
                      value={typedInput}
                      onChange={(e) => setTypedInput(e.target.value)}
                      placeholder="Type or correct response..."
                      style={{ flex: 1, minWidth: '180px', minHeight: '56px', padding: '0.75rem', borderRadius: '10px', border: `1px solid ${COLORS.warning}`, fontSize: '1rem' }}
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
            </div>
          )}
        </div>

        {/* Bottom: Tactile Progress Dots (NO numbers) */}
        {consentGiven && status !== 'confirming' && status !== 'done' && (
          <div
            role="progressbar"
            aria-label="Intake progress"
            aria-valuenow={activeQuestionIdx + 1}
            aria-valuemin={1}
            aria-valuemax={QUESTION_IDS.length}
            style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.55rem', paddingTop: '1rem' }}
          >
            {QUESTION_IDS.map((qId, idx) => {
              const filled = idx <= activeQuestionIdx;
              return (
                <span
                  key={qId}
                  style={{
                    width: idx === activeQuestionIdx ? '22px' : '11px',
                    height: '11px',
                    borderRadius: '9999px',
                    backgroundColor: filled ? COLORS.primary : COLORS.borderCard,
                    transition: 'width 180ms ease, background-color 180ms ease'
                  }}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* Optional Debug Panel (?debug=1) */}
      {showDebug && (
        <section
          aria-label="Voice Debug Panel"
          style={{
            width: '100%',
            maxWidth: '480px',
            marginTop: '1rem',
            padding: '1rem',
            backgroundColor: COLORS.bgCard,
            borderRadius: '14px',
            border: `2px dashed ${COLORS.borderCard}`,
            fontSize: '0.85rem',
            color: COLORS.textPrimary
          }}
        >
          <strong style={{ display: 'block', marginBottom: '0.4rem' }}>Voice Debug Panel (?debug=1)</strong>
          <ul style={{ margin: 0, paddingLeft: '1.25rem', lineHeight: 1.6 }}>
            <li><strong>Engine:</strong> {debugInfo.engine}</li>
            <li><strong>Lang:</strong> {debugInfo.lang}</li>
            <li><strong>SpeechRecognition:</strong> {String(debugInfo.speechSupported)}</li>
            <li><strong>navigator.onLine:</strong> {String(debugInfo.online)}</li>
            <li><strong>Last error:</strong> {debugInfo.lastError}</li>
            <li><strong>Last transcript:</strong> {debugInfo.lastTranscript || '(none)'} (conf: {debugInfo.lastConfidence ?? 'n/a'})</li>
            <li><strong>TTS speaking:</strong> {String(debugInfo.isSpeaking)}</li>
            <li><strong>TTS voices ({debugInfo.lang}):</strong> {debugInfo.voicesForLangCount} ({debugInfo.selectedVoiceName})</li>
            <li><strong>Browser:</strong> {debugInfo.browser}</li>
          </ul>
        </section>
      )}
    </div>
  );
}
