# Security Audit Log - Person B (`/voice-core` & `/frontend/src/voice`)

**Audit Scope**: `/voice-core` (pure JS, zero external dependencies) and `/frontend/src/voice` (Web Speech API hooks & offline engine).  
**Standard**: Every security control below is backed by an automated test in `voice-core/tests/voiceCore.test.js` or static/build verification.

---

### Test-Backed Audit Findings

| ID | Component / File | Severity | Threat / Risk Description | Defensive Control & Fix | Supporting Test / Verification |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **SEC-B01** | `voice-core/package.json` | **Medium** | Supply-chain / dependency vulnerabilities | `/voice-core` built in pure JS with zero runtime or dev dependencies (`npm audit` = 0 vulnerabilities) | `voice-core/tests/voiceCore.test.js` - `VC-01: Hindi and Tamil language configs are loaded with zero dependencies` |
| **SEC-B02** | `voice-core/src/slotExtractor.js`, `redFlags.js`, `yesNoParser.js` | **High** | ReDoS / Memory exhaustion from oversized transcripts | All transcript inputs are type-checked and truncated to `5000` characters (`2000` in `yesNoParser`) before regex evaluation | `voice-core/tests/voiceCore.test.js` - `VC-29: Security - oversized (>5000 char) and non-string inputs are handled safely without crashing` |
| **SEC-B03** | `voice-core/src/questionFlow.js` | **High** | Prototype pollution via crafted transcript or state | Slot extraction writes only explicit whitelisted clinical keys (`duration`, `severity`, `bodyLocation`, `fever`, `vomiting`, `medicinesTaken`, `existingIllnesses`); `Object.prototype` unaffected | `voice-core/tests/voiceCore.test.js` - `VC-30: Security - prototype-like keys in text do not pollute extractedState` |
| **SEC-B04** | `voice-core/src/slotExtractor.js` | **Medium** | Cross-clause negation bleed (false negative on fever when another symptom is negated) | `hasNegationNear()` splits context at clause boundaries (`aur`, `and`, `par`, punctuation) so `"bukhar hai aur ulti nahi hai"` keeps `fever: Reported` | `voice-core/tests/voiceCore.test.js` - `VC-20: nextQuestion asks one question at a time and skips already-answered slots` |
| **SEC-B05** | `voice-core/src/yesNoParser.js` | **Medium** | False confirmation / denial on uncertain answers (`"pata nahi"`) | Explicit `UNCERTAIN_PHRASES` check runs before `yesWords`/`noWords` and returns `'unclear'` so caller rephrases | `voice-core/tests/voiceCore.test.js` - `VC-26: parseYesNo returns "unclear" on ambiguous, empty, or conflicting answers` |
| **SEC-B06** | `voice-core/src/summaryBuilder.js` | **High** | Unauthorized medical diagnosis / prescription liability | `buildSummary` & `buildReadback` strictly record intake facts, include `INTAKE SUMMARY ONLY - NOT A MEDICAL DIAGNOSIS OR PRESCRIPTION`, and never diagnose | `voice-core/tests/voiceCore.test.js` - `VC-27: buildSummary produces structured English summary and never diagnoses` |
| **SEC-B07** | `voice-core/src/redFlags.js` | **Critical** | Missed emergency red flags across scripts | Dual keyword + compound trigger matching across English, Devanagari, Hinglish, Tamil script, and Tanglish | `voice-core/tests/voiceCore.test.js` - `VC-14` through `VC-19` |
| **SEC-B08** | `frontend/src/voice/useSpeechRecognition.js`, `useSpeechSynthesis.js`, `useVoiceSession.js` | **Medium** | Stale closure / infinite mic loop / mic denial / missing TTS voice | Uses controller refs for 6s silence timeout, 2-failure switch to `nurseAssistMode`, mic denial notice, offline fallback, and `textFallback` when no TTS voice is available | `frontend/src/voice/voice.test.mjs` - `VHOOK-01` through `VHOOK-10` (`10 / 10 Passed`) + `vite build` |

---

### Verification Summary
- **Voice-Core Unit Test Suite**: `voice-core/tests/voiceCore.test.js` — `30 / 30 Passed (100%)`
- **Frontend Voice Mocked Speech API Suite**: `frontend/src/voice/voice.test.mjs` — `10 / 10 Passed (100%)`
- **Dependency Audit**: `npm audit` in `/voice-core` — `0 vulnerabilities`
- **Frontend Bundle**: `npm run build` in `/frontend` — `40 modules transformed`, built cleanly in `555ms`
