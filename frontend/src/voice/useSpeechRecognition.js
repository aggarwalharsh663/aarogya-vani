// Web Speech API SpeechRecognition hook for Aarogya Vani
// Supports language hints (hi-IN / ta-IN), confidence checks, 6-second silence re-prompt,
// 2-failure switch to nurse-assisted typing, mic denial, and offline/recognition error handling.

import { useState, useEffect, useRef, useCallback } from 'react';
import { getLanguageConfig } from '../../../voice-core/src/voiceCore.mjs';

export const LOW_CONFIDENCE_THRESHOLD = 0.55;
export const SILENCE_TIMEOUT_MS = 6000;

/**
 * Pure controller factory so Web Speech recognition logic can be unit-tested
 * with mocked window.SpeechRecognition in Node as well as in React.
 */
export function createSpeechRecognitionController({
  language = 'hi',
  getSpeechRecognition = () => (typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null),
  onListeningChange,
  onTranscript,
  onResult,
  onLowConfidence,
  onSilenceTimeout,
  onError,
  onOfflineDetected
} = {}) {
  let recognition = null;
  let silenceTimer = null;
  let isListening = false;
  let failureCount = 0;

  const clearSilenceTimer = () => {
    if (silenceTimer) {
      clearTimeout(silenceTimer);
      silenceTimer = null;
    }
  };

  const resetSilenceTimer = () => {
    clearSilenceTimer();
    silenceTimer = setTimeout(() => {
      if (isListening && onSilenceTimeout) {
        onSilenceTimeout();
      }
    }, SILENCE_TIMEOUT_MS);
  };

  const setListening = (val) => {
    isListening = val;
    if (onListeningChange) onListeningChange(val);
  };

  const start = () => {
    const SpeechRecognition = getSpeechRecognition();
    if (!SpeechRecognition) {
      if (onError) onError('unsupported', failureCount, 'Please open this app in Google Chrome');
      return false;
    }

    const langConfig = getLanguageConfig(language);

    // Abort any lingering instance to avoid InvalidStateError in Chrome
    if (recognition) {
      try {
        recognition.onstart = null;
        recognition.onresult = null;
        recognition.onerror = null;
        recognition.onend = null;
        recognition.abort();
      } catch {}
      recognition = null;
    }

    try {
      let receivedFinalResult = false;
      recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 3;
      // Language hint for rural Indian Hindi / Tamil accents
      recognition.lang = langConfig.speechLocale || (language === 'ta' ? 'ta-IN' : 'hi-IN');

      recognition.onstart = () => {
        setListening(true);
        resetSilenceTimer();
      };

      recognition.onresult = (event) => {
        resetSilenceTimer();
        const idx = event.resultIndex || 0;
        const alternative = event.results[idx][0];
        const text = alternative.transcript || '';
        // Chrome/Android often returns confidence=0 when confidence scoring is unavailable
        const rawConfidence = typeof alternative.confidence === 'number' ? alternative.confidence : 0.9;
        const confidence = (rawConfidence === 0 && text.trim().length > 0) ? 0.85 : rawConfidence;

        if (onTranscript) onTranscript(text);

        if (event.results[idx].isFinal) {
          receivedFinalResult = true;
          setListening(false);
          clearSilenceTimer();

          if (confidence < LOW_CONFIDENCE_THRESHOLD) {
            failureCount += 1;
            if (onLowConfidence) {
              onLowConfidence(text, confidence, failureCount, langConfig.lowConfidence);
            }
            return;
          }

          failureCount = 0;
          if (onResult) onResult(text, confidence);
        }
      };

      recognition.onerror = (event) => {
        receivedFinalResult = true;
        setListening(false);
        clearSilenceTimer();
        const errCode = event?.error || 'recognition_error';
        failureCount += 1;

        if (errCode === 'network' && onOfflineDetected) {
          onOfflineDetected();
        }

        let userMessage = langConfig.lowConfidence;
        if (errCode === 'not-allowed' || errCode === 'service-not-allowed') {
          userMessage = langConfig.micDenied;
        } else if (errCode === 'network') {
          userMessage = langConfig.offlineNotice;
        } else if (failureCount >= 2) {
          userMessage = langConfig.twoFailuresSwitch;
        }

        if (onError) onError(errCode, failureCount, userMessage);
      };

      recognition.onend = () => {
        const wasListening = isListening;
        setListening(false);
        clearSilenceTimer();
        // If Chrome VAD ended recognition without emitting a final result or error, notify via onSilenceTimeout
        if (wasListening && !receivedFinalResult && onSilenceTimeout) {
          onSilenceTimeout();
        }
      };

      recognition.start();
      return true;
    } catch (err) {
      setListening(false);
      clearSilenceTimer();
      failureCount += 1;
      if (onError) onError(err?.message || 'recognition_start_failed', failureCount, langConfig.lowConfidence);
      return false;
    }
  };

  const stop = () => {
    setListening(false);
    clearSilenceTimer();
    if (recognition) {
      try { recognition.stop(); } catch {}
    }
  };

  const resetFailures = () => {
    failureCount = 0;
  };

  const getFailureCount = () => failureCount;

  const destroy = () => {
    clearSilenceTimer();
    isListening = false;
    if (recognition) {
      try { recognition.abort(); } catch {}
    }
  };

  return {
    start,
    stop,
    resetFailures,
    getFailureCount,
    destroy
  };
}

export function useSpeechRecognition({
  language = 'hi',
  onResult,
  onLowConfidence,
  onSilenceTimeout,
  onError,
  onOfflineDetected
} = {}) {
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(() => {
    if (typeof window === 'undefined') return true;
    return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  });
  const [transcript, setTranscript] = useState('');
  const [failureCount, setFailureCount] = useState(0);
  const [nurseAssistMode, setNurseAssistMode] = useState(false);

  const callbacksRef = useRef({ onResult, onLowConfidence, onSilenceTimeout, onError, onOfflineDetected });
  useEffect(() => {
    callbacksRef.current = { onResult, onLowConfidence, onSilenceTimeout, onError, onOfflineDetected };
  }, [onResult, onLowConfidence, onSilenceTimeout, onError, onOfflineDetected]);

  const controllerRef = useRef(null);

  useEffect(() => {
    const supported = typeof window !== 'undefined'
      ? Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)
      : true;
    setIsSupported(supported);

    const controller = createSpeechRecognitionController({
      language,
      onListeningChange: (listening) => setIsListening(listening),
      onTranscript: (text) => setTranscript(text),
      onResult: (text, confidence) => {
        setFailureCount(0);
        callbacksRef.current.onResult?.(text, confidence);
      },
      onLowConfidence: (text, confidence, count, message) => {
        setFailureCount(count);
        if (count >= 2) setNurseAssistMode(true);
        callbacksRef.current.onLowConfidence?.(text, confidence, count, message);
      },
      onSilenceTimeout: () => {
        callbacksRef.current.onSilenceTimeout?.();
      },
      onError: (errCode, count, message) => {
        setFailureCount(count);
        if (errCode === 'not-allowed' || errCode === 'service-not-allowed' || count >= 2) {
          setNurseAssistMode(true);
        }
        callbacksRef.current.onError?.(errCode, count, message);
      },
      onOfflineDetected: () => {
        callbacksRef.current.onOfflineDetected?.();
      }
    });

    controllerRef.current = controller;
    return () => controller.destroy();
  }, [language]);

  const startListening = useCallback(() => controllerRef.current?.start() || false, []);
  const stopListening = useCallback(() => controllerRef.current?.stop(), []);
  const resetFailures = useCallback(() => {
    controllerRef.current?.resetFailures();
    setFailureCount(0);
  }, []);

  return {
    isListening,
    isSupported,
    transcript,
    failureCount,
    nurseAssistMode,
    startListening,
    stopListening,
    resetFailures
  };
}
