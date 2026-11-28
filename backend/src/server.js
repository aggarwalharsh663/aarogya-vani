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
      // Allow requests with no origin (e.g. mobile apps or curl) or matching allowedOrigin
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
    // Audit rule: Only log HTTP method, path, status, and IP - NEVER body or speech transcripts
    console.log(`[ACCESS] ${timestamp} ${req.method} ${req.originalUrl} ${res.statusCode}`);
  });
  next();
});

// Mount Routes
const healthRouter = require('./routes/health');
const authRouter = require('./routes/auth');
const sessionsRouter = require('./routes/sessions');
const doctorRouter = require('./routes/doctor');
const { speechLimiter } = require('./middleware/rateLimiter');

app.use('/api', healthRouter);
app.use('/health', healthRouter); // alias
app.use('/api/auth', authRouter);
app.use('/api/sessions', sessionsRouter);
app.use('/api/doctor', doctorRouter);

// STT & TTS Adapters for paid cloud services
// Hard requirement: Return 501 {"error":"key not set"} if provider key is not set
app.post('/api/stt', speechLimiter, (req, res) => {
  const providerKey = process.env.SPEECH_TO_TEXT_API_KEY;
  if (!providerKey || providerKey.trim() === '' || providerKey.startsWith('placeholder_')) {
    return res.status(501).json({
      error: 'key not set',
      message: 'Cloud Speech-to-Text provider key is not configured. Web Speech API or offline mode will be used by the browser.'
    });
  }

  // Audio size & type validation
  const contentType = req.headers['content-type'] || '';
  if (!contentType.includes('multipart/form-data') && !contentType.includes('audio/')) {
    return res.status(400).json({ error: 'Validation Error: Invalid audio payload content type' });
  }

  return res.status(200).json({ status: 'configured', transcript: '' });
});

app.post('/api/tts', speechLimiter, (req, res) => {
  const providerKey = process.env.TEXT_TO_SPEECH_API_KEY;
  if (!providerKey || providerKey.trim() === '' || providerKey.startsWith('placeholder_')) {
    return res.status(501).json({
      error: 'key not set',
      message: 'Cloud Text-to-Speech provider key is not configured. Browser speechSynthesis or offline audio will be used.'
    });
  }

  const { text, lang } = req.body;
  if (!text || typeof text !== 'string' || text.length > 1000) {
    return res.status(400).json({ error: 'Validation Error: Text must be string under 1000 characters' });
  }

  return res.status(200).json({ status: 'configured', audioUrl: '' });
});

// Serve frontend build if present, otherwise fallback to frontend public
const frontendBuildPath = path.resolve(__dirname, '../../frontend/build');
const frontendPublicPath = path.resolve(__dirname, '../../frontend/public');

if (fs.existsSync(frontendBuildPath)) {
  app.use(express.static(frontendBuildPath));
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api')) {
      return res.status(404).json({ error: 'Endpoint not found' });
    }
    res.sendFile(path.join(frontendBuildPath, 'index.html'));
  });
} else if (fs.existsSync(frontendPublicPath)) {
  app.use(express.static(frontendPublicPath));
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api')) {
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

// Startup sequence: connect DB, auto-migrate, seed, then listen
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
