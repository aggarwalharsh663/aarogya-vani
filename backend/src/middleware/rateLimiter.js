const rateLimit = require('express-rate-limit');

/**
 * Looser Per-IP Login Cap:
 * Caps total login attempts from any single IP (100 per 15 minutes) across all usernames
 * to mitigate credential-stuffing / enumeration while allowing shared clinic IPs.
 */
const authIpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // 100 attempts per IP window
  validate: false,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many login requests from this IP address. Please try again after 15 minutes.'
  }
});

/**
 * Rate Limiter for Authentication:
 * Keyed by username (email) PLUS IP address.
 * Ensures that multiple nurses sharing the same health centre public IP / cellular gateway
 * are NOT locked out together if one nurse misplaces her password.
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 attempts per IP + username window
  keyGenerator: (req) => {
    const email = (req.body && typeof req.body.email === 'string')
      ? req.body.email.toLowerCase().trim()
      : 'anonymous';
    const clientIp = req.ip || req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown';
    return `${clientIp}#${email}`;
  },
  validate: false,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many authentication attempts. Please try again after 15 minutes.'
  }
});

/**
 * Rate Limiter for Voice Intake Sessions & Turns
 */
const sessionLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 60, // 60 voice turn requests per minute per IP
  validate: false,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many voice turn requests. Please pause before continuing.'
  }
});

/**
 * Rate Limiter for STT & TTS Adapters
 */
const speechLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 30, // 30 speech adapter requests per minute per IP
  validate: false,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Speech adapter rate limit reached.'
  }
});

module.exports = {
  authIpLimiter,
  authLimiter,
  sessionLimiter,
  speechLimiter
};
