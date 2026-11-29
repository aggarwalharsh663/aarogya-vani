# ========================================================
# Multi-stage Dockerfile for Aarogya Vani
# Builds React app with Vite & serves via Node/Express on 3000
# ========================================================

# Stage 1: Build React frontend & prepare voice-core
FROM node:20-alpine AS builder
WORKDIR /workspace

# Copy voice-core
COPY voice-core/package.json ./voice-core/
COPY voice-core/ ./voice-core/
WORKDIR /workspace/voice-core
RUN node -e "require('./src'); console.log('voice-core verification passed');"

# Copy and build React frontend with Vite (never download Playwright browsers)
WORKDIR /workspace/frontend
ENV PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Stage 2: Production Runtime
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV DEMO_MODE=true

# Copy built artifacts
COPY --from=builder /workspace/voice-core ./voice-core
COPY --from=builder /workspace/frontend/dist ./frontend/dist
COPY backend/ ./backend/

# Install minimal production backend dependencies
WORKDIR /app/backend
RUN npm install --omit=dev --no-audit --no-fund

# Persistent directory for encryption key volume mount
RUN mkdir -p /app/data/keys && chown -R node:node /app/data/keys

# Security: Non-root user execution
USER node

WORKDIR /app
EXPOSE 3000

# Container healthcheck targeting Express on port 3000
HEALTHCHECK --interval=10s --timeout=5s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/api/health || exit 1

# Launch unified Express server serving React frontend build on port 3000
CMD ["node", "backend/src/server.js"]
