// Compatibility wrapper over useSpeechRecognition, useSpeechSynthesis, and OfflineSpeechEngine
import { useState, useRef, useCallback, useEffect } from 'react';
import { useSpeechRecognition } from './useSpeechRecognition';
import { useSpeechSynthesis } from './useSpeechSynthesis';
import { OfflineSpeechEngine } from './offlineEngine';

export function useSpeech({ language = 'hi', onResult, onLowConfidence, onSilenceTimeout, onError }) {
  const [isOfflineMode, setIsOfflineMode] = useState(() => (typeof navigator !== 'undefined' ? !navigator.onLine : false));
  const [offlineTranscript, setOfflineTranscript] = useState('');
  const [offlineListening, setOfflineListening] = useState(false);
  const offlineEngineRef = useRef(null);

  const synthesis = useSpeechSynthesis(language);
  const recognition = useSpeechRecognition({
    language,
    onResult,
    onLowConfidence,
    onSilenceTimeout,
    onError,
    onOfflineDetected: () => setIsOfflineMode(true)
  });

  useEffect(() => {
    const onOffline = () => setIsOfflineMode(true);
    const onOnline = () => setIsOfflineMode(false);
    if (typeof window !== 'undefined') {
      window.addEventListener('offline', onOffline);
      window.addEventListener('online', onOnline);
    }
    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('offline', onOffline);
        window.removeEventListener('online', onOnline);
      }
    };
  }, []);

  const startListening = useCallback(() => {
    if (isOfflineMode && offlineEngineRef.current) {
      setOfflineListening(true);
      setTimeout(() => {
        const step = offlineEngineRef.current.simulateNextResponse();
        setOfflineListening(false);
        if (step && onResult) {
          setOfflineTranscript(step.response);
          onResult(step.response, step.confidence || 0.95);
        }
      }, 900);
      return true;
    }
    return recognition.startListening();
  }, [isOfflineMode, recognition, onResult]);

  const stopListening = useCallback(() => {
    setOfflineListening(false);
    recognition.stopListening();
  }, [recognition]);

  const speakText = useCallback((text, langCode = language, onDone) => {
    return synthesis.speak(text, langCode, onDone);
  }, [synthesis, language]);

  const enableOfflineMode = useCallback((sampleFlowKey = 'hindiFever') => {
    offlineEngineRef.current = new OfflineSpeechEngine(sampleFlowKey);
    setIsOfflineMode(true);
  }, []);

  return {
    isListening: offlineListening || recognition.isListening,
    isSupported: recognition.isSupported,
    transcript: offlineTranscript || recognition.transcript,
    failureCount: recognition.failureCount,
    nurseAssistMode: recognition.nurseAssistMode,
    isOfflineMode,
    hasVoice: synthesis.hasVoice,
    textFallback: synthesis.textFallback,
    startListening,
    stopListening,
    speakText,
    resetFailures: recognition.resetFailures,
    enableOfflineMode
  };
}
