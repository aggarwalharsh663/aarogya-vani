# Aarogya Vani — 3-Minute Demo Video Script

**Target Duration**: ~2 minutes 45 seconds (under 3 minutes)  
**Setup**: `docker compose up --build` (or local Express + Vite build) running at `http://localhost:3000` in **Google Chrome**.

---

### 0:00 – 0:25 | Problem & Landing Screen
- **Show**: `LandingScreen` (`http://localhost:3000`). Point out the warm tactile UI, Hindi/Tamil script (`आरोग्य वाणी • ஆரோக்கிய வாணி`), the **Demo data only** notice, and the matte 3D mic anchor (`MicOrb3D`).
- **Say**: *"In rural Indian village health centres, older adults often struggle to read or type, while nurses juggle crowded queues. Aarogya Vani is a voice-first symptom intake helper—strictly intake, never medical advice or diagnosis."*
- **Action**: Toggle **Lite mode: OFF (3D) -> ON (CSS)** briefly to show progressive enhancement for low-end phones, then click **"Try the demo"**.

### 0:25 – 0:55 | Nurse Handoff & Patient Consent
- **Show**: `NurseScreen` (Nurse Dashboard).
- **Say**: *"The nurse picks the patient's language with large physical keys—Hindi or Tamil—and taps New Patient before handing the shared phone to the patient."*
- **Action**: Select **हिन्दी (Hindi)** and click **New Patient**.
- **Show**: `PatientVoiceScreen` Consent Gate.
- **Say**: *"Before listening starts, the patient sees a clear intake-only notice and a disclosure that live Chrome speech recognition sends audio to Google."*
- **Action**: Click **सहमत हूँ (I Agree)**.

### 0:55 – 1:45 | Spoken Intake Flow & Confirmation
- **Show**: `PatientVoiceScreen` active listening (`MicOrb3D` pulsing + live transcript).
- **Say** *(or run with Offline Scripted Flow / offline toggle)*: Patient speaks naturally in Hindi/Hinglish: *"मुझे दो दिन से बहुत तेज बुखार और सूखी खांसी आ रही है।"*
- **Highlight**: App asks **one follow-up question at a time** aloud (skipping `duration` since `"2 days"` was already extracted), then asks about severity, body location, vomiting, medicines, and existing illnesses (up to 8 max).
- **Show**: Read-back confirmation screen with large **हाँ (YES)** / **नहीं (NO)** physical keys.
- **Action**: Tap **हाँ (YES)** -> **Thank-You Screen** displays Token `#A-102` -> tap **View on Doctor Screen**.

### 1:45 – 2:20 | Doctor Screen (English & Regional View)
- **Show**: `DoctorScreen`.
- **Say**: *"The doctor sees flat, high-contrast cards sorted by token number—no distracting 3D here—with an English structured summary, a one-tap Regional Hindi/Tamil toggle, and the 'intake, not medical advice' disclaimer."*
- **Action**: Toggle between **English Summary** and **Regional (हिन्दी)**.

### 2:20 – 2:50 | Red-Flag Emergency Moment (Tamil)
- **Action**: Return to Landing and tap **Urgent Sample (Tamil)** -> **சம்மதம் (I Agree)**.
- **Show**: Patient says *"நெஞ்சு வலி மற்றும் வியர்வை"* (chest pain with sweating).
- **Highlight**: Intake halts immediately, `MicOrb3D` switches to red urgent state, screen displays **"Please tell the nurse right now"** (`தயவுசெய்து உடனடியாக செவிலியரிடம் தெரிவியுங்கள்`), and Token is flagged **URGENT** on the Nurse Dashboard.
- **Close**: *"Aarogya Vani — faster, calmer rural intake with zero diagnosis and built-in emergency escalation."*
