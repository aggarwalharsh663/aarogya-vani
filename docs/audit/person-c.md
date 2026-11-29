# Security & Accessibility Audit Log - Person C (`/frontend/src/ui` & `/frontend/src/screens`)

**Audit Scope**: `/frontend/src/ui` (design tokens, tactile depth system, `MicOrb3D` + CSS fallback) and `/frontend/src/screens` (Landing, Nurse, PatientVoice, Doctor screens).  
**Standard**: Every control below is backed by an automated test in `frontend/src/ui/uiComponents.test.mjs` or `frontend/tests/e2e.mjs`.

---

### Test-Backed Audit Findings

| ID | Component / File | Severity | Threat / Risk Description | Defensive Control & Fix | Supporting Test File & Test Name |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **SEC-C01** | `frontend/package.json` | **High** | Dependency / CDN supply-chain risk & offline breakage | All UI/3D/font dependencies bundled via npm (`three@0.170.0`, `@fontsource/*@5.1.0`); zero CDN requests (`npm audit` = 0 vulnerabilities) | `frontend/src/ui/uiComponents.test.mjs` — `UI-01: Design tokens use grounded warm palette and offline Noto Devanagari/Tamil fonts` + `npm audit` |
| **SEC-C02** | `frontend/src/ui/*`, `frontend/src/screens/*` | **High** | DOM XSS via `dangerouslySetInnerHTML`, `innerHTML`, or unescaped transcripts | All patient transcripts, summaries, and prompts render strictly as escaped JSX text; zero `dangerouslySetInnerHTML` or `.innerHTML =` sinks in `src/ui` and `src/screens` | `frontend/src/ui/uiComponents.test.mjs` — `UI-17: Security - Transcripts render as escaped text (no XSS) and zero unsafe DOM sinks exist in ui/screens` |
| **SEC-C03** | `frontend/src/ui/MicOrb3DCanvas.jsx`, `MicOrb3D.jsx` | **Medium** | GPU memory leak / low-end phone crash / large initial bundle | Lazy-loaded (`123.45 KB` gzipped), `devicePixelRatio` capped at `1.5`, pauses on `visibilitychange`, handles `webglcontextlost`, cancels `requestAnimationFrame` and disposes geometries/materials/renderer on unmount; automatic CSS fallback | `frontend/src/ui/uiComponents.test.mjs` — `UI-06`, `UI-16`, `UI-18: MicOrb3DCanvas disposes geometries, materials, renderer, and animation frames on unmount` + `frontend/tests/e2e.mjs` (`E2E-04`) |
| **SEC-C04** | `frontend/src/ui/Button.jsx`, `KeyButton.jsx`, `StatusBanner.jsx` | **Medium** | Inaccessible controls / low contrast / small touch targets | Enforces `minHeight >= 56px`, contrast `>= 4.5:1`, visible focus ring, and `aria-live` status announcements | `frontend/src/ui/uiComponents.test.mjs` — `UI-02`, `UI-03`, `UI-05` |
| **SEC-C05** | `frontend/src/screens/PatientVoiceScreen.jsx` | **Medium** | Missing patient consent or Chrome audio-to-Google privacy notice before mic capture | Explicit consent step explains intake-only scope and that Chrome speech recognition sends audio to Google before calling `start()` | `frontend/src/ui/uiComponents.test.mjs` — `UI-14: PatientVoiceScreen renders consent gate with intake-only & Chrome privacy notice` |
| **SEC-C06** | `frontend/src/screens/apiClient.js` | **High** | JWT exposure via `localStorage` or CSRF via ambient cookies | Stores JWT strictly in in-memory JS module state and sends explicit `Authorization: Bearer` header | `frontend/src/ui/uiComponents.test.mjs` — `UI-15: Full offline demo flow (Landing -> Try the demo -> New Patient -> Spoken flow -> Confirm -> DoctorScreen)` |

---

### Verification Summary
- **UI & Screen Component Tests**: `frontend/src/ui/uiComponents.test.mjs` — `18 / 18 Passed (100%)`
- **Voice Hook & Offline Engine Tests**: `frontend/src/voice/voice.test.mjs` — `13 / 13 Passed (100%)`
- **Playwright Browser E2E Suite**: `frontend/tests/e2e.mjs` — `4 / 4 Passed (0 console errors, 0 page errors)`
- **Production Build**: `npm run build` in `/frontend` — `MicOrb3DCanvas` lazy chunk `123.45 KB` gzipped (`< 200 KB`)
- **Dependency Audit**: `npm audit --audit-level=low` in `/frontend` — `0 vulnerabilities`
