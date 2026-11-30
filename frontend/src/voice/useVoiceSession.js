/**
 * useVoiceSession(language)
 *
 * Strictly separates REAL mode (default for New Patient) vs SAMPLE mode (only when "Try a sample patient" is chosen).
 * - REAL mode NEVER injects scripted sample answers. On SpeechRecognition errors (network, not-allowed,
 *   service-not-allowed, audio-capture, repeated no-speech), shows a clear bilingual message and enables
 *   nurse-assisted typing fallback.
 * - Starts recognition ONLY after TTS finishes + ~320ms delay (so mic does not hear app speech),
 *   and initiates start() synchronously from a user gesture on first run.
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import { useSpeechRecognition } from './useSpeechRecognition';
import { useSpeechSynthesis } from './useSpeechSynthesis';
import { OfflineSpeechEngine } from './offlineEngine';
import { getLanguageConfig, nextQuestion, buildSummary, parseYesNo } from '../../../voice-core/src/voiceCore.mjs';

export const POST_TTS_LISTEN_DELAY_MS = 320;

export function useVoiceSession(language = 'hi') {
  const langConfig = getLanguageConfig(language);

  const [status, setStatus] = useState('idle'); // 'idle' | 'listening' | 'thinking' | 'speaking' | 'urgent' | 'confirming' | 'done' | 'error' | 'unsupported'
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [lastHeard, setLastHeard] = useState('');
  const [lastConfidence, setLastConfidence] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState(() => ({
    id: langConfig.questions[0].id,
    text: langConfig.questions[0].text,
    shortText: langConfig.questions[0].shortText
  }));
  const [urgent, setUrgent] = useState(false);
  const [summary, setSummary] = useState(null);
  const [readback, setReadback] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));
  const [isSampleMode, setIsSampleMode] = useState(false);
  const [nurseAssistMode, setNurseAssistMode] = useState(false);
  const [lastFinalTurn, setLastFinalTurn] = useState(null);

  const questionIndexRef = useRef(0);
  const askedCountRef = useRef(0);
  const extractedStateRef = useRef({});
  const awaitingCorrectionRef = useRef(false);
  const statusRef = useRef('idle');
  const sampleEngineRef = useRef(null);
  const isSampleModeRef = useRef(false);
  const listenDelayTimerRef = useRef(null);
  const recognitionRef = useRef(null);
  const activeQuestionIdRef = useRef(langConfig.questions[0].id);

  const clearListenDelay = useCallback(() => {
    if (listenDelayTimerRef.current) {
      clearTimeout(listenDelayTimerRef.current);
      listenDelayTimerRef.current = null;
    }
  }, []);

  const updateStatus = useCallback((next) => {
    statusRef.current = next;
    setStatus(next);
  }, []);

  const synthesis = useSpeechSynthesis(language);

  const listenNext = useCallback((preserveConfirming = false) => {
    clearListenDelay();

    // SAMPLE mode ONLY: feed next scripted patient answer
    if (isSampleModeRef.current && sampleEngineRef.current) {
      if (!preserveConfirming) {
        updateStatus('listening');
      }
      listenDelayTimerRef.current = setTimeout(() => {
        const step = sampleEngineRef.current?.simulateNextResponse(activeQuestionIdRef.current);
        if (step) {
          processPatientInputRef.current?.(step.response, step.confidence || 0.95);
        } else if (preserveConfirming) {
          processPatientInputRef.current?.(language === 'ta' ? 'ஆம்' : 'हाँ', 0.99);
        }
      }, 900);
      return;
    }

    // REAL mode: strictly use Web Speech API SpeechRecognition
    if (!preserveConfirming) {
      updateStatus('listening');
    }
    recognitionRef.current?.startListening();
  }, [language, updateStatus, clearListenDelay]);

  const scheduleListenAfterTts = useCallback((preserveConfirming = false) => {
    clearListenDelay();
    listenDelayTimerRef.current = setTimeout(() => {
      listenNext(preserveConfirming);
    }, POST_TTS_LISTEN_DELAY_MS);
  }, [clearListenDelay, listenNext]);

  const processPatientInput = useCallback((text, confidence = 1.0) => {
    const cfg = getLanguageConfig(language);
    const cleanText = typeof text === 'string' ? text.trim().slice(0, 5000) : '';
    setInterimTranscript('');
    setTranscript(cleanText);
    setLastHeard(cleanText);
    setLastConfidence(confidence);
    updateStatus('thinking');

    // Confirmation / correction phase
    if (statusRef.current === 'confirming' || awaitingCorrectionRef.current) {
      if (awaitingCorrectionRef.current) {
        awaitingCorrectionRef.current = false;
        extractedStateRef.current = {
          ...extractedStateRef.current,
          chiefComplaint: cleanText || extractedStateRef.current.chiefComplaint
        };
        const rebuilt = buildSummary({
          language,
          extractedState: extractedStateRef.current,
          isSample: isSampleModeRef.current
        });
        setSummary(rebuilt.structuredSummary);
        setReadback({
          spokenText: rebuilt.patientReadback,
          confirmPrompt: rebuilt.confirmPrompt,
          buttons: rebuilt.buttons
        });
        updateStatus('confirming');
        synthesis.speak(rebuilt.patientReadback, language, () => scheduleListenAfterTts(true));
        return;
      }

      const yn = parseYesNo(cleanText, language);
      if (yn === 'yes') {
        updateStatus('done');
        return;
      }
      if (yn === 'no') {
        awaitingCorrectionRef.current = true;
        updateStatus('speaking');
        synthesis.speak(cfg.askCorrection, language, () => scheduleListenAfterTts(false));
        return;
      }

      // Unclear yes/no -> rephrase and listen again while preserving confirming state
      updateStatus('confirming');
      synthesis.speak(cfg.rephraseYesNo, language, () => {
        updateStatus('confirming');
        scheduleListenAfterTts(true);
      });
      return;
    }

    setLastFinalTurn({
      text: cleanText,
      confidence,
      questionId: activeQuestionIdRef.current,
      seq: Date.now()
    });

    // Normal intake turn via shared voice-core
    const turnResult = nextQuestion({
      language,
      currentQuestionIndex: questionIndexRef.current,
      extractedState: extractedStateRef.current,
      transcript: cleanText,
      confidence,
      askedCount: askedCountRef.current
    });

    extractedStateRef.current = turnResult.extractedState || extractedStateRef.current;

    if (turnResult.urgent) {
      setUrgent(true);
      updateStatus('urgent');
      synthesis.speak(turnResult.alertText || cfg.urgentAlert, language);
      return;
    }

    if (turnResult.lowConfidence) {
      setErrorMessage(cfg.lowConfidence);
      updateStatus('speaking');
      synthesis.speak(cfg.lowConfidence, language, () => scheduleListenAfterTts(false));
      return;
    }

    recognitionRef.current?.resetFailures();

    if (turnResult.completed) {
      const built = buildSummary({
        language,
        extractedState: extractedStateRef.current,
        isSample: isSampleModeRef.current
      });
      setSummary(built.structuredSummary);
      setReadback({
        spokenText: built.patientReadback,
        confirmPrompt: built.confirmPrompt,
        buttons: built.buttons
      });
      updateStatus('confirming');
      synthesis.speak(built.patientReadback, language, () => scheduleListenAfterTts(true));
      return;
    }

    questionIndexRef.current = turnResult.nextQuestionIndex;
    askedCountRef.current = turnResult.askedCount || (askedCountRef.current + 1);
    activeQuestionIdRef.current = turnResult.nextQuestion?.id || activeQuestionIdRef.current;
    setCurrentQuestion(turnResult.nextQuestion);
    updateStatus('speaking');
    synthesis.speak(turnResult.nextQuestion.text, language, () => scheduleListenAfterTts(false));
  }, [language, synthesis, updateStatus, scheduleListenAfterTts]);

  const processPatientInputRef = useRef(processPatientInput);
  useEffect(() => {
    processPatientInputRef.current = processPatientInput;
  }, [processPatientInput]);

  const recognition = useSpeechRecognition({
    language,
    onInterim: (text) => {
      setInterimTranscript(text);
      setTranscript(text);
    },
    onResult: (text, confidence) => processPatientInput(text, confidence),
    onLowConfidence: (text, confidence, count, message) => {
      const cfg = getLanguageConfig(language);
      setLastConfidence(confidence);
      if (text) setLastHeard(text);
      if (statusRef.current === 'confirming') {
        setErrorMessage(cfg.rephraseYesNo);
        return;
      }
      if (count >= 2) {
        setNurseAssistMode(true);
        setErrorMessage(cfg.twoFailuresSwitch);
        updateStatus('error');
        synthesis.speak(cfg.twoFailuresSwitch, language);
      } else {
        setErrorMessage(message || cfg.lowConfidence);
        updateStatus('speaking');
        synthesis.speak(message || cfg.lowConfidence, language, () => scheduleListenAfterTts(false));
      }
    },
    onSilenceTimeout: () => {
      if (isSampleModeRef.current) return;
      const cfg = getLanguageConfig(language);
      recognitionRef.current?.stopListening();
      if (statusRef.current === 'confirming') {
        synthesis.speak(cfg.rephraseYesNo, language, () => scheduleListenAfterTts(true));
        return;
      }
      updateStatus('speaking');
      synthesis.speak(cfg.repromptSilence, language, () => scheduleListenAfterTts(false));
    },
    onError: (errCode, count, message) => {
      // REAL mode NEVER falls back to OfflineSpeechEngine / scripted sample answers
      clearListenDelay();
      const cfg = getLanguageConfig(language);

      // Keep confirmation YES/NO buttons visible if recognition fails while confirming
      if (statusRef.current === 'confirming') {
        setNurseAssistMode(true);
        setErrorMessage(message || cfg.rephraseYesNo);
        return;
      }

      if (errCode === 'no-speech' && count < 2) {
        setErrorMessage(cfg.repromptSilence);
        updateStatus('speaking');
        synthesis.speak(cfg.repromptSilence, language, () => scheduleListenAfterTts(false));
        return;
      }

      setNurseAssistMode(true);
      setErrorMessage(message || cfg.twoFailuresSwitch);
      updateStatus('error');
    }
  });

  recognitionRef.current = recognition;

  // Detect unsupported browser (REAL mode) & online/offline network status
  useEffect(() => {
    if (!recognition.isSupported && !isSampleModeRef.current) {
      setErrorMessage('Please open this app in Google Chrome');
      updateStatus('unsupported');
    }

    const handleOffline = () => setIsOnline(false);
    const handleOnline = () => setIsOnline(true);

    if (typeof window !== 'undefined') {
      window.addEventListener('offline', handleOffline);
      window.addEventListener('online', handleOnline);
    }
    return () => {
      clearListenDelay();
      if (typeof window !== 'undefined') {
        window.removeEventListener('offline', handleOffline);
        window.removeEventListener('online', handleOnline);
      }
    };
  }, [recognition.isSupported, language, updateStatus, clearListenDelay]);

  const start = useCallback((sampleFlowKey) => {
    clearListenDelay();
    const cfg = getLanguageConfig(language);
    setErrorMessage(null);
    setInterimTranscript('');

    if (statusRef.current === 'done' || statusRef.current === 'urgent' || statusRef.current === 'error') {
      questionIndexRef.current = 0;
      askedCountRef.current = 0;
      extractedStateRef.current = {};
      awaitingCorrectionRef.current = false;
      activeQuestionIdRef.current = cfg.questions[0].id;
      setUrgent(false);
      setSummary(null);
      setReadback(null);
      setTranscript('');
      setLastHeard('');
      setCurrentQuestion({
        id: cfg.questions[0].id,
        text: cfg.questions[0].text,
        shortText: cfg.questions[0].shortText
      });
    }

    if (sampleFlowKey) {
      // SAMPLE mode explicitly requested via "Try a sample patient"
      isSampleModeRef.current = true;
      setIsSampleMode(true);
      sampleEngineRef.current = new OfflineSpeechEngine(sampleFlowKey);
    } else {
      // REAL mode (New Patient) — NEVER use scripted OfflineSpeechEngine
      isSampleModeRef.current = false;
      setIsSampleMode(false);
      sampleEngineRef.current = null;

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setNurseAssistMode(true);
        setErrorMessage(cfg.offlineNotice);
        updateStatus('error');
        return;
      }

      // Prime microphone access cleanly within user gesture if available (non-blocking)
      if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
        navigator.mediaDevices.getUserMedia({ audio: true })
          .then((stream) => stream.getTracks().forEach(t => t.stop()))
          .catch(() => {});
      }
    }

    updateStatus('speaking');
    const prompt = questionIndexRef.current === 0 && askedCountRef.current === 0
      ? cfg.greeting
      : (currentQuestion?.text || cfg.greeting);

    // Start recognition ONLY after TTS finishes + ~320ms delay so mic does not hear app
    synthesis.speak(prompt, language, () => scheduleListenAfterTts(statusRef.current === 'confirming'));
  }, [language, currentQuestion, synthesis, updateStatus, scheduleListenAfterTts, clearListenDelay]);

  const stop = useCallback(() => {
    clearListenDelay();
    recognition.stopListening();
    synthesis.stopSpeaking();
    updateStatus('idle');
  }, [recognition, synthesis, updateStatus, clearListenDelay]);

  const answerYesNo = useCallback((confirmed) => {
    clearListenDelay();
    const cfg = getLanguageConfig(language);
    if (confirmed) {
      awaitingCorrectionRef.current = false;
      updateStatus('done');
    } else {
      awaitingCorrectionRef.current = true;
      updateStatus('speaking');
      synthesis.speak(cfg.askCorrection, language, () => scheduleListenAfterTts(false));
    }
  }, [language, synthesis, updateStatus, scheduleListenAfterTts, clearListenDelay]);

  const submitTyped = useCallback((text) => {
    processPatientInput(text, 1.0);
  }, [processPatientInput]);

  const correctTranscript = useCallback((text) => {
    const clean = typeof text === 'string' ? text.trim() : '';
    setTranscript(clean);
    setLastHeard(clean);
    if (statusRef.current === 'confirming') {
      awaitingCorrectionRef.current = true;
      processPatientInput(clean, 1.0);
    } else if (clean) {
      extractedStateRef.current = {
        ...extractedStateRef.current,
        chiefComplaint: clean
      };
      setLastFinalTurn({ text: clean, confidence: 1.0, seq: Date.now() });
    }
  }, [processPatientInput]);

  const engineMode = isSampleMode ? 'sample' : 'real';

  return {
    status,
    transcript,
    interimTranscript,
    lastHeard,
    lastConfidence,
    currentQuestion,
    urgent,
    summary,
    readback,
    errorMessage,
    isOffline: !isOnline,
    isSample: isSampleMode,
    engineMode,
    nurseAssistMode,
    lastFinalTurn,
    hasVoice: synthesis.hasVoice,
    textFallback: synthesis.textFallback,
    debugInfo: {
      browser: typeof navigator !== 'undefined' ? navigator.userAgent : 'Node/SSR',
      speechSupported: recognition.isSupported,
      lang: langConfig.speechLocale || (language === 'ta' ? 'ta-IN' : 'hi-IN'),
      engine: engineMode,
      lastError: recognition.lastError || 'none',
      lastTranscript: lastHeard || transcript || '',
      lastConfidence: lastConfidence ?? recognition.lastConfidence,
      isSpeaking: synthesis.isSpeaking,
      voicesForLangCount: synthesis.voicesForLangCount,
      // Pinned voice details (req 7)
      pinnedVoiceName: synthesis.selectedVoiceName || 'none',
      pinnedVoiceURI: synthesis.selectedVoiceURI || 'none',
      pinnedVoiceLang: synthesis.selectedVoiceLang || 'none',
      pinnedVoiceLocal: synthesis.selectedVoiceLocal ?? null,
      // Legacy alias kept for existing debug-panel renders
      selectedVoiceName: synthesis.selectedVoiceName || 'none',
      // Last 5 utterances: [{voiceName, voiceURI, text, ts}]
      utteranceLog: synthesis.utteranceLog || [],
      // If the voice was ever switched due to disappearance, show it
      debugVoiceSwitch: synthesis.debugSwitchLog || null,
      online: isOnline
    },
    start,
    stop,
    answerYesNo,
    submitTyped,
    correctTranscript
  };
}

export default useVoiceSession;
