// Web Speech API SpeechSynthesis hook for Aarogya Vani
//
// KEY DESIGN: voice is chosen ONCE per language per session and pinned.
// Every utterance reuses the exact same SpeechSynthesisVoice object (by voiceURI).
// A late voiceschanged event does NOT switch voices; it only fires if the pinned
// voice has disappeared from the new list (and even then it only logs a debug line
// and picks the best available, never silently switching mid-utterance).
//
// On failure: retry the same utterance once with the same voice; if it still fails,
// show text-only fallback for that sentence and keep the pin.

import { useState, useEffect, useCallback, useRef } from 'react';
import { getLanguageConfig } from '../../../voice-core/src/voiceCore.mjs';

export const DEFAULT_SPEECH_RATE = 0.85;

// ---------------------------------------------------------------------------
// Lang normalisation
// ---------------------------------------------------------------------------
function normaliseBcp47Tag(raw = '') {
  const parts = String(raw).trim().replace(/_/g, '-').split('-').filter(Boolean);
  if (parts.length === 0) return '';
  const lang = parts[0].toLowerCase();
  if (parts.length === 1) return lang;
  return [lang, parts[1].toUpperCase(), ...parts.slice(2)].join('-');
}

/**
 * Normalise any lang string to BCP-47 (hi-IN / ta-IN when no region is given).
 * Normalises case and separators (hi_in -> hi-IN) while keeping explicit regions (hi-FJ -> hi-FJ).
 */
export function normaliseLang(raw = '') {
  const tag = normaliseBcp47Tag(raw);
  if (!tag) return 'hi-IN';
  if (tag === 'hi') return 'hi-IN';
  if (tag === 'ta') return 'ta-IN';
  return tag;
}

/**
 * Strip English nurse guidance (e.g. "(Nurse: ...)" or "(Nurse)") and transliterate
 * common medical abbreviations so TTS speaks native-script sentences only.
 */
export function sanitizeTtsText(text = '', language = 'hi') {
  if (!text || typeof text !== 'string') return '';
  const primaryLang = normaliseBcp47Tag(language).split('-')[0];
  let cleaned = text
    .replace(/\(\s*Nurse\s*:[^)]*\)/gi, '')
    .replace(/\(\s*Nurse\s*\)/gi, '');

  if (primaryLang === 'ta') {
    cleaned = cleaned.replace(/\bBP\b/gi, 'பிபி');
  } else {
    cleaned = cleaned.replace(/\bBP\b/gi, 'बीपी');
  }

  return cleaned.replace(/\s{2,}/g, ' ').trim();
}

// ---------------------------------------------------------------------------
// Voice counting (kept for debug panel)
// ---------------------------------------------------------------------------
export function countVoicesForLanguage(voices = [], language = 'hi') {
  if (!Array.isArray(voices) || voices.length === 0) return 0;
  const cfg = getLanguageConfig(language);
  const shortCode = (cfg.code || 'hi').toLowerCase();
  return voices.filter(v => (v.lang || '').toLowerCase().startsWith(shortCode)).length;
}

// ---------------------------------------------------------------------------
// Deterministic voice ranking
// ---------------------------------------------------------------------------
/**
 * Voice ranking for a target locale.
 *
 * Priority (documented):
 *   1. Exact lang match (e.g. 'hi-IN' === 'hi-IN').
 *   2. Within exact matches, preferred family first:
 *        hi-IN → Microsoft Hemant, Microsoft Kalpana, Google हिन्दी
 *        ta-IN → Microsoft Valluvar, Google தமிழ்
 *   3. Prefer localService=true (stable on weak networks) over online Google TTS.
 *   4. Fallback: prefix match (voice.lang starts with 'hi' or 'ta').
 *   5. Tie-break: sort by voiceURI ascending (stable, deterministic).
 */
export function selectVoiceForLanguage(voices = [], language = 'hi') {
  if (!Array.isArray(voices) || voices.length === 0) return null;

  const cfg = getLanguageConfig(language);
  const targetLocale = normaliseLang(cfg.speechLocale || (language === 'ta' ? 'ta-IN' : 'hi-IN'));
  const shortCode = (cfg.code || 'hi').toLowerCase();

  // Preferred family patterns per language
  const PREFERRED_PATTERNS = {
    'hi-IN': [/microsoft hemant/i, /microsoft kalpana/i, /google\s+हिन्दी/i, /google\s+hindi/i],
    'ta-IN': [/microsoft valluvar/i, /google\s+தமிழ்/i, /google\s+tamil/i]
  };
  const preferredList = PREFERRED_PATTERNS[targetLocale] || [];

  // Score a single voice (lower = better):
  //   0   = exact locale match (hi-IN / ta-IN)
  //   100 = language-only match (hi / ta)
  //   200 = different region (e.g. hi-FJ / ta-SG)
  const score = (v) => {
    const vTag = normaliseBcp47Tag(v.lang || '');
    const isExact = vTag === targetLocale;
    const isLangOnly = !isExact && vTag === shortCode;
    const isOtherRegion = !isExact && !isLangOnly && vTag.startsWith(`${shortCode}-`);
    if (!isExact && !isLangOnly && !isOtherRegion) return 9999;

    let s = isExact ? 0 : isLangOnly ? 100 : 200;
    // Preferred family bonus (lower index → better score)
    const famIdx = preferredList.findIndex(re => re.test(v.name || ''));
    if (famIdx >= 0) s += famIdx;        // e.g. 0,1,2…
    else s += preferredList.length + 10; // unknown family goes below preferred list
    // Prefer localService for stability on weak networks
    if (!v.localService) s += 50;
    return s;
  };

  const candidates = [...voices].sort((a, b) => {
    const ds = score(a) - score(b);
    if (ds !== 0) return ds;
    // tie-break by voiceURI for determinism
    return (a.voiceURI || a.name || '').localeCompare(b.voiceURI || b.name || '');
  });

  const best = candidates[0];
  return score(best) < 9999 ? best : null;
}

// ---------------------------------------------------------------------------
// createSpeechSynthesisController
// ---------------------------------------------------------------------------
/**
 * Pure controller factory (testable in Node without a DOM).
 *
 * Session-pinning contract:
 *   - pinVoiceForLanguage(language) selects & pins the voice for that language.
 *     Call it once at session start (after voices are available).
 *   - speak(text, language, onDone) always uses the pinned voice for `language`.
 *     It NEVER re-runs selection per utterance.
 *   - On voiceschanged after pinning: if the pinned voice is still in the new list
 *     (matched by voiceURI), keep it. If it has disappeared, re-pin to best available
 *     and emit onDebugVoiceSwitch so the debug panel can note it.
 *   - On utterance error: retry once with the same voice; if still failing, call
 *     onTextFallbackChange and keep the pin.
 */
export function createSpeechSynthesisController({
  getSynth = () => (typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null),
  getUtteranceCtor = () => (typeof window !== 'undefined' ? window.SpeechSynthesisUtterance : null),
  onSpeakingChange,
  onTextFallbackChange,
  onVoicesLoaded,
  onDebugVoiceSwitch,   // (reason, oldURI, newURI) → debug only
  onUtteranceLogged,    // (voiceName, voiceURI, text) → debug panel last-5 log
  getTimeoutMs = (text) => Math.min(20000, Math.max(4000, text.length * 140)),
  cancelPollMs = 25,
  cancelMaxWaitMs = 500
} = {}) {
  let activeUtterance = null;
  let currentUtteranceId = 0;
  let safetyTimer = null;
  let recoveryTimer = null;
  let cancelVoicesWait = null;

  // Per-language pin map: lang → { voice, voiceURI, name, lang, localService }
  const pinnedVoices = {}; // e.g. { 'hi': <pinInfo>, 'ta': <pinInfo> }

  // Last-5 utterances log for the debug panel
  const utteranceLog = [];
  const MAX_LOG = 5;

  const logUtterance = (voiceName, voiceURI, text) => {
    utteranceLog.push({ voiceName, voiceURI, text: (text || '').slice(0, 60), ts: Date.now() });
    if (utteranceLog.length > MAX_LOG) utteranceLog.shift();
    if (typeof onUtteranceLogged === 'function') onUtteranceLogged([...utteranceLog]);
  };

  const clearTimers = () => {
    currentUtteranceId += 1;
    if (safetyTimer) { clearTimeout(safetyTimer); safetyTimer = null; }
    if (recoveryTimer) { clearTimeout(recoveryTimer); recoveryTimer = null; }
    if (cancelVoicesWait) { cancelVoicesWait(); cancelVoicesWait = null; }
    if (activeUtterance) {
      activeUtterance.onend = null;
      activeUtterance.onerror = null;
      activeUtterance = null;
    }
  };

  const getSynthVoices = () => {
    const synth = getSynth();
    const voices = synth && typeof synth.getVoices === 'function' ? synth.getVoices() : [];
    if (onVoicesLoaded) onVoicesLoaded(voices);
    return voices;
  };

  /**
   * Pin the best voice for `language`. Returns the pin info or null.
   * If already pinned AND the pinned voiceURI still exists in current voices, keeps it.
   */
  const pinVoiceForLanguage = (language = 'hi') => {
    const existing = pinnedVoices[language];
    const voices = getSynthVoices();

    if (existing) {
      // Check the pinned voice still exists
      const stillThere = voices.some(v => (v.voiceURI || v.name) === existing.voiceURI);
      if (stillThere) return existing; // keep pin — do not switch
      // Voice disappeared (e.g. OS removed it): re-pin and log
      const best = selectVoiceForLanguage(voices, language);
      if (best) {
        const oldURI = existing.voiceURI;
        const newPin = {
          voice: best,
          voiceURI: best.voiceURI || best.name || '',
          name: best.name || '',
          lang: best.lang || '',
          localService: Boolean(best.localService)
        };
        pinnedVoices[language] = newPin;
        if (typeof onDebugVoiceSwitch === 'function') {
          onDebugVoiceSwitch('voice-disappeared', oldURI, newPin.voiceURI);
        }
        return newPin;
      }
      // No replacement exists: delete stale pin and enable text-only fallback
      delete pinnedVoices[language];
      if (typeof onTextFallbackChange === 'function') onTextFallbackChange(true);
      if (typeof onDebugVoiceSwitch === 'function') {
        onDebugVoiceSwitch('voice-disappeared-none', existing.voiceURI, null);
      }
      return null;
    }

    // No pin yet — select and store
    const best = selectVoiceForLanguage(voices, language);
    if (!best) return null;
    const pin = {
      voice: best,
      voiceURI: best.voiceURI || best.name || '',
      name: best.name || '',
      lang: best.lang || '',
      localService: Boolean(best.localService)
    };
    pinnedVoices[language] = pin;
    return pin;
  };

  /**
   * Handle voiceschanged event: for each already-pinned language, verify the
   * pinned voice still exists. If it has disappeared, re-pin.
   * This NEVER proactively changes the voice if it still exists.
   */
  const handleVoicesChanged = () => {
    const voices = getSynthVoices();
    Object.keys(pinnedVoices).forEach(lang => {
      const pin = pinnedVoices[lang];
      const stillThere = voices.some(v => (v.voiceURI || v.name) === pin.voiceURI);
      if (!stillThere) {
        const best = selectVoiceForLanguage(voices, lang);
        if (best) {
          const oldURI = pin.voiceURI;
          pinnedVoices[lang] = {
            voice: best,
            voiceURI: best.voiceURI || best.name || '',
            name: best.name || '',
            lang: best.lang || '',
            localService: Boolean(best.localService)
          };
          if (typeof onDebugVoiceSwitch === 'function') {
            onDebugVoiceSwitch('voiceschanged-disappeared', oldURI, pinnedVoices[lang].voiceURI);
          }
        } else {
          // No replacement exists: delete stale pin and enable text-only fallback
          delete pinnedVoices[lang];
          if (typeof onTextFallbackChange === 'function') onTextFallbackChange(true);
          if (typeof onDebugVoiceSwitch === 'function') {
            onDebugVoiceSwitch('voiceschanged-disappeared-none', pin.voiceURI, null);
          }
        }
      }
    });
  };

  /**
   * Internal: build and queue one utterance. Calls resolve() / reject() callbacks
   * when done. Uses callbacks (not Promises) so that tests with synchronous mock
   * speak() calls get synchronous completion — no microtask deferral.
   */
  const _speakUtterance = (text, pin, targetLang, retryCount, resolve, reject) => {
    const synth = getSynth();
    const UtteranceCtor = getUtteranceCtor();
    if (!synth || !UtteranceCtor) { reject(new Error('no-synth')); return; }

    const utterance = new UtteranceCtor(text);
    const utteranceId = ++currentUtteranceId;
    activeUtterance = utterance;

    // Always set BOTH voice and lang (req 3)
    utterance.lang = normaliseLang(targetLang);
    utterance.rate = DEFAULT_SPEECH_RATE;
    utterance.voice = pin.voice; // exact same object every time

    logUtterance(pin.name, pin.voiceURI, text);

    let finished = false;
    const isCurrent = () => utteranceId === currentUtteranceId;
    const done = () => {
      if (!finished && isCurrent()) { finished = true; clearTimers(); resolve(); }
    };

    const handleFailure = (errCode) => {
      if (finished || !isCurrent()) return;
      finished = true;
      clearTimers();
      // Intentional cancellation/interruption must never retry
      if (errCode === 'canceled' || errCode === 'interrupted') {
        resolve();
        return;
      }
      if (retryCount === 0) {
        // Retry once with the same voice (req 6)
        _speakUtterance(text, pin, targetLang, 1, resolve, reject);
      } else {
        reject(new Error(`tts-error:${errCode || 'unknown'}`));
      }
    };

    utterance.onend = done;
    utterance.onerror = (evt) => handleFailure(evt?.error);

    const handleSafetyTimeout = () => {
      if (finished || !isCurrent()) return;
      finished = true;
      // (1) Invalidate utterance handlers and clear timers before canceling
      clearTimers();
      const recoveryToken = currentUtteranceId;

      // Record event in ?debug=1 panel
      logUtterance(pin.name, pin.voiceURI, 'timeout recovery');

      // (2) Cancel any stuck speechSynthesis utterance
      if (typeof synth.cancel === 'function') {
        try { synth.cancel(); } catch {}
      }

      // (3) Wait until synth.speaking and synth.pending are false (bounded ~500 ms)
      const finishRecovery = () => {
        recoveryTimer = null;
        if (recoveryToken === currentUtteranceId) resolve();
      };

      if (!synth.speaking && !synth.pending) {
        finishRecovery();
        return;
      }

      const deadline = Date.now() + cancelMaxWaitMs;
      const pollCancel = () => {
        if (recoveryToken !== currentUtteranceId) {
          recoveryTimer = null;
          return;
        }
        if ((!synth.speaking && !synth.pending) || Date.now() >= deadline) {
          finishRecovery();
          return;
        }
        recoveryTimer = setTimeout(pollCancel, cancelPollMs);
        if (typeof recoveryTimer.unref === 'function') recoveryTimer.unref();
      };
      recoveryTimer = setTimeout(pollCancel, cancelPollMs);
      if (typeof recoveryTimer.unref === 'function') recoveryTimer.unref();
    };

    const estimatedMs = getTimeoutMs(text);
    safetyTimer = setTimeout(handleSafetyTimeout, estimatedMs);
    if (typeof safetyTimer.unref === 'function') safetyTimer.unref();

    try {
      synth.speak(utterance);
    } catch (err) {
      handleFailure(err?.message || 'speak-throw');
    }
  };

  /**
   * Public speak method.
   *
   * Waits for voices if getVoices() is empty (up to 1.5 s), then speaks.
   * Uses the session-pinned voice; never re-runs selection mid-session.
   */
  const speak = (text, language = 'hi', onDone) => {
    clearTimers();
    const spokenText = sanitizeTtsText(text, language);
    if (!spokenText) {
      if (typeof onDone === 'function') onDone();
      return { spoken: false, hasVoice: false, textFallback: null, voicesForLangCount: 0 };
    }

    const synth = getSynth();
    const UtteranceCtor = getUtteranceCtor();
    const cfg = getLanguageConfig(language);
    const targetLang = normaliseLang(cfg.speechLocale || (language === 'ta' ? 'ta-IN' : 'hi-IN'));

    if (!synth || !UtteranceCtor) {
      if (onTextFallbackChange) onTextFallbackChange(text);
      if (typeof onDone === 'function') onDone();
      return { spoken: false, hasVoice: false, textFallback: text, voicesForLangCount: 0 };
    }

    if (synth.speaking || synth.pending) {
      try { synth.cancel(); } catch {}
    }

    const voices = getSynthVoices();
    const voicesForLangCount = countVoicesForLanguage(voices, language);

    // Attempt to get/keep the pinned voice
    const trySpeak = (pin) => {
      if (!pin) {
        // No matching voice → text-only fallback (req 6 / original req)
        if (onTextFallbackChange) onTextFallbackChange(text);
        if (onSpeakingChange) onSpeakingChange(false);
        if (typeof onDone === 'function') onDone();
        return { spoken: false, hasVoice: false, voiceName: null, textFallback: text, voicesForLangCount };
      }

      if (onTextFallbackChange) onTextFallbackChange(null);
      if (onSpeakingChange) onSpeakingChange(true);

      let syncFailed = false;
      _speakUtterance(spokenText, pin, targetLang,
        0, // retryCount
        () => { // resolve
          if (onSpeakingChange) onSpeakingChange(false);
          if (typeof onDone === 'function') onDone();
        },
        () => { // reject — both attempts failed
          syncFailed = true;
          if (onTextFallbackChange) onTextFallbackChange(spokenText);
          if (onSpeakingChange) onSpeakingChange(false);
          if (typeof onDone === 'function') onDone();
        }
      );

      if (syncFailed) {
        return { spoken: false, hasVoice: true, voiceName: pin.name, textFallback: spokenText, voicesForLangCount };
      }
      return { spoken: true, hasVoice: true, voiceName: pin.name, textFallback: null, voicesForLangCount };
    };

    // If voices already available, pin immediately and speak
    if (voices.length > 0) {
      const pin = pinVoiceForLanguage(language);
      return trySpeak(pin);
    }

    // Voices not yet loaded — wait for voiceschanged (up to 1.5 s), then speak (req 2)
    let resolved = false;
    const VOICES_WAIT_MS = 1500;

    const handleVoicesReady = () => {
      if (resolved) return;
      resolved = true;
      cancelVoicesWait = null;
      if (typeof synth.removeEventListener === 'function') {
        synth.removeEventListener('voiceschanged', handleVoicesReady);
      }
      clearTimeout(waitTimer);
      const pin = pinVoiceForLanguage(language);
      trySpeak(pin);
    };

    const waitTimer = setTimeout(handleVoicesReady, VOICES_WAIT_MS);
    if (typeof waitTimer.unref === 'function') waitTimer.unref();

    cancelVoicesWait = () => {
      resolved = true;
      clearTimeout(waitTimer);
      if (typeof synth.removeEventListener === 'function') {
        synth.removeEventListener('voiceschanged', handleVoicesReady);
      }
    };

    if (typeof synth.addEventListener === 'function') {
      synth.addEventListener('voiceschanged', handleVoicesReady);
    }

    if (onSpeakingChange) onSpeakingChange(false); // not speaking yet
    // Return early; actual speak happens async
    return { spoken: false, hasVoice: null, voiceName: null, textFallback: null, voicesForLangCount, pending: true };
  };

  const stop = () => {
    clearTimers();
    const synth = getSynth();
    if (synth && typeof synth.cancel === 'function') {
      try { synth.cancel(); } catch {}
    }
    if (onSpeakingChange) onSpeakingChange(false);
  };

  const getPinnedInfo = (language = 'hi') => pinnedVoices[language] || null;
  const getUtteranceLog = () => [...utteranceLog];

  return { speak, stop, getSynthVoices, pinVoiceForLanguage, handleVoicesChanged, getPinnedInfo, getUtteranceLog };
}

// ---------------------------------------------------------------------------
// React hook
// ---------------------------------------------------------------------------
export function useSpeechSynthesis(language = 'hi') {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [hasVoice, setHasVoice] = useState(false);
  const [voicesForLangCount, setVoicesForLangCount] = useState(0);
  const [selectedVoiceName, setSelectedVoiceName] = useState(null);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState(null);
  const [selectedVoiceLang, setSelectedVoiceLang] = useState(null);
  const [selectedVoiceLocal, setSelectedVoiceLocal] = useState(null);
  const [textFallback, setTextFallback] = useState(null);
  const [debugSwitchLog, setDebugSwitchLog] = useState(null); // last voice-switch reason
  const [utteranceLog, setUtteranceLog] = useState([]); // last 5

  const controllerRef = useRef(null);

  // Update pinned voice state from controller
  const refreshPinnedState = useCallback(() => {
    if (!controllerRef.current) return;
    const pin = controllerRef.current.getPinnedInfo(language);
    if (pin) {
      setHasVoice(true);
      setSelectedVoiceName(pin.name || null);
      setSelectedVoiceURI(pin.voiceURI || null);
      setSelectedVoiceLang(pin.lang || null);
      setSelectedVoiceLocal(pin.localService);
    } else {
      const voices = controllerRef.current.getSynthVoices();
      const count = countVoicesForLanguage(voices, language);
      setVoicesForLangCount(count);
      setHasVoice(count > 0);
      setSelectedVoiceName(null);
      setSelectedVoiceURI(null);
      setSelectedVoiceLang(null);
      setSelectedVoiceLocal(null);
    }
  }, [language]);

  useEffect(() => {
    const ctrl = createSpeechSynthesisController({
      onSpeakingChange: (speaking) => setIsSpeaking(speaking),
      onTextFallbackChange: (fallback) => setTextFallback(fallback),
      onVoicesLoaded: (voices) => {
        const count = countVoicesForLanguage(voices, language);
        setVoicesForLangCount(count);
      },
      onDebugVoiceSwitch: (reason, oldURI, newURI) => {
        setDebugSwitchLog({ reason, oldURI, newURI, ts: Date.now() });
        // Re-sync pinned state after a forced switch
        setTimeout(() => refreshPinnedState(), 0);
      },
      onUtteranceLogged: (log) => setUtteranceLog(log)
    });
    controllerRef.current = ctrl;

    // Eagerly try to pin the voice if voices are already available
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        ctrl.pinVoiceForLanguage(language);
        refreshPinnedState();
      }

      // Listen for voiceschanged: verify pin, never change it if it still exists
      const onVoicesChanged = () => {
        ctrl.handleVoicesChanged();
        refreshPinnedState();
        const voices2 = ctrl.getSynthVoices();
        setVoicesForLangCount(countVoicesForLanguage(voices2, language));
      };
      window.speechSynthesis.addEventListener?.('voiceschanged', onVoicesChanged);

      return () => {
        window.speechSynthesis.removeEventListener?.('voiceschanged', onVoicesChanged);
        ctrl.stop();
      };
    }

    return () => { ctrl.stop(); };
  }, [language]); // language change resets the hook; refreshPinnedState is stable

  // Keep refreshPinnedState stable across renders
  useEffect(() => {
    refreshPinnedState();
  }, [refreshPinnedState]);

  const speak = useCallback((text, langOverride, onDone) => {
    const result = controllerRef.current?.speak(text, langOverride || language, onDone);
    // After first speak resolves the pin, sync state
    if (result && result.hasVoice !== null) {
      refreshPinnedState();
    }
    return result;
  }, [language, refreshPinnedState]);

  const stopSpeaking = useCallback(() => {
    controllerRef.current?.stop();
  }, []);

  return {
    isSpeaking,
    hasVoice,
    voicesForLangCount,
    selectedVoiceName,
    selectedVoiceURI,
    selectedVoiceLang,
    selectedVoiceLocal,
    textFallback,
    debugSwitchLog,
    utteranceLog,
    speak,
    stopSpeaking
  };
}
