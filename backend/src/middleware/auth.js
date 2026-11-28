const jwt = require('jsonwebtoken');
const { query } = require('../config/db');

/**
 * Authentication Middleware: Verifies JWT in Authorization: Bearer <token>
 */
async function verifyToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: Missing or malformed Bearer token' });
  }

  const token = authHeader.substring(7).trim();
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = {
      id: decoded.id,
      email: decoded.email,
      role: decoded.role,
      centre: decoded.centre || 'Aarogya Sub-Centre Rampur'
    };
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Unauthorized: Token has expired' });
    }
    return res.status(401).json({ error: 'Unauthorized: Invalid token signature' });
  }
}

/**
 * Role-Based Access Control (RBAC) Middleware
 * @param {string[]} allowedRoles Array of roles (e.g. ['nurse', 'doctor'])
 */
function requireRole(allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'Forbidden: Insufficient role permissions',
        requiredRoles: allowedRoles,
        userRole: req.user ? req.user.role : null
      });
    }
    next();
  };
}

/**
 * IDOR Protection Middleware: Verifies session belongs to authenticated nurse or allowed by doctor/admin
 */
async function checkSessionAccess(req, res, next) {
  const sessionId = req.params.id;
  if (!sessionId) return next();

  try {
    const result = await query('SELECT * FROM sessions WHERE id = $1', [sessionId]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Session not found' });
    }

    const session = result.rows[0];
    req.sessionData = session;

    // Doctor and Admin have cross-centre read/audit access
    if (req.user.role === 'doctor' || req.user.role === 'admin') {
      return next();
    }

    // Nurse can access sessions at their centre or created by them
    if (req.user.role === 'nurse') {
      if (!session.nurse_id || session.nurse_id === req.user.id) {
        return next();
      }
    }

    return res.status(403).json({ error: 'Forbidden: Access denied to this clinical session' });
  } catch (err) {
    console.error('[AUTH ERROR] Session access verification failure:', err.message);
    return res.status(500).json({ error: 'Internal verification failure' });
  }
}

module.exports = {
  verifyToken,
  requireRole,
  checkSessionAccess
};
