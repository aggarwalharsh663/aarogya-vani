# Security Audit Log - Person C (Frontend UI & Screens)

| ID | File / Component | Severity | Issue Identified | Remediation / Fix Applied | Regression Verification |
| :--- | :--- | :--- | :--- | :--- | :--- |
| SEC-C01 | `frontend/src/screens/LandingScreen.jsx` | High | Inaccessible UI on non-Chrome browsers | Detected lack of `SpeechRecognition` API and surfaced Chrome recommendation alongside zero-dependency offline demo. | Tested detection logic across desktop viewports. |
| SEC-C02 | `frontend/src/screens/PatientVoiceScreen.jsx` | Medium | Premature reliance on typing input for illiterate elderly patients | Enforced voice as default primary interface; typing input hidden until 2 speech recognition failures or mic denial. | Verified button flows and fallback conditional rendering. |
| SEC-C03 | `frontend/src/screens/DoctorScreen.jsx` | Medium | Potential confusion regarding clinical advice liability | Added prominent visual warning banner: *"Pre-consultation voice intake record only. NEVER constitutes medical advice or diagnosis."* | Visual inspection of doctor summary display. |
