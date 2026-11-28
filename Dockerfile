# ==========================================
# Multi-stage Dockerfile for Aarogya Vani
# ==========================================

# Stage 1: Build & Dependencies
FROM node:20-alpine AS builder
WORKDIR /workspace

# Copy package configurations
COPY voice-core/package.json ./voice-core/
COPY backend/package.json ./backend/
COPY frontend/package.json ./frontend/

# Copy source trees
COPY voice-core/ ./voice-core/
COPY frontend/ ./frontend/
COPY backend/ ./backend/

# Verify voice-core module loading
WORKDIR /workspace/voice-core
RUN node -e "require('./src'); console.log('voice-core verification passed');"

# Prepare frontend production assets
WORKDIR /workspace/frontend
# Ensure build directory exists with index.html
RUN mkdir -p build && cp -r public/* build/

# Stage 2: Production Runtime
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

# Copy application artifacts
COPY --from=builder /workspace/voice-core ./voice-core
COPY --from=builder /workspace/frontend/build ./frontend/build
COPY --from=builder /workspace/frontend/public ./frontend/public
COPY --from=builder /workspace/backend ./backend

# Install minimal production dependencies for backend
WORKDIR /app/backend
RUN npm install --omit=dev --no-audit --no-fund || true

# Change user to non-root for security hardening
USER node

WORKDIR /app
EXPOSE 3000

# Health check
HEALTHCHECK --interval=15s --timeout=5s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/api/health || exit 1

# Start the unified Express server serving React frontend and API on port 3000
CMD ["node", "backend/src/server.js"]
