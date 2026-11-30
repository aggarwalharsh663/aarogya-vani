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

const { runMigrations } = require('./db/migrate');
const { seedDatabase } = require('./db/seed');
const { checkConnection } = require('./config/db');

const app = express();
const PORT = process.env.PORT || 3000;

// Docker / Reverse Proxy Security: Configure trust proxy correctly
app.set('trust proxy', 1);

// Security Middleware: Helmet with strict headers
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'blob:'],
        connectSrc: ["'self'", 'data:', 'blob:'],
        fontSrc: ["'self'", 'data:'],
        workerSrc: ["'self'", 'blob:'],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"]
      }
    },
    crossOriginEmbedderPolicy: false
  })
);

// Explicit Permissions-Policy: Ensure browser microphone is PERMITTED for voice intake
app.use((req, res, next) => {
  res.setHeader('Permissions-Policy', 'microphone=(self)');
  next();
});

// Strict CORS: Only allow configured origin (defaults to local port 3000)
const allowedOrigin = (process.env.CORS_ORIGIN || 'http://localhost:3000').trim().replace(/\/+$/, '');
app.use(
  cors({
    origin: (origin, callback) => {
      const isLocal = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
      if (!origin || origin === allowedOrigin || isLocal) {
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

// JSON body parser with strict length limits & prototype pollution guard
app.use(
  express.json({
    limit: '100kb',
    verify: (req, res, buf) => {
      const text = buf.toString('utf8');
      if (text.includes('"__proto__"') || text.includes('"constructor"') || text.includes('"prototype"')) {
        const err = new Error('Validation Error: Forbidden prototype manipulation key in payload');
        err.status = 400;
        throw err;
      }
    }
  })
);
app.use(express.urlencoded({ extended: true, limit: '100kb' }));

// Payload validator: check for over-long strings recursively across request fields
function findOversizedStringField(value, pathPrefix = '', depth = 0) {
  if (depth > 10 || value == null) return null;
  if (typeof value === 'string') {
    return value.length > 5000 ? (pathPrefix || 'body') : null;
  }
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      const hit = findOversizedStringField(value[i], `${pathPrefix}[${i}]`, depth + 1);
      if (hit) return hit;
    }
    return null;
  }
  if (typeof value === 'object') {
    for (const [key, val] of Object.entries(value)) {
      const hit = findOversizedStringField(val, pathPrefix ? `${pathPrefix}.${key}` : key, depth + 1);
      if (hit) return hit;
    }
  }
  return null;
}

app.use((req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    const oversizedField = findOversizedStringField(req.body);
    if (oversizedField) {
      return res.status(400).json({ error: `Validation Error: Field "${oversizedField}" exceeds 5000 character length limit` });
    }
  }
  next();
});

// Access Logging: Strictly NO clinical data or patient speech logged
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  res.on('finish', () => {
    // Only metadata logged: method, originalUrl, status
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
const translateRouter = require('./routes/translate');

app.use('/api', healthRouter);
app.use('/health', healthRouter); // alias
app.use('/api/auth', authRouter);
app.use('/auth', authRouter); // alias
app.use('/api/sessions', sessionsRouter);
app.use('/sessions', sessionsRouter); // alias
app.use('/api/doctor', doctorRouter);
app.use('/api', speechRouter); // /api/stt and /api/tts
app.use('/api/translate', translateRouter);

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
  const statusCode = err.status || 500;
  if (statusCode === 400) {
    return res.status(400).json({ error: err.message });
  }
  console.error('[SERVER ERROR]', err.message);
  res.status(statusCode).json({ error: 'Internal Server Error' });
});

// Startup sequence
async function startServer() {
  try {
    const isConnected = await checkConnection();
    if (isConnected) {
      console.log('[DB] Successfully connected to PostgreSQL (activeStore: postgres).');
    } else if (process.env.ALLOW_MEMORY_DB === 'false') {
      console.error('[DB FATAL] PostgreSQL connection failed and ALLOW_MEMORY_DB=false. Failing loudly and exiting.');
      process.exit(1);
    } else {
      console.warn('[DB WARNING] PostgreSQL instance not detected — activating in-memory fallback store (data is ephemeral). Set ALLOW_MEMORY_DB=false in production.');
    }

    await runMigrations();
    await seedDatabase();
  } catch (err) {
    if (process.env.ALLOW_MEMORY_DB === 'false') {
      console.error('[DB FATAL] Database startup failure with ALLOW_MEMORY_DB=false:', err.message);
      process.exit(1);
    }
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
