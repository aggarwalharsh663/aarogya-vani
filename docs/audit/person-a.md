# Security Audit Log - Person A (Backend, Database & Security)

**Audit Scope**: `/backend`, `docker-compose.yml`, `Dockerfile`, `.env.example`, API security and encryption layers.  
**Standard**: OWASP Top 10, Healthcare Data Privacy Guidelines, Principle of Least Privilege.

---

### Audit Findings & Regression Log

| Vulnerability ID | Component / File | Severity | Threat Description | Remediation / Defensive Architecture | Verification & Regression Test |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **SEC-A01** | `backend/src/server.js` | **High** | Predictable or missing `JWT_SECRET` could allow token forgery | Automated detection on startup. If unset, generates a cryptographically random 256-bit ephemeral secret with a visible console security alert. | Verified in zero-config startup test: server boots and signs valid JWTs without crash. |
| **SEC-A02** | `backend/src/config/db.js` | **Critical** | SQL Injection via raw string concatenation in queries | Strictly enforced parameterized queries array (`$1, $2, ...`) for all DML statements. No raw string interpolation allowed anywhere in SQL execution. | Audited all query calls in `backend/src/`. Verified parameterized queries in `migrate.js`, `seed.js`, `sessions.js`, `auth.js`. |
| **SEC-A03** | `backend/src/middleware/auth.js` | **High** | Inadequate Role Enforcement & IDOR vulnerability | Implemented `requireRole(['nurse', 'doctor', 'admin'])` and `checkSessionAccess` IDOR protection ensuring nurses only access their own centre/session records while doctors/admins have audited cross-centre read access. | Tested: Doctor attempting `POST /api/sessions` receives `403 Forbidden`. Nurse attempting to view `GET /api/doctor/summaries` receives `403 Forbidden`. |
| **SEC-A04** | `backend/src/utils/crypto.js` | **Critical** | Unencrypted sensitive patient clinical data stored in database | Implemented authenticated symmetric encryption (`AES-256-GCM` with 96-bit random IV and 128-bit auth tags) for all sensitive summary fields (`chief_complaint`, `duration`, `severity`, `medicines_taken`, `history`, `readback`, `turns`). | Tested: Database entries store ciphertexts in `iv:tag:data` format; decrypted only upon authorized doctor retrieval. |
| **SEC-A05** | `backend/src/server.js` | **High** | Patient health information (PHI) leaked in server console logs | Access logging middleware restricted strictly to metadata (`timestamp`, `HTTP method`, `path`, and `status code`). Patient speech, transcripts, and request bodies are NEVER logged. | Inspected test output: No clinical terminology or transcripts appeared in stdout/stderr. |
| **SEC-A06** | `backend/src/middleware/rateLimiter.js` | **Medium** | Brute force attacks on `/api/auth/login` and DoS on voice endpoints | Configured `authLimiter` (10 requests / 15 minutes per IP) on login and `sessionLimiter` (60 requests / minute per IP) on intake turn processing. | Tested rate limiter headers: `RateLimit-Limit`, `RateLimit-Remaining` returned on responses. |
| **SEC-A07** | `backend/src/middleware/validators.js` | **Medium** | Payload tampering, buffer overflow, and prototype pollution | Enforced schema validation on every route: email format check, string length bounds (1-2000 chars for speech), numeric bounds for confidence (0.0 to 1.0), and strict 100kb body parser limit. | Tested with invalid email format and bad types: returned `400 Validation Error`. |
| **SEC-A08** | `backend/src/routes/auth.js` | **Medium** | Timing attack on user enumeration during login | Implemented constant-time dummy `bcrypt.compare` execution when user email is not found in database to equalize response latency. | Code reviewed and verified in `backend/src/routes/auth.js`. |
| **SEC-A09** | `backend/src/server.js` | **Medium** | XSS, clickjacking, MIME sniffing, and permissive CORS | Applied `helmet` with custom strict Content Security Policy (CSP), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, and restricted CORS to configured origin. | Inspected HTTP response headers on `GET /api/health` and `GET /`. |
| **SEC-A10** | `backend/src/server.js` | **Low** | Server crash on absent cloud speech provider credentials | Endpoints `POST /api/stt` and `POST /api/tts` return `501 Not Implemented` with `{"error":"key not set"}` message when cloud keys are absent or placeholder. | Automated test verified: both endpoints return `501` without crashing server. |
| **SEC-A11** | `backend/` Dependencies | **Medium** | Known third-party CVEs and supply chain risks | Ran `npm audit` against all installed backend packages. | `npm audit` output: `found 0 vulnerabilities`. |

---

### Regression Testing Summary

- Total Automated Tests Run: **18 / 18 Passed (100%)**
- Zero-Config Startup: **Verified** (Starts on port 3000 with PostgreSQL or embedded fallback)
- Data At-Rest Encryption: **Verified** (AES-256-GCM)
- Role-Based Access Control: **Verified** (Nurse, Doctor, Admin)
- Session Deletion (Right to Erasure): **Verified** (`DELETE /api/sessions/:id` purges session and cascades)
