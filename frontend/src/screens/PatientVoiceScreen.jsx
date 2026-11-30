import React, { useState, useEffect, useRef } from 'react';
import { KeyButton, Button, StatusBanner, MicOrb3D, COLORS, RADIUS, TYPE_SCALE } from '../ui';
import { useVoiceSession } from '../voice/useVoiceSession';
import { useSpeechSynthesis } from '../voice/useSpeechSynthesis';
import {
  getAuthSession,
  demoLogin,
  createSession,
  recordConsent,
  submitVoiceTurn,
  buildServerSummary,
  confirmServerSummary
} from './apiClient';
import { extractCanonicalSlots } from '../../../voice-core/src/voiceCore.mjs';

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
    consentTitle: 'बोलकर बताएं',
    consentIntake: 'यह केवल आपके लक्षण दर्ज करने की सहायता है। यह डॉक्टर की सलाह या इलाज नहीं है।',
    consentGoogle: 'क्रोम में बोलने पर आपकी आवाज शब्दों में बदलने के लिए गूगल को भेजी जाती है।',
    consentAgree: '✓ सहमत हूँ',
    consentSub: 'बोलना शुरू करें',
    consentSampleNotice: 'नमूना जांच — यह केवल उदाहरण जानकारी है',
    consentOfflineNotice: 'इंटरनेट बंद है — नर्स टाइप करके मदद करेंगी',
    offlineShort: 'इंटरनेट बंद है — नर्स मदद करेंगी',
    patientErrorFallback: 'कृपया दोबारा बोलें या नर्स की मदद लें',
    replayLabel: 'सवाल दोबारा सुनें',
    replayReadbackLabel: 'पूरी जानकारी दोबारा सुनें',
    heardPrefix: 'सुना:',
    listeningWait: 'सुन रहे हैं...',
    transcriptPlaceholder: 'यहाँ आपकी बात दिखेगी',
    confirmTitle: 'अपनी जानकारी जांचें',
    rowDurationLabel: 'कितने समय से',
    rowSeverityLabel: 'कितनी तकलीफ',
    rowLocationLabel: 'किस जगह पर',
    rowMedicineLabel: 'ली गई दवा',
    notTold: 'बताना बाकी',
    yesWord: 'हाँ',
    noWord: 'नहीं',
    yesSub: 'सही है',
    noSub: 'बदलना है',
    urgentHuge: 'अभी तुरंत नर्स को बताएं',
    urgentSub: 'यह जरूरी लक्षण हो सकता है। कृपया यहीं रुकें और नर्स को दिखाएं।',
    thankTitle: 'धन्यवाद',
    thankTokenLabel: 'आपका टोकन नंबर',
    thankGoDoctor: 'आपकी जानकारी दर्ज हो गई है। कृपया डॉक्टर के पास जाएं।',
    offlineTokenSuffix: ' (ऑफ़लाइन)'
  },
  ta: {
    consentTitle: 'பேசிச் சொல்லுங்கள்',
    consentIntake: 'இது அறிகுறிகளைப் பதிவு செய்யும் உதவி மட்டுமே. இது மருத்துவ ஆலோசனையோ சிகிச்சையோ அல்ல.',
    consentGoogle: 'குரோமில் பேசும்போது உங்கள் குரல் எழுத்தாக மாற்ற கூகிளுக்கு அனுப்பப்படும்.',
    consentAgree: '✓ சம்மதம்',
    consentSub: 'பேசத் தொடங்குங்கள்',
    consentSampleNotice: 'மாதிரிப் பதிவு — இது உதாரணத் தகவல் மட்டுமே',
    consentOfflineNotice: 'இணையம் இல்லை — செவிலியர் தட்டச்சு செய்து உதவுவார்',
    offlineShort: 'இணையம் இல்லை — செவிலியர் உதவுவார்',
    patientErrorFallback: 'தயவுசெய்து மீண்டும் பேசவும் அல்லது செவிலியரை அணுகவும்',
    replayLabel: 'கேள்வியை மீண்டும் கேளுங்கள்',
    replayReadbackLabel: 'விவரங்களை மீண்டும் கேளுங்கள்',
    heardPrefix: 'கேட்டது:',
    listeningWait: 'கேட்கிறது...',
    transcriptPlaceholder: 'நீங்கள் பேசுவது இங்கே தெரியும்',
    confirmTitle: 'உங்கள் விவரங்களை சரிபார்க்கவும்',
    rowDurationLabel: 'எத்தனை நாட்களாக',
    rowSeverityLabel: 'எவ்வளவு சிரமம்',
    rowLocationLabel: 'எந்த இடத்தில்',
    rowMedicineLabel: 'எடுத்த மருந்து',
    notTold: 'குறிப்பிடவில்லை',
    yesWord: 'ஆம்',
    noWord: 'இல்லை',
    yesSub: 'சரி',
    noSub: 'மாற்ற வேண்டும்',
    urgentHuge: 'உடனடியாக செவிலியரிடம் சொல்லுங்கள்',
    urgentSub: 'இது அவசர அறிகுறியாக இருக்கலாம். தயவுசெய்து உடனே செவிலியரை அணுகவும்.',
    thankTitle: 'நன்றி',
    thankTokenLabel: 'உங்கள் டோக்கன் எண்',
    thankGoDoctor: 'உங்கள் விவரங்கள் பதிவு செய்யப்பட்டுள்ளன. மருத்துவரைச் சந்திக்கவும்.',
    offlineTokenSuffix: ' (ஆஃப்லைன்)'
  }
};

function splitBilingualError(message, copy, isOffline) {
  if (!message) {
    return {
      patientText: isOffline ? copy.offlineShort : '',
      nurseText: isOffline ? 'Offline — live SpeechRecognition unavailable, please type below.' : ''
    };
  }
  const match = String(message).match(/^(.*?)\s*\((?:Nurse:?\s*)?([^)]+)\)\s*$/i);
  if (match) {
    const rawPatient = match[1].trim();
    const nurseText = match[2].trim();
    const singleLinePatient = rawPatient.split('।')[0].split('.')[0].trim();
    return {
      patientText: isOffline ? copy.offlineShort : (singleLinePatient || copy.patientErrorFallback),
      nurseText
    };
  }
  const hasLatinOnly = /^[A-Za-z0-9\s.,:;!?\-—()/'"]+$/.test(message.trim());
  if (hasLatinOnly) {
    return {
      patientText: isOffline ? copy.offlineShort : copy.patientErrorFallback,
      nurseText: message.trim()
    };
  }
  return {
    patientText: isOffline ? copy.offlineShort : message.trim(),
    nurseText: isOffline ? 'Offline — live SpeechRecognition unavailable, please type below.' : ''
  };
}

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

function RowIcon({ kind }) {
  const props = { width: 28, height: 28, viewBox: '0 0 24 24', fill: 'none', stroke: COLORS.ink, strokeWidth: 2.4, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
  if (kind === 'duration') {
    return (
      <svg {...props}>
        <circle cx="12" cy="12" r="9" />
        <polyline points="12 7 12 12 15 14" />
      </svg>
    );
  }
  if (kind === 'severity') {
    return (
      <svg {...props}>
        <path d="M12 20V10" />
        <path d="M18 20V4" />
        <path d="M6 20v-4" />
      </svg>
    );
  }
  if (kind === 'location') {
    return (
      <svg {...props}>
        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0Z" />
        <circle cx="12" cy="10" r="3" />
      </svg>
    );
  }
  return (
    <svg {...props}>
      <rect x="4" y="9" width="16" height="6" rx="3" />
      <line x1="12" y1="9" x2="12" y2="15" />
    </svg>
  );
}

function KeyIcon({ kind }) {
  const props = { width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 3, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
  if (kind === 'yes') {
    return (
      <svg {...props}>
        <polyline points="20 6 9 17 4 12" />
      </svg>
    );
  }
  return (
    <svg {...props}>
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function ReplaySpeakerKey({ onClick, ariaLabel }) {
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
        borderRadius: RADIUS,
        backgroundColor: COLORS.primary,
        color: COLORS.ink,
        border: `3px solid ${COLORS.ink}`,
        boxShadow: '4px 4px 0 #13221C',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        flexShrink: 0
      }}
    >
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
        <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
        <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
      </svg>
    </button>
  );
}

export function createTurnSyncManager({
  isSample = false,
  getAuthToken = () => getAuthSession().token,
  isOnline = () => (typeof navigator === 'undefined' ? true : navigator.onLine),
  isOffline = () => false,
  getSessionId: externalGetSessionId,
  setSessionId: externalSetSessionId,
  pendingQueue = [],
  demoLogin: loginFn = demoLogin,
  createSession: createSessionFn = createSession,
  recordConsent: recordConsentFn = recordConsent,
  submitVoiceTurn: submitVoiceTurnFn = submitVoiceTurn,
  onTokenAssigned,
  onFallbackToken,
  onSetupFailed,
  onConsentError
} = {}) {
  let internalSessionId = null;
  let serverToken = null;
  let consentedSessionId = null;
  const getSessionId = externalGetSessionId || (() => internalSessionId);
  const setSessionId = externalSetSessionId || ((id) => { internalSessionId = id; });
  let flushPromise = null;

  const flush = async () => {
    if (isSample) return { drained: true, pendingCount: 0 };
    if (flushPromise) return flushPromise;
    const drain = (async () => {
      // Defer first queue check so outer flushPromise assignment completes before finally runs
      await Promise.resolve();
      try {
        while (pendingQueue.length > 0) {
          const sid = getSessionId();
          if (!isOnline() || isOffline() || !getAuthToken() || !sid || consentedSessionId !== sid) break;
          const next = pendingQueue[0];
          try {
            await submitVoiceTurnFn(sid, next.originalTranscript, next.confidence, next.questionId);
            pendingQueue.shift();
          } catch {
            // Keep failed turn at the head of the queue for retry; preserve order
            break;
          }
        }
        return { drained: pendingQueue.length === 0, pendingCount: pendingQueue.length };
      } finally {
        if (flushPromise === drain) {
          flushPromise = null;
        }
      }
    })();
    flushPromise = drain;
    return drain;
  };

  const handleTurn = async (turnInput) => {
    if (isSample || !turnInput) return;
    const turnId = turnInput.turnId ?? turnInput.seq;
    const turn = {
      turnId,
      questionId: turnInput.questionId || 'chiefComplaint',
      originalTranscript: turnInput.originalTranscript ?? turnInput.text ?? '',
      confidence: turnInput.confidence ?? 0.92
    };
    if (!turn.originalTranscript) return;

    // Always push to pendingTurnsRef first (preserving order, avoiding duplicates by turn id)
    if (!pendingQueue.some((t) => t.turnId === turnId)) {
      pendingQueue.push(turn);
    }

    const sid = getSessionId();
    if (isOnline() && !isOffline() && getAuthToken() && sid && consentedSessionId === sid) {
      await flush();
    }
  };

  const startSetup = async (language) => {
    onSetupFailed?.(false);
    onConsentError?.(null);
    if (!isOnline()) {
      onSetupFailed?.(true);
      if (!serverToken) onFallbackToken?.();
      return;
    }
    try {
      let token = getAuthToken();
      if (!token) {
        const auth = await loginFn();
        token = auth?.token;
      }
      if (!token) {
        onSetupFailed?.(true);
        if (!serverToken) onFallbackToken?.();
        return;
      }
      if (!getSessionId()) {
        const created = await createSessionFn(language, Boolean(isSample));
        serverToken = created.tokenNumber;
        setSessionId(created.sessionId);
        onTokenAssigned?.(created.tokenNumber);
      }
    } catch {
      onSetupFailed?.(true);
      if (!serverToken) onFallbackToken?.();
      return;
    }

    const sid = getSessionId();
    try {
      await recordConsentFn(sid, true);
      consentedSessionId = sid;
      onConsentError?.(null);
      if (!isSample) {
        await flush();
      }
    } catch (err) {
      onConsentError?.(err?.message || 'Consent sync failed');
    }
  };

  const retryConsent = async () => {
    const sid = getSessionId();
    if (!sid) return;
    try {
      await recordConsentFn(sid, true);
      consentedSessionId = sid;
      onConsentError?.(null);
      if (!isSample) {
        await flush();
      }
    } catch (err) {
      onConsentError?.(err?.message || 'Consent sync failed');
    }
  };

  return {
    handleTurn,
    flush,
    startSetup,
    retryConsent,
    getPendingCount: () => pendingQueue.length
  };
}

export function PatientVoiceScreen({
  language = 'hi',
  isSample = false,
  sampleKey = 'hindiFever',
  sessionMeta = null,
  liteMode = false,
  onToggleLiteMode,
  onComplete,
  onUrgentAlert,
  onBackToNurse
}) {
  const copy = PATIENT_COPY[language === 'ta' ? 'ta' : 'hi'];
  const [consentGiven, setConsentGiven] = useState(false);
  const [typedInput, setTypedInput] = useState('');
  const [nurseUnlocked, setNurseUnlocked] = useState(false);
  const [setupFailed, setSetupFailed] = useState(false);
  const [consentError, setConsentError] = useState(null);
  const [isOfflineToken, setIsOfflineToken] = useState(false);
  const [holdingLock, setHoldingLock] = useState(false);
  const [assignedToken, setAssignedToken] = useState(sessionMeta?.tokenNumber || null);
  const serverTokenRef = useRef(sessionMeta?.tokenNumber || null);
  const sessionIdRef = useRef(sessionMeta?.sessionId || null);
  const pendingTurnsRef = useRef([]);
  const recordedTurnsRef = useRef([]);
  const lastSentSeqRef = useRef(null);
  const holdTimerRef = useRef(null);
  const isOfflineRef = useRef(false);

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

  isOfflineRef.current = isOffline;

  const turnSyncRef = useRef(null);
  if (!turnSyncRef.current) {
    turnSyncRef.current = createTurnSyncManager({
      isSample: Boolean(isSample),
      isOffline: () => isOfflineRef.current,
      getSessionId: () => sessionIdRef.current,
      setSessionId: (id) => { sessionIdRef.current = id; },
      pendingQueue: pendingTurnsRef.current,
      onTokenAssigned: (tok) => {
        serverTokenRef.current = tok;
        setIsOfflineToken(false);
        setAssignedToken(tok);
      },
      onFallbackToken: () => {
        if (serverTokenRef.current) return;
        setIsOfflineToken(true);
        setAssignedToken((prev) => prev || `${isSample ? 'S' : 'A'}-${Math.floor(200 + (Date.now() % 799))}`);
      },
      onSetupFailed: (failed) => setSetupFailed(failed),
      onConsentError: (err) => setConsentError(err)
    });
  }

  useEffect(() => {
    if (typeof window === 'undefined' || !consentGiven || isSample) return;
    const handleOnline = () => {
      if (!sessionIdRef.current) {
        turnSyncRef.current.startSetup(language);
      } else {
        turnSyncRef.current.flush();
      }
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [consentGiven, isSample, language]);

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
    if (!lastFinalTurn?.text) {
      return;
    }
    if (lastFinalTurn.seq === lastSentSeqRef.current) {
      return;
    }
    lastSentSeqRef.current = lastFinalTurn.seq;
    const qId = lastFinalTurn.questionId || currentQuestion?.id || 'chiefComplaint';
    const turnRecord = {
      turnId: lastFinalTurn.seq,
      turnIndex: recordedTurnsRef.current.length + 1,
      questionId: qId,
      originalTranscript: lastFinalTurn.text,
      canonicalSlots: extractCanonicalSlots(lastFinalTurn.text, language),
      confidence: lastFinalTurn.confidence ?? 0.92
    };
    recordedTurnsRef.current = [...recordedTurnsRef.current, turnRecord];

    if (isSample) {
      return;
    }
    turnSyncRef.current.handleTurn(turnRecord);
  }, [lastFinalTurn, isOffline, isSample, currentQuestion?.id, language]);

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
    turnSyncRef.current.startSetup(language);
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
        const drainRes = await turnSyncRef.current.flush();
        if (!drainRes?.drained) {
          setConsentError('Some responses are still pending sync. Retry before confirming.');
          return;
        }
        await buildServerSummary(sessionIdRef.current);
        await confirmServerSummary(sessionIdRef.current, true);
      } catch {}
    }
  };

  const handleFinalSave = () => {
    const resolvedToken = assignedToken || `${isSample ? 'S' : 'A'}-${Math.floor(200 + (Date.now() % 799))}`;
    const finalSummary = summary || {
      tokenNumber: resolvedToken,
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
      tokenNumber: resolvedToken,
      turns: recordedTurnsRef.current,
      timestamp: new Date().toLocaleTimeString()
    });
  };

  const activeQuestionIdx = Math.max(0, QUESTION_IDS.indexOf(currentQuestion?.id));
  const locText = localizeLocationValue(summary?.bodyLocation, language);
  const { patientText: patientErrorLine, nurseText: nurseErrorLine } = splitBilingualError(
    errorMessage,
    copy,
    isOffline && !isSample
  );
  const showTypingControls = consentGiven && !isSample && status !== 'confirming' && status !== 'done'
    && (nurseAssistMode || status === 'error' || nurseUnlocked || setupFailed);
  const showNurseStrip = nurseUnlocked
    || showTypingControls
    || Boolean(consentError)
    || (setupFailed && !sessionIdRef.current)
    || (isSample && status === 'done')
    || (!isSample && consentGiven && status !== 'confirming' && status !== 'done')
    || (!consentGiven && !isSample && isOffline)
    || status === 'unsupported';

  const confirmRows = [
    {
      kind: 'duration',
      label: copy.rowDurationLabel,
      value: localizeDurationValue(summary?.duration, language)
    },
    {
      kind: 'severity',
      label: copy.rowSeverityLabel,
      value: localizeSeverityValue(summary?.severity, language)
    },
    locText
      ? { kind: 'location', label: copy.rowLocationLabel, value: locText }
      : { kind: 'medicine', label: copy.rowMedicineLabel, value: localizeMedicineValue(summary?.medicinesTaken, language) }
  ];

  // Full-screen Terracotta Urgent Takeover (no circle icon, pure terracotta surface + crisp white ink)
  if (consentGiven && (urgent || status === 'urgent')) {
    return (
      <div
        role="alert"
        aria-live="assertive"
        style={{
          minHeight: '100vh',
          backgroundColor: COLORS.danger,
          color: '#FFFFFF',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          padding: '2rem 1.25rem',
          fontFamily: TYPE_SCALE.patientFontFamily
        }}
      >
        <div style={{ maxWidth: '480px', width: '100%', textAlign: 'center' }}>
          <div className="av-urgent-pulse" style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.25rem' }}>
            <svg width="72" height="72" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
          </div>

          <div
            style={{
              display: 'inline-block',
              backgroundColor: COLORS.ink,
              color: '#FFFFFF',
              border: '3px solid #FFFFFF',
              borderRadius: RADIUS,
              padding: '0.35rem 0.9rem',
              fontWeight: '800',
              fontSize: '0.95rem',
              marginBottom: '1rem'
            }}
          >
            #{assignedToken}{isOfflineToken ? copy.offlineTokenSuffix : ''}
          </div>

          <h1 style={{ fontSize: 'clamp(2.1rem, 7vw, 2.9rem)', fontWeight: '800', lineHeight: 1.2, margin: '0 0 1rem 0' }}>
            {copy.urgentHuge}
          </h1>
          <p style={{ fontSize: '1.25rem', fontWeight: '600', lineHeight: 1.5, margin: '0 0 2rem 0' }}>
            {copy.urgentSub}
          </p>

          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '2rem' }}>
            <ReplaySpeakerKey
              ariaLabel={copy.replayLabel}
              onClick={() => replaySynth.speak(copy.urgentHuge, language)}
            />
          </div>

          <aside
            aria-label="Nurse strip"
            className="av-nurse-strip"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem',
              flexWrap: 'wrap',
              borderColor: '#FFFFFF',
              boxShadow: '4px 4px 0 #000000'
            }}
          >
            <span
              style={{
                backgroundColor: COLORS.primary,
                color: COLORS.ink,
                padding: '0.25rem 0.6rem',
                borderRadius: '6px',
                fontSize: '0.78rem',
                fontWeight: '800',
                letterSpacing: '0.06em'
              }}
            >
              NURSE
            </span>
            <Button variant="secondary" size="lg" onClick={onBackToNurse}>
              Nurse Station
            </Button>
          </aside>
        </div>
      </div>
    );
  }

  // Full-height sticker-and-keycap Patient Stage (max 480px on desktop, no header/nav)
  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: COLORS.bgTable,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '1rem 1rem 1.75rem 1rem',
        fontFamily: TYPE_SCALE.patientFontFamily
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '480px',
          minHeight: 'calc(100vh - 2.75rem)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: '1rem'
        }}
      >
        {/* Top Row: Square Token Slip tag + Sample tag + 2s Lock Key */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <span
              style={{
                backgroundColor: COLORS.bgCard,
                color: COLORS.ink,
                border: `3px solid ${COLORS.ink}`,
                boxShadow: '4px 4px 0 #13221C',
                padding: '0.4rem 0.85rem',
                borderRadius: RADIUS,
                fontSize: '0.95rem',
                fontWeight: '800'
              }}
            >
              #{assignedToken}{isOfflineToken ? copy.offlineTokenSuffix : ''}
            </span>
            {isSample && (
              <span
                aria-label="Sample data mode"
                style={{
                  backgroundColor: COLORS.primary,
                  color: COLORS.ink,
                  border: `3px solid ${COLORS.ink}`,
                  boxShadow: '4px 4px 0 #13221C',
                  padding: '0.35rem 0.7rem',
                  borderRadius: RADIUS,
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
              borderRadius: RADIUS,
              border: `3px solid ${COLORS.ink}`,
              boxShadow: '4px 4px 0 #13221C',
              backgroundColor: nurseUnlocked ? COLORS.primary : COLORS.bgCard,
              color: COLORS.ink,
              display: 'inline-flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              fontSize: '0.68rem',
              fontWeight: '800'
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {nurseUnlocked
                ? <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                : <><rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></>}
            </svg>
            <span>{holdingLock ? '...' : nurseUnlocked ? '✓' : '2s'}</span>
          </button>
        </div>

        {/* Main Patient Stage (patient language ONLY; Consent vertically centered on tall screens) */}
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: !consentGiven ? 'center' : 'flex-start',
            width: '100%'
          }}
        >
          {/* 1. Patient Consent View (pure native script on clean white slip) */}
          {!consentGiven && (
            <div
              style={{
                backgroundColor: COLORS.bgCard,
                border: `3px solid ${COLORS.ink}`,
                borderRadius: RADIUS,
                boxShadow: '6px 6px 0 #13221C',
                padding: '1.35rem'
              }}
            >
              {isSample && (
                <StatusBanner status="offline" message={copy.consentSampleNotice} />
              )}
              {!isSample && isOffline && (
                <StatusBanner status="offline" message={copy.consentOfflineNotice} />
              )}

              <h1 style={{ fontSize: '2.1rem', fontWeight: '800', color: COLORS.ink, margin: '0 0 1rem 0', lineHeight: 1.2 }}>
                {copy.consentTitle}
              </h1>
              <p style={{ fontSize: '1.22rem', color: COLORS.ink, lineHeight: 1.6, margin: '0 0 1rem 0', fontWeight: '600' }}>
                {copy.consentIntake}
              </p>
              <p style={{ fontSize: '1.05rem', color: COLORS.textSecondary, lineHeight: 1.55, margin: '0 0 1.5rem 0', fontWeight: '500' }}>
                {copy.consentGoogle}
              </p>

              <KeyButton
                tone="primary"
                fullWidth={true}
                subLabel={copy.consentSub}
                onClick={handleConsentAccept}
              >
                {copy.consentAgree}
              </KeyButton>
            </div>
          )}

          {/* 2. Confirmation View: 3 Large Icon Rows + Replay Speaker + YES/NO Keycaps */}
          {consentGiven && status === 'confirming' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
                <h1 style={{ fontSize: '1.75rem', fontWeight: '800', color: COLORS.ink, margin: 0, lineHeight: 1.2 }}>
                  {copy.confirmTitle}
                </h1>
                <ReplaySpeakerKey
                  ariaLabel={copy.replayReadbackLabel}
                  onClick={() => replaySynth.speak(readback?.spokenText, language)}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {confirmRows.map((row, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.9rem',
                      padding: '0.9rem 1rem',
                      backgroundColor: COLORS.bgCard,
                      borderRadius: RADIUS,
                      border: `3px solid ${COLORS.ink}`,
                      boxShadow: '4px 4px 0 #13221C'
                    }}
                  >
                    <RowIcon kind={row.kind} />
                    <div>
                      <span style={{ display: 'block', fontSize: '0.88rem', color: COLORS.textSecondary, fontWeight: '600' }}>
                        {row.label}
                      </span>
                      <strong style={{ fontSize: '1.35rem', color: COLORS.ink, fontWeight: '800' }}>
                        {row.value}
                      </strong>
                    </div>
                  </div>
                ))}
              </div>

              <div
                style={{
                  backgroundColor: COLORS.bgCard,
                  border: `3px solid ${COLORS.ink}`,
                  borderRadius: RADIUS,
                  padding: '0.9rem 1rem'
                }}
              >
                <p style={{ fontSize: '1.15rem', color: COLORS.ink, lineHeight: 1.55, margin: 0, fontWeight: '600' }}>
                  {readback?.spokenText}
                </p>
              </div>

              <div className="av-confirm-keys">
                <KeyButton tone="yes" fullWidth={true} subLabel={copy.yesSub} onClick={() => handleConfirmYesNo(true)}>
                  <KeyIcon kind="yes" />
                  <span>{copy.yesWord}</span>
                </KeyButton>
                <KeyButton tone="no" fullWidth={true} subLabel={copy.noSub} onClick={() => handleConfirmYesNo(false)}>
                  <KeyIcon kind="no" />
                  <span>{copy.noWord}</span>
                </KeyButton>
              </div>
            </div>
          )}

          {/* 3. Thank-You View (pure patient language) */}
          {consentGiven && status === 'done' && (
            <div
              style={{
                backgroundColor: COLORS.bgCard,
                border: `3px solid ${COLORS.ink}`,
                borderRadius: RADIUS,
                boxShadow: '6px 6px 0 #13221C',
                padding: '1.75rem 1.25rem',
                textAlign: 'center'
              }}
            >
              <h1 style={{ fontSize: '2.25rem', fontWeight: '800', color: COLORS.ink, margin: '0 0 1rem 0' }}>
                {copy.thankTitle}
              </h1>
              <div
                style={{
                  backgroundColor: COLORS.primary,
                  border: `3px solid ${COLORS.ink}`,
                  borderRadius: RADIUS,
                  boxShadow: '4px 4px 0 #13221C',
                  padding: '1.25rem',
                  marginBottom: '1.25rem'
                }}
              >
                <div style={{ fontSize: '1rem', fontWeight: '700', color: COLORS.ink }}>
                  {copy.thankTokenLabel}
                </div>
                <div style={{ fontSize: '3rem', fontWeight: '800', color: COLORS.ink, marginTop: '0.2rem' }}>
                  #{assignedToken}{isOfflineToken ? copy.offlineTokenSuffix : ''}
                </div>
              </div>
              <p style={{ fontSize: '1.25rem', fontWeight: '600', color: COLORS.ink, lineHeight: 1.5, margin: 0 }}>
                {copy.thankGoDoctor}
              </p>
            </div>
          )}

          {/* 4. Active Listening / Follow-up View (pure patient language; question first) */}
          {consentGiven && status !== 'confirming' && status !== 'done' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {/* Question first: 40-48px, weight 800, with Replay Speaker Key */}
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.85rem' }}>
                <h2
                  style={{
                    flex: 1,
                    fontSize: 'clamp(40px, 3.6vw, 48px)',
                    color: COLORS.ink,
                    lineHeight: 1.18,
                    margin: 0,
                    fontWeight: '800',
                    overflowWrap: 'break-word'
                  }}
                >
                  {textFallback || currentQuestion?.text}
                </h2>
                <ReplaySpeakerKey
                  ariaLabel={copy.replayLabel}
                  onClick={() => replaySynth.speak(textFallback || currentQuestion?.text, language)}
                />
              </div>

              {/* Centre: Hero 3D Mic on Token Slip */}
              <MicOrb3D
                status={status}
                language={language}
                heightStyle="clamp(200px, 30vh, 260px)"
                showLiteToggle={false}
                liteMode={liteMode}
                onToggleLiteMode={onToggleLiteMode}
                onClick={handleMicToggle}
              />

              {/* Live Transcript Slip below orb (patient-language placeholder when empty) */}
              <div
                aria-label="Live patient transcript"
                style={{
                  backgroundColor: COLORS.bgCard,
                  padding: '0.85rem 1rem',
                  borderRadius: RADIUS,
                  minHeight: '60px',
                  border: `3px solid ${COLORS.ink}`,
                  boxShadow: '4px 4px 0 #13221C',
                  display: 'flex',
                  alignItems: 'center'
                }}
              >
                <span
                  style={{
                    fontSize: '1.15rem',
                    color: interimTranscript
                      ? COLORS.teal
                      : (status === 'listening' || lastHeard)
                      ? COLORS.ink
                      : COLORS.textSecondary,
                    fontWeight: '600',
                    display: 'block'
                  }}
                >
                  {interimTranscript || (status === 'listening' ? copy.listeningWait : (lastHeard ? `${copy.heardPrefix} ${lastHeard}` : copy.transcriptPlaceholder))}
                </span>
              </div>

              {/* Single-line patient-language offline/error banner (no English / no OFFLINE pill) */}
              {patientErrorLine && (
                <StatusBanner status={status} message={patientErrorLine} />
              )}
            </div>
          )}

          {/* Bottom: Tactile Keycap Progress Dots (NO numbers) */}
          {consentGiven && status !== 'confirming' && status !== 'done' && (
            <div
              role="progressbar"
              aria-label="Intake progress"
              aria-valuenow={activeQuestionIdx + 1}
              aria-valuemin={1}
              aria-valuemax={QUESTION_IDS.length}
              style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', paddingTop: '0.85rem' }}
            >
              {QUESTION_IDS.map((qId, idx) => {
                const filled = idx <= activeQuestionIdx;
                return (
                  <span
                    key={qId}
                    style={{
                      width: idx === activeQuestionIdx ? '26px' : '14px',
                      height: '14px',
                      borderRadius: '4px',
                      border: `2px solid ${COLORS.ink}`,
                      backgroundColor: idx === activeQuestionIdx ? COLORS.primary : filled ? COLORS.teal : COLORS.bgCard
                    }}
                  />
                );
              })}
            </div>
          )}
        </div>

        {/* Dedicated Ink-Coloured NURSE Strip at Bottom of Stage (ALL English nurse UI & controls) */}
        {showNurseStrip && (
          <aside
            aria-label="Nurse strip"
            className="av-nurse-strip"
            style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.6rem', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flex: 1, minWidth: '180px' }}>
                <span
                  style={{
                    backgroundColor: COLORS.primary,
                    color: COLORS.ink,
                    padding: '0.22rem 0.6rem',
                    borderRadius: '6px',
                    fontSize: '0.78rem',
                    fontWeight: '800',
                    letterSpacing: '0.06em',
                    flexShrink: 0
                  }}
                >
                  NURSE
                </span>
                <span style={{ fontSize: '0.9rem', fontWeight: '600', color: '#FFFFFF', lineHeight: 1.35 }}>
                  {nurseErrorLine || (
                    !consentGiven && isOffline
                      ? 'Offline — live voice unavailable. Nurse typing opens after consent.'
                      : 'Tap to speak · Hold lock key 2s for nurse menu'
                  )}
                </span>
              </div>

              {(nurseUnlocked || (isSample && status === 'done')) && (
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  {nurseUnlocked && (
                    <Button variant="secondary" size="lg" onClick={onBackToNurse}>
                      Back to Nurse Dashboard
                    </Button>
                  )}
                  {(isSample || nurseUnlocked) && status === 'done' && (
                    <Button variant="primary" size="lg" onClick={handleFinalSave}>
                      View on Doctor Screen
                    </Button>
                  )}
                </div>
              )}
            </div>

            {status === 'unsupported' && (
              <Button variant="primary" size="lg" fullWidth={true} onClick={() => start('hindiFever')}>
                Try a sample patient
              </Button>
            )}

            {setupFailed && !sessionIdRef.current && !isSample && (
              <div role="alert" style={{ padding: '0.65rem 0.75rem', borderRadius: RADIUS, backgroundColor: '#FFF5F0', border: `2px solid ${COLORS.urgent}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.88rem', fontWeight: '700', color: COLORS.urgent }}>
                  Session setup pending — retry when online.
                </span>
                <Button variant="secondary" size="sm" onClick={() => turnSyncRef.current.startSetup(language)}>
                  Retry setup
                </Button>
              </div>
            )}

            {consentError && (
              <div role="alert" style={{ padding: '0.65rem 0.75rem', borderRadius: RADIUS, backgroundColor: '#FFF5F0', border: `2px solid ${COLORS.urgent}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.88rem', fontWeight: '700', color: COLORS.urgent }}>
                  Consent sync error: {consentError}
                </span>
                <Button variant="secondary" size="sm" onClick={() => turnSyncRef.current.retryConsent()}>
                  Retry consent
                </Button>
              </div>
            )}

            {showTypingControls && (
              <div>
                <label htmlFor="nurse-assist-input" style={{ display: 'block', marginBottom: '0.4rem', fontWeight: '700', fontSize: '0.88rem', color: COLORS.primary }}>
                  Nurse typing fallback:
                </label>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <input
                    id="nurse-assist-input"
                    type="text"
                    value={typedInput}
                    onChange={(e) => setTypedInput(e.target.value)}
                    placeholder="Type or correct response..."
                    style={{
                      flex: 1,
                      minWidth: '180px',
                      minHeight: '56px',
                      padding: '0.75rem',
                      borderRadius: RADIUS,
                      border: '3px solid #FFFFFF',
                      backgroundColor: '#FFFFFF',
                      color: COLORS.ink,
                      fontSize: '1rem',
                      fontWeight: '600'
                    }}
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
          </aside>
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
            borderRadius: RADIUS,
            border: `3px dashed ${COLORS.ink}`,
            fontSize: '0.85rem',
            color: COLORS.ink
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
            <li>
              <strong>Pinned voice:</strong> {debugInfo.pinnedVoiceName || 'none'}
              {' | '}<strong>URI:</strong> {debugInfo.pinnedVoiceURI || 'none'}
              {' | '}<strong>Lang:</strong> {debugInfo.pinnedVoiceLang || 'none'}
              {' | '}<strong>localService:</strong> {debugInfo.pinnedVoiceLocal === null || debugInfo.pinnedVoiceLocal === undefined ? 'n/a' : String(debugInfo.pinnedVoiceLocal)}
            </li>
            {debugInfo.debugVoiceSwitch && (
              <li>
                <strong>Voice switch:</strong> {debugInfo.debugVoiceSwitch.reason} ({debugInfo.debugVoiceSwitch.oldURI} → {debugInfo.debugVoiceSwitch.newURI})
              </li>
            )}
            <li>
              <strong>Last 5 utterances:</strong>{' '}
              {Array.isArray(debugInfo.utteranceLog) && debugInfo.utteranceLog.length > 0 ? (
                <ol style={{ margin: '0.25rem 0 0 1.25rem', padding: 0 }}>
                  {debugInfo.utteranceLog.map((u, idx) => (
                    <li key={`${u.ts}-${idx}`}>
                      {u.voiceName || 'unknown'} ({u.voiceURI || 'n/a'}): &ldquo;{u.text}&rdquo;
                    </li>
                  ))}
                </ol>
              ) : (
                '(none)'
              )}
            </li>
            <li><strong>Browser:</strong> {debugInfo.browser}</li>
          </ul>
        </section>
      )}
    </div>
  );
}
