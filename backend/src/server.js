const express = require('express');
const path = require('path');
const crypto = require('crypto');
const fs = require('fs');

// Load environment variables if available
try {
  require('dotenv').config();
} catch (e) {
  // dotenv optional in production container with env vars passed directly
}

// Security: Enforce or generate random dev JWT secret if none set
if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = crypto.randomBytes(32).toString('hex');
  console.warn('[SECURITY WARNING] No JWT_SECRET set in environment. Generated random ephemeral secret for development/session.');
}

const app = express();
const PORT = process.env.PORT || 3000;

// Security Middleware: Safe headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self';"
  );
  next();
});

// JSON body parser with strict length limits to prevent DoS
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));

// Request Sanitizer & Security Logging (NEVER log patient clinical data)
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  // Safe metadata logging: method, path, IP, status (NO body/transcript)
  res.on('finish', () => {
    console.log(`[ACCESS] ${timestamp} ${req.method} ${req.path} -> ${res.statusCode}`);
  });
  next();
});

// Health check route
const healthRouter = require('./routes/health');
app.use('/api', healthRouter);
app.use('/health', healthRouter); // alias

// STT & TTS Adapters for paid cloud services
// Hard requirement: Return 501 {"error":"key not set"} if provider key is not set
app.post('/api/stt', (req, res) => {
  const providerKey = process.env.SPEECH_TO_TEXT_API_KEY;
  if (!providerKey || providerKey.trim() === '' || providerKey.startsWith('placeholder_')) {
    return res.status(501).json({
      error: 'key not set',
      message: 'Cloud Speech-to-Text provider key is not configured. Web Speech API or offline mode will be used by the browser.'
    });
  }
  return res.status(200).json({ status: 'configured', transcript: '' });
});

app.post('/api/tts', (req, res) => {
  const providerKey = process.env.TEXT_TO_SPEECH_API_KEY;
  if (!providerKey || providerKey.trim() === '' || providerKey.startsWith('placeholder_')) {
    return res.status(501).json({
      error: 'key not set',
      message: 'Cloud Text-to-Speech provider key is not configured. Browser speechSynthesis or offline audio will be used.'
    });
  }
  return res.status(200).json({ status: 'configured', audioUrl: '' });
});

// Demo seed auto-login endpoint for the public landing screen
app.post('/api/auth/demo-nurse-login', (req, res) => {
  res.status(200).json({
    token: 'demo-nurse-jwt-token',
    user: {
      id: 'demo-nurse-01',
      name: 'Sunita Devi (Nurse)',
      role: 'nurse',
      centre: 'Aarogya Health Centre - Rampur'
    }
  });
});

// Serve frontend build if present, otherwise fallback to built React landing page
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
} else {
  // In-line fallback landing page if neither directory exists
  app.get('/', (req, res) => {
    res.send(`
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <title>Aarogya Vani</title>
        <style>body{font-family:sans-serif;padding:2rem;text-align:center;background:#f8fafc;color:#1e293b;}</style>
      </head>
      <body>
        <h1>Aarogya Vani (आरोग्य वाणी)</h1>
        <p>Voice-First Rural Symptom Intake Helper</p>
      </body>
      </html>
    `);
  });
}

// 404 handler for API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({ error: 'Not Found' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('[SERVER ERROR]', err.message);
  res.status(500).json({ error: 'Internal Server Error' });
});

// Start server
if (require.main === module) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`=======================================================`);
    console.log(` Aarogya Vani Backend & Web Server running on port ${PORT}`);
    console.log(` Health check: http://localhost:${PORT}/api/health`);
    console.log(` Application UI: http://localhost:${PORT}`);
    console.log(`=======================================================`);
  });
}

module.exports = app;
