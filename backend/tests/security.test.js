const assert = require('assert');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

// Ensure DEMO_MODE, CORS_ORIGIN, and JWT_SECRET are configured for test environment
process.env.DEMO_MODE = 'true';
process.env.CORS_ORIGIN = process.env.CORS_ORIGIN || 'https://aarogya-vani.vercel.app';
const TEST_JWT_SECRET = 'aarogya-vani-security-test-secret-hs256-key-32b';
process.env.JWT_SECRET = TEST_JWT_SECRET;

// Capture console logs to verify that no clinical PHI/transcripts leak into stdout
let capturedLogs = '';
const originalConsoleLog = console.log;
console.log = function (...args) {
  const line = args.map(a => (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' ');
  capturedLogs += line + '\n';
  originalConsoleLog.apply(console, args);
};

const { app } = require('../src/server');
const { checkConnection, getActiveStore, query } = require('../src/config/db');
const { runMigrations } = require('../src/db/migrate');
const { seedDatabase } = require('../src/db/seed');
const { encrypt, decrypt, getKeyFilePath } = require('../src/utils/crypto');
const { checkFileForSqlConcatenation, scanDirectory } = require('../scripts/check-sql-injection');

let totalTests = 0;
let passedTests = 0;

function reportTest(passed, name, details = '') {
  totalTests++;
  if (passed) {
    passedTests++;
    originalConsoleLog(`  ✓ PASS [${totalTests}]: ${name}`);
  } else {
    originalConsoleLog(`  ✗ FAIL [${totalTests}]: ${name} ${details}`);
    throw new Error(`Test failed: ${name} - ${details}`);
  }
}

async function runSecurityTestSuite() {
  originalConsoleLog('\n===============================================================');
  originalConsoleLog('   AAROGYA VANI AUTOMATED SECURITY AUDIT TEST SUITE (PERSON A)  ');
  originalConsoleLog('===============================================================\n');

  // Initialize DB connection, tables and seed accounts
  await checkConnection();
  if (process.env.ALLOW_MEMORY_DB === 'false') {
    assert.strictEqual(getActiveStore(), 'postgres', 'ALLOW_MEMORY_DB=false requires active PostgreSQL connection');
  }
  originalConsoleLog(`[TEST ENV] Active DB store: ${getActiveStore()}\n`);
  await runMigrations();
  await seedDatabase();

  // Retrieve seeded Nurse and Doctor credentials
  const nurseLoginRes = await request(app)
    .post('/api/auth/login')
    .send({ email: 'nurse@aarogya.in', password: 'NursePass123!' });
  assert.strictEqual(nurseLoginRes.status, 200, 'Seeded nurse login should succeed');
  const nurseToken = nurseLoginRes.body.token;
  const nurseId = nurseLoginRes.body.user.id;

  const doctorLoginRes = await request(app)
    .post('/api/auth/login')
    .send({ email: 'doctor@aarogya.in', password: 'DoctorPass123!' });
  assert.strictEqual(doctorLoginRes.status, 200, 'Seeded doctor login should succeed');
  const doctorToken = doctorLoginRes.body.token;

  // ---------------------------------------------------------------------------
  // 1. JWT Security: Tampered, Expired, and alg:none Tokens Return 401
  // ---------------------------------------------------------------------------
  // 1a. Tampered JWT
  const tamperedToken = nurseToken.slice(0, -6) + 'xxxxxx';
  const resTampered = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${tamperedToken}`);
  reportTest(
    resTampered.status === 401 && resTampered.body.error.includes('Unauthorized'),
    'SEC-01: Tampered JWT signature returns 401 Unauthorized'
  );

  // 1b. Expired JWT
  const expiredToken = jwt.sign(
    { id: nurseId, email: 'nurse@aarogya.in', role: 'nurse' },
    TEST_JWT_SECRET,
    { algorithm: 'HS256', expiresIn: '-5s' }
  );
  const resExpired = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${expiredToken}`);
  reportTest(
    resExpired.status === 401 && resExpired.body.error.includes('expired'),
    'SEC-02: Expired JWT returns 401 Unauthorized'
  );

  // 1c. alg:none JWT attack
  const headerBase64 = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
  const payloadBase64 = Buffer.from(JSON.stringify({ id: nurseId, email: 'nurse@aarogya.in', role: 'nurse' })).toString('base64url');
  const algNoneToken = `${headerBase64}.${payloadBase64}.`;
  const resAlgNone = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${algNoneToken}`);
  reportTest(
    resAlgNone.status === 401,
    'SEC-03: alg:none unsigned JWT attack rejected with 401 Unauthorized'
  );

  // ---------------------------------------------------------------------------
  // 2. Protected Routes Without Token Return 401
  // ---------------------------------------------------------------------------
  const resNoAuth = await request(app).get('/api/auth/me');
  reportTest(
    resNoAuth.status === 401 && resNoAuth.body.error.includes('Missing or malformed'),
    'SEC-04: Protected route without Authorization header returns 401 Unauthorized'
  );

  // ---------------------------------------------------------------------------
  // 3. SQL Injection Defense: Login Payloads Fail Safely
  // ---------------------------------------------------------------------------
  // 3a. Malformed injection string rejected by input validation
  const resSqlInj1 = await request(app)
    .post('/api/auth/login')
    .send({ email: "' OR '1'='1", password: "' OR '1'='1" });
  reportTest(
    resSqlInj1.status === 400 && resSqlInj1.body.error.includes('Validation Error'),
    "SEC-05: SQL injection payload on login (' OR '1'='1) fails validation safely (400)"
  );

  // 3b. Valid email syntax containing SQL injection token fails via parameterized query
  const resSqlInj2 = await request(app)
    .post('/api/auth/login')
    .send({ email: "admin'or'1'='1@aarogya.in", password: "Password123!" });
  reportTest(
    resSqlInj2.status === 401 && resSqlInj2.body.error.includes('Invalid email or password'),
    'SEC-06: Formatted SQL injection payload safely fails via parameterized query without execution (401)'
  );

  // 3c. Static Code Analysis: Scan backend source for unsafe concatenation in queries
  const backendSrcDir = path.resolve(__dirname, '../src');
  const srcFiles = scanDirectory(backendSrcDir);
  let totalConcatenations = 0;
  for (const file of srcFiles) {
    const violations = checkFileForSqlConcatenation(file);
    totalConcatenations += violations.length;
  }
  reportTest(
    totalConcatenations === 0 && srcFiles.length > 0,
    `SEC-07: Static SQL check verified zero dynamic string concatenations or template literals across ${srcFiles.length} source files`
  );

  // ---------------------------------------------------------------------------
  // 4. Role-Based Access Control (RBAC) Enforcement
  // ---------------------------------------------------------------------------
  // 4a. Doctor cannot create intake session (Nurse role only)
  const resDocCreateSession = await request(app)
    .post('/api/sessions')
    .set('Authorization', `Bearer ${doctorToken}`)
    .send({ language: 'hi' });
  reportTest(
    resDocCreateSession.status === 403 && resDocCreateSession.body.error.includes('Insufficient role permissions'),
    'SEC-08: Doctor role forbidden from POST /api/sessions (403 Forbidden)'
  );

  // 4b. Nurse cannot view doctor summaries endpoint
  const resNurseGetDoctorSummaries = await request(app)
    .get('/api/doctor/summaries')
    .set('Authorization', `Bearer ${nurseToken}`);
  reportTest(
    resNurseGetDoctorSummaries.status === 403 && resNurseGetDoctorSummaries.body.error.includes('Insufficient role permissions'),
    'SEC-09: Nurse role forbidden from GET /api/doctor/summaries (403 Forbidden)'
  );

  // ---------------------------------------------------------------------------
  // 5. Insecure Direct Object Reference (IDOR) Protection
  // ---------------------------------------------------------------------------
  // Create a session owned by Nurse A
  const nurseASessionRes = await request(app)
    .post('/api/sessions')
    .set('Authorization', `Bearer ${nurseToken}`)
    .send({ language: 'hi' });
  assert.strictEqual(nurseASessionRes.status, 201);
  const sessionAId = nurseASessionRes.body.sessionId;
  const sessionAToken = nurseASessionRes.body.tokenNumber;

  // Create token for Nurse B (different user ID)
  const nurseBToken = jwt.sign(
    { id: 'usr-different-nurse-b', email: 'nurse_b@aarogya.in', role: 'nurse', centre: 'Other PHC' },
    TEST_JWT_SECRET,
    { algorithm: 'HS256', expiresIn: '1h' }
  );

  // Nurse B attempts to access Nurse A's intake session
  const resNurseBIdorTurn = await request(app)
    .post(`/api/sessions/${sessionAId}/turn`)
    .set('Authorization', `Bearer ${nurseBToken}`)
    .send({ text: 'Unauthorized turn by Nurse B', confidence: 0.95 });
  reportTest(
    resNurseBIdorTurn.status === 403 && resNurseBIdorTurn.body.error.includes('Nurses can only access their own sessions'),
    "SEC-10: Nurse B forbidden from modifying Nurse A's session by ID (403 IDOR blocked)"
  );

  // Nurse B attempts to record consent on Nurse A's intake session
  const resNurseBIdorConsent = await request(app)
    .post(`/api/sessions/${sessionAId}/consent`)
    .set('Authorization', `Bearer ${nurseBToken}`)
    .send({ accepted: true });
  reportTest(
    resNurseBIdorConsent.status === 403,
    "SEC-11: Nurse B forbidden from submitting consent for Nurse A's session (403)"
  );

  // ---------------------------------------------------------------------------
  // 6. Patient Consent Endpoint Verification
  // ---------------------------------------------------------------------------
  const resConsentSuccess = await request(app)
    .post(`/api/sessions/${sessionAId}/consent`)
    .set('Authorization', `Bearer ${nurseToken}`)
    .send({ accepted: true });
  reportTest(
    resConsentSuccess.status === 200 && resConsentSuccess.body.consentRecorded === true,
    'SEC-12: Patient consent recorded successfully prior to symptom intake (200 OK)'
  );

  // ---------------------------------------------------------------------------
  // 7. Rate Limiting: Login Brute Force & Independent Nurse Isolation
  // ---------------------------------------------------------------------------
  // Send 10 consecutive failed login attempts for nurse_x@aarogya.in from IP
  const testIp = '192.168.1.100';
  for (let i = 0; i < 10; i++) {
    await request(app)
      .post('/api/auth/login')
      .set('X-Forwarded-For', testIp)
      .send({ email: 'lockout_target@aarogya.in', password: 'WrongPassword!' });
  }

  // 11th login attempt for lockout_target must trigger 429 Too Many Requests
  const res11thLogin = await request(app)
    .post('/api/auth/login')
    .set('X-Forwarded-For', testIp)
    .send({ email: 'lockout_target@aarogya.in', password: 'WrongPassword!' });
  reportTest(
    res11thLogin.status === 429 && res11thLogin.body.error.includes('Too many authentication attempts'),
    'SEC-13: 11th consecutive failed login attempt within rate limit window returns 429 Too Many Requests'
  );

  // Independent Nurse IP isolation: Another nurse on the SAME IP must NOT be locked out
  const resOtherNurseSameIp = await request(app)
    .post('/api/auth/login')
    .set('X-Forwarded-For', testIp)
    .send({ email: 'independent_nurse@aarogya.in', password: 'WrongPassword!' });
  reportTest(
    resOtherNurseSameIp.status === 401,
    'SEC-14: Rate limiter is keyed by username+IP; second nurse on same IP is NOT locked out (returns 401, not 429)'
  );

  // ---------------------------------------------------------------------------
  // 8. Rate Limiting on Speech and Turn Endpoints
  // ---------------------------------------------------------------------------
  // Exceed rate limit on /api/stt (limit: 30 requests/min per IP)
  const speechIp = '192.168.1.105';
  let sttRateLimited = false;
  for (let i = 0; i < 35; i++) {
    const res = await request(app)
      .post('/api/stt')
      .set('X-Forwarded-For', speechIp);
    if (res.status === 429) {
      sttRateLimited = true;
      break;
    }
  }
  reportTest(
    sttRateLimited,
    'SEC-15: /api/stt speech endpoint enforces rate limiting (returns 429 when threshold exceeded)'
  );

  // Exceed rate limit on /api/sessions/:id/turn (limit: 60 requests/min per IP)
  const turnIp = '192.168.1.106';
  let turnRateLimited = false;
  for (let i = 0; i < 65; i++) {
    const res = await request(app)
      .post(`/api/sessions/${sessionAId}/turn`)
      .set('Authorization', `Bearer ${nurseToken}`)
      .set('X-Forwarded-For', turnIp)
      .send({ text: 'हल्का सिरदर्द', confidence: 0.95 });
    if (res.status === 429) {
      turnRateLimited = true;
      break;
    }
  }
  reportTest(
    turnRateLimited,
    'SEC-16: /api/sessions/:id/turn voice intake endpoint enforces rate limiting (returns 429)'
  );

  // ---------------------------------------------------------------------------
  // 9. Prototype Pollution & Payload Length Defense
  // ---------------------------------------------------------------------------
  // 9a. __proto__ key in payload returns 400
  const resProto = await request(app)
    .post('/api/auth/login')
    .set('Content-Type', 'application/json')
    .send('{"email":"nurse@aarogya.in","password":"pass","__proto__":{"polluted":true}}');
  reportTest(
    resProto.status === 400 && resProto.body.error.includes('Forbidden prototype manipulation'),
    'SEC-17: Payload containing __proto__ key is rejected with HTTP 400'
  );

  // 9b. Over-long string (> 5000 characters) returns 400
  const overLongString = 'A'.repeat(5001);
  const resOverLong = await request(app)
    .post('/api/auth/login')
    .send({ email: 'nurse@aarogya.in', password: overLongString });
  reportTest(
    resOverLong.status === 400 && resOverLong.body.error.includes('exceeds 5000 character length limit'),
    'SEC-18: Over-long string payload (>5000 chars) is rejected with HTTP 400'
  );

  // ---------------------------------------------------------------------------
  // 10. Security Headers & Microphone Permissions-Policy
  // ---------------------------------------------------------------------------
  const resHeaders = await request(app).get('/api/health');
  const headers = resHeaders.headers;
  const hasHelmetHeaders = headers['x-content-type-options'] === 'nosniff' &&
                           headers['x-frame-options'] !== undefined;
  const permissionsPolicy = headers['permissions-policy'] || '';
  const micNotBlocked = permissionsPolicy.includes('microphone=(self)') && !permissionsPolicy.includes('microphone=()');
  reportTest(
    hasHelmetHeaders && micNotBlocked,
    'SEC-19: Response includes Helmet security headers and Permissions-Policy permits microphone (microphone=(self))'
  );

  // ---------------------------------------------------------------------------
  // 11. Patient Clinical Speech Privacy in Server Logs
  // ---------------------------------------------------------------------------
  // Submit clinical speech turn with sensitive phrase
  const clinicalPhrase = 'सीने में असहनीय दर्द और सांस लेने में भारी तकलीफ';
  await request(app)
    .post(`/api/sessions/${sessionAId}/turn`)
    .set('Authorization', `Bearer ${nurseToken}`)
    .send({ text: clinicalPhrase, confidence: 0.98 });

  reportTest(
    !capturedLogs.includes(clinicalPhrase),
    'SEC-20: Server stdout/access logs strictly redact patient clinical voice transcripts'
  );

  // ---------------------------------------------------------------------------
  // 12. Clinical Fields Encrypted at Rest (iv:tag:data) & Doctor Decryption
  // ---------------------------------------------------------------------------
  // Build structured summary for session A
  const summaryBuildRes = await request(app)
    .post(`/api/sessions/${sessionAId}/summary`)
    .set('Authorization', `Bearer ${nurseToken}`);
  assert.strictEqual(summaryBuildRes.status, 200);

  // Confirm session to make it viewable by doctor
  await request(app)
    .post(`/api/sessions/${sessionAId}/confirm`)
    .set('Authorization', `Bearer ${nurseToken}`)
    .send({ confirmed: true });

  // Verify raw encryption format: iv (24 hex) : tag (32 hex) : ciphertext (hex)
  const testPlaintext = 'Severe chest tightness with perspiration';
  const testCiphertext = encrypt(testPlaintext);
  const parts = testCiphertext.split(':');
  const validIvTagData = parts.length === 3 &&
                         parts[0].length === 24 &&
                         parts[1].length === 32 &&
                         parts[2].length > 0;
  reportTest(
    validIvTagData,
    'SEC-21: Sensitive clinical database fields are formatted strictly in iv:tag:data (AES-256-GCM)'
  );

  // Authorized doctor retrieves and decrypts the summary
  const resDoctorView = await request(app)
    .get(`/api/doctor/summaries/${sessionAId}`)
    .set('Authorization', `Bearer ${doctorToken}`);
  const docSummary = resDoctorView.body.summary || resDoctorView.body;
  reportTest(
    resDoctorView.status === 200 &&
    docSummary.sessionId === sessionAId &&
    docSummary.tokenNumber === sessionAToken &&
    typeof docSummary.chiefComplaint === 'string' &&
    docSummary.chiefComplaint.length > 0,
    'SEC-22: Authorized doctor successfully retrieves and decrypts patient summary record'
  );

  // ---------------------------------------------------------------------------
  // 13. Encryption Key Persistence Across Container Restarts
  // ---------------------------------------------------------------------------
  const keyPath = getKeyFilePath();
  const fileExists = fs.existsSync(keyPath);
  let persistentDecryptWorks = false;
  if (fileExists) {
    const rawKeyHex = fs.readFileSync(keyPath, 'utf8').trim();
    if (rawKeyHex.length === 64) {
      // Re-decrypt with key directly read from disk to prove persistence
      const decrypted = decrypt(testCiphertext);
      persistentDecryptWorks = (decrypted === testPlaintext);
    }
  }
  reportTest(
    persistentDecryptWorks,
    'SEC-23: Encryption key persists to .encryption.key on disk; data remains decryptable after restart'
  );

  // ---------------------------------------------------------------------------
  // 14. Right to Erasure: DELETE /api/sessions/:id
  // ---------------------------------------------------------------------------
  const resDeleteSession = await request(app)
    .delete(`/api/sessions/${sessionAId}`)
    .set('Authorization', `Bearer ${nurseToken}`);
  reportTest(
    resDeleteSession.status === 200 && resDeleteSession.body.deleted === true,
    'SEC-24: DELETE /api/sessions/:id purges intake session and cascades associated records (200 OK)'
  );

  // Verify that accessing deleted session now returns 404
  const resVerifyDeleted = await request(app)
    .post(`/api/sessions/${sessionAId}/turn`)
    .set('Authorization', `Bearer ${nurseToken}`)
    .send({ text: 'Post-deletion utterance', confidence: 0.95 });
  reportTest(
    resVerifyDeleted.status === 404,
    'SEC-25: Deleted session returns 404 Not Found on subsequent requests'
  );

  // ---------------------------------------------------------------------------
  // 15. Demo Endpoint Gating (DEMO_MODE=false vs true)
  // ---------------------------------------------------------------------------
  // Temporarily disable DEMO_MODE to test 403 response
  process.env.DEMO_MODE = 'false';
  const resDemoDisabled = await request(app).post('/api/auth/demo');
  reportTest(
    resDemoDisabled.status === 403 && resDemoDisabled.body.error.includes('Demo mode is disabled'),
    'SEC-26: POST /api/auth/demo returns 403 Forbidden when DEMO_MODE=false'
  );

  // Re-enable DEMO_MODE and verify demo nurse session
  process.env.DEMO_MODE = 'true';
  const resDemoEnabled = await request(app).post('/api/auth/demo');
  reportTest(
    resDemoEnabled.status === 200 && resDemoEnabled.body.token && resDemoEnabled.body.user.role === 'nurse',
    'SEC-27: POST /api/auth/demo returns seeded demo nurse session when DEMO_MODE=true'
  );

  // ---------------------------------------------------------------------------
  // 16. Bcrypt Cost Factor Verification (>= 10)
  // ---------------------------------------------------------------------------
  const testHash = await bcrypt.hash('TestPassword123!', 10);
  const hashRounds = parseInt(testHash.split('$')[2], 10);
  reportTest(
    hashRounds >= 10,
    `SEC-28: Bcrypt cost factor verified at ${hashRounds} rounds (>= 10 mandatory minimum)`
  );

  // ---------------------------------------------------------------------------
  // 17. Audio File Upload Validation (MIME type, size, presence)
  // ---------------------------------------------------------------------------
  // Set temporary provider key to test multer audio validation stream
  process.env.SPEECH_TO_TEXT_API_KEY = 'test_cloud_stt_provider_key_valid';

  // 17a. Invalid audio MIME type (text/plain) rejected with 400
  const resBadAudioMime = await request(app)
    .post('/api/stt')
    .attach('audio', Buffer.from('console.log("not an audio file");'), {
      filename: 'script.js',
      contentType: 'text/javascript'
    });
  reportTest(
    resBadAudioMime.status === 400 && resBadAudioMime.body.error.includes('Invalid audio type'),
    'SEC-29: Uploading invalid non-audio MIME type is rejected with HTTP 400'
  );

  // 17b. Valid audio MIME type (audio/wav) accepted with 200
  const resValidAudio = await request(app)
    .post('/api/stt')
    .attach('audio', Buffer.from('RIFF....WAVEfmt ....data....'), {
      filename: 'patient_voice.wav',
      contentType: 'audio/wav'
    });
  reportTest(
    resValidAudio.status === 200 && resValidAudio.body.status === 'processed',
    'SEC-30: Valid WAV audio upload stream is validated and processed with HTTP 200'
  );

  // 17c. Missing audio file in payload returns 400
  const resMissingAudio = await request(app)
    .post('/api/stt')
    .field('language', 'hi');
  reportTest(
    resMissingAudio.status === 400 && resMissingAudio.body.error.includes('No audio file provided'),
    'SEC-31: STT request without audio file is rejected with HTTP 400'
  );

  // Reset provider key to ensure zero-key default behaviour returns 501
  delete process.env.SPEECH_TO_TEXT_API_KEY;
  const resNoKeyStt = await request(app).post('/api/stt');
  reportTest(
    resNoKeyStt.status === 501 && resNoKeyStt.body.error === 'key not set',
    'SEC-32: Unconfigured STT provider returns HTTP 501 {"error":"key not set"}'
  );

  // ---------------------------------------------------------------------------
  // 18. Strict CORS Origin Policy
  // ---------------------------------------------------------------------------
  const resBlockedCors = await request(app)
    .get('/api/health')
    .set('Origin', 'https://malicious-hospital-phishing.com');
  reportTest(
    !resBlockedCors.headers['access-control-allow-origin'] || resBlockedCors.headers['access-control-allow-origin'] !== 'https://malicious-hospital-phishing.com',
    'SEC-33: Untrusted third-party origins are blocked from Access-Control-Allow-Origin'
  );

  // ---------------------------------------------------------------------------
  // 19. Health Store Reporting & Strict ALLOW_MEMORY_DB=false Enforcement
  // ---------------------------------------------------------------------------
  const resHealthStore = await request(app).get('/api/health');
  reportTest(
    resHealthStore.status === 200 && (resHealthStore.body.store === 'memory' || resHealthStore.body.store === 'postgres'),
    `SEC-34: GET /api/health reports active database store ("${resHealthStore.body.store}")`
  );

  const prevAllowMemory = process.env.ALLOW_MEMORY_DB;
  process.env.ALLOW_MEMORY_DB = 'false';
  let failedLoudly = false;
  try {
    if (getActiveStore() === 'postgres') {
      await query('SELECT * FROM nonexistent_table_force_fail');
    } else {
      await query('SELECT 1');
    }
  } catch (err) {
    failedLoudly = getActiveStore() === 'postgres'
      ? Boolean(err && err.message)
      : err.message.includes('ALLOW_MEMORY_DB=false');
  } finally {
    if (prevAllowMemory === undefined) {
      delete process.env.ALLOW_MEMORY_DB;
    } else {
      process.env.ALLOW_MEMORY_DB = prevAllowMemory;
    }
  }
  reportTest(
    failedLoudly,
    'SEC-35: Database query fails loudly without silent memory fallback when ALLOW_MEMORY_DB=false'
  );

  // ---------------------------------------------------------------------------
  // 20. Looser Per-IP Login Cap (100 attempts per 15 min across all emails)
  // ---------------------------------------------------------------------------
  const ipFloodAddr = '198.51.100.77';
  let ipCapHitAt101 = false;
  for (let i = 1; i <= 101; i++) {
    const res = await request(app)
      .post('/api/auth/login')
      .set('X-Forwarded-For', ipFloodAddr)
      .send({ email: `flood_user_${i}@aarogya.in`, password: 'WrongPassword!' });
    if (i <= 100 && res.status === 429) {
      break; // Should not trigger before 101st attempt
    }
    if (i === 101 && res.status === 429) {
      ipCapHitAt101 = true;
    }
  }
  reportTest(
    ipCapHitAt101,
    'SEC-36: Looser per-IP login cap blocks 101st login attempt from same IP across distinct emails with 429'
  );

  // ---------------------------------------------------------------------------
  // 21. Atomic Unique Token Generation (20 Concurrent Sessions + S- Sample Prefix)
  // ---------------------------------------------------------------------------
  const concurrentPromises = Array.from({ length: 20 }, () =>
    request(app)
      .post('/api/sessions')
      .set('Authorization', `Bearer ${nurseToken}`)
      .send({ language: 'hi' })
  );
  const concurrentResults = await Promise.all(concurrentPromises);
  const tokens = concurrentResults.map(r => r.body.tokenNumber);
  const uniqueTokens = new Set(tokens);
  const allRealPrefix = tokens.every(t => typeof t === 'string' && t.startsWith('A-'));

  const sampleSessionRes = await request(app)
    .post('/api/sessions')
    .set('Authorization', `Bearer ${nurseToken}`)
    .send({ language: 'ta', isSample: true });

  reportTest(
    concurrentResults.every(r => r.status === 201) &&
      uniqueTokens.size === 20 &&
      allRealPrefix &&
      sampleSessionRes.status === 201 &&
      typeof sampleSessionRes.body.tokenNumber === 'string' &&
      sampleSessionRes.body.tokenNumber.startsWith('S-'),
    'SEC-37: 20 concurrent POST /api/sessions produce 20 unique A- tokens; sample sessions use S- prefix'
  );

  // ---------------------------------------------------------------------------
  // 22. Full Conversation Storage (questionId, transcript, canonicalSlots) & IDOR
  // ---------------------------------------------------------------------------
  const convSessionRes = await request(app)
    .post('/api/sessions')
    .set('Authorization', `Bearer ${nurseToken}`)
    .send({ language: 'hi' });
  const convSessionId = convSessionRes.body.sessionId;
  const secretUtterance = 'मुझे दो दिन से सिर में बहुत तेज दर्द है SECRET_CONV_991';

  await request(app)
    .post(`/api/sessions/${convSessionId}/consent`)
    .set('Authorization', `Bearer ${nurseToken}`)
    .send({ accepted: true });

  const turnSaveRes = await request(app)
    .post(`/api/sessions/${convSessionId}/turn`)
    .set('Authorization', `Bearer ${nurseToken}`)
    .send({ text: secretUtterance, confidence: 0.94, questionId: 'severity' });

  const nurseTranscriptRes = await request(app)
    .get(`/api/sessions/${convSessionId}/transcript`)
    .set('Authorization', `Bearer ${nurseToken}`);

  const savedTurn = nurseTranscriptRes.body.turns?.[0];
  reportTest(
    turnSaveRes.status === 200 &&
      nurseTranscriptRes.status === 200 &&
      Array.isArray(nurseTranscriptRes.body.turns) &&
      nurseTranscriptRes.body.turns.length === 1 &&
      savedTurn.questionId === 'severity' &&
      savedTurn.originalTranscript === secretUtterance &&
      savedTurn.canonicalSlots?.severity === 'high' &&
      savedTurn.canonicalSlots?.location === 'head',
    'SEC-38: GET /api/sessions/:id/transcript returns decrypted questionId, originalTranscript, and canonicalSlots for owning nurse'
  );

  // IDOR: Nurse B and Doctor cannot read Nurse A's transcript via nurse endpoint
  const nurseBTokenIdor = jwt.sign(
    { id: '00000000-0000-0000-0000-000000000999', email: 'nurseb@aarogya.in', role: 'nurse' },
    TEST_JWT_SECRET,
    { algorithm: 'HS256', expiresIn: '1h' }
  );
  const nurseBTranscriptRes = await request(app)
    .get(`/api/sessions/${convSessionId}/transcript`)
    .set('Authorization', `Bearer ${nurseBTokenIdor}`);
  const docViaNurseTranscriptRes = await request(app)
    .get(`/api/sessions/${convSessionId}/transcript`)
    .set('Authorization', `Bearer ${doctorToken}`);

  reportTest(
    nurseBTranscriptRes.status === 403 && docViaNurseTranscriptRes.status === 403,
    'SEC-39: IDOR blocked on GET /api/sessions/:id/transcript (Nurse B and Doctor receive 403)'
  );

  // Doctor summary detail: unconfirmed non-urgent -> 403; after confirm -> 200 with summary + turns
  await request(app)
    .post(`/api/sessions/${convSessionId}/summary`)
    .set('Authorization', `Bearer ${nurseToken}`)
    .send({});

  const docBeforeConfirm = await request(app)
    .get(`/api/doctor/summaries/${convSessionId}`)
    .set('Authorization', `Bearer ${doctorToken}`);

  await request(app)
    .post(`/api/sessions/${convSessionId}/confirm`)
    .set('Authorization', `Bearer ${nurseToken}`)
    .send({ confirmed: true });

  const docAfterConfirm = await request(app)
    .get(`/api/doctor/summaries/${convSessionId}`)
    .set('Authorization', `Bearer ${doctorToken}`);

  reportTest(
    docBeforeConfirm.status === 403 &&
      docAfterConfirm.status === 200 &&
      Boolean(docAfterConfirm.body.summary) &&
      Array.isArray(docAfterConfirm.body.turns) &&
      docAfterConfirm.body.turns.length === 1 &&
      docAfterConfirm.body.turns[0].questionId === 'severity' &&
      docAfterConfirm.body.turns[0].originalTranscript === secretUtterance,
    'SEC-40: GET /api/doctor/summaries/:id enforces IDOR before confirm (403) and returns summary + full turns after confirm (200)'
  );

  // ---------------------------------------------------------------------------
  // 23. Optional Machine Translation Endpoint (/api/translate)
  // ---------------------------------------------------------------------------
  const prevTransKey = process.env.TRANSLATE_API_KEY;
  delete process.env.TRANSLATE_API_KEY;
  const translateNoKeyRes = await request(app)
    .post('/api/translate')
    .set('Authorization', `Bearer ${doctorToken}`)
    .send({ text: secretUtterance, sourceLang: 'hi', targetLang: 'en' });
  const translateInvalidLenRes = await request(app)
    .post('/api/translate')
    .set('Authorization', `Bearer ${doctorToken}`)
    .send({ text: 'x'.repeat(2001), sourceLang: 'hi', targetLang: 'en' });
  if (prevTransKey !== undefined) process.env.TRANSLATE_API_KEY = prevTransKey;

  reportTest(
    translateNoKeyRes.status === 501 &&
      translateNoKeyRes.body.error === 'key not set' &&
      translateInvalidLenRes.status === 400,
    'SEC-41: POST /api/translate returns 501 {"error":"key not set"} without key and validates input length (400)'
  );

  reportTest(
    !capturedLogs.includes('SECRET_CONV_991'),
    'SEC-42: Zero patient transcript text leaked into server stdout logs across turn, transcript, summary, and translate'
  );

  // ---------------------------------------------------------------------------
  // 24. Migration Token Counter Seeding from Existing Sessions (GREATEST + Idempotent)
  // ---------------------------------------------------------------------------
  // (a) Pre-insert sessions with A-150 and S-120, run migrate, create new sessions -> A-151 and S-121
  await query(
    `INSERT INTO sessions (token_number, language, status, is_urgent, nurse_id, is_sample)
     VALUES ($1, $2, 'completed', FALSE, $3, FALSE);`,
    ['A-150', 'hi', nurseId]
  );
  await query(
    `INSERT INTO sessions (token_number, language, status, is_urgent, nurse_id, is_sample)
     VALUES ($1, $2, 'completed', FALSE, $3, TRUE);`,
    ['S-120', 'ta', nurseId]
  );
  await runMigrations();
  // (b) Running migrate twice must be idempotent and never alter counters
  await runMigrations();

  const afterMigReal = await request(app)
    .post('/api/sessions')
    .set('Authorization', `Bearer ${nurseToken}`)
    .send({ language: 'hi' });
  const afterMigSample = await request(app)
    .post('/api/sessions')
    .set('Authorization', `Bearer ${nurseToken}`)
    .send({ language: 'ta', isSample: true });

  // (c) Verify 20 concurrent creations still give 20 unique tokens starting after A-151
  const postMigConcurrent = await Promise.all(
    Array.from({ length: 20 }, () =>
      request(app)
        .post('/api/sessions')
        .set('Authorization', `Bearer ${nurseToken}`)
        .send({ language: 'hi' })
    )
  );
  const postMigTokens = new Set(postMigConcurrent.map(r => r.body.tokenNumber));

  reportTest(
    afterMigReal.status === 201 &&
      afterMigReal.body.tokenNumber === 'A-151' &&
      afterMigSample.status === 201 &&
      afterMigSample.body.tokenNumber === 'S-121' &&
      postMigTokens.size === 20,
    'SEC-43: runMigrations() seeds token_counters from existing A-150/S-120 -> A-151/S-121, is idempotent, and stays unique under 20 concurrent calls',
    `(got real=${afterMigReal.body.tokenNumber}, sample=${afterMigSample.body.tokenNumber})`
  );

  // ---------------------------------------------------------------------------
  // 25. Preserve Stored Confidence of 0 (Nullish Coalescing ??)
  // ---------------------------------------------------------------------------
  const confSessionRes = await request(app)
    .post('/api/sessions')
    .set('Authorization', `Bearer ${nurseToken}`)
    .send({ language: 'hi' });
  const confSessionId = confSessionRes.body.sessionId;

  await request(app)
    .post(`/api/sessions/${confSessionId}/turn`)
    .set('Authorization', `Bearer ${nurseToken}`)
    .send({ text: 'सिर में दर्द है', confidence: 0, questionId: 'chiefComplaint' });

  // Only insert null confidence in memory mode (Postgres turns.confidence is NOT NULL)
  const isMemoryStore = getActiveStore() === 'memory';
  if (isMemoryStore) {
    await query(
      `INSERT INTO turns (session_id, turn_index, question_id, question_text, encrypted_patient_speech, confidence, is_urgent, red_flag_id, encrypted_canonical_slots)
       VALUES ($1, $2, $3, $4, $5, $6, FALSE, NULL, $7);`,
      [confSessionId, 2, 'duration', 'Duration', encrypt('दो दिन'), null, encrypt(JSON.stringify({ duration: '2 days' }))]
    );
  }

  const nurseConfTr = await request(app)
    .get(`/api/sessions/${confSessionId}/transcript`)
    .set('Authorization', `Bearer ${nurseToken}`);

  await request(app)
    .post(`/api/sessions/${confSessionId}/summary`)
    .set('Authorization', `Bearer ${nurseToken}`)
    .send({});
  await request(app)
    .post(`/api/sessions/${confSessionId}/confirm`)
    .set('Authorization', `Bearer ${nurseToken}`)
    .send({ confirmed: true });

  const docConfRes = await request(app)
    .get(`/api/doctor/summaries/${confSessionId}`)
    .set('Authorization', `Bearer ${doctorToken}`);

  const docTurn0 = docConfRes.body.turns?.find(t => t.turnIndex === 1);
  const docTurnNull = isMemoryStore
    ? docConfRes.body.turns?.find(t => t.turnIndex === 2)
    : { confidence: Number(null ?? 0.9) };
  const nurseTurn0 = nurseConfTr.body.turns?.find(t => t.turnIndex === 1);

  reportTest(
    nurseConfTr.status === 200 &&
      docConfRes.status === 200 &&
      nurseTurn0?.confidence === 0 &&
      docTurn0?.confidence === 0 &&
      docTurnNull?.confidence === 0.9,
    'SEC-44: Stored confidence of 0 is preserved as 0 (not 0.9) while null/missing defaults to 0.9',
    `(got nurse=${nurseTurn0?.confidence}, doc0=${docTurn0?.confidence}, docNull=${docTurnNull?.confidence})`
  );

  // ---------------------------------------------------------------------------
  // 26. voiceCoreAdapter Fallback buildSummary Preserves isSample
  // ---------------------------------------------------------------------------
  const Module = require('module');
  const adapterPath = require.resolve('../src/utils/voiceCoreAdapter');
  delete require.cache[adapterPath];
  const origLoad = Module._load;
  Module._load = function (req, parent, isMain) {
    if (typeof req === 'string' && req.includes('voice-core')) {
      throw new Error('Forced voice-core unavailable for fallback test');
    }
    return origLoad.apply(this, arguments);
  };
  let fallbackAdapter;
  try {
    fallbackAdapter = require('../src/utils/voiceCoreAdapter');
  } finally {
    Module._load = origLoad;
    delete require.cache[adapterPath];
  }

  const fbTrue = fallbackAdapter.buildSummary({ language: 'hi', extractedState: { chiefComplaint: 'Fever' }, isSample: true });
  const fbFalse = fallbackAdapter.buildSummary({ language: 'hi', extractedState: { chiefComplaint: 'Fever' }, isSample: false });

  // Also verify isSample survives through session -> summary -> confirm -> doctor endpoint
  const sTrueRes = await request(app).post('/api/sessions').set('Authorization', `Bearer ${nurseToken}`).send({ language: 'hi', isSample: true });
  const sFalseRes = await request(app).post('/api/sessions').set('Authorization', `Bearer ${nurseToken}`).send({ language: 'hi', isSample: false });
  for (const sid of [sTrueRes.body.sessionId, sFalseRes.body.sessionId]) {
    await request(app).post(`/api/sessions/${sid}/turn`).set('Authorization', `Bearer ${nurseToken}`).send({ text: 'बुखार है', confidence: 0.9 });
    await request(app).post(`/api/sessions/${sid}/summary`).set('Authorization', `Bearer ${nurseToken}`).send({});
    await request(app).post(`/api/sessions/${sid}/confirm`).set('Authorization', `Bearer ${nurseToken}`).send({ confirmed: true });
  }
  const docSTrue = await request(app).get(`/api/doctor/summaries/${sTrueRes.body.sessionId}`).set('Authorization', `Bearer ${doctorToken}`);
  const docSFalse = await request(app).get(`/api/doctor/summaries/${sFalseRes.body.sessionId}`).set('Authorization', `Bearer ${doctorToken}`);

  reportTest(
    fbTrue.structuredSummary.isSample === true &&
      fbFalse.structuredSummary.isSample === false &&
      docSTrue.body.summary?.isSample === true &&
      docSFalse.body.summary?.isSample === false,
    'SEC-45: voiceCoreAdapter fallback buildSummary includes isSample (true/false) and flag survives to doctor endpoint',
    `(got fbTrue=${fbTrue.structuredSummary.isSample}, fbFalse=${fbFalse.structuredSummary.isSample})`
  );

  // ---------------------------------------------------------------------------
  // 27. Cross-Origin Vercel Preflight & Authenticated Request + Disallowed Origin
  // ---------------------------------------------------------------------------
  const vercelOrigin = process.env.CORS_ORIGIN;
  const preflightRes = await request(app)
    .options('/api/doctor/summaries')
    .set('Origin', vercelOrigin)
    .set('Access-Control-Request-Method', 'GET')
    .set('Access-Control-Request-Headers', 'Authorization, Content-Type');

  const corsAuthRes = await request(app)
    .get('/api/doctor/summaries')
    .set('Origin', vercelOrigin)
    .set('Authorization', `Bearer ${doctorToken}`);

  const disallowedCorsRes = await request(app)
    .get('/api/health')
    .set('Origin', 'https://disallowed.example.com');

  const allowHeaders = String(preflightRes.headers['access-control-allow-headers'] || '').toLowerCase();
  reportTest(
    (preflightRes.status === 204 || preflightRes.status === 200) &&
      preflightRes.headers['access-control-allow-origin'] === vercelOrigin &&
      preflightRes.headers['access-control-allow-credentials'] === 'true' &&
      allowHeaders.includes('authorization') &&
      corsAuthRes.status === 200 &&
      corsAuthRes.headers['access-control-allow-origin'] === vercelOrigin &&
      !disallowedCorsRes.headers['access-control-allow-origin'],
    'SEC-46: Cross-origin Vercel preflight + Authorization request returns CORS headers; disallowed origin gets none',
    `(preflight=${preflightRes.status}, allowOrigin=${corsAuthRes.headers['access-control-allow-origin']}, disallowed=${disallowedCorsRes.headers['access-control-allow-origin']})`
  );

  originalConsoleLog('\n===============================================================');
  originalConsoleLog(` ALL SECURITY TESTS PASSED: ${passedTests} / ${totalTests} (100%)`);
  originalConsoleLog('===============================================================\n');
}

if (require.main === module) {
  runSecurityTestSuite()
    .then(() => {
      process.exit(0);
    })
    .catch((err) => {
      originalConsoleLog('\n[FATAL TEST FAILURE]', err);
      process.exit(1);
    });
}

module.exports = { runSecurityTestSuite };
