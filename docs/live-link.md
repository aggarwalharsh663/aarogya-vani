# Optional Split Live-Link Deployment (Vercel + Render)

This guide deploys **Aarogya Vani** as an optional public demo link:
- **Backend + PostgreSQL** on **Render** (`render.yaml`)
- **Frontend** on **Vercel** (`frontend/vercel.json`)

> Local `docker compose up --build` (same-origin, zero `.env`) continues to work unchanged.

---

## 1. Deploy Backend + PostgreSQL on Render

1. Create a free account at [render.com](https://render.com) and connect your GitHub repository.
2. Click **New +** -> **Blueprint** and select this repository.
3. Render reads [`render.yaml`](../render.yaml) and provisions:
   - `aarogya-vani-db` (Free PostgreSQL)
   - `aarogya-vani-backend` (Docker Web Service with health check `/api/health`)
4. Verify the Blueprint environment variables:
   - `ALLOW_MEMORY_DB=false`
   - `DEMO_MODE=true`
   - `JWT_SECRET` (auto-generated and persisted across restarts)
   - `ENCRYPTION_KEY` (auto-generated and persisted across restarts)
   - `DATABASE_URL` (auto-injected from `aarogya-vani-db` with SSL enabled)
   - `CORS_ORIGIN=https://YOUR-APP.vercel.app` (temporary placeholder until Step 2 finishes)
5. Apply the Blueprint and wait for the backend service to become **Live**. Copy its URL (e.g., `https://aarogya-vani-backend.onrender.com`).

---

## 2. Deploy Frontend on Vercel

1. Create or sign in to [vercel.com](https://vercel.com) and import the same GitHub repository.
2. Set **Root Directory** to `frontend` (Vercel checks out the full repo so `voice-core` imports resolve during `vite build`).
3. Keep the default **Build Command** (`npm run build`) and **Output Directory** (`dist`) from [`frontend/vercel.json`](../frontend/vercel.json).
4. Add the Environment Variable in Vercel Project Settings:
   - `VITE_API_BASE_URL` = your Render backend URL (e.g., `https://aarogya-vani-backend.onrender.com`, no trailing slash).
5. In [`frontend/vercel.json`](../frontend/vercel.json), replace `https://YOUR-BACKEND.onrender.com` in the `Content-Security-Policy` `connect-src` directive with your real Render backend URL, commit, and redeploy on Vercel.
6. Copy your final Vercel URL (e.g., `https://aarogya-vani.vercel.app`).

---

## 3. Connect CORS on Render

1. Open `aarogya-vani-backend` -> **Environment** in the Render dashboard.
2. Update `CORS_ORIGIN` from `https://YOUR-APP.vercel.app` to your exact Vercel URL (e.g., `https://aarogya-vani.vercel.app`).
3. Save and let Render redeploy/restart.
4. Visit `https://YOUR-APP.vercel.app` in **Google Chrome** (HTTPS) and test **Try the demo** and **Sample patient**.

---

## Demo & Browser Notes

- **Demo data only**: The live link runs with `DEMO_MODE=true` and is intended for demonstration only, not real patient records.
- **Cold starts**: Render's free tier sleeps after inactivity, so the first API request after idle time can take ~60 seconds.
- **Microphone**: Live voice recognition requires **HTTPS** and **Google Chrome** (`SpeechRecognition` / `webkitSpeechRecognition`).
