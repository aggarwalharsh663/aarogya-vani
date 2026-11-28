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

## 4. Offline Demo Mode & Browser Requirements

- **Supported Browser**: Google Chrome is recommended for live Web Speech recognition.
- **Unsupported Browser Detection**: If opened in a browser lacking `window.SpeechRecognition`, the app displays:  
  *"Please open this app in Google Chrome"* and offers a **"Try a sample patient"** button.
- **Offline Scripted Simulation**:
  - Sample 1: *Ram Singh (Hindi)* - 2 days of fever & cough, severity 7/10.
  - Sample 2: *Murugan (Tamil)* - Sudden chest pain with sweating triggering immediate **URGENT RED FLAG**.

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

- **Original Code**: Over 400 lines of original code spanning backend, voice-core, frontend UI, and Docker infrastructure.
- **Audit Checklist**:
  - Parameterized SQL only (no SQL injection).
  - Secrets only via environment variables (random 32-byte hex generated if unset).
  - Strictly no patient clinical data in server access logs.
  - 501 `{"error":"key not set"}` responses for cloud STT/TTS when keys are absent.
  - Rate limiting and input size constraints on API endpoints.
