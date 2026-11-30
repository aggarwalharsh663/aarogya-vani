# Aarogya Vani API Specification

All endpoints are prefixed with `/api`.  
Content-Type: `application/json` (except `/api/stt` which accepts `multipart/form-data`).  
Authentication: HTTP Bearer Token (`Authorization: Bearer <jwt-token>`), validated against role (`nurse`, `doctor`, `admin`).

---

## 1. System & Authentication

### GET /api/health
Public health check endpoint.

**Request:**
```http
GET /api/health HTTP/1.1
Host: localhost:3000
```

**Response (200 OK):**
```json
{
  "status": "ok",
  "service": "aarogya-vani-backend",
  "timestamp": "2026-11-28T13:20:00.000Z",
  "uptime": 124.5,
  "environment": "production"
}
```

---

### POST /api/auth/login
Authenticates a healthcare staff member (nurse or doctor).

**Request:**
```http
POST /api/auth/login HTTP/1.1
Content-Type: application/json

{
  "email": "nurse@aarogya.in",
  "password": "Password123!"
}
```

**Response (200 OK):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "usr_nurse_01",
    "name": "Sunita Devi",
    "role": "nurse",
    "centre": "Aarogya Sub-Centre Rampur"
  }
}
```

---

### POST /auth/demo (and /api/auth/demo)
Public demo endpoint enabled strictly when `DEMO_MODE=true` in environment. Generates an authenticated session token for the seeded demo nurse.

**Request:**
```http
POST /auth/demo HTTP/1.1
Content-Type: application/json
```

**Response (200 OK when DEMO_MODE=true):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "demo-nurse-01",
    "name": "Sunita Devi (Nurse)",
    "email": "nurse@aarogya.in",
    "role": "nurse",
    "centre": "Aarogya Sub-Centre Rampur"
  }
}
```

**Response (403 Forbidden when DEMO_MODE is not true):**
```json
{
  "error": "Demo mode is disabled in production. Set DEMO_MODE=true to enable seeded nurse demo session."
}
```

---

### GET /api/auth/me
Retrieves the profile and roles of the currently authenticated session.

**Request:**
```http
GET /api/auth/me HTTP/1.1
Authorization: Bearer <jwt-token>
```

**Response (200 OK):**
```json
{
  "id": "usr_nurse_01",
  "name": "Sunita Devi",
  "email": "nurse@aarogya.in",
  "role": "nurse",
  "centre": "Aarogya Sub-Centre Rampur"
}
```

---

## 2. Patient Voice Intake Sessions

### POST /api/sessions
Initiates a new voice intake session. Called by the nurse before handing the device to the patient.

**Required Role:** `nurse`

**Request:**
```http
POST /api/sessions HTTP/1.1
Authorization: Bearer <jwt-token>
Content-Type: application/json

{
  "language": "hi"
}
```

**Response (201 Created):**
```json
{
  "sessionId": "ses_9a8b7c6d-1234",
  "tokenNumber": "A-102",
  "language": "hi",
  "status": "pending_consent",
  "createdAt": "2026-11-28T13:25:00.000Z"
}
```

---

### POST /api/sessions/:id/consent
Records patient voice or tapped consent to record intake.

**Required Role:** `nurse` or active session token

**Request:**
```http
POST /api/sessions/ses_9a8b7c6d-1234/consent HTTP/1.1
Authorization: Bearer <jwt-token>
Content-Type: application/json

{
  "accepted": true
}
```

**Response (200 OK):**
```json
{
  "sessionId": "ses_9a8b7c6d-1234",
  "consentRecorded": true,
  "greetingPrompt": "नमस्ते। मुझे बताइए कि आपको क्या परेशानी हो रही है?"
}
```

---

### POST /api/sessions/:id/turn
Submits a transcribed patient utterance to evaluate progress, extract clinical symptoms, detect emergency red flags, and obtain the next follow-up question.

**Required Role:** `nurse` or session token

**Request:**
```http
POST /api/sessions/ses_9a8b7c6d-1234/turn HTTP/1.1
Authorization: Bearer <jwt-token>
Content-Type: application/json

{
  "text": "मुझे दो दिन से बहुत तेज बुखार और बदन में दर्द है",
  "confidence": 0.94
}
```

**Response (200 OK - Standard Follow-up):**
```json
{
  "sessionId": "ses_9a8b7c6d-1234",
  "turnCount": 2,
  "urgent": false,
  "redFlag": null,
  "extracted": {
    "chiefComplaint": "बहुत तेज बुखार और बदन में दर्द",
    "duration": "2 days"
  },
  "nextQuestion": {
    "id": "severity",
    "text": "यह दर्द या परेशानी कितनी तेज है? 1 से 10 के बीच बताएं, या थोड़ा, मध्यम या बहुत ज्यादा?",
    "shortText": "गंभीरता"
  }
}
```

**Response (200 OK - Emergency Red Flag Triggered):**
```json
{
  "sessionId": "ses_9a8b7c6d-1234",
  "turnCount": 1,
  "urgent": true,
  "redFlag": {
    "id": "CHEST_PAIN_SWEATING",
    "category": "cardiovascular",
    "description": "Chest pain with sweating / heavy chest"
  },
  "alertSpokenText": "कृपया तुरंत नर्स को बताएं। यह आपातकालीन लक्षण हो सकता है।",
  "nextQuestion": null,
  "completed": true
}
```

---

### POST /api/sessions/:id/summary
Compiles extracted responses into a structured pre-consultation summary and formats the readback in the patient's language.

**Required Role:** `nurse` or `doctor`

**Request:**
```http
POST /api/sessions/ses_9a8b7c6d-1234/summary HTTP/1.1
Authorization: Bearer <jwt-token>
```

**Response (200 OK):**
```json
{
  "sessionId": "ses_9a8b7c6d-1234",
  "summary": {
    "tokenNumber": "A-102",
    "patientId": "p-552",
    "intakeTimestamp": "2026-11-28T13:28:15.000Z",
    "intakeLanguage": "hi",
    "chiefComplaint": "High fever with chills and severe body ache",
    "duration": "2 days",
    "severity": "7/10 (High)",
    "bodyLocation": "Full body and throat",
    "associatedSymptoms": {
      "fever": "Reported with chills",
      "vomiting": "None reported"
    },
    "medicinesTaken": "Paracetamol 650mg OTC from local shop",
    "existingIllnesses": "Hypertension on regular medication",
    "redFlags": [],
    "isUrgent": false,
    "clinicalNotice": "INTAKE SUMMARY ONLY - NOT A MEDICAL DIAGNOSIS OR PRESCRIPTION"
  },
  "readback": {
    "spokenText": "आपने बताया: मुख्य तकलीफ तेज बुखार, अवधि दो दिन, गंभीरता 7 नंबर, ली गई दवाएं पैरासिटामोल। क्या यह जानकारी सही है?",
    "confirmYesText": "हाँ",
    "confirmNoText": "नहीं"
  }
}
```

---

### POST /api/sessions/:id/confirm
Records patient confirmation of the readback, or processes corrections.

**Request (Confirmed):**
```http
POST /api/sessions/ses_9a8b7c6d-1234/confirm HTTP/1.1
Authorization: Bearer <jwt-token>
Content-Type: application/json

{
  "confirmed": true
}
```

**Response (200 OK):**
```json
{
  "sessionId": "ses_9a8b7c6d-1234",
  "status": "confirmed",
  "tokenNumber": "A-102",
  "readyForDoctor": true
}
```

**Request (With Correction):**
```http
POST /api/sessions/ses_9a8b7c6d-1234/confirm HTTP/1.1
Authorization: Bearer <jwt-token>
Content-Type: application/json

{
  "confirmed": false,
  "correction": "बुखार दो दिन नहीं चार दिन से है"
}
```

**Response (200 OK):**
```json
{
  "sessionId": "ses_9a8b7c6d-1234",
  "status": "updated",
  "rePrompt": "अवधि को चार दिन के रूप में संशोधित कर दिया गया है। क्या अब यह सही है?"
}
```

---

## 3. Speech Adapters (Paid Cloud Fallback)

### POST /api/stt
Cloud speech-to-text adapter.

**Request:** `multipart/form-data` with `audio` binary.

**Response when key is NOT set (Default):**
```http
HTTP/1.1 501 Not Implemented
Content-Type: application/json

{
  "error": "key not set",
  "message": "Cloud Speech-to-Text provider key is not configured. Web Speech API or offline mode will be used by the browser."
}
```

---

### POST /api/tts
Cloud text-to-speech adapter.

**Request:**
```http
POST /api/tts HTTP/1.1
Content-Type: application/json

{
  "text": "नमस्ते",
  "lang": "hi"
}
```

**Response when key is NOT set (Default):**
```http
HTTP/1.1 501 Not Implemented
Content-Type: application/json

{
  "error": "key not set",
  "message": "Cloud Text-to-Speech provider key is not configured. Browser speechSynthesis or offline audio will be used."
}
```

---

## 4. Doctor Dashboard & Data Deletion

### GET /api/doctor/summaries
Lists confirmed patient summaries for the doctor, ordered by urgency and token number.

**Required Role:** `doctor`

**Request:**
```http
GET /api/doctor/summaries HTTP/1.1
Authorization: Bearer <jwt-token>
```

**Response (200 OK):**
```json
[
  {
    "sessionId": "ses_9a8b7c6d-1234",
    "tokenNumber": "A-102",
    "chiefComplaint": "High fever with chills and severe body ache",
    "duration": "2 days",
    "severity": "7/10",
    "isUrgent": false,
    "intakeLanguage": "hi",
    "createdAt": "2026-11-28T13:28:15.000Z"
  }
]
```

---

### GET /api/doctor/summaries/:id
Retrieves the full clinical intake details for a specific patient token.

**Required Role:** `doctor`

**Request:**
```http
GET /api/doctor/summaries/ses_9a8b7c6d-1234 HTTP/1.1
Authorization: Bearer <jwt-token>
```

**Response (200 OK):**
```json
{
  "sessionId": "ses_9a8b7c6d-1234",
  "tokenNumber": "A-102",
  "summary": {
    "chiefComplaint": "High fever with chills and severe body ache",
    "duration": "2 days",
    "severity": "7/10 (High)",
    "bodyLocation": "Full body and throat",
    "associatedSymptoms": {
      "fever": "Reported with chills",
      "vomiting": "None reported"
    },
    "medicinesTaken": "Paracetamol 650mg OTC from local shop",
    "existingIllnesses": "Hypertension on regular medication",
    "redFlags": [],
    "isUrgent": false,
    "clinicalNotice": "INTAKE SUMMARY ONLY - NOT A MEDICAL DIAGNOSIS OR PRESCRIPTION"
  },
  "turns": [
    {
      "turnIndex": 1,
      "questionId": "severity",
      "originalTranscript": "मुझे दो दिन से बहुत तेज बुखार है",
      "canonicalSlots": { "duration": "2 days", "severity": "high", "fever": "high" },
      "confidence": 0.94,
      "isUrgent": false,
      "redFlagId": null
    }
  ]
}
```

---

### GET /api/sessions/:id/transcript
Retrieves the decrypted full conversation turns (`questionId`, `originalTranscript`, `canonicalSlots`) for the nurse's own session.
**IDOR Rule:** Only the session's owning nurse or an admin can access (returns `403` for other nurses or doctors).

**Response (200 OK):**
```json
{
  "sessionId": "ses_9a8b7c6d-1234",
  "tokenNumber": "A-102",
  "language": "hi",
  "isSample": false,
  "isUrgent": false,
  "turns": [
    {
      "turnIndex": 1,
      "questionId": "chiefComplaint",
      "originalTranscript": "मुझे दो दिन से बुखार है",
      "canonicalSlots": { "duration": "2 days", "fever": "yes" },
      "confidence": 0.92,
      "isUrgent": false,
      "redFlagId": null
    }
  ]
}
```

---

### POST /api/translate
Optional machine translation adapter for raw free-form patient transcripts (`TRANSLATE_PROVIDER` + `TRANSLATE_API_KEY`). Rate-limited and length-validated (`1..2000` chars).

**Request:**
```json
{
  "text": "मुझे दो दिन से बुखार है",
  "sourceLang": "hi",
  "targetLang": "en"
}
```

**Response when key is NOT set (501 Not Implemented):**
```json
{
  "error": "key not set"
}
```

**Response when key IS set (200 OK):**
```json
{
  "translatedText": "I have had a fever for two days",
  "label": "machine translated, verify with patient",
  "provider": "google"
}
```

---

### DELETE /api/sessions/:id
Deletes a patient intake record pursuant to clinical privacy and data retention policies.

**Required Role:** `admin` or authorized healthcare supervisor

**Request:**
```http
DELETE /api/sessions/ses_9a8b7c6d-1234 HTTP/1.1
Authorization: Bearer <jwt-token>
```

**Response (200 OK):**
```json
{
  "sessionId": "ses_9a8b7c6d-1234",
  "deleted": true,
  "message": "Patient intake record securely purged"
}
```

---

## 5. Frontend Voice Hook Contract: `useVoiceSession(language)`

Shared contract for Person B and Person C implemented in `frontend/src/voice/useVoiceSession.js`:

```javascript
/**
 * Hook Signature:
 * const session = useVoiceSession(language);
 *
 * State & Actions Contract:
 */
{
  // State
  status: 'idle' | 'listening' | 'thinking' | 'speaking' | 'urgent' | 'confirming' | 'done' | 'error' | 'unsupported',
  transcript: '',             // Live or finalized recognized patient speech
  currentQuestion: null,      // Current prompt object { id, text, shortText }
  urgent: false,              // Boolean emergency triage flag
  summary: null,              // Structured summary object for doctor
  readback: null,             // Patient readback dialogue
  errorMessage: null,         // Error description if status === 'error'
  isOffline: false,           // Boolean indicating offline scripted fallback
  nurseAssistMode: false,     // Triggered after 2 failed recognitions or mic denial

  // Actions
  start: () => {},            // Starts voice intake flow / listening
  stop: () => {},             // Stops speech recognition
  answerYesNo: (yes) => {},   // Handles yes/no button or voice confirmation
  submitTyped: (text) => {},  // Fallback submit for nurse-assisted typing
  correctTranscript: (text) => {} // Edits transcript or corrects intake fact
}
```
