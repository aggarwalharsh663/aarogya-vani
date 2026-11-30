// Pure JS slot extractor for Hinglish, Tanglish, Hindi, Tamil, and English medical terms
// Extracts: duration, severity, bodyLocation, fever, vomiting, medicinesTaken, existingIllnesses, chiefComplaint

const NUMBER_WORDS = {
  ek: '1', one: '1', onnu: '1', एक: '1', ஒன்று: '1',
  do: '2', two: '2', rendu: '2', दो: '2', இரண்டு: '2',
  teen: '3', three: '3', moonu: '3', moondru: '3', तीन: '3', மூன்று: '3',
  chaar: '4', char: '4', four: '4', naalu: '4', चार: '4', நான்கு: '4',
  paanch: '5', panch: '5', five: '5', anju: '5', पांच: '5', पाँच: '5', ஐந்து: '5',
  chhe: '6', che: '6', six: '6', aaru: '6', छह: '6', ஆறு: '6',
  saat: '7', seven: '7', ezhu: '7', सात: '7', ஏழு: '7',
  aath: '8', eight: '8', ettu: '8', आठ: '8', எட்டு: '8',
  nau: '9', nine: '9', onbadhu: '9', नौ: '9', ஒன்பது: '9',
  das: '10', ten: '10', paththu: '10', pathu: '10', दस: '10', பத்து: '10'
};

function normalizeNumberWords(text) {
  let out = text;
  for (const [word, digit] of Object.entries(NUMBER_WORDS)) {
    if (/^[a-z]+$/.test(word)) {
      out = out.replace(new RegExp(`\\b${word}\\b`, 'gi'), digit);
    } else {
      out = out.split(word).join(digit);
    }
  }
  return out;
}

function hasNegationNear(lower, termRegex) {
  const match = lower.match(termRegex);
  if (!match) return false;
  const idx = match.index || 0;
  let before = lower.slice(Math.max(0, idx - 25), idx);
  let after = lower.slice(idx + match[0].length, Math.min(lower.length, idx + match[0].length + 30));

  // Stop at clause boundaries so negation for another symptom ("aur ulti nahi hai") doesn't bleed over
  const clauseSplit = /[,.;!?]|\b(?:aur|and|but|par|lekin|matrum|aana)\b|और|लेकिन|पर|மற்றும்|ஆனால்/;
  const beforeParts = before.split(clauseSplit);
  before = beforeParts[beforeParts.length - 1];
  after = after.split(clauseSplit)[0];

  const windowText = `${before} ${after}`;
  return /\b(no|not|none|never|nahi|nahin|na|illai|illa|ille|onnum illai)\b|नहीं|नही|ना|कोई नहीं|இல்லை|இல்ல/.test(windowText);
}

function extractDuration(rawText, lower) {
  const norm = normalizeNumberWords(lower);

  // Numeric + unit (days/hours/weeks/months in English/Hinglish/Tanglish/Hindi/Tamil)
  const unitMatch = norm.match(/(\d+)\s*(days?|din|dino|dinon|hours?|ghante|ghanto|weeks?|hafte|hafto|months?|mahine|mahino|naal|naatkal|mani|vaaram|maadham|दिन|दिनों|घंटे|घंटों|हफ्ते|महीने|நாள்|நாட்கள்|மணி|வாரம்|மாதம்)/i);
  if (unitMatch) {
    const num = unitMatch[1];
    const unitRaw = unitMatch[2].toLowerCase();
    let unit = 'days';
    if (/hour|ghant|mani|घंट|மணி/.test(unitRaw)) unit = 'hours';
    else if (/week|haft|vaar|हफ्त|வாரம்/.test(unitRaw)) unit = 'weeks';
    else if (/month|mahin|maadh|महीन|மாதம்/.test(unitRaw)) unit = 'months';
    return `${num} ${unit}`;
  }

  if (/\b(kal se|yesterday|netru|nethu)\b|कल से|நேற்று/.test(lower)) return 'Since yesterday (1 day)';
  if (/\b(aaj se|today|subah se|morning|inniku|kaalai)\b|आज से|सुबह से|இன்று|காலை/.test(lower)) return 'Since today';
  if (/\b(raat se|last night|raatri)\b|रात से|இரவு/.test(lower)) return 'Since last night';

  return null;
}

function extractSeverity(lower) {
  const norm = normalizeNumberWords(lower);

  // Explicit 1-10 numeric rating (e.g. "7/10", "8 number", "severity 6", "10 me se 7")
  const slashMatch = norm.match(/\b(10|[1-9])\s*(?:\/|out of|me se|mein se)\s*10\b/i);
  if (slashMatch) {
    const n = parseInt(slashMatch[1], 10);
    const label = n >= 7 ? 'Severe' : n >= 4 ? 'Moderate' : 'Mild';
    return `${n}/10 (${label})`;
  }

  const numberWordMatch = norm.match(/\b(10|[1-9])\s*(?:number\b|no\.?|नंबर|வரை|எண்)(?=$|\s|[.,!?])/i);
  if (numberWordMatch) {
    const n = parseInt(numberWordMatch[1], 10);
    const label = n >= 7 ? 'Severe' : n >= 4 ? 'Moderate' : 'Mild';
    return `${n}/10 (${label})`;
  }

  // Qualitative words
  if (/\b(bahut|bahut zyada|bahut jyada|tez|bhayankar|zyada|jyada|severe|a lot|extreme|adhigam|romba|kadumai|migavum)\b|बहुत|ज्यादा|तेज|अधिक|மிக அதிகமாக|அதிகம்|கடுமையான/.test(lower)) {
    return 'Severe (A lot)';
  }
  if (/\b(medium|moderate|theek thak|thik thak|beech ka|normal|nadutharam|sariyana)\b|मध्यम|ठीक ठाक|நடுத்தரமாக/.test(lower)) {
    return 'Moderate (Medium)';
  }
  if (/\b(thoda|thode|halka|halki|kam|mild|little|slight|konjam|kammi)\b|थोड़ा|हल्का|कम|குறைவாக|கொஞ்சம்/.test(lower)) {
    return 'Mild (Little)';
  }

  return null;
}

function extractBodyLocation(lower) {
  const locations = [];
  const rules = [
    { label: 'Head', pattern: /\b(head|sir|sar|matha|thalai|manda)\b|सिर|सर|माथा|தலை/ },
    { label: 'Throat', pattern: /\b(throat|gala|gale|thondai)\b|गला|गले|தொண்டை/ },
    { label: 'Chest', pattern: /\b(chest|seena|seene|chhati|chaati|nenju|nenjil)\b|सीने|छाती|நெஞ்சு|நெஞ்சில்/ },
    { label: 'Stomach / Abdomen', pattern: /\b(stomach|abdomen|belly|pet|pait|vayiru|vayitril)\b|पेट|वயிறு|வயிறு|வயிற்றில்/ },
    { label: 'Back', pattern: /\b(back|kamar|peeth|mudhugu)\b|कमर|पीठ|முதுகு/ },
    { label: 'Whole body', pattern: /\b(whole body|full body|body ache|badan|poora badan|udambu)\b|पूरे बदन|बदन|उडंबु|உடம்பு|உடல் முழுவதும்/ },
    { label: 'Legs / Joints', pattern: /\b(leg|legs|knee|joint|joints|pair|ghutne|kaal|muttu)\b|पैर|घुटने|जोड़ों|கால்|மூட்டு/ },
    { label: 'Arms / Hands', pattern: /\b(hand|arm|haath|hath|kai)\b|हाथ|கை/ }
  ];

  for (const r of rules) {
    if (r.pattern.test(lower)) {
      locations.push(r.label);
    }
  }
  return locations.length > 0 ? locations.join(', ') : null;
}

function extractFever(lower) {
  const feverRegex = /\b(fever|bukhar|bukhaar|temp|temperature|chills|kampkampi|kaichal|kaaichal|kaychal|nadukkam)\b|बुखार|बदन गरम|कंपकंपी|कँपकँपी|காய்ச்சல்|நடுக்கம்/;
  if (!feverRegex.test(lower)) return null;
  if (hasNegationNear(lower, feverRegex)) return 'None reported (Denied)';
  const hasChills = /\b(chills|kampkampi|thandi|nadukkam)\b|कंपकंपी|ठंड|நடுக்கம்/.test(lower);
  const isHigh = /\b(high|tez|bahut|adhigam)\b|तेज|बहुत|அதிக/.test(lower);
  if (isHigh && hasChills) return 'High fever with chills';
  if (hasChills) return 'Fever with chills';
  if (isHigh) return 'High fever';
  return 'Reported';
}

function extractVomiting(lower) {
  const vomitRegex = /\b(vomit|vomiting|nausea|ulti|ultee|ji michlana|ubkai|vanthi|vaanthi|kumattal)\b|उल्टी|उलटी|जी मिचला|வாந்தி|குமட்டல்/;
  if (!vomitRegex.test(lower)) return null;
  if (hasNegationNear(lower, vomitRegex)) return 'None reported (Denied)';
  return 'Reported';
}

function extractMedicines(rawText, lower) {
  const medRegex = /\b(medicine|medicines|tablet|tablets|pill|pills|capsule|syrup|paracetamol|dolo|crocin|aspirin|antibiotic|dawa|dawai|dawaiya|goli|marundhu|mathirai|maathirai)\b|दवा|दवाई|दवाइयाँ|गोली|पैरासिटामोल|மருந்து|மாத்திரை/;
  if (!medRegex.test(lower)) return null;
  if (hasNegationNear(lower, medRegex)) return 'None taken';

  // Preserve recognized English medical/medicine terms if present
  const foundTerms = [];
  const englishMeds = ['paracetamol', 'dolo', 'crocin', 'aspirin', 'antibiotic', 'syrup', 'tablet', 'capsule'];
  for (const term of englishMeds) {
    if (lower.includes(term)) {
      foundTerms.push(term.charAt(0).toUpperCase() + term.slice(1));
    }
  }
  if (/पैरासिटामोल/.test(rawText) && !foundTerms.includes('Paracetamol')) foundTerms.push('Paracetamol');
  if (/गोली|goli|மாத்திரை|mathirai|maathirai/.test(lower) && !foundTerms.includes('Tablet')) foundTerms.push('Tablet');

  return foundTerms.length > 0
    ? `${foundTerms.join(', ')} ("${rawText.trim().slice(0, 120)}")`
    : rawText.trim().slice(0, 120);
}

function extractHistory(rawText, lower) {
  const histRegex = /\b(bp|blood pressure|hypertension|sugar|diabetes|asthma|thyroid|heart|kidney|tb|sakkarai|bimari|beemari)\b|शुगर|मधुमेह|बीपी|दमा|अस्थमा|बीमारी|சர்க்கரை|ஆஸ்துமா/;
  if (!histRegex.test(lower)) return null;
  if (hasNegationNear(lower, histRegex)) return 'None reported (Denied)';

  const conditions = [];
  if (/\bbp\b|blood pressure|hypertension|बीपी/.test(lower)) conditions.push('BP / Hypertension');
  if (/sugar|diabetes|sakkarai|शुगर|मधुमेह|சர்க்கரை/.test(lower)) conditions.push('Diabetes / Sugar');
  if (/asthma|dama|दमा|अस्थमा|ஆஸ்துமா/.test(lower)) conditions.push('Asthma');
  if (/thyroid/.test(lower)) conditions.push('Thyroid');
  if (/heart/.test(lower)) conditions.push('Heart condition');
  if (/\btb\b|tuberculosis/.test(lower)) conditions.push('TB');

  return conditions.length > 0 ? conditions.join(', ') : rawText.trim().slice(0, 120);
}

/**
 * Extracts clinical intake slots from free-form speech in Hindi, Tamil, Hinglish, Tanglish, or English.
 * Preserves English medical terms ("fever", "BP", "tablet", etc.).
 */
function extractSlots(text, lang = 'hi') {
  if (!text || typeof text !== 'string') {
    return {};
  }
  const safeText = text.trim().slice(0, 5000);
  if (!safeText) return {};

  const lower = safeText.toLowerCase();
  const slots = {};

  const duration = extractDuration(safeText, lower);
  if (duration) slots.duration = duration;

  const severity = extractSeverity(lower);
  if (severity) slots.severity = severity;

  const bodyLocation = extractBodyLocation(lower);
  if (bodyLocation) slots.bodyLocation = bodyLocation;

  const fever = extractFever(lower);
  if (fever) slots.fever = fever;

  const vomiting = extractVomiting(lower);
  if (vomiting) slots.vomiting = vomiting;

  const medicinesTaken = extractMedicines(safeText, lower);
  if (medicinesTaken) slots.medicinesTaken = medicinesTaken;

  const existingIllnesses = extractHistory(safeText, lower);
  if (existingIllnesses) slots.existingIllnesses = existingIllnesses;

  return slots;
}

/**
 * Converts extracted slot values into language-neutral canonical codes
 * (e.g. severity: low|medium|high, location: head|chest|..., fever/vomiting: yes|no).
 */
function toCanonicalSlots(slots = {}) {
  if (!slots || typeof slots !== 'object') return {};
  const canonical = {};

  if (slots.duration) {
    canonical.duration = slots.duration;
  }

  if (slots.severity) {
    const s = String(slots.severity);
    if (/Severe|A lot/i.test(s)) canonical.severity = 'high';
    else if (/Moderate|Medium/i.test(s)) canonical.severity = 'medium';
    else if (/Mild|Little/i.test(s)) canonical.severity = 'low';
    else canonical.severity = s;
  }

  if (slots.bodyLocation) {
    const locMap = {
      Head: 'head',
      Throat: 'throat',
      Chest: 'chest',
      'Stomach / Abdomen': 'stomach',
      Back: 'back',
      'Whole body': 'whole_body',
      'Legs / Joints': 'limbs',
      'Arms / Hands': 'arms'
    };
    const parts = String(slots.bodyLocation).split(',').map(p => p.trim()).filter(Boolean);
    canonical.location = parts.map(p => locMap[p] || p).join(', ');
  }

  if (slots.fever) {
    const f = String(slots.fever).trim();
    if (/Denied/i.test(f)) canonical.fever = 'no';
    else if (/^(None reported|Not specified)$/i.test(f)) canonical.fever = 'unknown';
    else if (/High fever with chills/i.test(f)) canonical.fever = 'high_chills';
    else if (/Fever with chills/i.test(f)) canonical.fever = 'chills';
    else if (/High fever/i.test(f)) canonical.fever = 'high';
    else if (/^Reported$/i.test(f)) canonical.fever = 'yes';
    else canonical.fever = f;
  }

  if (slots.vomiting) {
    const v = String(slots.vomiting).trim();
    if (/Denied/i.test(v)) canonical.vomiting = 'no';
    else if (/^(None reported|Not specified)$/i.test(v)) canonical.vomiting = 'unknown';
    else if (/^Reported$/i.test(v)) canonical.vomiting = 'yes';
    else canonical.vomiting = v;
  }

  if (slots.medicinesTaken) {
    const m = String(slots.medicinesTaken).trim();
    if (/None taken/i.test(m)) canonical.medicinesTaken = 'none';
    else if (/^(None reported|Not specified)$/i.test(m)) canonical.medicinesTaken = 'unknown';
    else canonical.medicinesTaken = m;
  }

  if (slots.existingIllnesses) {
    const e = String(slots.existingIllnesses).trim();
    if (/Denied/i.test(e)) canonical.existingIllnesses = 'none';
    else if (/^(None reported|Not specified)$/i.test(e)) canonical.existingIllnesses = 'unknown';
    else canonical.existingIllnesses = e;
  }

  return canonical;
}

function extractCanonicalSlots(text, lang = 'hi') {
  return toCanonicalSlots(extractSlots(text, lang));
}

module.exports = {
  extractSlots,
  toCanonicalSlots,
  extractCanonicalSlots
};
