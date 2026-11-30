/**
 * Voice Core Adapter / Stub for Backend
 * 
 * Imports pure JS question flow, red-flag detection, and summary builder from /voice-core (owned by Person B).
 * Exposes the agreed interface:
 *  - nextQuestion(options)
 *  - detectRedFlags(transcript)
 *  - buildSummary(options)
 *  - buildReadback(summary, language)
 */

let importedVoiceCore = null;
try {
  importedVoiceCore = require('../../../voice-core/src');
} catch (err) {
  try {
    importedVoiceCore = require('../../../voice-core');
  } catch (err2) {
    console.warn('[VOICE-CORE] Could not resolve external voice-core module. Using built-in stub.');
  }
}

// Built-in fallback stub for agreed question flow
const FALLBACK_LANGUAGES = {
  hi: {
    greeting: 'नमस्ते। मुझे बताइए कि आपको क्या परेशानी हो रही है?',
    questions: [
      { id: 'chiefComplaint', text: 'आपको मुख्य समस्या क्या है?', shortText: 'समस्या' },
      { id: 'duration', text: 'यह तकलीफ कितने दिनों या घंटों से है?', shortText: 'अवधि' },
      { id: 'severity', text: 'यह दर्द या परेशानी कितनी तेज है? 1 से 10 के बीच बताएं, या थोड़ा, मध्यम या बहुत ज्यादा?', shortText: 'गंभीरता' },
      { id: 'bodyLocation', text: 'तकलीफ शरीर के किस हिस्से में हो रही है?', shortText: 'स्थान' },
      { id: 'fever', text: 'क्या आपको बुखार या कंपकंपी महसूस हुई है?', shortText: 'बुखार' },
      { id: 'vomiting', text: 'क्या उल्टी या जी मिचलाने की शिकायत है?', shortText: 'उल्टी' },
      { id: 'medicinesTaken', text: 'क्या आपने इसके लिए कोई दवा या गोली ली है?', shortText: 'दवाइयाँ' },
      { id: 'existingIllnesses', text: 'क्या आपको पहले से कोई बीमारी जैसे शुगर, बीपी या सांस की तकलीफ है?', shortText: 'पुरानी बीमारी' }
    ],
    urgentAlert: 'कृपया तुरंत नर्स को बताएं। यह आपातकालीन लक्षण हो सकता है।',
    confirmPrompt: 'क्या यह जानकारी सही है?'
  },
  ta: {
    greeting: 'வணக்கம். உங்களுக்கு என்ன பிரச்சனை அல்லது உடல் உபாதை என்று கூறுங்கள்.',
    questions: [
      { id: 'chiefComplaint', text: 'உங்களுக்கு என்ன முக்கியமான பிரச்சனை?', shortText: 'பிரச்சனை' },
      { id: 'duration', text: 'இந்த சிரமம் எத்தனை நாட்களாக அல்லது மணிநேரமாக உள்ளது?', shortText: 'கால அளவு' },
      { id: 'severity', text: 'வலி அல்லது சிரமம் எந்த அளவில் உள்ளது? 1 முதல் 10 வரை சொல்லுங்கள்?', shortText: 'தீவிரம்' },
      { id: 'bodyLocation', text: 'உடலின் எந்த பகுதியில் பிரச்சனை உள்ளது?', shortText: 'இடம்' },
      { id: 'fever', text: 'காய்ச்சல் அல்லது நடுக்கம் ஏதேனும் உள்ளதா?', shortText: 'காய்ச்சல்' },
      { id: 'vomiting', text: 'வாந்தி அல்லது குமட்டல் உள்ளதா?', shortText: 'வாந்தி' },
      { id: 'medicinesTaken', text: 'இதற்காக ஏதேனும் மாத்திரை அல்லது மருந்து உட்கொண்டீர்களா?', shortText: 'மருந்துகள்' },
      { id: 'existingIllnesses', text: 'உங்களுக்கு சர்க்கரை நோய், BP அல்லது ஆஸ்துமா போன்ற பழைய பிரச்சனைகள் உள்ளதா?', shortText: 'பழைய நோய்கள்' }
    ],
    urgentAlert: 'தயவுசெய்து உடனடியாக செவிலியரிடம் (Nurse) தெரிவியுங்கள்.',
    confirmPrompt: 'இந்த விவரங்கள் சரியானவையா?'
  }
};

/**
 * 1. detectRedFlags(transcript)
 * Detects chest pain + sweating, breathing difficulty, fainting, heavy bleeding
 */
function detectRedFlags(transcript) {
  if (importedVoiceCore && typeof importedVoiceCore.detectRedFlags === 'function') {
    return importedVoiceCore.detectRedFlags(transcript);
  }

  const lower = (transcript || '').toLowerCase();
  const flags = [];

  // Chest pain with sweating
  if ((/chest|chhati|seene|chaati|nenju|heart|dil|सीने|छाती/.test(lower)) &&
      (/pain|dard|vali|sweat|pasin|paseen|viyar|bhari|दर्द|पसीना/.test(lower))) {
    flags.push({ id: 'CHEST_PAIN_SWEATING', category: 'cardiovascular', description: 'Chest pain with sweating' });
  }

  // Breathing difficulty
  if ((/saans|moochu|breath|swasam|सांस/.test(lower)) &&
      (/takleef|dikkat|phool|thinaral|difficulty|cannot|तकलीफ|फूलना/.test(lower))) {
    flags.push({ id: 'BREATHING_DIFFICULTY', category: 'respiratory', description: 'Severe breathing difficulty' });
  }

  // Fainting / unconscious
  if (/behosh|mayakkam|faint|unconscious|blackout|बेहोश|चक्कर/.test(lower)) {
    flags.push({ id: 'FAINTING_UNCONSCIOUS', category: 'neurological', description: 'Fainting or loss of consciousness' });
  }

  // Heavy bleeding
  if ((/blood|khoon|ratham|rakta|खून/.test(lower)) &&
      (/bleed|vomit|ulti|vanthi|bah|heavy|jyada|उल्टी|बह/.test(lower))) {
    flags.push({ id: 'HEAVY_BLEEDING', category: 'hemorrhage', description: 'Heavy or uncontrolled bleeding' });
  }

  return {
    hasRedFlag: flags.length > 0,
    flags
  };
}

/**
 * 2. nextQuestion({ language, currentQuestionIndex, extractedState, transcript, confidence })
 * Evaluates patient turn and computes next question
 */
function nextQuestion({ language = 'hi', currentQuestionIndex = 0, extractedState = {}, transcript = '', confidence = 1.0 }) {
  if (importedVoiceCore && typeof importedVoiceCore.processTurn === 'function') {
    return importedVoiceCore.processTurn({ language, currentQuestionIndex, extractedState, transcript, confidence });
  }

  const langKey = language === 'ta' ? 'ta' : 'hi';
  const langConfig = FALLBACK_LANGUAGES[langKey];
  const redFlagCheck = detectRedFlags(transcript);

  if (redFlagCheck.hasRedFlag) {
    return {
      urgent: true,
      redFlag: redFlagCheck.flags[0],
      alertText: langConfig.urgentAlert,
      completed: true,
      nextQuestion: null,
      extractedState: { ...extractedState, redFlags: redFlagCheck.flags }
    };
  }

  const nextIndex = currentQuestionIndex + 1;
  if (nextIndex >= langConfig.questions.length || nextIndex >= 8) {
    return {
      urgent: false,
      redFlag: null,
      completed: true,
      nextQuestion: null,
      extractedState: { ...extractedState, chiefComplaint: transcript }
    };
  }

  const q = langConfig.questions[nextIndex];
  return {
    urgent: false,
    redFlag: null,
    completed: false,
    nextQuestionIndex: nextIndex,
    nextQuestion: { id: q.id, text: q.text, shortText: q.shortText },
    extractedState: { ...extractedState, chiefComplaint: transcript }
  };
}

/**
 * 3. buildSummary({ language, extractedState, tokenNumber, patientId })
 * Builds structured English summary for doctor and metadata
 */
function buildSummary({ language = 'hi', extractedState = {}, tokenNumber = 'A-101', patientId = 'demo-patient', isSample = false }) {
  if (importedVoiceCore && typeof importedVoiceCore.buildSummary === 'function') {
    return importedVoiceCore.buildSummary({ language, extractedState, tokenNumber, patientId, isSample });
  }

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
    associatedSymptoms: extractedState.associatedSymptoms || { fever: 'Not reported', vomiting: 'None' },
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
 * 4. buildReadback(summary, language)
 * Generates regional readback dialogue for patient confirmation
 */
function buildReadback(summary, language = 'hi') {
  if (language === 'ta') {
    return {
      spokenText: `நீங்கள் கூறிய விவரங்கள்: உங்கள் பிரச்சனை ${summary.chiefComplaint}, கால அளவு ${summary.duration}. இந்த விவரங்கள் சரியானவையா?`,
      confirmPrompt: 'இந்த விவரங்கள் சரியானவையா என்று சரிபார்க்கவும்:',
      buttons: { yes: 'ஆம்', no: 'இல்லை' }
    };
  }
  return {
    spokenText: `आपने बताया: मुख्य तकलीफ ${summary.chiefComplaint}, अवधि ${summary.duration}. क्या यह जानकारी सही है?`,
    confirmPrompt: 'कृपया पुष्टि करें कि क्या यह जानकारी सही है:',
    buttons: { yes: 'हाँ', no: 'नहीं' }
  };
}

function getLanguageConfig(langCode) {
  if (importedVoiceCore && typeof importedVoiceCore.getLanguageConfig === 'function') {
    return importedVoiceCore.getLanguageConfig(langCode);
  }
  const code = (langCode || 'hi').toLowerCase().slice(0, 2);
  return FALLBACK_LANGUAGES[code] || FALLBACK_LANGUAGES.hi;
}

function extractCanonicalSlots(text, lang = 'hi') {
  if (importedVoiceCore && typeof importedVoiceCore.extractCanonicalSlots === 'function') {
    return importedVoiceCore.extractCanonicalSlots(text, lang);
  }
  return {};
}

module.exports = {
  detectRedFlags,
  nextQuestion,
  buildSummary,
  buildReadback,
  getLanguageConfig,
  extractCanonicalSlots
};
