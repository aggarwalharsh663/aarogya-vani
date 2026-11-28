const express = require('express');
const path = require('path');
const crypto = require('crypto');
const fs = require('fs');
const cors = require('cors');
const helmet = require('helmet');

// Load environment variables if .env present (optional)
try {
  require('dotenv').config();
} catch (e) {
  // dotenv optional
}

// Security: Enforce or generate random dev JWT secret if none set
if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = crypto.randomBytes(32).toString('hex');
  console.warn('[SECURITY WARNING] No JWT_SECRET set in environment. Generated random 256-bit secret for this session.');
}

// Security: Enforce or generate random encryption key if none set
if (!process.env.ENCRYPTION_KEY) {
  process.env.ENCRYPTION_KEY = crypto.randomBytes(32).toString('hex');
  console.warn('[SECURITY WARNING] No ENCRYPTION_KEY set in environment. Generated ephemeral 256-bit key for session encryption at rest.');
}

const { runMigrations } = require('./db/migrate');
const { seedDatabase } = require('./db/seed');
const { checkConnection } = require('./config/db');

const app = express();
const PORT = process.env.PORT || 3000;

// Security Middleware: Helmet with strict headers
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:'],
        connectSrc: ["'self'"],
        fontSrc: ["'self'"]
      }
    },
    crossOriginEmbedderPolicy: false
  })
);

// Strict CORS: Only allow configured origin (defaults to local port 3000)
const allowedOrigin = process.env.CORS_ORIGIN || 'http://localhost:3000';
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || origin === allowedOrigin || origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) {
        callback(null, true);
      } else {
        callback(new Error('Blocked by CORS policy'));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  })
);

// JSON body parser with strict length limits to prevent DoS
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));

// Access Logging: Strictly NO clinical data or patient speech logged
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  res.on('finish', () => {
    console.log(`[ACCESS] ${timestamp} ${req.method} ${req.originalUrl} ${res.statusCode}`);
  });
  next();
});

// Mount Routes
const healthRouter = require('./routes/health');
const authRouter = require('./routes/auth');
const sessionsRouter = require('./routes/sessions');
const doctorRouter = require('./routes/doctor');
const speechRouter = require('./routes/speech');

app.use('/api', healthRouter);
app.use('/health', healthRouter); // alias
app.use('/api/auth', authRouter);
app.use('/auth', authRouter); // alias for /auth/login and /auth/demo
app.use('/api/sessions', sessionsRouter);
app.use('/sessions', sessionsRouter); // alias
app.use('/api/doctor', doctorRouter);
app.use('/api', speechRouter); // /api/stt and /api/tts

// Serve frontend build if present, prioritizing Vite dist build
const frontendDistPath = path.resolve(__dirname, '../../frontend/dist');
const frontendBuildPath = path.resolve(__dirname, '../../frontend/build');
const frontendPublicPath = path.resolve(__dirname, '../../frontend/public');

if (fs.existsSync(frontendDistPath)) {
  app.use(express.static(frontendDistPath));
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/auth')) {
      return res.status(404).json({ error: 'Endpoint not found' });
    }
    res.sendFile(path.join(frontendDistPath, 'index.html'));
  });
} else if (fs.existsSync(frontendBuildPath)) {
  app.use(express.static(frontendBuildPath));
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/auth')) {
      return res.status(404).json({ error: 'Endpoint not found' });
    }
    res.sendFile(path.join(frontendBuildPath, 'index.html'));
  });
} else if (fs.existsSync(frontendPublicPath)) {
  app.use(express.static(frontendPublicPath));
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/auth')) {
      return res.status(404).json({ error: 'Endpoint not found' });
    }
    res.sendFile(path.join(frontendPublicPath, 'index.html'));
  });
}

// Global 404 for API
app.use('/api/*', (req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('[SERVER ERROR]', err.message);
  res.status(500).json({ error: 'Internal Server Error' });
});

// Startup sequence
async function startServer() {
  try {
    const isConnected = await checkConnection();
    if (isConnected) {
      console.log('[DB] Successfully connected to PostgreSQL.');
    } else {
      console.log('[DB] PostgreSQL instance not detected; activating embedded fallback transactional store for zero-config startup.');
    }

    await runMigrations();
    await seedDatabase();
  } catch (err) {
    console.warn('[STARTUP WARNING] Migration/Seed notice:', err.message);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`=======================================================`);
    console.log(` Aarogya Vani Backend running on port ${PORT}`);
    console.log(` Health check: http://localhost:${PORT}/api/health`);
    console.log(` UI Landing:  http://localhost:${PORT}`);
    console.log(`=======================================================`);
  });
}

if (require.main === module) {
  startServer();
}

module.exports = { app, startServer };
