// Red-flag detection rules for emergency medical referral
// Pure rule-based detection for critical emergency conditions
// NEVER diagnoses, only triggers immediate nurse referral

const RED_FLAGS = [
  {
    id: 'CHEST_PAIN_SWEATING',
    category: 'cardiovascular',
    description: 'Chest pain with sweating / heavy chest',
    keywords: [
      // English
      'chest pain', 'heart pain', 'sweating', 'chest pressure', 'tightness in chest', 'heart attack',
      // Hindi / Hinglish
      'chhati me dard', 'seene me dard', 'chaati me jalan', 'pasina', 'paseena', 'chhati bhari',
      'seene me jalan', 'chhati me chubhan', 'dil me dard',
      // Tamil / Tanglish
      'nenju vali', 'nenjil vali', 'viyartu', 'viyarvai', 'nenju padamadaipu', 'nenjil baram'
    ],
    compoundTrigger: (text) => {
      const lower = text.toLowerCase();
      const hasChest = /chest|chhati|seene|chaati|nenju|nenjil|heart|dil/.test(lower);
      const hasSweatOrPain = /pain|dard|vali|sweat|pasin|paseen|viyar|tight|bhari|baram/.test(lower);
      return hasChest && hasSweatOrPain;
    }
  },
  {
    id: 'BREATHING_DIFFICULTY',
    category: 'respiratory',
    description: 'Severe difficulty breathing / shortness of breath',
    keywords: [
      // English
      'breathing difficulty', 'cannot breathe', 'shortness of breath', 'gasping', 'breathless',
      // Hindi / Hinglish
      'saans lene me takleef', 'saans phoolna', 'saans nahi aa rahi', 'dam ghutna', 'saans me dikkat',
      // Tamil / Tanglish
      'swasam vida mudiyavillai', 'moochu thinaral', 'moochu viduvathil sramam', 'moochu vanga mudiyala'
    ],
    compoundTrigger: (text) => {
      const lower = text.toLowerCase();
      return /saans|moochu|breath|swasam/.test(lower) && /takleef|dikkat|phoolna|thinaral|mudiyavillai|mudiyala|cannot|difficulty|shortness/.test(lower);
    }
  },
  {
    id: 'FAINTING_UNCONSCIOUS',
    category: 'neurological',
    description: 'Fainting, collapse or loss of consciousness',
    keywords: [
      // English
      'fainted', 'fainting', 'unconscious', 'passed out', 'collapsed', 'blackout',
      // Hindi / Hinglish
      'behosh', 'behoshi', 'chakkar aakar gir gaya', 'gash kha ke', 'hosh kho gaya',
      // Tamil / Tanglish
      'mayakkam', 'mayangi vizhundhar', 'ninaivillai', 'mayangi vizhundhu'
    ],
    compoundTrigger: (text) => {
      const lower = text.toLowerCase();
      return /behosh|mayakkam|faint|unconscious|passed out|blackout|collapsed/.test(lower);
    }
  },
  {
    id: 'HEAVY_BLEEDING',
    category: 'trauma_hemorrhage',
    description: 'Heavy uncontrolled bleeding or hemorrhage',
    keywords: [
      // English
      'heavy bleeding', 'bleeding severely', 'blood vomiting', 'coughing blood', 'excessive bleeding',
      // Hindi / Hinglish
      'jyada khoon beh raha', 'khoon ki ulti', 'bahut khoon', 'khoon nikal raha', 'raktasrav',
      // Tamil / Tanglish
      'adhiga ratham', 'ratham kottudhu', 'ratha vanthi', 'kodiya ratham'
    ],
    compoundTrigger: (text) => {
      const lower = text.toLowerCase();
      const hasBlood = /blood|khoon|ratham|rakta/.test(lower);
      const hasBleed = /bleed|vomit|ulti|vanthi|bah|kottu|jyada|adhiga|excessive|heavy/.test(lower);
      return hasBlood && hasBleed;
    }
  }
];

function detectRedFlags(transcript) {
  if (!transcript || typeof transcript !== 'string') {
    return { hasRedFlag: false, flags: [] };
  }

  const normalized = transcript.toLowerCase();
  const matchedFlags = [];

  for (const flag of RED_FLAGS) {
    const directMatch = flag.keywords.some(kw => normalized.includes(kw.toLowerCase()));
    const compoundMatch = flag.compoundTrigger ? flag.compoundTrigger(normalized) : false;

    if (directMatch || compoundMatch) {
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
