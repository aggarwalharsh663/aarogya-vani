/**
 * useVoiceSession(language)
 * 
 * Primary voice intake session hook contract for Aarogya Vani.
 * Owned by Person B for speech & state orchestration; consumed by Person C in UI screens.
 * Uses useSpeech.js as an internal audio/Web Speech helper.
 */

import { useState, useCallback, useEffect } from 'react';
import { useSpeech } from './useSpeech';

export function useVoiceSession(language = 'hi') {
  const [status, setStatus] = useState('idle'); // 'idle' | 'listening' | 'thinking' | 'speaking' | 'urgent' | 'confirming' | 'done' | 'error' | 'unsupported'
  const [transcript, setTranscript] = useState('');
  const [currentQuestion, setCurrentQuestion] = useState({
    id: 'chiefComplaint',
    text: language === 'ta'
      ? 'வணக்கம். உங்களுக்கு என்ன பிரச்சனை அல்லது உடல் உபாதை என்று கூறுங்கள்.'
      : 'नमस्ते। मुझे बताइए कि आपको क्या परेशानी हो रही है?',
    shortText: language === 'ta' ? 'பிரச்சனை' : 'समस्या'
  });
  const [urgent, setUrgent] = useState(false);
  const [summary, setSummary] = useState(null);
  const [readback, setReadback] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);
  const [isOffline, setIsOffline] = useState(false);
  const [nurseAssistMode, setNurseAssistMode] = useState(false);

  // Internal audio helper
  const speechHelper = useSpeech({
    language,
    onResult: (text, confidence) => {
      setTranscript(text);
      setStatus('thinking');
      // Red-flag check simulation
      const lower = text.toLowerCase();
      if (/chest|chhati|seene|nenju|breathing|saans|moochu|faint|behosh|bleeding|khoon/.test(lower) &&
          /pain|dard|vali|sweat|pasina|takleef|gir|blood|heavy/.test(lower)) {
        setUrgent(true);
        setStatus('urgent');
        return;
      }
      setStatus('idle');
    },
    onError: (err, count) => {
      setErrorMessage(typeof err === 'string' ? err : 'Speech recognition error');
      if (count >= 2) {
        setNurseAssistMode(true);
      }
      setStatus('error');
    }
  });

  useEffect(() => {
    if (!speechHelper.isSupported) {
      setStatus('unsupported');
    }
  }, [speechHelper.isSupported]);

  const start = useCallback(() => {
    setErrorMessage(null);
    setStatus('listening');
    speechHelper.startListening();
  }, [speechHelper]);

  const stop = useCallback(() => {
    speechHelper.stopListening();
    setStatus('idle');
  }, [speechHelper]);

  const answerYesNo = useCallback((confirmed) => {
    if (confirmed) {
      setStatus('done');
    } else {
      setStatus('listening');
    }
  }, []);

  const submitTyped = useCallback((text) => {
    setTranscript(text);
    setStatus('thinking');
    // Normal intake flow continuation
    setTimeout(() => {
      setStatus('confirming');
    }, 500);
  }, []);

  const correctTranscript = useCallback((text) => {
    setTranscript(text);
  }, []);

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
    start,
    stop,
    answerYesNo,
    submitTyped,
    correctTranscript
  };
}

export default useVoiceSession;
