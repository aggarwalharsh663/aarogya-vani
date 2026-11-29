// Web Speech API SpeechRecognition hook for Aarogya Vani
// Enforces continuous=false, interimResults=true, no double starts on onend,
// hi-IN / ta-IN language hints, 6-second silence timeout, bilingual error reporting,
// and automatic nurse-assisted fallback triggers without ever switching to scripted sample data.

import { useState, useEffect, useRef, useCallback } from 'react';
import { getLanguageConfig } from '../../../voice-core/src/voiceCore.mjs';

export const LOW_CONFIDENCE_THRESHOLD = 0.55;
export const SILENCE_TIMEOUT_MS = 6000;

export function getBilingualErrorMessage(errCode, failureCount, langConfig) {
  if (errCode === 'not-allowed') {
    return langConfig.micDenied;
  }
  if (errCode === 'service-not-allowed') {
    return langConfig.serviceNotAllowed || langConfig.micDenied;
  }
  if (errCode === 'network') {
    return langConfig.networkError || langConfig.offlineNotice;
  }
  if (errCode === 'audio-capture') {
    return langConfig.audioCaptureError || langConfig.lowConfidence;
  }
  if (errCode === 'no-speech') {
    return failureCount >= 2
      ? (langConfig.noSpeechFallback || langConfig.twoFailuresSwitch)
      : langConfig.repromptSilence;
  }
  if (failureCount >= 2) {
    return langConfig.twoFailuresSwitch;
  }
  return langConfig.lowConfidence;
}

/**
 * Pure controller factory so Web Speech recognition logic can be unit-tested
 * with mocked window.SpeechRecognition in Node as well as in React.
 */
export function createSpeechRecognitionController({
  language = 'hi',
  getSpeechRecognition = () => (typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null),
  onListeningChange,
  onTranscript,
  onInterim,
  onResult,
  onLowConfidence,
  onSilenceTimeout,
  onError
} = {}) {
  let recognition = null;
  let silenceTimer = null;
  let isListening = false;
  let isActive = false;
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
    const langConfig = getLanguageConfig(language);

    if (!SpeechRecognition) {
      if (onError) onError('unsupported', failureCount, 'Please open this app in Google Chrome');
      return false;
    }

    // Prevent double-starts while recognition is already active
    if (isActive || isListening) {
      return false;
    }

    try {
      let receivedFinalResult = false;
      let receivedError = false;
      let stoppedManually = false;

      recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 3;
      // Language hint for rural Indian Hindi / Tamil accents
      recognition.lang = langConfig.speechLocale || (language === 'ta' ? 'ta-IN' : 'hi-IN');

      isActive = true;

      recognition.onstart = () => {
        setListening(true);
        resetSilenceTimer();
      };

      recognition.onresult = (event) => {
        resetSilenceTimer();
        const idx = event.resultIndex || 0;
        const alternative = event.results[idx][0];
        const text = alternative.transcript || '';
        // Chrome/Android often returns confidence=0 when acoustic scoring is unavailable
        const rawConfidence = typeof alternative.confidence === 'number' ? alternative.confidence : 0.9;
        const confidence = (rawConfidence === 0 && text.trim().length > 0) ? 0.85 : rawConfidence;

        if (onTranscript) onTranscript(text);

        if (event.results[idx].isFinal) {
          receivedFinalResult = true;
          isActive = false;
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
        } else if (onInterim) {
          onInterim(text);
        }
      };

      recognition.onerror = (event) => {
        receivedError = true;
        isActive = false;
        setListening(false);
        clearSilenceTimer();
        const errCode = event?.error || 'recognition_error';
        failureCount += 1;
        const userMessage = getBilingualErrorMessage(errCode, failureCount, langConfig);

        if (onError) onError(errCode, failureCount, userMessage);
      };

      // Clean up on onend — never double-start inside onend
      recognition.onend = () => {
        const wasListening = isListening;
        isActive = false;
        setListening(false);
        clearSilenceTimer();
        if (wasListening && !receivedFinalResult && !receivedError && !stoppedManually && onSilenceTimeout) {
          onSilenceTimeout();
        }
      };

      // Helper property for manual stop detection
      recognition._markManualStop = () => {
        stoppedManually = true;
      };

      recognition.start();
      return true;
    } catch (err) {
      isActive = false;
      setListening(false);
      clearSilenceTimer();
      failureCount += 1;
      const errCode = err?.name === 'NotAllowedError' ? 'not-allowed' : (err?.message || 'recognition_start_failed');
      if (onError) onError(errCode, failureCount, getBilingualErrorMessage(errCode, failureCount, langConfig));
      return false;
    }
  };

  const stop = () => {
    isActive = false;
    setListening(false);
    clearSilenceTimer();
    if (recognition) {
      try {
        recognition._markManualStop?.();
        recognition.stop();
      } catch {}
    }
  };

  const resetFailures = () => {
    failureCount = 0;
  };

  const getFailureCount = () => failureCount;

  const destroy = () => {
    clearSilenceTimer();
    isActive = false;
    isListening = false;
    if (recognition) {
      try {
        recognition._markManualStop?.();
        recognition.onstart = null;
        recognition.onresult = null;
        recognition.onerror = null;
        recognition.onend = null;
        recognition.abort();
      } catch {}
      recognition = null;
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
  onInterim,
  onResult,
  onLowConfidence,
  onSilenceTimeout,
  onError
} = {}) {
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(() => {
    if (typeof window === 'undefined') return true;
    return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  });
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [lastConfidence, setLastConfidence] = useState(null);
  const [lastError, setLastError] = useState(null);
  const [failureCount, setFailureCount] = useState(0);
  const [nurseAssistMode, setNurseAssistMode] = useState(false);

  const callbacksRef = useRef({ onInterim, onResult, onLowConfidence, onSilenceTimeout, onError });
  useEffect(() => {
    callbacksRef.current = { onInterim, onResult, onLowConfidence, onSilenceTimeout, onError };
  }, [onInterim, onResult, onLowConfidence, onSilenceTimeout, onError]);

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
      onInterim: (text) => {
        setInterimTranscript(text);
        callbacksRef.current.onInterim?.(text);
      },
      onResult: (text, confidence) => {
        setInterimTranscript('');
        setLastConfidence(confidence);
        setLastError(null);
        setFailureCount(0);
        callbacksRef.current.onResult?.(text, confidence);
      },
      onLowConfidence: (text, confidence, count, message) => {
        setInterimTranscript('');
        setLastConfidence(confidence);
        setLastError('low-confidence');
        setFailureCount(count);
        if (count >= 2) setNurseAssistMode(true);
        callbacksRef.current.onLowConfidence?.(text, confidence, count, message);
      },
      onSilenceTimeout: () => {
        setLastError('silence-timeout');
        callbacksRef.current.onSilenceTimeout?.();
      },
      onError: (errCode, count, message) => {
        setInterimTranscript('');
        setLastError(errCode);
        setFailureCount(count);
        if (
          errCode === 'not-allowed' ||
          errCode === 'service-not-allowed' ||
          errCode === 'network' ||
          errCode === 'audio-capture' ||
          count >= 2
        ) {
          setNurseAssistMode(true);
        }
        callbacksRef.current.onError?.(errCode, count, message);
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
    setLastError(null);
  }, []);

  return {
    isListening,
    isSupported,
    transcript,
    interimTranscript,
    lastConfidence,
    lastError,
    failureCount,
    nurseAssistMode,
    startListening,
    stopListening,
    resetFailures
  };
}
