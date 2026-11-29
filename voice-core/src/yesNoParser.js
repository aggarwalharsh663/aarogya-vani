// Yes/No parser for confirmation & binary symptom questions
// Returns 'yes' | 'no' | 'unclear' so the caller can rephrase when unclear.
const { getLanguageConfig } = require('./languages');

const UNIVERSAL_YES = [
  'yes', 'yeah', 'yep', 'ok', 'okay', 'correct', 'right', 'true',
  'haan', 'han', 'ha', 'ji', 'theek', 'thik', 'sahi',
  'हाँ', 'हां', 'जी', 'ठीक', 'सही',
  'aam', 'aama', 'aamam', 'sari', 'seri',
  'ஆம்', 'ஆமாம்', 'ஆமா', 'சரி'
];

const UNIVERSAL_NO = [
  'no', 'nope', 'wrong', 'incorrect', 'false', 'never',
  'nahi', 'nahin', 'na', 'naa', 'galat',
  'नहीं', 'नही', 'ना', 'गलत',
  'illai', 'illa', 'ille', 'thappu', 'thavaru',
  'இல்லை', 'இல்ல', 'தப்பு'
];

const UNCERTAIN_PHRASES = [
  'pata nahi', 'malum nahi', 'samajh nahi', 'shayad', 'ho sakta',
  'पता नहीं', 'मालूम नहीं', 'समझ नहीं', 'शायद',
  'maybe', 'not sure', 'dont know', "don't know", 'unsure',
  'theriyala', 'theriyadhu', 'theriyathu', 'தெரியவில்லை', 'தெரியாது'
];

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchesWordList(normalizedText, wordList) {
  for (const word of wordList) {
    const w = word.toLowerCase().trim();
    if (!w) continue;
    // Use boundary-safe matching for ASCII, direct token/substring match for Indic scripts
    if (/^[a-z0-9\s]+$/.test(w)) {
      const pattern = new RegExp(`(?:^|\\s|[,.;!?])${escapeRegExp(w)}(?:$|\\s|[,.;!?])`, 'i');
      if (pattern.test(normalizedText)) return true;
    } else if (normalizedText.includes(w)) {
      return true;
    }
  }
  return false;
}

/**
 * Parses a patient response into 'yes', 'no', or 'unclear'.
 * If both yes and no appear, or if text is empty/ambiguous, returns 'unclear'.
 */
function parseYesNo(text, lang = 'hi') {
  if (!text || typeof text !== 'string') {
    return 'unclear';
  }
  const trimmed = text.trim();
  if (trimmed.length === 0 || trimmed.length > 2000) {
    return 'unclear';
  }

  const normalized = trimmed.toLowerCase();

  // Explicit uncertainty phrases ("pata nahi", "not sure", "theriyala") must return 'unclear'
  if (UNCERTAIN_PHRASES.some(p => normalized.includes(p))) {
    return 'unclear';
  }

  const langConfig = getLanguageConfig(lang);

  const yesList = Array.from(new Set([...(langConfig.yesWords || []), ...UNIVERSAL_YES]));
  const noList = Array.from(new Set([...(langConfig.noWords || []), ...UNIVERSAL_NO]));

  const hasYes = matchesWordList(normalized, yesList);
  const hasNo = matchesWordList(normalized, noList);

  if (hasYes && !hasNo) return 'yes';
  if (hasNo && !hasYes) return 'no';
  return 'unclear';
}

module.exports = {
  parseYesNo
};
