// Structured summary builder for doctor and simplified patient readback
// NEVER diagnoses or suggests medicines. Pure intake record.
const { getLanguageConfig } = require('./languages');

const LOCATION_LABELS = {
  hi: {
    Head: 'सिर',
    Throat: 'गला',
    Chest: 'सीना',
    'Stomach / Abdomen': 'पेट',
    Back: 'कमर',
    'Whole body': 'पूरा बदन',
    'Legs / Joints': 'पैर और जोड़',
    'Arms / Hands': 'हाथ'
  },
  ta: {
    Head: 'தலை',
    Throat: 'தொண்டை',
    Chest: 'நெஞ்சு',
    'Stomach / Abdomen': 'வயிறு',
    Back: 'முதுகு',
    'Whole body': 'முழு உடல்',
    'Legs / Joints': 'கால் மற்றும் மூட்டு',
    'Arms / Hands': 'கை'
  }
};

const MEDICINE_LABELS = {
  hi: {
    Paracetamol: 'पैरासिटामोल',
    Dolo: 'डोलो',
    Crocin: 'क्रोसिन',
    Aspirin: 'एस्पिरिन',
    Antibiotic: 'एंटीबायोटिक',
    Syrup: 'सिरप',
    Tablet: 'गोली',
    Capsule: 'कैप्सूल'
  },
  ta: {
    Paracetamol: 'பாராசிட்டமால்',
    Dolo: 'டோலோ',
    Crocin: 'குரோசின்',
    Aspirin: 'ஆஸ்பிரின்',
    Antibiotic: 'ஆன்டிபயாடிக்',
    Syrup: 'சிரப்',
    Tablet: 'மாத்திரை',
    Capsule: 'கேப்சூல்'
  }
};

function cleanFragment(val) {
  return typeof val === 'string' ? val.replace(/[।.]+$/g, '').trim() : '';
}

function localizeDuration(duration, lang) {
  const raw = cleanFragment(duration);
  if (!raw || raw === 'Not specified') return null;

  const numUnit = raw.match(/^(\d+)\s+(days?|hours?|weeks?|months?)$/i);
  if (numUnit) {
    const n = parseInt(numUnit[1], 10);
    const u = numUnit[2].toLowerCase();
    if (lang === 'ta') {
      if (u.startsWith('day')) return `${n} ${n === 1 ? 'நாள்' : 'நாட்கள்'}`;
      if (u.startsWith('hour')) return `${n} மணி நேரம்`;
      if (u.startsWith('week')) return `${n} வாரம்`;
      if (u.startsWith('month')) return `${n} மாதம்`;
    } else {
      if (u.startsWith('day')) return `${n} दिन`;
      if (u.startsWith('hour')) return `${n} घंटे`;
      if (u.startsWith('week')) return `${n} हफ्ते`;
      if (u.startsWith('month')) return `${n} महीने`;
    }
  }

  if (raw.includes('yesterday')) return lang === 'ta' ? 'நேற்று முதல்' : 'कल से';
  if (raw.includes('today')) return lang === 'ta' ? 'இன்று முதல்' : 'आज से';
  if (raw.includes('last night')) return lang === 'ta' ? 'நேற்று இரவு முதல்' : 'कल रात से';

  // Keep already-localized non-ASCII duration (e.g. '2 दिन', '2 நாள்')
  if (/[^\x00-\x7F]/.test(raw) && !/[A-Za-z]/.test(raw)) return raw;
  return null;
}

function localizeSeverity(severity, lang) {
  const raw = cleanFragment(severity);
  if (!raw || raw === 'Not specified') return null;

  if (/Severe|A lot|बहुत|ज्यादा|तेज|अधिक|மிக அதிக|அதிகம்/i.test(raw)) {
    return lang === 'ta' ? 'மிக அதிகம்' : 'बहुत ज्यादा';
  }
  if (/Moderate|Medium|मध्यम|ठीक|நடுத்தர/i.test(raw)) {
    return lang === 'ta' ? 'நடுத்தரம்' : 'मध्यम';
  }
  if (/Mild|Little|थोड़ा|हल्का|कम|குறை/i.test(raw)) {
    return lang === 'ta' ? 'குறைவு' : 'थोड़ा';
  }
  if (/[^\x00-\x7F]/.test(raw) && !/[A-Za-z]/.test(raw)) return raw;
  return null;
}

function localizeLocation(bodyLocation, lang) {
  const raw = cleanFragment(bodyLocation);
  if (!raw || raw === 'Not specified') return null;

  const map = LOCATION_LABELS[lang] || LOCATION_LABELS.hi;
  const parts = raw.split(',').map(p => p.trim()).filter(Boolean);
  const mapped = parts.map(p => map[p] || (/[^\x00-\x7F]/.test(p) && !/[A-Za-z]/.test(p) ? p : null)).filter(Boolean);
  if (mapped.length === 0) return null;
  return lang === 'ta' ? mapped.join(', ') : mapped.join(' और ');
}

function localizeMedicines(medicinesTaken, lang) {
  const raw = cleanFragment(medicinesTaken);
  if (!raw || raw === 'None reported' || raw === 'Not specified') {
    return lang === 'ta' ? 'மருந்து இல்லை' : 'कोई दवा नहीं';
  }
  if (/None taken/i.test(raw)) {
    return lang === 'ta' ? 'மருந்து எதுவும் எடுக்கவில்லை' : 'कोई दवा नहीं ली';
  }

  // Strip raw quoted transcript snippet e.g. ('...')
  const prefix = raw.replace(/\(["'].*["']\)/g, '').trim();
  const medMap = MEDICINE_LABELS[lang] || MEDICINE_LABELS.hi;
  const localizedTokens = [];
  for (const [eng, loc] of Object.entries(medMap)) {
    if (prefix.toLowerCase().includes(eng.toLowerCase())) {
      localizedTokens.push(loc);
    }
  }
  if (localizedTokens.length > 0) {
    return localizedTokens.join(' ');
  }
  // Never echo raw first-person sentence or English text
  return lang === 'ta' ? 'மருந்து எடுத்துள்ளேன்' : 'दवा ली है';
}

function localizeComplaint(src, lang) {
  const raw = cleanFragment(src.chiefComplaint);
  const terms = [];
  if (src.fever && !/None reported|Denied/i.test(src.fever)) {
    terms.push(lang === 'ta' ? 'காய்ச்சல்' : 'बुखार');
  }
  if (/खांसी|खाँसी|khansi|cough|இருமல்|irumal/i.test(raw)) {
    terms.push(lang === 'ta' ? 'இருமல்' : 'खांसी');
  }
  if (/दर्द|dard|pain|வலி|vali/i.test(raw)) {
    terms.push(lang === 'ta' ? 'வலி' : 'दर्द');
  }
  if (src.vomiting && !/None reported|Denied/i.test(src.vomiting)) {
    terms.push(lang === 'ta' ? 'வாந்தி' : 'उल्टी');
  }
  if (terms.length > 0) {
    return lang === 'ta' ? terms.join(', ') : terms.join(' और ');
  }
  // Only preserve explicit short non-ASCII non-first-person complaint (e.g. VC-28)
  const hasFirstPerson = /मुझे|मैंने|मेरा|मैं|हम|நான்|எனக்கு|mujhe|maine|mere/i.test(raw);
  if (raw && !hasFirstPerson && !/[A-Za-z]/.test(raw) && raw.split(/\s+/).length <= 3) {
    return raw;
  }
  return null;
}

/**
 * Generates a short-sentence, jargon-free readback strictly in the patient's language.
 * Omits body location if unknown (never defaults to "Head").
 * Never echoes raw first-person sentences or English fragments or double danda.
 */
function buildReadback(summaryOrState = {}, language = 'hi') {
  const targetLang = summaryOrState.language || summaryOrState.intakeLanguage || language || 'hi';
  const langConfig = getLanguageConfig(targetLang);
  const src = summaryOrState.extractedState || summaryOrState;
  const code = langConfig.code || 'hi';

  const summary = {
    complaint: localizeComplaint(src, code),
    duration: localizeDuration(src.duration, code),
    severity: localizeSeverity(src.severity, code),
    bodyLocation: localizeLocation(src.bodyLocation, code),
    medicinesTaken: localizeMedicines(src.medicinesTaken, code)
  };

  let spokenText = '';
  if (typeof langConfig.formatReadback === 'function') {
    spokenText = langConfig.formatReadback(summary);
  } else {
    const parts = [summary.duration, summary.severity, summary.bodyLocation, summary.medicinesTaken].filter(Boolean);
    spokenText = `${parts.join(', ')}. ${langConfig.confirmPrompt}`;
  }

  return {
    spokenText,
    confirmPrompt: langConfig.confirmPrompt,
    buttons: {
      yes: langConfig.confirmYes,
      no: langConfig.confirmNo
    }
  };
}

/**
 * Builds structured summary for doctor (in English) and simplified readback for patient (in chosen language).
 * NEVER diagnoses or suggests medicines. Pure intake record.
 */
function buildSummary({
  language = 'hi',
  extractedState = {},
  tokenNumber = 'A-101',
  patientId = 'demo-patient',
  isSample = false
} = {}) {
  const structuredSummary = {
    tokenNumber,
    patientId,
    intakeTimestamp: new Date().toISOString(),
    intakeLanguage: language,
    isSample: Boolean(isSample),
    chiefComplaint: extractedState.chiefComplaint || 'Not reported',
    duration: extractedState.duration || 'Not specified',
    severity: extractedState.severity || 'Not specified',
    bodyLocation: extractedState.bodyLocation || 'Not specified',
    associatedSymptoms: {
      fever: extractedState.fever || 'None reported',
      vomiting: extractedState.vomiting || 'None reported'
    },
    medicinesTaken: extractedState.medicinesTaken || 'None reported',
    existingIllnesses: extractedState.existingIllnesses || 'None reported',
    redFlags: extractedState.redFlags || [],
    isUrgent: Array.isArray(extractedState.redFlags) && extractedState.redFlags.length > 0,
    clinicalNotice: 'INTAKE SUMMARY ONLY - NOT A MEDICAL DIAGNOSIS OR PRESCRIPTION'
  };

  const readback = buildReadback(structuredSummary, language);

  return {
    structuredSummary,
    patientReadback: readback.spokenText,
    confirmPrompt: readback.confirmPrompt,
    buttons: readback.buttons
  };
}

module.exports = {
  buildSummary,
  buildReadback
};
