// Red-flag detection rules for emergency medical referral
// Pure rule-based detection for critical emergency conditions
// NEVER diagnoses, only triggers immediate nurse referral
const { getLanguageConfig } = require('./languages');

const RED_FLAGS = [
  {
    id: 'CHEST_PAIN_SWEATING',
    category: 'cardiovascular',
    description: 'Chest pain with sweating / heavy chest',
    keywords: [
      // English
      'chest pain', 'heart pain', 'chest pressure', 'tightness in chest', 'heart attack',
      // Hindi / Hinglish / Devanagari
      'chhati me dard', 'seene me dard', 'chaati me jalan', 'chhati bhari',
      'seene me jalan', 'chhati me chubhan', 'dil me dard',
      'सीने में दर्द', 'छाती में दर्द', 'सीने में बहुत तेज दर्द', 'सीने में जलन',
      // Tamil / Tanglish / Tamil script
      'nenju vali', 'nenjil vali', 'nenju padamadaipu', 'nenjil baram',
      'நெஞ்சு வலி', 'நெஞ்சில் வலி', 'நெஞ்சில் கடுமையான வலி'
    ],
    compoundTrigger: (text) => {
      const hasChest = /chest|chhati|seene|chaati|nenju|nenjil|heart|dil|सीने|छाती|நெஞ்சு|நெஞ்சில்/.test(text);
      const hasSweatOrPain = /pain|dard|vali|sweat|pasin|paseen|viyar|tight|bhari|baram|दर्द|पसीना|வலி|வியர்வை|பாரம்/.test(text);
      return hasChest && hasSweatOrPain;
    }
  },
  {
    id: 'BREATHING_DIFFICULTY',
    category: 'respiratory',
    description: 'Severe difficulty breathing / shortness of breath',
    keywords: [
      // English
      'breathing difficulty', 'cannot breathe', 'shortness of breath', 'gasping', 'breathless', 'difficulty breathing',
      // Hindi / Hinglish / Devanagari
      'saans lene me takleef', 'saans phoolna', 'saans nahi aa rahi', 'dam ghutna', 'saans me dikkat',
      'सांस लेने में तकलीफ', 'सांस फूलना', 'सांस नहीं आ रही', 'दम घुट रहा',
      // Tamil / Tanglish / Tamil script
      'swasam vida mudiyavillai', 'moochu thinaral', 'moochu viduvathil sramam', 'moochu vanga mudiyala',
      'மூச்சு திணறல்', 'மூச்சு விட முடியவில்லை'
    ],
    compoundTrigger: (text) => {
      return /saans|moochu|breath|swasam|सांस|श्वास|மூச்சு|சுவாசம்/.test(text) &&
        /takleef|dikkat|phool|thinaral|mudiyavillai|mudiyala|cannot|difficulty|shortness|तकलीफ|दिक्कत|फूल|திணறல்|முடியவில்லை/.test(text);
    }
  },
  {
    id: 'FAINTING_UNCONSCIOUS',
    category: 'neurological',
    description: 'Fainting, collapse or loss of consciousness',
    keywords: [
      // English
      'fainted', 'fainting', 'unconscious', 'passed out', 'collapsed', 'blackout',
      // Hindi / Hinglish / Devanagari
      'behosh', 'behoshi', 'chakkar aakar gir gaya', 'gash kha ke', 'hosh kho gaya',
      'बेहोश', 'बेहोशी', 'चक्कर आकर गिर', 'गश खाकर',
      // Tamil / Tanglish / Tamil script
      'mayakkam', 'mayangi vizhundhar', 'ninaivillai', 'mayangi vizhundhu',
      'மயக்கம்', 'மயங்கி விழுந்தார்', 'நினைவில்லை'
    ],
    compoundTrigger: (text) => {
      return /behosh|mayakkam|mayangi|ninaivillai|faint|unconscious|passed out|blackout|collapsed|बेहोश|மயக்கம்|மயங்கி|நினைவில்லை/.test(text);
    }
  },
  {
    id: 'HEAVY_BLEEDING',
    category: 'trauma_hemorrhage',
    description: 'Heavy uncontrolled bleeding or hemorrhage',
    keywords: [
      // English
      'heavy bleeding', 'bleeding severely', 'blood vomiting', 'coughing blood', 'excessive bleeding',
      // Hindi / Hinglish / Devanagari
      'jyada khoon beh raha', 'khoon ki ulti', 'bahut khoon', 'khoon nikal raha', 'raktasrav',
      'ज्यादा खून', 'खून बह रहा', 'खून की उल्टी',
      // Tamil / Tanglish / Tamil script
      'adhiga ratham', 'ratham kottudhu', 'ratha vanthi', 'kodiya ratham',
      'அதிக ரத்தம்', 'ரத்த வாந்தி', 'ரத்தம் கொட்டுகிறது'
    ],
    compoundTrigger: (text) => {
      const hasBlood = /blood|khoon|ratham|ratha|rakta|खून|रक्त|ரத்தம்|ரத்த/.test(text);
      const hasBleed = /bleed|vomit|ulti|vanthi|bah|kottu|jyada|adhiga|excessive|heavy|उल्टी|बह|ज्यादा|கொட்டு|வாந்தி|அதிக/.test(text);
      return hasBlood && hasBleed;
    }
  }
];

const NEGATION_PATTERN = /(?:^|\s)(?:no|not|without|nahi|nahin|na|illa|illai|नहीं|ना|இல்லை)(?=\s|$)/;

function splitClauses(text) {
  return text.split(/[,;.!?]|\b(?:but|and|aur|par|lekin|aana|ஆனால்)\b/i)
    .map(c => c.trim())
    .filter(Boolean);
}

function detectRedFlags(transcript, lang) {
  if (!transcript || typeof transcript !== 'string') {
    return { hasRedFlag: false, flags: [] };
  }

  const normalized = transcript.slice(0, 5000).toLowerCase();
  const clauses = splitClauses(normalized);
  const langConfig = lang ? getLanguageConfig(lang) : null;
  const matchedFlags = [];

  for (const flag of RED_FLAGS) {
    const configPhrases = langConfig?.redFlagPhrases?.[flag.id] || [];
    const allKeywords = [...flag.keywords, ...configPhrases];

    // Check each clause independently so "no chest pain, but breathing difficulty" still flags breathing difficulty
    const triggeredInClause = clauses.some(clause => {
      const directMatch = allKeywords.some(kw => clause.includes(kw.toLowerCase()));
      const compoundMatch = flag.compoundTrigger ? flag.compoundTrigger(clause) : false;
      if (!directMatch && !compoundMatch) return false;
      return !NEGATION_PATTERN.test(clause);
    });

    if (triggeredInClause) {
      matchedFlags.push({
        id: flag.id,
        category: flag.category,
        description: flag.description
      });
    }
  }

  return {
    hasRedFlag: matchedFlags.length > 0,
    flags: matchedFlags
  };
}

module.exports = {
  RED_FLAGS,
  detectRedFlags
};
