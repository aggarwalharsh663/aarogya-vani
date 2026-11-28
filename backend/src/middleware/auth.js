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
    // Explicitly pin algorithm to HS256 to reject alg:none attacks and algorithm confusion
    const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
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
    return res.status(401).json({ error: 'Unauthorized: Invalid token signature or algorithm' });
  }
}

/**
 * Role-Based Access Control (RBAC) Middleware
 * @param {string[]} allowedRoles Array of roles (e.g. ['nurse', 'doctor', 'admin'])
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
 * IDOR Protection Middleware:
 *  - Nurses can strictly access ONLY their own sessions.
 *  - Doctors can access only sessions with confirmed summaries (or urgent flags).
 *  - Admins retain system maintenance access.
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

    // Admin has full audit access
    if (req.user.role === 'admin') {
      return next();
    }

    // Nurse IDOR check: Nurses may only access sessions created by them
    if (req.user.role === 'nurse') {
      if (!session.nurse_id || session.nurse_id !== req.user.id) {
        return res.status(403).json({ error: 'Forbidden: Nurses can only access their own sessions' });
      }
      return next();
    }

    // Doctor IDOR check: Doctors can only access confirmed summaries or active emergencies
    if (req.user.role === 'doctor') {
      const summaryRes = await query('SELECT is_confirmed, is_urgent FROM summaries WHERE session_id = $1', [sessionId]);
      const summary = summaryRes.rows[0];
      if (!summary || (!summary.is_confirmed && !session.is_urgent)) {
        return res.status(403).json({ error: 'Forbidden: Doctors can only view confirmed patient summaries' });
      }
      return next();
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
