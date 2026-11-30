# Aarogya Vani — 3-Minute Demo Video Script

**Target Duration**: ~2 minutes 45 seconds (under 3 minutes)  
**Setup**: `docker compose up --build` (or local Express + Vite build) running at `http://localhost:3000/?debug=1` in **Google Chrome**.

---

### 0:00 – 0:25 | Problem & Landing Screen
- **Show**: `LandingScreen` (`http://localhost:3000`). Point out the painted-clinic sticker-and-keycap design, the stamped `"आरोग्य वाणी · Aarogya Vani"` clinic token slip with the 3D mic, the two large yellow native-script keys (**हिन्दी — बोलकर शुरू करें** and **தமிழ் — பேசி தொடங்குங்கள்**), and the `"Pre-consultation intake. Not medical advice. Demo data only."` notice.
- **Say**: *"In rural Indian village health centres, older adults often struggle to read or type, while nurses juggle crowded queues. Aarogya Vani is a voice-first symptom intake helper—strictly intake, never medical advice or diagnosis."*
- **Action**: Open the top-right **Settings gear**, toggle **Lite mode** briefly to show the CSS mic fallback for low-end phones, close Settings, and click **"Try the demo"**.

### 0:25 – 0:55 | Nurse Handoff & Patient Consent
- **Show**: `NurseScreen` (Nurse Dashboard).
- **Say**: *"The nurse picks the patient's language—Hindi or Tamil—and taps New Patient, which allocates a unique sequential token (e.g. `#A-102`) before handing the phone to the patient."*
- **Action**: Select **हिन्दी** and click **New Patient**.
- **Show**: `PatientVoiceScreen` Consent Gate (100% patient-language UI, small `2s` nurse lock in top-right).
- **Say**: *"Before listening starts, the patient sees a clear intake-only notice and a disclosure that Chrome speech recognition sends audio to Google."*
- **Action**: Tap **सहमत हूँ**.

### 0:55 – 1:45 | Spoken Intake Flow & Confirmation
- **Show**: `PatientVoiceScreen` active listening (`MicOrb3D` pulsing, pinned regional TTS voice, live interim transcript, and the `?debug=1` panel showing the pinned `voiceURI` and last 5 utterances).
- **Say**: Patient speaks naturally in Hindi: *"मुझे दो दिन से बहुत तेज बुखार और सूखी खांसी आ रही है।"*
- **Highlight**: App asks **one follow-up question at a time** in the same pinned Hindi voice (skipping `duration` since `"2 days"` was already extracted), then asks about severity, body location, vomiting, medicines, and existing illnesses (up to 8 max). If recognition fails twice, the bottom ink-coloured **NURSE** strip enables nurse-assisted typing without ever faking answers.
- **Show**: Read-back confirmation screen with short Hindi summary and large **हाँ** / **नहीं** keys.
- **Action**: Tap **हाँ** -> **Thank-You Screen** -> press and hold the **2s** nurse lock -> tap **View on Doctor Screen**.

### 1:45 – 2:20 | Doctor Screen (Language Switch & Full Conversation)
- **Show**: `DoctorScreen`.
- **Say**: *"The doctor sees a calm, urgent-first queue with the structured summary, the patient's exact original spoken words ('Patient said'), and canonical extracted values. Clicking English, हिन्दी, or தமிழ் re-renders every question, label, and slot value offline."*
- **Action**: Switch between **English**, **हिन्दी**, and **தமிழ்** to show labels and conversation turns updating cleanly. (Optionally tap **Translate** to show `"Machine translation not configured"` when no API key is set.)

### 2:20 – 2:50 | Red-Flag Emergency Moment (Tamil)
- **Action**: Return to Landing and tap **Urgent sample** (receives an `S-` sample token and `SAMPLE DATA` badge) -> **✓ சம்மதம்**.
- **Show**: Tamil emergency chest-pain + sweating phrase triggers.
- **Highlight**: Intake halts immediately, full-screen terracotta takeover displays **"தயவுசெய்து உடனடியாக செவிலியரிடம் சொல்லுங்கள்"** (tell the nurse now), and the session is flagged **URGENT** at the top of the Doctor and Nurse queues.
- **Close**: *"Aarogya Vani — faster, calmer rural intake with zero diagnosis and built-in emergency escalation."*
