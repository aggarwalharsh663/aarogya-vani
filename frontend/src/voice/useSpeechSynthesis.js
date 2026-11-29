// Web Speech API SpeechSynthesis hook for Aarogya Vani
// Speaks slowly (rate 0.85), picks the matching regional voice (hi-IN / ta-IN),
// and falls back to displaying text clearly when no TTS voice is available.

import { useState, useEffect, useCallback, useRef } from 'react';
import { getLanguageConfig } from '../../../voice-core/src/voiceCore.mjs';

export const DEFAULT_SPEECH_RATE = 0.85;

/**
 * Picks the best matching SpeechSynthesisVoice for a target locale (e.g. 'hi-IN', 'ta-IN').
 */
export function selectVoiceForLanguage(voices = [], language = 'hi') {
  if (!Array.isArray(voices) || voices.length === 0) return null;
  const cfg = getLanguageConfig(language);
  const targetLocale = (cfg.speechLocale || (language === 'ta' ? 'ta-IN' : 'hi-IN')).toLowerCase();
  const shortCode = (cfg.code || 'hi').toLowerCase();

  // Exact locale match (e.g. 'hi-IN' or 'ta-IN')
  const exact = voices.find(v => (v.lang || '').toLowerCase() === targetLocale);
  if (exact) return exact;

  // Prefix match (e.g. 'hi' or 'ta')
  const prefix = voices.find(v => (v.lang || '').toLowerCase().startsWith(shortCode));
  if (prefix) return prefix;

  return null;
}

/**
 * Pure controller factory so synthesis logic & voice fallback can be unit-tested in Node.
 */
export function createSpeechSynthesisController({
  getSynth = () => (typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null),
  getUtteranceCtor = () => (typeof window !== 'undefined' ? window.SpeechSynthesisUtterance : null),
  onSpeakingChange,
  onTextFallbackChange
} = {}) {
  // Retain active utterance & safety timer to prevent Chrome GC bug and hung onend events
  let activeUtterance = null;
  let safetyTimer = null;

  const clearTimers = () => {
    if (safetyTimer) {
      clearTimeout(safetyTimer);
      safetyTimer = null;
    }
    activeUtterance = null;
  };

  const speak = (text, language = 'hi', onDone) => {
    clearTimers();
    if (!text || typeof text !== 'string') {
      if (typeof onDone === 'function') onDone();
      return { spoken: false, textFallback: null };
    }

    const synth = getSynth();
    const UtteranceCtor = getUtteranceCtor();
    const cfg = getLanguageConfig(language);

    if (!synth || !UtteranceCtor) {
      if (onTextFallbackChange) onTextFallbackChange(text);
      if (typeof onDone === 'function') onDone();
      return { spoken: false, hasVoice: false, textFallback: text };
    }

    const voices = typeof synth.getVoices === 'function' ? synth.getVoices() : [];
    const matchedVoice = selectVoiceForLanguage(voices, language);
    const hasVoice = Boolean(matchedVoice);

    // Always expose text fallback when no matching regional voice is available
    if (onTextFallbackChange) {
      onTextFallbackChange(hasVoice ? null : text);
    }

    try {
      if (synth.speaking || synth.pending) {
        synth.cancel();
      }
      const utterance = new UtteranceCtor(text);
      activeUtterance = utterance;
      utterance.lang = cfg.speechLocale || (language === 'ta' ? 'ta-IN' : 'hi-IN');
      utterance.rate = DEFAULT_SPEECH_RATE;
      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }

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

      // Safety timeout in case browser speechSynthesis hangs without firing onend
      const estimatedMs = Math.min(20000, Math.max(4000, text.length * 140));
      safetyTimer = setTimeout(finish, estimatedMs);
      if (typeof safetyTimer.unref === 'function') {
        safetyTimer.unref();
      }

      synth.speak(utterance);
      return { spoken: true, hasVoice, voiceName: matchedVoice?.name || null, textFallback: hasVoice ? null : text };
    } catch {
      clearTimers();
      if (onSpeakingChange) onSpeakingChange(false);
      if (onTextFallbackChange) onTextFallbackChange(text);
      if (typeof onDone === 'function') onDone();
      return { spoken: false, hasVoice: false, textFallback: text };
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

  return { speak, stop };
}

export function useSpeechSynthesis(language = 'hi') {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [hasVoice, setHasVoice] = useState(false);
  const [textFallback, setTextFallback] = useState(null);

  const controllerRef = useRef(null);

  useEffect(() => {
    const refreshVoices = () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const voices = window.speechSynthesis.getVoices();
        setHasVoice(Boolean(selectVoiceForLanguage(voices, language)));
      } else {
        setHasVoice(false);
      }
    };

    refreshVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices);
    }

    controllerRef.current = createSpeechSynthesisController({
      onSpeakingChange: (speaking) => setIsSpeaking(speaking),
      onTextFallbackChange: (fallback) => setTextFallback(fallback)
    });

    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.removeEventListener?.('voiceschanged', refreshVoices);
      }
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
    textFallback,
    speak,
    stopSpeaking
  };
}
