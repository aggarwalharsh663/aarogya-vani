# Security Audit Log - Person B (`/voice-core` & `/frontend/src/voice`)

**Audit Scope**: `/voice-core` (pure JS, zero external dependencies) and `/frontend/src/voice` (Web Speech API hooks & offline engine).  
**Standard**: Every security control below is backed by an automated test in `voice-core/tests/voiceCore.test.js` or `frontend/src/voice/voice.test.mjs`.

---

### Test-Backed Audit Findings

| ID | Component / File | Severity | Threat / Risk Description | Defensive Control & Fix | Supporting Test File & Test Name |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **SEC-B01** | `voice-core/package.json` | **Medium** | Supply-chain / dependency vulnerabilities | `/voice-core` built in pure JS with zero runtime or dev dependencies (`npm audit` = 0 vulnerabilities) | `voice-core/tests/voiceCore.test.js` — `VC-01: Hindi and Tamil language configs are loaded with zero dependencies` |
| **SEC-B02** | `voice-core/src/slotExtractor.js`, `redFlags.js`, `yesNoParser.js` | **High** | ReDoS / Memory exhaustion from oversized transcripts (100,000+ chars) | All transcript inputs are type-checked and truncated to `5000` chars (`2000` in `yesNoParser`) before regex evaluation | `voice-core/tests/voiceCore.test.js` — `VC-29` & `VC-33: Security - ReDoS resilience with 100,000-char input completes quickly` |
| **SEC-B03** | `voice-core/src/questionFlow.js`, `languages/index.js` | **High** | Prototype pollution via crafted transcript or language code (`__proto__`) | Slot extraction writes only whitelisted clinical keys; `registerLanguage` rejects non-2-letter / `__proto__` codes; `getLanguageConfig('__proto__')` falls back safely to `'hi'` | `voice-core/tests/voiceCore.test.js` — `VC-30` & `VC-31: Security - registerLanguage rejects invalid or prototype-polluting language codes` |
| **SEC-B04** | `voice-core/src/slotExtractor.js`, `redFlags.js` | **Medium** | Negation bleed / false positive on negated red flags (`"no chest pain"`) | Clause-bounded negation checks suppress negated symptoms/red flags while preserving unnegated clauses | `voice-core/tests/voiceCore.test.js` — `VC-11`, `VC-20`, & `VC-32: Negation like "no chest pain" does not false-positive red flags while multi-clause still flags unnegated` |
| **SEC-B05** | `voice-core/src/yesNoParser.js` | **Medium** | False confirmation / denial on uncertain answers (`"pata nahi"`) | Explicit `UNCERTAIN_PHRASES` check runs before `yesWords`/`noWords` and returns `'unclear'` so caller rephrases | `voice-core/tests/voiceCore.test.js` — `VC-26: parseYesNo returns "unclear" on ambiguous, empty, or conflicting answers` |
| **SEC-B06** | `voice-core/src/summaryBuilder.js` | **High** | Unauthorized medical diagnosis / prescription liability | `buildSummary` & `buildReadback` strictly record intake facts, include `INTAKE SUMMARY ONLY - NOT A MEDICAL DIAGNOSIS OR PRESCRIPTION`, and never diagnose | `voice-core/tests/voiceCore.test.js` — `VC-27: buildSummary produces structured English summary and never diagnoses` |
| **SEC-B07** | `voice-core/src/redFlags.js` | **Critical** | Missed emergency red flags across scripts | Dual keyword + compound trigger matching across English, Devanagari, Hinglish, Tamil script, and Tanglish | `voice-core/tests/voiceCore.test.js` — `VC-14` through `VC-19` |
| **SEC-B08** | `frontend/src/voice/useSpeechRecognition.js` | **Medium** | Microphone permission denial (`not-allowed`) without clear user feedback | Emits localized mic-denial notice and enables nurse-assisted typing fallback | `frontend/src/voice/voice.test.mjs` — `VHOOK-04: Mic denial (not-allowed) emits clear localized message` |
| **SEC-B09** | `frontend/src/voice/useSpeechRecognition.js`, `offlineEngine.js` | **High** | Patient transcript PHI leaked to browser console & dangling silence timers on unmount | Zero `console.log`/`console.info` calls with patient transcripts; `destroy()` clears silence timeout and aborts recognition | `frontend/src/voice/voice.test.mjs` — `VHOOK-13: Security - No console logging of patient transcripts and timers cleaned up on destroy` |
| **SEC-B10** | `voice-core/src/summaryBuilder.js`, `slotExtractor.js` | **Medium** | Misleading guessed translations for unknown/unmapped clinical values | `renderQuestion`, `renderSlotValue`, `renderSummary` only translate known config entries and return original text verbatim for unmapped values | `voice-core/tests/voiceCore.test.js` — `VC-36`, `VC-37`, `VC-38` |
| **SEC-B11** | `frontend/src/voice/useSpeechSynthesis.js` | **Medium** | Mixed-language TTS / voice switching mid-session | Pins TTS voice once per language per session; `sanitizeTtsText` strips English nurse guidance | `frontend/src/voice/voice.test.mjs` — `VHOOK-17` through `VHOOK-24` |

---

### Verification Summary
- **Voice-Core Unit Test Suite**: `voice-core/tests/voiceCore.test.js` — `38 / 38 Passed (100%)`
- **Frontend Voice Mocked Speech API Suite**: `frontend/src/voice/voice.test.mjs` — `24 / 24 Passed (100%)`
- **Dependency Audit**: `npm audit --audit-level=low` in `/voice-core` — `0 vulnerabilities`
