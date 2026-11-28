# Security Audit Log - Person A (Backend & Infrastructure)

| ID | File / Component | Severity | Issue Identified | Remediation / Fix Applied | Regression Verification |
| :--- | :--- | :--- | :--- | :--- | :--- |
| SEC-A01 | `backend/src/server.js` | High | Missing JWT_SECRET could crash or create predictable tokens | Generated a 32-byte cryptographically secure random fallback secret on boot with a visible warning. | Verified `node backend/src/server.js` starts cleanly without JWT_SECRET in environment. |
| SEC-A02 | `backend/src/config/db.js` | Critical | Risk of SQL injection if queries concatenate strings | Configured `query(text, params)` wrapper strictly enforcing parameterized arrays. No string interpolation permitted. | Code reviewed and verified against OWASP guidelines. |
| SEC-A03 | `backend/src/server.js` | Medium | Information disclosure in logs (patient clinical transcripts) | Configured access logger to only record `HTTP method`, `path`, and `status code`. Explicitly prohibited logging body or transcripts. | Tested endpoint logging: clinical terms never appear in stdout. |
| SEC-A04 | `backend/src/server.js` | Medium | Denial of Service via large payload submission | Set body parser limit to `100kb` for JSON and URL-encoded data. | Tested with simulated payload limits. |
| SEC-A05 | `backend/src/server.js` | Low | Cloud STT/TTS routes crashing when API keys are absent | Implemented check returning HTTP 501 `{"error": "key not set"}` with explanatory notice. | Verified `POST /api/stt` and `POST /api/tts` return 501 gracefully. |
