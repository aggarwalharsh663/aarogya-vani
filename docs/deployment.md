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
