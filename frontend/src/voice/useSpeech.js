// Internal Web Speech API & Offline Speech Engine helper for Person B
// Primary: Browser SpeechRecognition + speechSynthesis
// Fallback: Offline scripted engine or nurse-assisted typing after 2 failures / mic denial

import { useState, useEffect, useRef, useCallback } from 'react';
import { OfflineSpeechEngine } from './offlineEngine';

export function useSpeech({ language = 'hi', onResult, onSilenceTimeout, onError }) {
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(true);
  const [transcript, setTranscript] = useState('');
  const [failureCount, setFailureCount] = useState(0);
  const [isOfflineMode, setIsOfflineMode] = useState(() => (typeof navigator !== 'undefined' ? !navigator.onLine : false));

  const recognitionRef = useRef(null);
  const silenceTimerRef = useRef(null);
  const isListeningRef = useRef(false);
  const failureCountRef = useRef(0);
  const offlineEngineRef = useRef(null);

  const onResultRef = useRef(onResult);
  const onSilenceRef = useRef(onSilenceTimeout);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onResultRef.current = onResult;
    onSilenceRef.current = onSilenceTimeout;
    onErrorRef.current = onError;
  }, [onResult, onSilenceTimeout, onError]);

  // Check browser SpeechRecognition support & online/offline events
  useEffect(() => {
    const SpeechRecognition = typeof window !== 'undefined'
      ? (window.SpeechRecognition || window.webkitSpeechRecognition)
      : null;
    if (!SpeechRecognition) {
      setIsSupported(false);
    }

    const handleOffline = () => setIsOfflineMode(true);
    const handleOnline = () => setIsOfflineMode(false);
    if (typeof window !== 'undefined') {
      window.addEventListener('offline', handleOffline);
      window.addEventListener('online', handleOnline);
    }
    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('offline', handleOffline);
        window.removeEventListener('online', handleOnline);
      }
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch {}
      }
    };
  }, []);

  const clearSilenceTimer = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  }, []);

  const resetSilenceTimer = useCallback(() => {
    clearSilenceTimer();
    silenceTimerRef.current = setTimeout(() => {
      if (isListeningRef.current && onSilenceRef.current) {
        onSilenceRef.current();
      }
    }, 6000); // 6-second silence timeout
  }, [clearSilenceTimer]);

  // Text-To-Speech (slow rate 0.85 for rural older adults)
  const speakText = useCallback((text, langCode = 'hi', onDone) => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window && text) {
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = langCode === 'ta' ? 'ta-IN' : 'hi-IN';
        utterance.rate = 0.85;
        if (typeof onDone === 'function') {
          utterance.onend = onDone;
          utterance.onerror = onDone;
        }
        window.speechSynthesis.speak(utterance);
        return;
      } catch {}
    }
    if (typeof onDone === 'function') {
      onDone();
    }
  }, []);

  const stopListening = useCallback(() => {
    isListeningRef.current = false;
    setIsListening(false);
    clearSilenceTimer();
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch {}
    }
  }, [clearSilenceTimer]);

  const startListening = useCallback(() => {
    // Offline scripted mode
    if (isOfflineMode && offlineEngineRef.current) {
      isListeningRef.current = true;
      setIsListening(true);
      setTimeout(() => {
        const step = offlineEngineRef.current.simulateNextResponse();
        isListeningRef.current = false;
        setIsListening(false);
        if (step && onResultRef.current) {
          setTranscript(step.response);
          onResultRef.current(step.response, step.confidence || 0.95);
        }
      }, 900);
      return;
    }

    const SpeechRecognition = typeof window !== 'undefined'
      ? (window.SpeechRecognition || window.webkitSpeechRecognition)
      : null;
    if (!SpeechRecognition) {
      setIsSupported(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = language === 'ta' ? 'ta-IN' : 'hi-IN';

      recognition.onstart = () => {
        isListeningRef.current = true;
        setIsListening(true);
        resetSilenceTimer();
      };

      recognition.onresult = (event) => {
        resetSilenceTimer();
        const current = event.resultIndex;
        const resultTranscript = event.results[current][0].transcript;
        const confidence = event.results[current][0].confidence || 0.9;
        setTranscript(resultTranscript);

        if (event.results[current].isFinal) {
          isListeningRef.current = false;
          setIsListening(false);
          clearSilenceTimer();
          failureCountRef.current = 0;
          setFailureCount(0);
          if (onResultRef.current) {
            onResultRef.current(resultTranscript, confidence);
          }
        }
      };

      recognition.onerror = (event) => {
        isListeningRef.current = false;
        setIsListening(false);
        clearSilenceTimer();
        const nextCount = failureCountRef.current + 1;
        failureCountRef.current = nextCount;
        setFailureCount(nextCount);
        if (event.error === 'network') {
          setIsOfflineMode(true);
        }
        if (onErrorRef.current) {
          onErrorRef.current(event.error, nextCount);
        }
      };

      recognition.onend = () => {
        isListeningRef.current = false;
        setIsListening(false);
        clearSilenceTimer();
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      isListeningRef.current = false;
      setIsListening(false);
      const nextCount = failureCountRef.current + 1;
      failureCountRef.current = nextCount;
      setFailureCount(nextCount);
      if (onErrorRef.current) {
        onErrorRef.current(err.message || 'recognition_start_failed', nextCount);
      }
    }
  }, [language, isOfflineMode, resetSilenceTimer, clearSilenceTimer]);

  const recordFailure = useCallback((reason = 'low_confidence') => {
    const nextCount = failureCountRef.current + 1;
    failureCountRef.current = nextCount;
    setFailureCount(nextCount);
    return nextCount;
  }, []);

  const resetFailures = useCallback(() => {
    failureCountRef.current = 0;
    setFailureCount(0);
  }, []);

  const enableOfflineMode = useCallback((sampleFlowKey = 'hindiFever') => {
    offlineEngineRef.current = new OfflineSpeechEngine(sampleFlowKey);
    setIsOfflineMode(true);
  }, []);

  return {
    isListening,
    isSupported,
    transcript,
    failureCount,
    isOfflineMode,
    startListening,
    stopListening,
    speakText,
    recordFailure,
    resetFailures,
    enableOfflineMode
  };
}
