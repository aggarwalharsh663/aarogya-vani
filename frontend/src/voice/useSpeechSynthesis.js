// Web Speech API SpeechSynthesis hook for Aarogya Vani
// Speaks slowly (rate 0.85), handles late getVoices() via voiceschanged, picks best voice for hi-IN / ta-IN,
// and falls back cleanly to large text-only prompt when no matching voice is installed.

import { useState, useEffect, useCallback, useRef } from 'react';
import { getLanguageConfig } from '../../../voice-core/src/voiceCore.mjs';

export const DEFAULT_SPEECH_RATE = 0.85;

/**
 * Counts how many voices match the target language ('hi' or 'ta').
 */
export function countVoicesForLanguage(voices = [], language = 'hi') {
  if (!Array.isArray(voices) || voices.length === 0) return 0;
  const cfg = getLanguageConfig(language);
  const shortCode = (cfg.code || 'hi').toLowerCase();
  return voices.filter(v => (v.lang || '').toLowerCase().startsWith(shortCode)).length;
}

/**
 * Picks the best matching SpeechSynthesisVoice for a target locale (e.g. 'hi-IN', 'ta-IN').
 * Prefers exact locale matches + Google/Microsoft natural voices before generic prefix matches.
 */
export function selectVoiceForLanguage(voices = [], language = 'hi') {
  if (!Array.isArray(voices) || voices.length === 0) return null;
  const cfg = getLanguageConfig(language);
  const targetLocale = (cfg.speechLocale || (language === 'ta' ? 'ta-IN' : 'hi-IN')).toLowerCase();
  const shortCode = (cfg.code || 'hi').toLowerCase();

  const exactMatches = voices.filter(v => (v.lang || '').toLowerCase() === targetLocale);
  if (exactMatches.length > 0) {
    const preferred = exactMatches.find(v => /google|microsoft|natural/i.test(v.name || ''));
    return preferred || exactMatches[0];
  }

  const prefixMatches = voices.filter(v => (v.lang || '').toLowerCase().startsWith(shortCode));
  if (prefixMatches.length > 0) {
    return prefixMatches[0];
  }

  return null;
}

/**
 * Pure controller factory so synthesis logic & voice fallback can be unit-tested in Node.
 */
export function createSpeechSynthesisController({
  getSynth = () => (typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null),
  getUtteranceCtor = () => (typeof window !== 'undefined' ? window.SpeechSynthesisUtterance : null),
  onSpeakingChange,
  onTextFallbackChange,
  onVoicesLoaded
} = {}) {
  let activeUtterance = null;
  let safetyTimer = null;

  const clearTimers = () => {
    if (safetyTimer) {
      clearTimeout(safetyTimer);
      safetyTimer = null;
    }
    activeUtterance = null;
  };

  const getAvailableVoices = () => {
    const synth = getSynth();
    const voices = synth && typeof synth.getVoices === 'function' ? synth.getVoices() : [];
    if (onVoicesLoaded) onVoicesLoaded(voices);
    return voices;
  };

  const speak = (text, language = 'hi', onDone) => {
    clearTimers();
    if (!text || typeof text !== 'string') {
      if (typeof onDone === 'function') onDone();
      return { spoken: false, hasVoice: false, textFallback: null, voicesForLangCount: 0 };
    }

    const synth = getSynth();
    const UtteranceCtor = getUtteranceCtor();
    const cfg = getLanguageConfig(language);

    if (!synth || !UtteranceCtor) {
      if (onTextFallbackChange) onTextFallbackChange(text);
      if (typeof onDone === 'function') onDone();
      return { spoken: false, hasVoice: false, textFallback: text, voicesForLangCount: 0 };
    }

    const voices = getAvailableVoices();
    const voicesForLangCount = countVoicesForLanguage(voices, language);
    const matchedVoice = selectVoiceForLanguage(voices, language);
    const hasVoice = Boolean(matchedVoice);

    // If no regional voice is installed, run cleanly in text-only mode instead of gibberish English TTS
    if (!hasVoice) {
      if (onTextFallbackChange) onTextFallbackChange(text);
      if (onSpeakingChange) onSpeakingChange(false);
      if (typeof onDone === 'function') onDone();
      return { spoken: false, hasVoice: false, voiceName: null, textFallback: text, voicesForLangCount };
    }

    if (onTextFallbackChange) {
      onTextFallbackChange(null);
    }

    try {
      if (synth.speaking || synth.pending) {
        synth.cancel();
      }
      const utterance = new UtteranceCtor(text);
      activeUtterance = utterance;
      utterance.lang = cfg.speechLocale || (language === 'ta' ? 'ta-IN' : 'hi-IN');
      utterance.rate = DEFAULT_SPEECH_RATE;
      utterance.voice = matchedVoice;

      if (onSpeakingChange) onSpeakingChange(true);

      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        clearTimers();
        if (onSpeakingChange) onSpeakingChange(false);
        if (typeof onDone === 'function') onDone();
      };

      utterance.onend = finish;
      utterance.onerror = () => {
        if (onTextFallbackChange) onTextFallbackChange(text);
        finish();
      };

      const estimatedMs = Math.min(20000, Math.max(4000, text.length * 140));
      safetyTimer = setTimeout(finish, estimatedMs);
      if (typeof safetyTimer.unref === 'function') {
        safetyTimer.unref();
      }

      synth.speak(utterance);
      return { spoken: true, hasVoice: true, voiceName: matchedVoice.name || null, textFallback: null, voicesForLangCount };
    } catch {
      clearTimers();
      if (onSpeakingChange) onSpeakingChange(false);
      if (onTextFallbackChange) onTextFallbackChange(text);
      if (typeof onDone === 'function') onDone();
      return { spoken: false, hasVoice: false, textFallback: text, voicesForLangCount };
    }
  };

  const stop = () => {
    clearTimers();
    const synth = getSynth();
    if (synth && typeof synth.cancel === 'function') {
      try { synth.cancel(); } catch {}
    }
    if (onSpeakingChange) onSpeakingChange(false);
  };

  return { speak, stop, getAvailableVoices };
}

export function useSpeechSynthesis(language = 'hi') {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [hasVoice, setHasVoice] = useState(false);
  const [voicesForLangCount, setVoicesForLangCount] = useState(0);
  const [selectedVoiceName, setSelectedVoiceName] = useState(null);
  const [textFallback, setTextFallback] = useState(null);

  const controllerRef = useRef(null);

  useEffect(() => {
    const refreshVoices = (explicitVoices) => {
      const voices = Array.isArray(explicitVoices)
        ? explicitVoices
        : (typeof window !== 'undefined' && 'speechSynthesis' in window
          ? window.speechSynthesis.getVoices()
          : []);
      const count = countVoicesForLanguage(voices, language);
      const matched = selectVoiceForLanguage(voices, language);
      setVoicesForLangCount(count);
      setHasVoice(Boolean(matched));
      setSelectedVoiceName(matched?.name || null);
    };

    refreshVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const onVoicesChanged = () => refreshVoices();
      window.speechSynthesis.addEventListener?.('voiceschanged', onVoicesChanged);
      controllerRef.current = createSpeechSynthesisController({
        onSpeakingChange: (speaking) => setIsSpeaking(speaking),
        onTextFallbackChange: (fallback) => setTextFallback(fallback),
        onVoicesLoaded: (voices) => refreshVoices(voices)
      });
      return () => {
        window.speechSynthesis.removeEventListener?.('voiceschanged', onVoicesChanged);
        controllerRef.current?.stop();
      };
    }

    controllerRef.current = createSpeechSynthesisController({
      onSpeakingChange: (speaking) => setIsSpeaking(speaking),
      onTextFallbackChange: (fallback) => setTextFallback(fallback),
      onVoicesLoaded: (voices) => refreshVoices(voices)
    });
    return () => {
      controllerRef.current?.stop();
    };
  }, [language]);

  const speak = useCallback((text, langOverride, onDone) => {
    return controllerRef.current?.speak(text, langOverride || language, onDone);
  }, [language]);

  const stopSpeaking = useCallback(() => {
    controllerRef.current?.stop();
  }, []);

  return {
    isSpeaking,
    hasVoice,
    voicesForLangCount,
    selectedVoiceName,
    textFallback,
    speak,
    stopSpeaking
  };
}
