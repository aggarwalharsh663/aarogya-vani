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
    return null;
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

/**
 * Renders a question prompt in the requested language ('en', 'hi', 'ta', or any registered config).
 * Unknown question IDs return the original questionId text, never a guess.
 */
function renderQuestion(questionId, lang = 'en') {
  if (!questionId || typeof questionId !== 'string') return '';
  const cfg = getLanguageConfig(lang);
  const questions = Array.isArray(cfg?.questions) ? cfg.questions : [];
  const match = questions.find(q => q.id === questionId);
  return match ? match.text : questionId;
}

/**
 * Renders a canonical or legacy slot value in the requested language using only the language config.
 * Unknown or unmapped values return the original code/text unchanged, never a guess.
 */
function renderSlotValue(slot, code, lang = 'en') {
  if (code === undefined || code === null || code === '') {
    const cfg = getLanguageConfig(lang);
    return cfg?.slotLabels?.[slot]?.unknown || 'Not specified';
  }
  const raw = String(code).trim();
  if (!raw) return '';

  const cfg = getLanguageConfig(lang);
  const targetLang = cfg?.code || 'en';
  const slotMap = cfg?.slotLabels?.[slot] || {};

  // 1. Direct lookup by canonical code (e.g. severity: 'low'|'medium'|'high', location: 'chest')
  if (Object.prototype.hasOwnProperty.call(slotMap, raw)) {
    return slotMap[raw];
  }

  // 2. Map common legacy/English values to canonical keys, then look up in target config
  const legacyToCode = {
    severity: [
      [/^mild|little$/i, 'low'],
      [/^moderate|medium$/i, 'medium'],
      [/^severe|a lot$/i, 'high'],
      [/^not specified$/i, 'unknown']
    ],
    bodyLocation: [
      [/^head$/i, 'head'],
      [/^throat$/i, 'throat'],
      [/^chest$/i, 'chest'],
      [/^stomach \/ abdomen$/i, 'stomach'],
      [/^back$/i, 'back'],
      [/^whole body$/i, 'whole_body'],
      [/^legs \/ joints$/i, 'limbs'],
      [/^arms \/ hands$/i, 'arms'],
      [/^not specified$/i, 'unknown']
    ],
    fever: [
      [/^reported$/i, 'yes'],
      [/^high fever with chills$/i, 'high_chills'],
      [/^fever with chills$/i, 'chills'],
      [/^high fever$/i, 'high'],
      [/^none reported \(denied\)$/i, 'no'],
      [/^none reported|not specified$/i, 'unknown']
    ],
    vomiting: [
      [/^reported$/i, 'yes'],
      [/^none reported \(denied\)$/i, 'no'],
      [/^none reported|not specified$/i, 'unknown']
    ],
    medicinesTaken: [
      [/^none taken$/i, 'none'],
      [/^none reported|not specified$/i, 'unknown']
    ],
    existingIllnesses: [
      [/^none reported \(denied\)$/i, 'none'],
      [/^none reported|not specified$/i, 'unknown']
    ]
  };

  // Handle multi-part bodyLocation / location (e.g. "head, chest" or "Head, Chest")
  if (slot === 'bodyLocation' || slot === 'location') {
    const locMap = cfg?.slotLabels?.bodyLocation || {};
    if (raw.includes(',')) {
      const parts = raw.split(',').map(p => p.trim()).filter(Boolean);
      const rendered = parts.map(p => renderSlotValue('bodyLocation', p, lang));
      return rendered.join(', ');
    }
    if (Object.prototype.hasOwnProperty.call(locMap, raw)) return locMap[raw];
    for (const [re, canon] of legacyToCode.bodyLocation) {
      if (re.test(raw) && Object.prototype.hasOwnProperty.call(locMap, canon)) {
        return locMap[canon];
      }
    }
    return raw; // Unknown location -> original text
  }

  // Handle duration via localizeDuration for hi/ta, or keep English for en
  if (slot === 'duration') {
    if (raw === 'Not specified' && cfg?.slotLabels?.severity?.unknown) {
      return cfg.slotLabels.severity.unknown;
    }
    if (targetLang === 'hi' || targetLang === 'ta') {
      const localized = localizeDuration(raw, targetLang);
      if (localized) return localized;
    }
    return raw;
  }

  // Handle numeric legacy severity values (n/10, optionally with a label)
  // Mapping: 1-3 -> low, 4-6 -> medium, 7-10 -> high; out-of-range or malformed -> original text
  if (slot === 'severity') {
    const numMatch = raw.match(/^(\d+)\s*\/\s*10(?:\s*\([^)]*\))?$/);
    if (numMatch) {
      const n = Number(numMatch[1]);
      if (Number.isInteger(n) && n >= 1 && n <= 10) {
        const canon = n <= 3 ? 'low' : n <= 6 ? 'medium' : 'high';
        if (Object.prototype.hasOwnProperty.call(slotMap, canon)) {
          return `${n}/10 (${slotMap[canon]})`;
        }
      }
      return raw;
    }
  }

  const rules = legacyToCode[slot] || [];
  for (const [re, canon] of rules) {
    if (re.test(raw) && Object.prototype.hasOwnProperty.call(slotMap, canon)) {
      return slotMap[canon];
    }
  }

  // Unknown or unmapped value -> return original text, never a guess
  return raw;
}

/**
 * Renders a structured summary in the requested language ('en', 'hi', 'ta', or registered config).
 */
function renderSummary(summary = {}, lang = 'en') {
  const cfg = getLanguageConfig(lang);
  const labels = cfg?.summaryFieldLabels || {};
  const assoc = summary?.associatedSymptoms && typeof summary.associatedSymptoms === 'object'
    ? summary.associatedSymptoms
    : {};

  return {
    lang: cfg?.code || lang,
    labels,
    fields: {
      chiefComplaint: {
        label: labels.chiefComplaint || 'Chief Complaint',
        value: summary.chiefComplaint && summary.chiefComplaint !== 'Not reported'
          ? summary.chiefComplaint
          : (cfg?.slotLabels?.severity?.unknown || 'Not reported')
      },
      duration: {
        label: labels.duration || 'Duration',
        value: renderSlotValue('duration', summary.duration, lang)
      },
      severity: {
        label: labels.severity || 'Severity',
        value: renderSlotValue('severity', summary.severity, lang)
      },
      bodyLocation: {
        label: labels.bodyLocation || 'Body Location',
        value: renderSlotValue('bodyLocation', summary.bodyLocation || summary.location, lang)
      },
      fever: {
        label: labels.fever || 'Fever',
        value: renderSlotValue('fever', assoc.fever || summary.fever, lang)
      },
      vomiting: {
        label: labels.vomiting || 'Vomiting',
        value: renderSlotValue('vomiting', assoc.vomiting || summary.vomiting, lang)
      },
      medicinesTaken: {
        label: labels.medicinesTaken || 'Medicines Taken',
        value: renderSlotValue('medicinesTaken', summary.medicinesTaken, lang)
      },
      existingIllnesses: {
        label: labels.existingIllnesses || 'Existing Illnesses',
        value: renderSlotValue('existingIllnesses', summary.existingIllnesses || summary.history, lang)
      }
    }
  };
}

module.exports = {
  buildSummary,
  buildReadback,
  renderQuestion,
  renderSlotValue,
  renderSummary
};
