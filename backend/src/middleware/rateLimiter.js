const rateLimit = require('express-rate-limit');

// Rate limiter for authentication attempts (Brute force protection)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // Limit each IP to 10 login requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many authentication attempts. Please try again after 15 minutes.'
  }
});

// Rate limiter for voice intake turns and sessions
const sessionLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 60, // Limit each IP to 60 voice turn requests per minute
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many voice turn requests. Please pause before continuing.'
  }
});

// Rate limiter for cloud speech adapter stubs
const speechLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 30, // Limit each IP to 30 requests per minute
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Speech adapter rate limit reached.'
  }
});

module.exports = {
  authLimiter,
  sessionLimiter,
  speechLimiter
};
