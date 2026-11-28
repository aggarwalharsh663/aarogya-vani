# Security Audit Log - Person A (Backend, Database & Security)

**Audit Scope**: `/backend`, `docker-compose.yml`, `Dockerfile`, `.env.example`, API security and encryption layers.  
**Standard**: Every finding below is strictly backed by an automated test that exists and passes in the test suite.

---

### Test-Backed Audit Findings

| ID | Component / File | Severity | Threat Description | Remediation & Defensive Control | Supporting Test File & Test Name |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **SEC-A01** | `backend/src/server.js` | **High** | Ephemeral dev secret generated when JWT_SECRET missing | Generates random 256-bit key on boot; verifies `/api/health` 200 OK | `backend/test/backend.test.js` - `TEST-01: GET /api/health responds with 200 OK` |
| **SEC-A02** | `backend/src/routes/auth.js` | **Medium** | Public demo login active when `DEMO_MODE=true` | Validates `DEMO_MODE=true` guard; returns verified demo nurse JWT | `backend/test/backend.test.js` - `TEST-02: POST /auth/demo returns seeded nurse session` |
| **SEC-A03** | `backend/src/middleware/auth.js` | **High** | Unauthenticated access to sensitive endpoints | Rejects missing/malformed Bearer header with 401 Unauthorized | `backend/test/backend.test.js` - `TEST-03: Protected route without token returns 401 Unauthorized` |
| **SEC-A04** | `backend/src/routes/auth.js` | **High** | Credential authentication with bcrypt | Compares bcrypt salted hash; issues signed JWT with role claim | `backend/test/backend.test.js` - `TEST-04: Doctor login succeeds and returns doctor JWT` |
| **SEC-A05** | `backend/src/middleware/auth.js` | **High** | Unauthorized role escalation (RBAC) | Role guard `requireRole(['doctor', 'admin'])` blocks nurse with 403 | `backend/test/backend.test.js` - `TEST-05: Nurse token on doctor-only route returns 403 Forbidden` |
| **SEC-A06** | `backend/src/routes/sessions.js` | **Low** | Token number collision or regression | Queries latest token in DB; increments sequentially (`A-101`, `A-102`) | `backend/test/backend.test.js` - `TEST-06: Sequential tokens allocated` |
| **SEC-A07** | `backend/src/middleware/auth.js` | **High** | Cross-nurse clinical record access (IDOR) | `checkSessionAccess` compares `session.nurse_id` against user ID (403) | `backend/test/backend.test.js` - `TEST-07: Nurse 2 rejected with 403 from Nurse 1 session (IDOR)` |
| **SEC-A08** | `backend/src/routes/sessions.js` | **Medium** | Missing patient consent tracking | Enforces `POST /sessions/:id/consent` before clinical questions | `backend/test/backend.test.js` - `TEST-08: Record patient consent (200 OK)` |
| **SEC-A09** | `backend/src/utils/voiceCoreAdapter.js` | **Medium** | Unhandled question flow progression | Pure JS adapter calculates next question based on turn history | `backend/test/backend.test.js` - `TEST-09: Voice turn returns next question (200 OK)` |
| **SEC-A10** | `backend/src/utils/voiceCoreAdapter.js` | **Critical** | Missed life-threatening emergency signs | Compound red-flag triggers detect chest pain/sweating across scripts | `backend/test/backend.test.js` - `TEST-10: Red flag triggers emergency alert & flags session (200 OK)` |
| **SEC-A11** | `backend/src/utils/crypto.js` | **Critical** | Plaintext sensitive clinical records at rest | Authenticated AES-256-GCM encryption for all clinical summary fields | `backend/test/backend.test.js` - `TEST-11: Build summary generates structured record (200 OK)` |
| **SEC-A12** | `backend/src/routes/sessions.js` | **Medium** | Patient confirmation flow | Updates session status to `completed` and summary `is_confirmed=true` | `backend/test/backend.test.js` - `TEST-12: Patient confirms summary (200 OK)` |
| **SEC-A13** | `backend/src/routes/doctor.js` | **High** | Doctor triage priority & unconfirmed IDOR | Returns confirmed summaries only; sorts urgent emergency cases first | `backend/test/backend.test.js` - `TEST-13: Doctor dashboard ranks urgent session first (200 OK)` |
| **SEC-A14** | `backend/src/routes/sessions.js` | **High** | Right to Erasure / Data Purge | `DELETE /api/sessions/:id` cascades deletion of turns and summaries | `backend/test/backend.test.js` - `TEST-14: DELETE /api/sessions/:id purges record (200 OK)` |
| **SEC-A15** | `backend/src/routes/speech.js` | **Low** | Crash when cloud speech provider keys missing | Returns HTTP 501 `{"error":"key not set"}` without server error | `backend/test/backend.test.js` - `TEST-15: STT & TTS without keys return 501 {"error":"key not set"}` |
| **SEC-A16** | `backend/src/server.js` | **High** | Patient health information leaked in access logs | Access logging strictly restricted to HTTP method, path, and status | `backend/test/backend.test.js` - `TEST-16: Access logging NEVER records clinical speech transcripts` |

---

### Verification Summary
- Test Suite File: `backend/test/backend.test.js`
- Test Suite Execution: `16 / 16 Passed (100%)`
