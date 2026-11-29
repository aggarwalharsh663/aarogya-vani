/**
 * useVoiceSession(language)
 *
 * Primary voice intake session hook contract for Aarogya Vani.
 * Owned by Person B; consumed by Person C in UI screens.
 * Uses @aarogya-vani/voice-core for pure JS flow, slot extraction, red flags, and summaries,
 * and useSpeech.js as the internal Web Speech API / offline audio helper.
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import { useSpeech } from './useSpeech';
import {
  getLanguageConfig,
  nextQuestion,
  buildSummary,
  parseYesNo
} from '../../../voice-core/src';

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
  const [nurseAssistMode, setNurseAssistMode] = useState(false);

  const questionIndexRef = useRef(0);
  const askedCountRef = useRef(0);
  const extractedStateRef = useRef({});
  const awaitingCorrectionRef = useRef(false);
  const statusRef = useRef('idle');

  const updateStatus = useCallback((next) => {
    statusRef.current = next;
    setStatus(next);
  }, []);

  const speechHelperRef = useRef(null);

  const processPatientInput = useCallback((text, confidence = 1.0) => {
    const cfg = getLanguageConfig(language);
    const cleanText = typeof text === 'string' ? text.trim() : '';
    setTranscript(cleanText);
    updateStatus('thinking');

    // Handle confirmation or correction phase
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
        speechHelperRef.current?.speakText(rebuilt.patientReadback, language);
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
        speechHelperRef.current?.speakText(cfg.askCorrection, language, () => {
          updateStatus('listening');
          speechHelperRef.current?.startListening();
        });
        return;
      }

      // Unclear yes/no: rephrase gently
      updateStatus('speaking');
      speechHelperRef.current?.speakText(cfg.rephraseYesNo, language, () => {
        updateStatus('confirming');
        speechHelperRef.current?.startListening();
      });
      return;
    }

    // Normal intake turn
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
      speechHelperRef.current?.speakText(turnResult.alertText || cfg.urgentAlert, language);
      return;
    }

    if (turnResult.lowConfidence) {
      const count = speechHelperRef.current?.recordFailure('low_confidence') || 1;
      if (count >= 2) {
        setNurseAssistMode(true);
        setErrorMessage(cfg.twoFailuresSwitch);
        updateStatus('error');
        speechHelperRef.current?.speakText(cfg.twoFailuresSwitch, language);
      } else {
        setErrorMessage(cfg.lowConfidence);
        updateStatus('speaking');
        speechHelperRef.current?.speakText(cfg.lowConfidence, language, () => {
          updateStatus('listening');
          speechHelperRef.current?.startListening();
        });
      }
      return;
    }

    speechHelperRef.current?.resetFailures();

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
      speechHelperRef.current?.speakText(built.patientReadback, language);
      return;
    }

    questionIndexRef.current = turnResult.nextQuestionIndex;
    askedCountRef.current = turnResult.askedCount || (askedCountRef.current + 1);
    setCurrentQuestion(turnResult.nextQuestion);
    updateStatus('speaking');
    speechHelperRef.current?.speakText(turnResult.nextQuestion.text, language, () => {
      updateStatus('listening');
      speechHelperRef.current?.startListening();
    });
  }, [language, updateStatus]);

  const speechHelper = useSpeech({
    language,
    onResult: (text, confidence) => {
      processPatientInput(text, confidence);
    },
    onSilenceTimeout: () => {
      const cfg = getLanguageConfig(language);
      speechHelper.stopListening();
      updateStatus('speaking');
      speechHelper.speakText(cfg.repromptSilence, language, () => {
        updateStatus('listening');
        speechHelper.startListening();
      });
    },
    onError: (err, count) => {
      const cfg = getLanguageConfig(language);
      const isMicDenied = err === 'not-allowed' || err === 'service-not-allowed';
      if (isMicDenied) {
        setNurseAssistMode(true);
        setErrorMessage(cfg.micDenied);
        updateStatus('error');
        return;
      }
      if (count >= 2) {
        setNurseAssistMode(true);
        setErrorMessage(cfg.twoFailuresSwitch);
        updateStatus('error');
        speechHelper.speakText(cfg.twoFailuresSwitch, language);
        return;
      }
      setErrorMessage(cfg.lowConfidence);
      updateStatus('error');
    }
  });

  speechHelperRef.current = speechHelper;

  useEffect(() => {
    if (!speechHelper.isSupported) {
      setErrorMessage('Please open this app in Google Chrome');
      updateStatus('unsupported');
    }
  }, [speechHelper.isSupported, updateStatus]);

  const start = useCallback(() => {
    const cfg = getLanguageConfig(language);
    setErrorMessage(null);
    updateStatus('speaking');
    const prompt = questionIndexRef.current === 0 && askedCountRef.current === 0
      ? cfg.greeting
      : (currentQuestion?.text || cfg.greeting);
    speechHelper.speakText(prompt, language, () => {
      updateStatus('listening');
      speechHelper.startListening();
    });
  }, [language, currentQuestion, speechHelper, updateStatus]);

  const stop = useCallback(() => {
    speechHelper.stopListening();
    updateStatus('idle');
  }, [speechHelper, updateStatus]);

  const answerYesNo = useCallback((confirmed) => {
    const cfg = getLanguageConfig(language);
    if (confirmed) {
      awaitingCorrectionRef.current = false;
      updateStatus('done');
    } else {
      awaitingCorrectionRef.current = true;
      updateStatus('speaking');
      speechHelper.speakText(cfg.askCorrection, language, () => {
        updateStatus('listening');
        speechHelper.startListening();
      });
    }
  }, [language, speechHelper, updateStatus]);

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
    isOffline: speechHelper.isOfflineMode,
    nurseAssistMode,
    start,
    stop,
    answerYesNo,
    submitTyped,
    correctTranscript
  };
}

export default useVoiceSession;
