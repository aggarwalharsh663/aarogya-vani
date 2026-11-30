const express = require('express');
const { verifyToken } = require('../middleware/auth');
const { sessionLimiter } = require('../middleware/rateLimiter');
const { validateTranslateBody } = require('../middleware/validators');

const router = express.Router();

function isConfiguredKey(key) {
  return Boolean(key && typeof key === 'string' && key.trim().length > 0 && !key.trim().startsWith('placeholder_'));
}

/**
 * POST /api/translate
 * Optional machine translation adapter behind TRANSLATE_PROVIDER and TRANSLATE_API_KEY.
 * Returns 501 {"error":"key not set"} when no key is configured.
 * Never logs raw patient transcript text.
 */
router.post('/', verifyToken, sessionLimiter, validateTranslateBody, async (req, res) => {
  const provider = (process.env.TRANSLATE_PROVIDER || 'google').trim().toLowerCase();
  const apiKey = process.env.TRANSLATE_API_KEY;

  if (!isConfiguredKey(apiKey)) {
    return res.status(501).json({ error: 'key not set' });
  }

  const { text, sourceLang, targetLang } = req.body;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);
  if (typeof timeoutId.unref === 'function') timeoutId.unref();

  try {
    if (provider === 'libretranslate') {
      const endpoint = (process.env.TRANSLATE_ENDPOINT || 'https://libretranslate.com/translate').trim();
      if (!/^https:\/\/|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//i.test(endpoint)) {
        return res.status(500).json({ error: 'Invalid translation endpoint protocol' });
      }
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          q: text,
          source: sourceLang === 'auto' ? 'auto' : sourceLang,
          target: targetLang,
          api_key: apiKey.trim()
        })
      });
      if (!resp.ok) {
        return res.status(502).json({ error: 'Translation provider request failed' });
      }
      const data = await resp.json();
      return res.status(200).json({
        translatedText: data.translatedText || '',
        label: 'machine translated, verify with patient',
        provider: 'libretranslate'
      });
    }

    // Default: Google Cloud Translation v2
    const url = `https://translation.googleapis.com/language/translate/v2?key=${encodeURIComponent(apiKey.trim())}`;
    const payload = { q: text, target: targetLang, format: 'text' };
    if (sourceLang && sourceLang !== 'auto') payload.source = sourceLang;

    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify(payload)
    });
    if (!resp.ok) {
      return res.status(502).json({ error: 'Translation provider request failed' });
    }
    const data = await resp.json();
    const translatedText = data?.data?.translations?.[0]?.translatedText || '';
    return res.status(200).json({
      translatedText,
      label: 'machine translated, verify with patient',
      provider: 'google'
    });
  } catch {
    return res.status(502).json({ error: 'Translation provider unreachable' });
  } finally {
    clearTimeout(timeoutId);
  }
});

module.exports = router;
