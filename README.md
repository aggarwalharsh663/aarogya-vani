# Aarogya Vani (आरोग्य वाणी / ஆரோக்கிய வாணி)

> **Voice-First Symptom Intake Helper for Village Health Centres in India**  
> *Clinical Intake, NEVER Medical Advice or Diagnosis*

---

## 1. Project Overview

Aarogya Vani is a voice-first healthcare intake companion deployed at rural sub-centres and Ayushman Arogya Mandirs across India. It allows rural patients—many of whom are elderly, have limited literacy, speak regional dialects with code-mixed vernacular (Hinglish/Tanglish), and cannot comfortably read or type—to describe their complaints naturally by voice.

### Core Principles
1. **Intake, Not Medical Advice**: Aarogya Vani NEVER diagnoses, prescribes, or suggests medications. It structures the patient's narrative for healthcare professionals.
2. **Voice as Primary Modality**: Typing is exclusively a nurse-assisted fallback triggered only after 2 recognition failures or microphone permission denial.
3. **Emergency Red Flag Detection**: Instantly detects emergency signs (e.g., chest pain with sweating, shortness of breath, collapse, severe hemorrhage) and halts the intake flow, urging the patient to alert the nurse immediately and flagging the nurse dashboard as **URGENT**.
4. **Zero-Config Execution**: Boots with a single command (`docker compose up`) without requiring an `.env` file or external API keys.

---

## 2. Quick Start (Hackathon Hard Requirements)

### Run with Docker Compose
```bash
docker compose up
```
- Open `http://localhost:3000` in Google Chrome.
- **Port 3000** serves the unified Express server and interactive React application directly.
- **No `.env` file or API keys needed**: Default speech recognition runs in the browser via Web Speech API (`SpeechRecognition` + `speechSynthesis`), with an offline scripted fallback mode.

### Seed Demo Accounts
Documented demo accounts available out-of-the-box:
| Role | User ID | Username / Name | Notes |
| :--- | :--- | :--- | :--- |
| **Nurse** | `demo-nurse-01` | `nurse@aarogya.in` (Sunita Devi) | Starts intake, picks language, reviews alerts |
| **Doctor** | `demo-doctor-01` | `doctor@aarogya.in` (Dr. A. Sharma) | Reads structured pre-consultation summary |
| **Admin** | `demo-admin-01` | `admin@aarogya.in` (System Admin) | Centre management, audit logs, data retention |

> **One-Click Demo**: Tapping **"Try the demo"** on `http://localhost:3000` automatically starts a session as the seeded nurse.

### Optional Live Link (Vercel + Render)
- See [`docs/live-link.md`](docs/live-link.md) for split deployment instructions (Frontend on Vercel, Backend + PostgreSQL on Render).
- **Demo data only**: The live link runs with `DEMO_MODE=true` and seeded demo records only—do not enter real patient data.
- **Cold start**: Render's free backend sleeps after inactivity, so the first load can take ~1 minute.
- **Voice input**: Live microphone intake requires **HTTPS** and **Google Chrome**.

---

## 3. Team Ownership & Repository Structure

To ensure three developers work concurrently without merge conflicts, strict folder ownership is enforced:

```
aarogya-vani/
├── backend/                   # [Person A] API, authentication, database, security
│   ├── src/
│   │   ├── config/db.js       # Parameterized SQL connection pool
│   │   ├── routes/health.js   # /api/health endpoint
│   │   └── server.js          # Express app, security middleware, static server
│   └── package.json
│
├── voice-core/                # [Person B] Pure JS logic shared between backend and frontend
│   ├── src/
│   │   ├── languages/         # Language configs (Hindi: hi, Tamil: ta)
│   │   ├── redFlags.js        # Emergency keyword rules & compound triggers
│   │   ├── questionFlow.js    # Max 8 adaptive follow-ups skipping answered questions
│   │   ├── summaryBuilder.js  # Doctor summary builder & patient readback
│   │   └── index.js
│   └── package.json
│
├── frontend/                  # [Person B & Person C]
│   ├── src/
│   │   ├── voice/             # [Person B] Speech hooks & offline scripted engine
│   │   ├── ui/                # [Person C] Accessible design system (large touch targets)
│   │   ├── screens/           # [Person C] Landing, Nurse, PatientVoice, Doctor screens
│   │   ├── App.jsx
│   │   └── index.jsx
│   ├── public/index.html
│   └── package.json
│
├── docs/
│   ├── api.md                 # Complete REST API specification with examples
│   └── audit/                 # Security audit and regression logs per person
│       ├── person-a.md
│       ├── person-b.md
│       └── person-c.md
│
├── docker-compose.yml         # [Person A] Postgres + app with healthchecks
├── Dockerfile                 # [Person A] Multi-stage build
├── .env.example               # [Person A] All variables with placeholders
└── README.md
```

---

## 4. Offline Demo Mode, Privacy & Browser Requirements

- **Supported Browser**: **Google Chrome** is required for live Web Speech API recognition (`window.SpeechRecognition` / `webkitSpeechRecognition`).
- **Privacy Note (Chrome Speech Recognition)**: When live Chrome speech recognition is used, voice audio is sent to Google's speech servers for transcription. Every patient session displays an explicit consent screen explaining this and that the tool is **symptom intake only, not medical advice** before microphone capture begins.
- **Demo Data Only**: Whenever `DEMO_MODE=true`, the Landing, Nurse, Login, and Doctor screens display a visible **"Demo data only"** banner.
- **Unsupported Browser Detection**: If opened in a browser lacking `window.SpeechRecognition`, the app displays *"Please open this app in Google Chrome"* and offers a **"Try a sample patient"** button.
- **Offline Scripted Simulation**:
  - Sample 1: *Ram Singh (Hindi)* - 2 days of fever & cough, severity 7/10.
  - Sample 2: *Murugan (Tamil)* - Sudden chest pain with sweating triggering immediate **URGENT RED FLAG**.
- **Confidence Normalisation Trade-Off**: Android and Chrome's Web Speech API often return `confidence: 0` on valid regional speech when acoustic confidence scoring is unavailable. To prevent false lockouts, non-empty transcripts with `confidence === 0` are normalised to `0.85`, while **empty/whitespace transcripts (`confidence === 0`) and `0 < confidence < 0.55`** still trigger *"I could not hear well — please speak closer to the mic"*, and `onend` without a final result triggers the silence re-prompt. Two consecutive recognition failures automatically switch to nurse-assisted typing fallback.

---

## 5. Production HTTPS & Reverse Proxy Setup

Microphone access via Web Speech API requires a **Secure Context** (`https://` or `localhost`). In production on a public IP or custom domain, deploy behind a TLS reverse proxy (e.g., Caddy, Nginx, or AWS ALB):

### Example Caddyfile (Automatic TLS via Let's Encrypt)
```caddy
health-centre.aarogya.in {
    reverse_proxy app:3000
    encode gzip zstd
    header {
        Strict-Transport-Security "max-age=31536000; includeSubDomains"
        X-Content-Type-Options "nosniff"
        X-Frame-Options "DENY"
    }
}
```

### Example Nginx TLS Configuration
```nginx
server {
    listen 443 ssl http2;
    server_name health-centre.aarogya.in;

    ssl_certificate /etc/letsencrypt/live/aarogya/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/aarogya/privkey.pem;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-Proto https;
    }
}
```

---

## 6. Verification Status & Security Audit

- **Audit Logs**: Test-backed security and accessibility logs are maintained in [person-a.md](docs/audit/person-a.md), [person-b.md](docs/audit/person-b.md), and [person-c.md](docs/audit/person-c.md).
- **Audit Checklist**:
  - Parameterized SQL only (no SQL injection).
  - Secrets only via environment variables (random 32-byte hex generated if unset).
  - Strictly no patient clinical data in server access logs or browser console.
  - 501 `{"error":"key not set"}` responses for cloud STT/TTS when keys are absent.
  - Rate limiting and recursive input size constraints on API endpoints.

---

## 7. Limitations

- **Keyword- & Rule-Based Red Flags**: Emergency detection uses keyword and compound-clause rules rather than clinical NLP/ML models, so atypical or unphrased red-flag symptoms can be missed.
- **Rural Accents Not Tested at Scale**: Speech recognition and slot extraction have been verified with scripted flows and mocked Web Speech APIs, not across large-scale live rural Hindi/Tamil dialect cohorts.
- **Google Chrome Dependency for Live Voice**: Live browser speech recognition relies on Google Chrome's Web Speech API (which requires internet connectivity and sends audio to Google); other browsers and offline environments fall back to scripted demo flows or nurse-assisted typing.
- **Offline vs. Machine Translation**:
  - **Translated offline (zero API keys)**: All intake questions (`renderQuestion`), structured summary labels (`renderSummary`), and canonical clinical slot values (`renderSlotValue` for severity, body location, duration, fever, vomiting, medicines, history) are translated deterministically offline across `en`, `hi`, and `ta` via `/voice-core` language configs. Unknown/unmapped values are preserved verbatim without guessing.
  - **Requires an API key (optional)**: Free-form patient narrative transcripts (`"Patient said"`) are always preserved in their original spoken script. Optional machine translation of raw transcripts uses `POST /api/translate` behind `TRANSLATE_PROVIDER` and `TRANSLATE_API_KEY`; without a key, it returns `501 {"error":"key not set"}` and the UI displays `"Machine translation not configured"`. When used, outputs are labelled `"machine translated, verify with patient"` and must be verified with the patient because machine translation of regional dialects/code-mixed speech can be inaccurate.
