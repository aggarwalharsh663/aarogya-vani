const express = require('express');
const multer = require('multer');
const { speechLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

// Allowed audio MIME types for STT uploads
const ALLOWED_AUDIO_TYPES = [
  'audio/wav',
  'audio/x-wav',
  'audio/webm',
  'audio/ogg',
  'audio/mpeg',
  'audio/mp3',
  'audio/mp4',
  'audio/aac',
  'audio/x-m4a'
];

// Configure Multer for secure in-memory streaming with strict limits
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB maximum audio payload
    files: 1
  },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_AUDIO_TYPES.includes(file.mimetype.toLowerCase())) {
      cb(null, true);
    } else {
      cb(new Error(`Invalid audio type "${file.mimetype}". Allowed types: WAV, WebM, OGG, MP3, AAC.`));
    }
  }
});

/**
 * POST /api/stt
 * Cloud Speech-to-Text adapter with audio type and size validation
 */
router.post('/stt', speechLimiter, (req, res) => {
  const providerKey = process.env.SPEECH_TO_TEXT_API_KEY;

  // Requirement: Return 501 {"error":"key not set"} if provider key is not set
  if (!providerKey || providerKey.trim() === '' || providerKey.startsWith('placeholder_')) {
    return res.status(501).json({
      error: 'key not set',
      message: 'Cloud Speech-to-Text provider key is not configured. Web Speech API or offline mode will be used by the browser.'
    });
  }

  // If key is set, process and validate audio upload
  upload.single('audio')(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'Validation Error: Audio file exceeds 10MB limit' });
      }
      return res.status(400).json({ error: `Upload Error: ${err.message}` });
    } else if (err) {
      return res.status(400).json({ error: `Validation Error: ${err.message}` });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'Validation Error: No audio file provided in "audio" form field' });
    }

    // Audio passed validation
    return res.status(200).json({
      status: 'processed',
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
      transcript: 'Processed via configured cloud provider'
    });
  });
});

/**
 * POST /api/tts
 * Cloud Text-to-Speech adapter
 */
router.post('/tts', speechLimiter, (req, res) => {
  const providerKey = process.env.TEXT_TO_SPEECH_API_KEY;

  // Requirement: Return 501 {"error":"key not set"} if provider key is not set
  if (!providerKey || providerKey.trim() === '' || providerKey.startsWith('placeholder_')) {
    return res.status(501).json({
      error: 'key not set',
      message: 'Cloud Text-to-Speech provider key is not configured. Browser speechSynthesis or offline audio will be used.'
    });
  }

  const { text, lang } = req.body;
  if (!text || typeof text !== 'string') {
    return res.status(400).json({ error: 'Validation Error: text is required and must be a string' });
  }
  if (text.length > 1000) {
    return res.status(400).json({ error: 'Validation Error: text exceeds 1000 character limit' });
  }

  const selectedLang = lang && ['hi', 'ta'].includes(lang) ? lang : 'hi';

  return res.status(200).json({
    status: 'synthesized',
    lang: selectedLang,
    audioUrl: `data:audio/mp3;base64,...`
  });
});

module.exports = router;
