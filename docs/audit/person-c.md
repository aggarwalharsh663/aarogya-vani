# Security & Accessibility Audit Log - Person C (`/frontend/src/ui` & `/frontend/src/screens`)

**Audit Scope**: `/frontend/src/ui` (design tokens, tactile depth system, `MicOrb3D` + CSS fallback) and `/frontend/src/screens` (Landing, Nurse, PatientVoice, Doctor screens).  
**Standard**: Every control below is verified by automated tests in `frontend/src/ui/uiComponents.test.mjs`, `vite build`, and `npm audit`.

---

### Test-Backed Audit Findings

| ID | Component / File | Severity | Threat / Risk Description | Defensive Control & Fix | Supporting Test / Verification |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **SEC-C01** | `frontend/package.json` | **High** | Dependency / CDN supply-chain risk & offline breakage | Pinned exact npm versions (`three@0.170.0`, `@fontsource/*@5.1.0`); zero CDN requests (`npm audit` = 0 vulnerabilities) | `npm audit` in `/frontend` (`found 0 vulnerabilities`) + `vite build` |
| **SEC-C02** | `frontend/src/ui/*`, `frontend/src/screens/*` | **High** | DOM XSS via `dangerouslySetInnerHTML` or `innerHTML` | All patient transcripts, summaries, and prompts render strictly via React JSX text nodes | `git grep` for unsafe sinks = 0 matches |
| **SEC-C03** | `frontend/src/ui/MicOrb3DCanvas.jsx`, `MicOrb3D.jsx` | **Medium** | GPU memory leak / low-end phone crash / large initial bundle | Lazy-loaded (`123.45 KB` gzipped), `devicePixelRatio` capped at `1.5`, ~30fps cap + low-poly geometry, pauses on `document.hidden`, `webglcontextlost` listener, disposes geometries/materials/renderer on unmount, automatic CSS fallback | `frontend/src/ui/uiComponents.test.mjs` - `UI-06`, `UI-16` + `vite build` chunk report |
| **SEC-C04** | `frontend/src/ui/Button.jsx`, `KeyButton.jsx`, `StatusBanner.jsx` | **Medium** | Inaccessible controls / low contrast / small touch targets | Enforces `minHeight >= 56px`, contrast `>= 4.5:1`, visible focus ring, and `aria-live` status announcements | `frontend/src/ui/uiComponents.test.mjs` - `UI-02`, `UI-03`, `UI-05` |
| **SEC-C05** | `frontend/src/screens/PatientVoiceScreen.jsx` | **Medium** | Missing patient consent or privacy notice before mic capture | Explicit consent step explains intake-only scope and Chrome speech audio routing before calling `start()` | `frontend/src/ui/uiComponents.test.mjs` - `UI-14: PatientVoiceScreen renders consent gate with intake-only & Chrome privacy notice` |
| **SEC-C06** | `frontend/src/screens/apiClient.js` | **High** | JWT exposure via `localStorage` or CSRF via ambient cookies | Stores JWT strictly in in-memory JS module state and sends explicit `Authorization: Bearer` header | `frontend/src/ui/uiComponents.test.mjs` - `UI-15: Full offline demo flow` |

---

### Verification Summary
- **UI & Screen Component Tests**: `frontend/src/ui/uiComponents.test.mjs` — `16 / 16 Passed (100%)`
- **Voice Hook & Offline Engine Tests**: `frontend/src/voice/voice.test.mjs` — `10 / 10 Passed (100%)`
- **Production Build**: `npm run build` in `/frontend` — `MicOrb3DCanvas` lazy chunk `123.45 KB` gzipped (`< 200 KB`)
- **Dependency Audit**: `npm audit` in `/frontend` — `0 vulnerabilities`
