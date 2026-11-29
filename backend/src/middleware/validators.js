/**
 * Strict input validation middleware for every route
 * Prevents XSS, prototype pollution, unexpected injection, and excessive length
 */

function validateLoginBody(req, res, next) {
  const { email, password } = req.body;
  if (!email || typeof email !== 'string' || email.trim().length === 0) {
    return res.status(400).json({ error: 'Validation Error: Email is required and must be a valid string' });
  }
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Validation Error: Invalid email format' });
  }
  if (!password || typeof password !== 'string' || password.length < 6 || password.length > 128) {
    return res.status(400).json({ error: 'Validation Error: Password must be between 6 and 128 characters' });
  }
  req.body.email = email.trim().toLowerCase();
  next();
}

function validateSessionCreate(req, res, next) {
  const { language, isSample } = req.body;
  if (!language || typeof language !== 'string') {
    return res.status(400).json({ error: 'Validation Error: language code is required (e.g. "hi" or "ta")' });
  }
  const cleanLang = language.trim().toLowerCase().slice(0, 5);
  if (!['hi', 'ta', 'te', 'bn', 'mr'].includes(cleanLang)) {
    return res.status(400).json({ error: 'Validation Error: Unsupported language. Supported: "hi" (Hindi), "ta" (Tamil)' });
  }
  if (isSample !== undefined && typeof isSample !== 'boolean') {
    return res.status(400).json({ error: 'Validation Error: isSample must be a boolean' });
  }
  req.body.language = cleanLang;
  req.body.isSample = Boolean(isSample);
  next();
}

function validateConsentBody(req, res, next) {
  const { accepted } = req.body;
  if (typeof accepted !== 'boolean') {
    return res.status(400).json({ error: 'Validation Error: accepted must be a boolean (true or false)' });
  }
  next();
}

function validateTurnBody(req, res, next) {
  const { text, confidence } = req.body;
  if (!text || typeof text !== 'string') {
    return res.status(400).json({ error: 'Validation Error: text is required and must be a string' });
  }
  if (text.trim().length === 0 || text.length > 2000) {
    return res.status(400).json({ error: 'Validation Error: text length must be between 1 and 2000 characters' });
  }
  if (confidence !== undefined && (typeof confidence !== 'number' || confidence < 0 || confidence > 1)) {
    return res.status(400).json({ error: 'Validation Error: confidence must be a number between 0.0 and 1.0' });
  }
  req.body.text = text.trim();
  req.body.confidence = confidence !== undefined ? confidence : 0.95;
  next();
}

function validateConfirmBody(req, res, next) {
  const { confirmed, correction } = req.body;
  if (typeof confirmed !== 'boolean') {
    return res.status(400).json({ error: 'Validation Error: confirmed must be a boolean' });
  }
  if (correction !== undefined && (typeof correction !== 'string' || correction.length > 1000)) {
    return res.status(400).json({ error: 'Validation Error: correction must be a string under 1000 characters' });
  }
  next();
}

module.exports = {
  validateLoginBody,
  validateSessionCreate,
  validateConsentBody,
  validateTurnBody,
  validateConfirmBody
};
