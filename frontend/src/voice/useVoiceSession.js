/**
 * useVoiceSession(language)
 *
 * Single primary voice intake hook exposed by Person B for Person C's screens.
 * Composes useSpeechRecognition, useSpeechSynthesis, OfflineSpeechEngine, and @aarogya-vani/voice-core.
 * Implements the exact contract in docs/api.md.
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import { useSpeechRecognition } from './useSpeechRecognition';
import { useSpeechSynthesis } from './useSpeechSynthesis';
import { OfflineSpeechEngine } from './offlineEngine';
import { getLanguageConfig, nextQuestion, buildSummary, parseYesNo } from '../../../voice-core/src/voiceCore.mjs';

export function useVoiceSession(language = 'hi') {
  const langConfig = getLanguageConfig(language);

  const [status, setStatus] = useState('idle'); // 'idle' | 'listening' | 'thinking' | 'speaking' | 'urgent' | 'confirming' | 'done' | 'error' | 'unsupported'
  const [transcript, setTranscript] = useState('');
  const [currentQuestion, setCurrentQuestion] = useState(() => ({
    id: langConfig.questions[0].id,
    text: langConfig.questions[0].text,
    shortText: langConfig.questions[0].shortText
  }));
  const [urgent, setUrgent] = useState(false);
  const [summary, setSummary] = useState(null);
  const [readback, setReadback] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);
  const [isOffline, setIsOffline] = useState(() => (typeof navigator !== 'undefined' ? !navigator.onLine : false));
  const [nurseAssistMode, setNurseAssistMode] = useState(false);
  const [lastFinalTurn, setLastFinalTurn] = useState(null);

  const questionIndexRef = useRef(0);
  const askedCountRef = useRef(0);
  const extractedStateRef = useRef({});
  const awaitingCorrectionRef = useRef(false);
  const statusRef = useRef('idle');
  const offlineEngineRef = useRef(null);
  const isOfflineRef = useRef(isOffline);
  const speechNetworkFailedRef = useRef(false);

  const updateOffline = useCallback((val) => {
    isOfflineRef.current = val;
    setIsOffline(val);
  }, []);

  const updateStatus = useCallback((next) => {
    statusRef.current = next;
    setStatus(next);
  }, []);

  const synthesis = useSpeechSynthesis(language);
  const recognitionRef = useRef(null);

  const listenNext = useCallback((preserveConfirming = false) => {
    if (isOfflineRef.current && offlineEngineRef.current) {
      if (!preserveConfirming) {
        updateStatus('listening');
      }
      setTimeout(() => {
        const step = offlineEngineRef.current.simulateNextResponse();
        if (step) {
          processPatientInputRef.current?.(step.response, step.confidence || 0.95);
        } else if (preserveConfirming) {
          // Sample flow finished all scripted turns -> auto-confirm in sample mode
          processPatientInputRef.current?.(language === 'ta' ? 'ஆம்' : 'हाँ', 0.99);
        }
      }, 900);
      return;
    }
    if (!preserveConfirming) {
      updateStatus('listening');
    }
    recognitionRef.current?.startListening();
  }, [language, updateStatus]);

  const processPatientInput = useCallback((text, confidence = 1.0) => {
    const cfg = getLanguageConfig(language);
    const cleanText = typeof text === 'string' ? text.trim().slice(0, 5000) : '';
    setTranscript(cleanText);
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
          extractedState: extractedStateRef.current
        });
        setSummary(rebuilt.structuredSummary);
        setReadback({
          spokenText: rebuilt.patientReadback,
          confirmPrompt: rebuilt.confirmPrompt,
          buttons: rebuilt.buttons
        });
        updateStatus('confirming');
        synthesis.speak(rebuilt.patientReadback, language, () => listenNext(true));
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
        synthesis.speak(cfg.askCorrection, language, () => listenNext());
        return;
      }

      // Unclear yes/no -> rephrase and listen again while preserving confirming state
      updateStatus('confirming');
      synthesis.speak(cfg.rephraseYesNo, language, () => {
        updateStatus('confirming');
        listenNext(true);
      });
      return;
    }

    setLastFinalTurn({ text: cleanText, confidence, seq: Date.now() });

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
      synthesis.speak(cfg.lowConfidence, language, () => listenNext());
      return;
    }

    recognitionRef.current?.resetFailures();

    if (turnResult.completed) {
      const built = buildSummary({
        language,
        extractedState: extractedStateRef.current
      });
      setSummary(built.structuredSummary);
      setReadback({
        spokenText: built.patientReadback,
        confirmPrompt: built.confirmPrompt,
        buttons: built.buttons
      });
      updateStatus('confirming');
      synthesis.speak(built.patientReadback, language, () => listenNext(true));
      return;
    }

    questionIndexRef.current = turnResult.nextQuestionIndex;
    askedCountRef.current = turnResult.askedCount || (askedCountRef.current + 1);
    setCurrentQuestion(turnResult.nextQuestion);
    updateStatus('speaking');
    synthesis.speak(turnResult.nextQuestion.text, language, () => listenNext());
  }, [language, synthesis, updateStatus, listenNext]);

  const processPatientInputRef = useRef(processPatientInput);
  useEffect(() => {
    processPatientInputRef.current = processPatientInput;
  }, [processPatientInput]);

  const recognition = useSpeechRecognition({
    language,
    onResult: (text, confidence) => processPatientInput(text, confidence),
    onLowConfidence: (_text, _conf, count, message) => {
      const cfg = getLanguageConfig(language);
      if (count >= 2) {
        setNurseAssistMode(true);
        setErrorMessage(cfg.twoFailuresSwitch);
        updateStatus('error');
        synthesis.speak(cfg.twoFailuresSwitch, language);
      } else {
        setErrorMessage(message || cfg.lowConfidence);
        updateStatus('speaking');
        synthesis.speak(message || cfg.lowConfidence, language, () => listenNext());
      }
    },
    onSilenceTimeout: () => {
      const cfg = getLanguageConfig(language);
      recognitionRef.current?.stopListening();
      updateStatus('speaking');
      synthesis.speak(cfg.repromptSilence, language, () => listenNext());
    },
    onError: (errCode, count, message) => {
      const cfg = getLanguageConfig(language);
      if (errCode === 'not-allowed' || errCode === 'service-not-allowed') {
        setNurseAssistMode(true);
        setErrorMessage(cfg.micDenied);
        updateStatus('error');
        return;
      }
      if (errCode === 'network') {
        speechNetworkFailedRef.current = true;
        updateOffline(true);
        if (!offlineEngineRef.current) {
          offlineEngineRef.current = new OfflineSpeechEngine(language === 'ta' ? 'tamilEmergency' : 'hindiFever');
        }
        setNurseAssistMode(true);
        setErrorMessage(cfg.offlineNotice);
        listenNext();
        return;
      }
      if (errCode === 'no-speech' && count < 2) {
        setErrorMessage(cfg.repromptSilence);
        updateStatus('speaking');
        synthesis.speak(cfg.repromptSilence, language, () => listenNext());
        return;
      }
      if (count >= 2) {
        setNurseAssistMode(true);
        setErrorMessage(cfg.twoFailuresSwitch);
        updateStatus('error');
        synthesis.speak(cfg.twoFailuresSwitch, language);
        return;
      }
      setErrorMessage(message || cfg.lowConfidence);
      updateStatus('error');
    },
    onOfflineDetected: () => {
      updateOffline(true);
      if (!offlineEngineRef.current) {
        offlineEngineRef.current = new OfflineSpeechEngine(language === 'ta' ? 'tamilEmergency' : 'hindiFever');
      }
    }
  });

  recognitionRef.current = recognition;

  // Sync live interim transcript
  useEffect(() => {
    if (recognition.transcript) {
      setTranscript(recognition.transcript);
    }
  }, [recognition.transcript]);

  // Detect unsupported browser & offline network events
  useEffect(() => {
    if (!recognition.isSupported && !isOffline) {
      setErrorMessage('Please open this app in Google Chrome');
      updateStatus('unsupported');
    }

    const handleOffline = () => {
      updateOffline(true);
      if (!offlineEngineRef.current) {
        offlineEngineRef.current = new OfflineSpeechEngine(language === 'ta' ? 'tamilEmergency' : 'hindiFever');
      }
    };
    const handleOnline = () => updateOffline(false);

    if (typeof window !== 'undefined') {
      window.addEventListener('offline', handleOffline);
      window.addEventListener('online', handleOnline);
    }
    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('offline', handleOffline);
        window.removeEventListener('online', handleOnline);
      }
    };
  }, [recognition.isSupported, isOffline, language, updateStatus, updateOffline]);

  const start = useCallback((sampleFlowKey) => {
    const cfg = getLanguageConfig(language);
    setErrorMessage(null);
    if (statusRef.current === 'done' || statusRef.current === 'urgent') {
      questionIndexRef.current = 0;
      askedCountRef.current = 0;
      extractedStateRef.current = {};
      awaitingCorrectionRef.current = false;
      setUrgent(false);
      setSummary(null);
      setReadback(null);
      setTranscript('');
      setCurrentQuestion({
        id: cfg.questions[0].id,
        text: cfg.questions[0].text,
        shortText: cfg.questions[0].shortText
      });
    }
    if (sampleFlowKey) {
      updateOffline(true);
      offlineEngineRef.current = new OfflineSpeechEngine(sampleFlowKey);
    } else if (speechNetworkFailedRef.current || (typeof navigator !== 'undefined' && !navigator.onLine)) {
      updateOffline(true);
      if (!offlineEngineRef.current) {
        offlineEngineRef.current = new OfflineSpeechEngine(language === 'ta' ? 'tamilEmergency' : 'hindiFever');
      }
    } else if (typeof navigator === 'undefined' || navigator.onLine) {
      updateOffline(false);
      offlineEngineRef.current = null;
    }
    updateStatus('speaking');
    const prompt = questionIndexRef.current === 0 && askedCountRef.current === 0
      ? cfg.greeting
      : (currentQuestion?.text || cfg.greeting);
    synthesis.speak(prompt, language, () => listenNext());
  }, [language, currentQuestion, synthesis, updateStatus, updateOffline, listenNext]);

  const stop = useCallback(() => {
    recognition.stopListening();
    synthesis.stopSpeaking();
    updateStatus('idle');
  }, [recognition, synthesis, updateStatus]);

  const answerYesNo = useCallback((confirmed) => {
    const cfg = getLanguageConfig(language);
    if (confirmed) {
      awaitingCorrectionRef.current = false;
      updateStatus('done');
    } else {
      awaitingCorrectionRef.current = true;
      updateStatus('speaking');
      synthesis.speak(cfg.askCorrection, language, () => listenNext());
    }
  }, [language, synthesis, updateStatus, listenNext]);

  const submitTyped = useCallback((text) => {
    processPatientInput(text, 1.0);
  }, [processPatientInput]);

  const correctTranscript = useCallback((text) => {
    setTranscript(text);
    if (statusRef.current === 'confirming') {
      awaitingCorrectionRef.current = true;
      processPatientInput(text, 1.0);
    }
  }, [processPatientInput]);

  return {
    status,
    transcript,
    currentQuestion,
    urgent,
    summary,
    readback,
    errorMessage,
    isOffline,
    nurseAssistMode,
    lastFinalTurn,
    hasVoice: synthesis.hasVoice,
    textFallback: synthesis.textFallback,
    start,
    stop,
    answerYesNo,
    submitTyped,
    correctTranscript
  };
}

export default useVoiceSession;
