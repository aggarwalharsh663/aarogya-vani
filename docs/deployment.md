# Production Deployment & Infrastructure Security Guide

## TLS Termination Architecture

In a production environment (such as rural primary healthcare centre connectivity or cloud deployments), Aarogya Vani requires strict HTTPS/TLS encryption. Web browsers strictly require a secure origin (HTTPS or localhost) for microphone audio capture via the Web Speech API and MediaStream Recording APIs.

### Architecture Topology

```
[ Client Browser / Nurse Mobile Device ]
                  │
                  │  HTTPS (Port 443 / TLS 1.3 / HSTS)
                  ▼
┌──────────────────────────────────────────────────┐
│      Reverse Proxy (Nginx / Caddy / Cloud LB)     │
│   - Terminates TLS (Certbot / Automated Let's Encrypt)
│   - Enforces HTTP to HTTPS redirect
│   - Passes X-Forwarded-For and X-Forwarded-Proto
└──────────────────────────────────────────────────┘
                  │
                  │  Internal Docker Network / HTTP
                  ▼
┌──────────────────────────────────────────────────┐
│          Aarogya Vani Node.js Container          │
│   - Port 3000 (Express & Built Vite React UI)    │
│   - trust proxy: 1 (Reads X-Forwarded-For)       │
│   - Helmet Security Headers & Permissions-Policy │
└──────────────────────────────────────────────────┘
```

### 1. Nginx Reference Configuration

```nginx
server {
    listen 80;
    server_name aarogya.health.gov.in;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name aarogya.health.gov.in;

    ssl_certificate /etc/letsencrypt/live/aarogya.health.gov.in/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/aarogya.health.gov.in/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;

    # HSTS
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    # Forward to container on port 3000
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### 2. Zero-Config Local Development
For development and offline demonstration, accessing the app on `http://localhost:3000` or `http://127.0.0.1:3000` is treated as a secure origin by Chromium/Firefox, granting microphone access without requiring custom certificates.

---

## Persistent Encryption Key & Docker Storage

- **Named Volume (`app_keys`)**: In `docker-compose.yml`, the `app` service mounts the named volume `app_keys` at `/app/data/keys` and sets `ENCRYPTION_KEY_PATH=/app/data/keys/.encryption.key`. When `ENCRYPTION_KEY` is not set in the environment, `backend/src/utils/crypto.js` writes the generated 256-bit key to `/app/data/keys/.encryption.key` (mode `0600`), surviving `docker compose down` and `docker compose up`.
- **Database Strictness (`ALLOW_MEMORY_DB=false`)**: `docker-compose.yml` sets `ALLOW_MEMORY_DB=false` by default so that if PostgreSQL is unreachable, the server fails loudly instead of silently falling back to an ephemeral in-memory store.
- **Build Context Exclusion (`.dockerignore`)**: Excludes `*.key`, `.env`, `.env.*`, `node_modules`, `postgres_data`, `*.log`, `.git`, `frontend/dist`, and `coverage` from Docker image layers.

### Documented Manual Check: Key & Data Persistence Across `docker compose down` / `up`
Run the following steps on a host with Docker Compose:

```bash
# 1. Start the stack with no .env file
docker compose up -d --build

# 2. Authenticate as nurse and create + confirm a clinical summary
NURSE_TOKEN=$(curl -s -X POST http://localhost:3000/api/auth/demo | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); console.log(d.token);")
SESSION_ID=$(curl -s -X POST http://localhost:3000/api/sessions -H "Authorization: Bearer $NURSE_TOKEN" -H "Content-Type: application/json" -d '{"language":"hi"}' | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); console.log(d.sessionId);")
curl -s -X POST http://localhost:3000/api/sessions/$SESSION_ID/consent -H "Authorization: Bearer $NURSE_TOKEN" -H "Content-Type: application/json" -d '{"accepted":true}'
curl -s -X POST http://localhost:3000/api/sessions/$SESSION_ID/turn -H "Authorization: Bearer $NURSE_TOKEN" -H "Content-Type: application/json" -d '{"text":"दो दिन से तेज बुखार है","confidence":0.95}'
curl -s -X POST http://localhost:3000/api/sessions/$SESSION_ID/summary -H "Authorization: Bearer $NURSE_TOKEN"
curl -s -X POST http://localhost:3000/api/sessions/$SESSION_ID/confirm -H "Authorization: Bearer $NURSE_TOKEN" -H "Content-Type: application/json" -d '{"confirmed":true}'

# 3. Tear down containers (preserving named volumes postgres_data and app_keys) and bring them back up
docker compose down
docker compose up -d

# 4. Log in as doctor and verify the encrypted summary is still readable and decrypts cleanly
DOC_TOKEN=$(curl -s -X POST http://localhost:3000/api/auth/login -H "Content-Type: application/json" -d '{"email":"doctor@aarogya.in","password":"DoctorPass123!"}' | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); console.log(d.token);")
curl -s http://localhost:3000/api/doctor/summaries/$SESSION_ID -H "Authorization: Bearer $DOC_TOKEN"
```
Expected result: `GET /api/doctor/summaries/$SESSION_ID` returns HTTP `200` with the decrypted `chiefComplaint` matching the pre-`down` intake, and `GET /api/health` reports `"store":"postgres"`.

---

## Running Backend Security Tests Against Real Docker Postgres (`npm run test:pg`)

Because `docker-compose.yml` does **not** publish PostgreSQL on a host port (`5432` stays internal to the `aarogya-vani_default` Docker network), run `npm run test:pg` inside a temporary Node container attached to that network:

```bash
docker compose up -d
docker run --rm --network aarogya-vani_default \
  -v "${PWD}:/workspace" -w /workspace/backend \
  -e DB_HOST=postgres \
  aarogya-vani-app npm run test:pg
```

`npm run test:pg` enforces `ALLOW_MEMORY_DB=false` and asserts `getActiveStore() === 'postgres'`, failing immediately if Postgres is unreachable.
