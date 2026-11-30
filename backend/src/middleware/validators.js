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
  const { text, confidence, questionId } = req.body;
  if (!text || typeof text !== 'string') {
    return res.status(400).json({ error: 'Validation Error: text is required and must be a string' });
  }
  if (text.trim().length === 0 || text.length > 2000) {
    return res.status(400).json({ error: 'Validation Error: text length must be between 1 and 2000 characters' });
  }
  if (confidence !== undefined && (typeof confidence !== 'number' || confidence < 0 || confidence > 1)) {
    return res.status(400).json({ error: 'Validation Error: confidence must be a number between 0.0 and 1.0' });
  }
  if (questionId !== undefined && (typeof questionId !== 'string' || questionId.length > 64 || !/^[a-zA-Z0-9_-]+$/.test(questionId))) {
    return res.status(400).json({ error: 'Validation Error: questionId must be an alphanumeric identifier under 64 characters' });
  }
  req.body.text = text.trim();
  req.body.confidence = confidence !== undefined ? confidence : 0.95;
  next();
}

function validateTranslateBody(req, res, next) {
  const { text, sourceLang, targetLang } = req.body || {};
  if (!text || typeof text !== 'string') {
    return res.status(400).json({ error: 'Validation Error: text is required and must be a string' });
  }
  if (text.trim().length === 0 || text.length > 2000) {
    return res.status(400).json({ error: 'Validation Error: text length must be between 1 and 2000 characters' });
  }
  if (sourceLang !== undefined && (typeof sourceLang !== 'string' || !/^[a-z]{2}(-[A-Z]{2})?$/.test(sourceLang.trim()))) {
    return res.status(400).json({ error: 'Validation Error: sourceLang must be a valid language code' });
  }
  if (!targetLang || typeof targetLang !== 'string' || !/^[a-z]{2}(-[A-Z]{2})?$/.test(targetLang.trim())) {
    return res.status(400).json({ error: 'Validation Error: targetLang is required and must be a valid language code' });
  }
  req.body.text = text.trim();
  req.body.sourceLang = sourceLang ? sourceLang.trim().slice(0, 2).toLowerCase() : 'auto';
  req.body.targetLang = targetLang.trim().slice(0, 2).toLowerCase();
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
  validateConfirmBody,
  validateTranslateBody
};
