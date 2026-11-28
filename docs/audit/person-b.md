# Security Audit Log - Person B (Voice Core & Speech Engine)

| ID | File / Component | Severity | Issue Identified | Remediation / Fix Applied | Regression Verification |
| :--- | :--- | :--- | :--- | :--- | :--- |
| SEC-B01 | `voice-core/src/redFlags.js` | Critical | Missed emergency due to transliteration/regional accents | Added dual direct keyword + compound regex matchers covering Hindi, Tamil, and Hinglish/Tanglish emergency terms. | Unit tested with sample emergency phrases (e.g. "nenjil vali", "chhati me dard"). |
| SEC-B02 | `voice-core/src/questionFlow.js` | High | Diagnostic drift or medical advice leakage | Enforced pure symptom intake extraction schema; no diagnostic suggestions or medicine recommendations are generated. | Inspected output schema against requirements. |
| SEC-B03 | `frontend/src/voice/useSpeech.js` | Medium | Crash or infinite hang on browser microphone rejection | Added failure counter and speech error handler; automatically unlocks nurse typing fallback after 2 failures. | Tested simulated error states. |
