const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../config/db');
const { verifyToken } = require('../middleware/auth');
const { authIpLimiter, authLimiter } = require('../middleware/rateLimiter');
const { validateLoginBody } = require('../middleware/validators');

const router = express.Router();

/**
 * POST /api/auth/login
 * Authenticates nurse, doctor, or admin with bcrypt password verification
 */
router.post('/login', authIpLimiter, authLimiter, validateLoginBody, async (req, res) => {
  const { email, password } = req.body;

  try {
    const result = await query('SELECT * FROM users WHERE email = $1', [email]);
    if (result.rows.length === 0) {
      // Mitigate timing attack by executing dummy bcrypt compare
      await bcrypt.compare(password, '$2a$10$wT8KzQh0HhQoGqg8fQ.E3u1kK6c4zU.zK1G6q9Z1H8qP1H3gY5V9S');
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const user = result.rows[0];
    const passwordMatch = await bcrypt.compare(password, user.password_hash);
    if (!passwordMatch) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
        centre: user.centre
      },
      process.env.JWT_SECRET,
      { expiresIn: '12h' }
    );

    return res.status(200).json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        centre: user.centre
      }
    });
  } catch (err) {
    console.error('[AUTH ERROR] Login query failure:', err.message);
    return res.status(500).json({ error: 'Authentication service temporarily unavailable' });
  }
});

/**
 * GET /api/auth/me
 * Returns profile of authenticated user
 */
router.get('/me', verifyToken, async (req, res) => {
  return res.status(200).json({
    id: req.user.id,
    email: req.user.email,
    role: req.user.role,
    centre: req.user.centre
  });
});

/**
 * POST /api/auth/demo (and POST /auth/demo)
 * Public endpoint: works ONLY when DEMO_MODE=true
 * Returns authenticated session for seeded demo nurse
 */
router.post('/demo', async (req, res) => {
  const isDemoEnabled = process.env.DEMO_MODE === 'true';
  if (!isDemoEnabled) {
    return res.status(403).json({
      error: 'Demo mode is disabled in production. Set DEMO_MODE=true to enable seeded nurse demo session.'
    });
  }

  try {
    const result = await query('SELECT * FROM users WHERE role = $1 LIMIT 1', ['nurse']);
    const nurse = result.rows[0] || {
      id: 'demo-nurse-01',
      email: 'nurse@aarogya.in',
      name: 'Sunita Devi (Nurse)',
      role: 'nurse',
      centre: 'Aarogya Sub-Centre Rampur'
    };

    const token = jwt.sign(
      {
        id: nurse.id,
        email: nurse.email,
        role: nurse.role,
        centre: nurse.centre
      },
      process.env.JWT_SECRET,
      { expiresIn: '12h' }
    );

    return res.status(200).json({
      token,
      user: {
        id: nurse.id,
        email: nurse.email,
        name: nurse.name,
        role: nurse.role,
        centre: nurse.centre
      }
    });
  } catch (err) {
    console.error('[AUTH ERROR] Demo login failed:', err.message);
    return res.status(500).json({ error: 'Demo sign-in error' });
  }
});

/**
 * POST /api/auth/demo-nurse-login
 * Backward compatible alias for /api/auth/demo
 */
router.post('/demo-nurse-login', async (req, res) => {
  // Delegate to /demo handler logic
  req.url = '/demo';
  router.handle(req, res);
});

module.exports = router;
