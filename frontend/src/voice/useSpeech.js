// Speech recognition and synthesis hook
// Primary: Web Speech API (SpeechRecognition + speechSynthesis)
// Fallback: Offline scripted engine or nurse-assisted typing after 2 failures

import { useState, useEffect, useRef, useCallback } from 'react';
import { OfflineSpeechEngine } from './offlineEngine';

export function useSpeech({ language = 'hi', onResult, onSilenceTimeout, onError }) {
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(true);
  const [transcript, setTranscript] = useState('');
  const [failureCount, setFailureCount] = useState(0);
  const [isOfflineMode, setIsOfflineMode] = useState(false);

  const recognitionRef = useRef(null);
  const silenceTimerRef = useRef(null);
  const offlineEngineRef = useRef(null);

  // Check browser speech recognition support
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setIsSupported(false);
    }
  }, []);

  // Clean silence timer
  const resetSilenceTimer = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
    }
    silenceTimerRef.current = setTimeout(() => {
      if (isListening && onSilenceTimeout) {
        onSilenceTimeout();
      }
    }, 6000); // 6-second silence timeout
  }, [isListening, onSilenceTimeout]);

  // Text-To-Speech (SpeechSynthesis)
  const speakText = useCallback((text, langCode = 'hi') => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = langCode === 'ta' ? 'ta-IN' : 'hi-IN';
      utterance.rate = 0.85; // Speak slowly for rural elder accessibility
      window.speechSynthesis.speak(utterance);
    }
  }, []);

  // Start Speech Recognition
  const startListening = useCallback(() => {
    if (isOfflineMode && offlineEngineRef.current) {
      setIsListening(true);
      setTimeout(() => {
        const step = offlineEngineRef.current.simulateNextResponse();
        setIsListening(false);
        if (step && onResult) {
          setTranscript(step.response);
          onResult(step.response, step.confidence || 0.95);
        }
      }, 1500);
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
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
          setIsListening(false);
          setFailureCount(0);
          if (onResult) {
            onResult(resultTranscript, confidence);
          }
        }
      };

      recognition.onerror = (event) => {
        setIsListening(false);
        const newCount = failureCount + 1;
        setFailureCount(newCount);
        if (onError) {
          onError(event.error, newCount);
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        if (silenceTimerRef.current) {
          clearTimeout(silenceTimerRef.current);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      setIsListening(false);
      setFailureCount((prev) => prev + 1);
    }
  }, [language, isOfflineMode, failureCount, onResult, onError, resetSilenceTimer]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsListening(false);
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
    }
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
    enableOfflineMode
  };
}
