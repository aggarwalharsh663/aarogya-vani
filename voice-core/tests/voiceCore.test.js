const assert = require('assert');
const {
  languages,
  getLanguageConfig,
  registerLanguage,
  detectRedFlags,
  extractSlots,
  extractCanonicalSlots,
  parseYesNo,
  nextQuestion,
  buildSummary,
  buildReadback,
  renderQuestion,
  renderSlotValue,
  renderSummary
} = require('../src');

let total = 0;
let passed = 0;

function test(name, fn) {
  total++;
  try {
    fn();
    passed++;
    console.log(`  ✓ PASS [${total}]: ${name}`);
  } catch (err) {
    console.error(`  ✗ FAIL [${total}]: ${name}`);
    console.error(`    -> ${err.message}`);
    process.exitCode = 1;
  }
}

console.log('\n===============================================================');
console.log('   AAROGYA VANI VOICE-CORE UNIT & SECURITY TEST SUITE (30+ CASES)');
console.log('===============================================================\n');

// --- 1. Config-Based Language Architecture ---
test('VC-01: Hindi and Tamil language configs are loaded with zero dependencies', () => {
  assert.ok(languages.hi && languages.ta);
  assert.strictEqual(getLanguageConfig('hi').code, 'hi');
  assert.strictEqual(getLanguageConfig('ta').code, 'ta');
  assert.strictEqual(getLanguageConfig('ta-IN').code, 'ta');
});

test('VC-02: Unknown language falls back safely to Hindi without throwing', () => {
  const cfg = getLanguageConfig('xx-unknown');
  assert.strictEqual(cfg.code, 'hi');
});

test('VC-03: Adding a new language only requires a config object via registerLanguage()', () => {
  registerLanguage({
    code: 'mr',
    name: 'मराठी (Marathi)',
    speechLocale: 'mr-IN',
    greeting: 'नमस्कार. तुम्हाला काय त्रास होत आहे?',
    urgentAlert: 'कृपया लगेच नर्सला सांगा.',
    confirmPrompt: 'ही माहिती बरोबर आहे का?',
    confirmYes: 'होय',
    confirmNo: 'नाही',
    yesWords: ['होय', 'hoy'],
    noWords: ['नाही', 'nahi'],
    questions: [{ id: 'chiefComplaint', text: 'मुख्य तक्रार काय?', shortText: 'तक्रार' }]
  });
  const mr = getLanguageConfig('mr');
  assert.strictEqual(mr.code, 'mr');
  assert.strictEqual(parseYesNo('होय', 'mr'), 'yes');
});

// --- 2. Slot Extraction (Hinglish, Tanglish, Accents, English Medical Terms) ---
test('VC-04: extractSlots extracts Hinglish duration ("do din se")', () => {
  const slots = extractSlots('Mujhe do din se bukhar hai', 'hi');
  assert.strictEqual(slots.duration, '2 days');
});

test('VC-05: extractSlots extracts Devanagari duration ("3 दिन से") and fever', () => {
  const slots = extractSlots('मुझे 3 दिन से तेज बुखार और कंपकंपी है', 'hi');
  assert.strictEqual(slots.duration, '3 days');
  assert.strictEqual(slots.fever, 'High fever with chills');
});

test('VC-06: extractSlots extracts Tanglish duration ("rendu naal") and fever ("kaichal")', () => {
  const slots = extractSlots('Enakku rendu naal kaichal irukku', 'ta');
  assert.strictEqual(slots.duration, '2 days');
  assert.strictEqual(slots.fever, 'Reported');
});

test('VC-07: extractSlots extracts Tamil script duration ("மூன்று நாட்கள்")', () => {
  const slots = extractSlots('மூன்று நாட்கள் தலை வலி மற்றும் காய்ச்சல்', 'ta');
  assert.strictEqual(slots.duration, '3 days');
  assert.ok(slots.bodyLocation.includes('Head'));
  assert.strictEqual(slots.fever, 'Reported');
});

test('VC-08: extractSlots extracts numeric severity ("8/10" and "7 number")', () => {
  assert.strictEqual(extractSlots('Dard 8/10 hai', 'hi').severity, '8/10 (Severe)');
  assert.strictEqual(extractSlots('करीब 7 नंबर तकलीफ है', 'hi').severity, '7/10 (Severe)');
  assert.strictEqual(extractSlots('2/10 pain', 'hi').severity, '2/10 (Mild)');
});

test('VC-09: extractSlots extracts qualitative severity words ("thoda", "bahut", "konjam", "adhigam")', () => {
  assert.strictEqual(extractSlots('Thoda halka dard hai', 'hi').severity, 'Mild (Little)');
  assert.strictEqual(extractSlots('Bahut zyada dard ho raha hai', 'hi').severity, 'Severe (A lot)');
  assert.strictEqual(extractSlots('Konjam vali irukku', 'ta').severity, 'Mild (Little)');
  assert.strictEqual(extractSlots('Adhigam vali romba irukku', 'ta').severity, 'Severe (A lot)');
  assert.strictEqual(extractSlots('Medium dard hai', 'hi').severity, 'Moderate (Medium)');
});

test('VC-10: extractSlots extracts body locations across Hindi, Tamil, and English', () => {
  assert.ok(extractSlots('Mere pet aur sir me dard hai', 'hi').bodyLocation.includes('Head'));
  assert.ok(extractSlots('Mere pet aur sir me dard hai', 'hi').bodyLocation.includes('Stomach'));
  assert.ok(extractSlots('Thondai matrum udambu vali', 'ta').bodyLocation.includes('Throat'));
});

test('VC-11: extractSlots handles fever & vomiting negations accurately', () => {
  const slots = extractSlots('Bukhar nahi hai aur ulti bhi nahi hui', 'hi');
  assert.strictEqual(slots.fever, 'None reported (Denied)');
  assert.strictEqual(slots.vomiting, 'None reported (Denied)');
});

test('VC-12: extractSlots handles Tamil negation ("kaichal illai, vanthi illa")', () => {
  const slots = extractSlots('Kaichal illai, vanthi illa', 'ta');
  assert.strictEqual(slots.fever, 'None reported (Denied)');
  assert.strictEqual(slots.vomiting, 'None reported (Denied)');
});

test('VC-13: extractSlots preserves English medical terms ("BP", "tablet", "Paracetamol", "sugar")', () => {
  const slots = extractSlots('BP ki tablet aur Paracetamol goli li hai, sugar bhi hai', 'hi');
  assert.ok(slots.medicinesTaken.includes('Paracetamol'));
  assert.ok(slots.medicinesTaken.includes('Tablet'));
  assert.ok(slots.existingIllnesses.includes('BP / Hypertension'));
  assert.ok(slots.existingIllnesses.includes('Diabetes / Sugar'));
});

// --- 3. Red-Flag Detection (English, Hindi/Hinglish, Tamil/Tanglish) ---
test('VC-14: detectRedFlags triggers CHEST_PAIN_SWEATING in Hinglish', () => {
  const res = detectRedFlags('Seene me bahut dard aur pasina aa raha hai', 'hi');
  assert.strictEqual(res.hasRedFlag, true);
  assert.strictEqual(res.flags[0].id, 'CHEST_PAIN_SWEATING');
});

test('VC-15: detectRedFlags triggers CHEST_PAIN_SWEATING in Tamil / Tanglish', () => {
  const res = detectRedFlags('நெஞ்சு வலி மற்றும் வியர்வை (nenju vali and viyarvai)', 'ta');
  assert.strictEqual(res.hasRedFlag, true);
  assert.strictEqual(res.flags[0].id, 'CHEST_PAIN_SWEATING');
});

test('VC-16: detectRedFlags triggers BREATHING_DIFFICULTY in Hinglish & Tanglish', () => {
  const hiRes = detectRedFlags('Saans lene me bahut takleef ho rahi hai', 'hi');
  const taRes = detectRedFlags('Moochu thinaral romba irukku', 'ta');
  assert.strictEqual(hiRes.hasRedFlag, true);
  assert.strictEqual(hiRes.flags[0].id, 'BREATHING_DIFFICULTY');
  assert.strictEqual(taRes.hasRedFlag, true);
  assert.strictEqual(taRes.flags[0].id, 'BREATHING_DIFFICULTY');
});

test('VC-17: detectRedFlags triggers FAINTING_UNCONSCIOUS across scripts', () => {
  assert.strictEqual(detectRedFlags('Chakkar aakar behosh ho gaya', 'hi').flags[0].id, 'FAINTING_UNCONSCIOUS');
  assert.strictEqual(detectRedFlags('மயக்கம் வந்து கீழே விழுந்தார்', 'ta').flags[0].id, 'FAINTING_UNCONSCIOUS');
});

test('VC-18: detectRedFlags triggers HEAVY_BLEEDING across scripts', () => {
  assert.strictEqual(detectRedFlags('Khoon ki ulti aur jyada khoon beh raha hai', 'hi').flags[0].id, 'HEAVY_BLEEDING');
  assert.strictEqual(detectRedFlags('Adhiga ratham kottudhu', 'ta').flags[0].id, 'HEAVY_BLEEDING');
});

test('VC-19: detectRedFlags does NOT false-positive on normal fever, cough, or mild headache', () => {
  const res = detectRedFlags('Do din se halka bukhar aur sardi khansi hai', 'hi');
  assert.strictEqual(res.hasRedFlag, false);
  assert.strictEqual(res.flags.length, 0);
});

// --- 4. Question Flow (One at a time, Max 8, Skip Answered Slots, Low Confidence) ---
test('VC-20: nextQuestion asks one question at a time and skips already-answered slots', () => {
  // Patient answers chief complaint AND mentions 2 days duration + fever + no vomiting in one sentence
  const turn1 = nextQuestion({
    language: 'hi',
    currentQuestionIndex: 0,
    extractedState: {},
    transcript: 'Mujhe do din se bukhar hai aur ulti nahi hai',
    confidence: 0.94,
    askedCount: 0
  });
  assert.strictEqual(turn1.urgent, false);
  assert.strictEqual(turn1.completed, false);
  // Index 1 is 'duration' (already answered -> skipped!), Index 2 is 'severity'
  assert.strictEqual(turn1.nextQuestion.id, 'severity');
  assert.strictEqual(turn1.extractedState.duration, '2 days');
  assert.strictEqual(turn1.extractedState.fever, 'Reported');
  assert.strictEqual(turn1.extractedState.vomiting, 'None reported (Denied)');
});

test('VC-21: nextQuestion enforces maximum of 8 questions', () => {
  const turn = nextQuestion({
    language: 'hi',
    currentQuestionIndex: 7,
    extractedState: { chiefComplaint: 'Fever' },
    transcript: 'Sugar ki bimari hai',
    confidence: 0.9,
    askedCount: 7
  });
  assert.strictEqual(turn.completed, true);
  assert.strictEqual(turn.nextQuestion, null);
});

test('VC-22: nextQuestion handles low confidence (<0.55) without advancing question', () => {
  const turn = nextQuestion({
    language: 'ta',
    currentQuestionIndex: 2,
    extractedState: { chiefComplaint: 'Kaichal' },
    transcript: 'mmm...',
    confidence: 0.35,
    askedCount: 2
  });
  assert.strictEqual(turn.lowConfidence, true);
  assert.strictEqual(turn.nextQuestionIndex, 2);
  assert.ok(turn.promptText.includes('மைக்கிற்கு'));
});

test('VC-23: nextQuestion immediately returns urgent=true on red flag', () => {
  const turn = nextQuestion({
    language: 'hi',
    currentQuestionIndex: 1,
    extractedState: { chiefComplaint: 'Pain' },
    transcript: 'सीने में दर्द और पसीना आ रहा है',
    confidence: 0.95
  });
  assert.strictEqual(turn.urgent, true);
  assert.strictEqual(turn.completed, true);
  assert.strictEqual(turn.redFlag.id, 'CHEST_PAIN_SWEATING');
});

// --- 5. Yes/No Parser (yes, no, unclear) ---
test('VC-24: parseYesNo recognizes Hindi, Tamil, and English YES words', () => {
  assert.strictEqual(parseYesNo('हाँ सही है', 'hi'), 'yes');
  assert.strictEqual(parseYesNo('haan ji', 'hi'), 'yes');
  assert.strictEqual(parseYesNo('ஆம் சரி', 'ta'), 'yes');
  assert.strictEqual(parseYesNo('aamam sari', 'ta'), 'yes');
  assert.strictEqual(parseYesNo('yes ok', 'hi'), 'yes');
});

test('VC-25: parseYesNo recognizes Hindi, Tamil, and English NO words', () => {
  assert.strictEqual(parseYesNo('नहीं गलत है', 'hi'), 'no');
  assert.strictEqual(parseYesNo('nahi', 'hi'), 'no');
  assert.strictEqual(parseYesNo('இல்லை தப்பு', 'ta'), 'no');
  assert.strictEqual(parseYesNo('illai', 'ta'), 'no');
  assert.strictEqual(parseYesNo('no', 'ta'), 'no');
});

test('VC-26: parseYesNo returns "unclear" on ambiguous, empty, or conflicting answers', () => {
  assert.strictEqual(parseYesNo('haan bhi aur nahi bhi', 'hi'), 'unclear');
  assert.strictEqual(parseYesNo('pata nahi shayad', 'hi'), 'unclear');
  assert.strictEqual(parseYesNo('theriyala', 'ta'), 'unclear');
  assert.strictEqual(parseYesNo('', 'hi'), 'unclear');
  assert.strictEqual(parseYesNo(null, 'hi'), 'unclear');
});

// --- 6. Summary Builder & Readback (No Diagnosis, Short Sentences) ---
test('VC-27: buildSummary produces structured English summary and never diagnoses', () => {
  const res = buildSummary({
    language: 'hi',
    tokenNumber: 'A-105',
    extractedState: {
      chiefComplaint: 'Fever and cough',
      duration: '2 days',
      severity: '7/10 (Severe)',
      bodyLocation: 'Throat',
      fever: 'High fever',
      vomiting: 'None reported (Denied)',
      medicinesTaken: 'Paracetamol',
      existingIllnesses: 'BP / Hypertension'
    }
  });
  assert.strictEqual(res.structuredSummary.tokenNumber, 'A-105');
  assert.strictEqual(res.structuredSummary.clinicalNotice, 'INTAKE SUMMARY ONLY - NOT A MEDICAL DIAGNOSIS OR PRESCRIPTION');
  assert.strictEqual(res.structuredSummary.isUrgent, false);
  assert.ok(!/diagnos|prescri|malaria|dengue|typhoid/i.test(res.patientReadback));
});

test('VC-28: buildReadback formats short Tamil and Hindi sentences cleanly', () => {
  const hiRb = buildReadback({ chiefComplaint: 'बुखार', duration: '2 दिन' }, 'hi');
  const taRb = buildReadback({ chiefComplaint: 'காய்ச்சல்', duration: '2 நாள்' }, 'ta');
  assert.ok(hiRb.spokenText.includes('बुखार') && hiRb.buttons.yes === 'हाँ');
  assert.ok(taRb.spokenText.includes('காய்ச்சல்') && taRb.buttons.yes === 'ஆம்');
});

// --- 7. Security & Input Resilience Checks ---
test('VC-29: Security - oversized (>5000 char) and non-string inputs are handled safely without crashing', () => {
  const giant = 'fever '.repeat(2000); // 12,000 chars
  const slots = extractSlots(giant, 'hi');
  assert.strictEqual(slots.fever, 'Reported');
  assert.deepStrictEqual(detectRedFlags(12345), { hasRedFlag: false, flags: [] });
  assert.strictEqual(parseYesNo({ malicious: true }, 'hi'), 'unclear');
});

test('VC-30: Security - prototype-like keys in text do not pollute extractedState', () => {
  const turn = nextQuestion({
    language: 'hi',
    currentQuestionIndex: 0,
    extractedState: {},
    transcript: '__proto__ constructor prototype fever',
    confidence: 0.9
  });
  assert.strictEqual(({}).polluted, undefined);
  assert.strictEqual(turn.extractedState.fever, 'Reported');
});

test('VC-31: Security - registerLanguage rejects invalid or prototype-polluting language codes', () => {
  assert.throws(() => registerLanguage({ code: '__proto__' }), /Invalid language code/);
  assert.throws(() => registerLanguage({ code: '12' }), /Invalid language code/);
  assert.strictEqual(getLanguageConfig('__proto__').code, 'hi');
  assert.strictEqual(getLanguageConfig('toString').code, 'hi');
});

test('VC-32: Negation like "no chest pain" does not false-positive red flags while multi-clause still flags unnegated', () => {
  assert.strictEqual(detectRedFlags('no chest pain', 'hi').hasRedFlag, false);
  assert.strictEqual(detectRedFlags('chhati me dard nahi hai', 'hi').hasRedFlag, false);
  assert.strictEqual(detectRedFlags('nenju vali illai', 'ta').hasRedFlag, false);
  const mixed = detectRedFlags('no chest pain, but breathing difficulty', 'hi');
  assert.strictEqual(mixed.hasRedFlag, true);
  assert.strictEqual(mixed.flags[0].id, 'BREATHING_DIFFICULTY');
});

test('VC-33: Security - ReDoS resilience with 100,000-char input completes quickly', () => {
  const huge = 'a'.repeat(100000);
  const t0 = Date.now();
  const slots = extractSlots(huge, 'hi');
  const rf = detectRedFlags(huge, 'hi');
  const yn = parseYesNo(huge, 'hi');
  const elapsedMs = Date.now() - t0;
  assert.strictEqual(rf.hasRedFlag, false);
  assert.strictEqual(yn, 'unclear');
  assert.ok(slots && typeof slots === 'object');
  assert.ok(elapsedMs < 250, `Expected < 250ms, took ${elapsedMs}ms`);
});

test('VC-34: buildReadback is strictly patient language (no English fragments, no double danda, no raw first-person copy, omits unknown place)', () => {
  const rb = buildReadback({
    chiefComplaint: 'मुझे दो दिन से बहुत तेज बुखार और सूखी खांसी आ रही है।',
    duration: '2 days',
    severity: 'Severe (A lot)',
    medicinesTaken: 'Paracetamol, Tablet ("गाँव की दुकान से एक पैरासिटामोल ली थी")',
    fever: 'High fever'
  }, 'hi');

  assert.ok(rb.spokenText.includes('2 दिन'));
  assert.ok(rb.spokenText.includes('बहुत ज्यादा'));
  assert.ok(rb.spokenText.includes('पैरासिटामोल गोली'));
  assert.ok(rb.spokenText.endsWith('क्या यह जानकारी सही है?'));
  assert.equal(/[A-Za-z]/.test(rb.spokenText), false, `Found English fragment in readback: ${rb.spokenText}`);
  assert.equal(rb.spokenText.includes('।।'), false, 'Must not contain double danda');
  assert.equal(rb.spokenText.includes('मुझे दो दिन से'), false, 'Must not copy raw first-person sentence');
  assert.equal(rb.spokenText.includes('सिर') || rb.spokenText.includes('जगह'), false, 'Unknown place must be omitted, never default to Head');
});

test('VC-35: buildSummary includes explicit isSample flag (false by default, true when sample)', () => {
  const realSummary = buildSummary({ language: 'hi', extractedState: { chiefComplaint: 'Fever' } });
  const sampleSummary = buildSummary({ language: 'hi', extractedState: { chiefComplaint: 'Fever' }, isSample: true });
  assert.strictEqual(realSummary.structuredSummary.isSample, false);
  assert.strictEqual(sampleSummary.structuredSummary.isSample, true);
});

test('VC-36: extractCanonicalSlots emits language-neutral codes (low/medium/high, chest/head, yes/no)', () => {
  const c1 = extractCanonicalSlots('do din se seene me bahut dard hai', 'hi');
  assert.strictEqual(c1.duration, '2 days');
  assert.strictEqual(c1.severity, 'high');
  assert.strictEqual(c1.location, 'chest');

  const c1b = extractCanonicalSlots('bukhar hai', 'hi');
  assert.strictEqual(c1b.fever, 'yes');

  const c2 = extractCanonicalSlots('konjam thalai vali, vanthi illai', 'ta');
  assert.strictEqual(c2.severity, 'low');
  assert.strictEqual(c2.location, 'head');
  assert.strictEqual(c2.vomiting, 'no');
});

test('VC-37: renderQuestion and renderSlotValue translate for en/hi/ta and preserve unknown values without guessing', () => {
  assert.ok(renderQuestion('duration', 'en').includes('How many days'));
  assert.ok(renderQuestion('duration', 'hi').includes('कितने दिनों'));
  assert.ok(renderQuestion('duration', 'ta').includes('எத்தனை நாட்களாக'));
  assert.strictEqual(renderQuestion('unknown_q_xyz', 'hi'), 'unknown_q_xyz');

  assert.strictEqual(renderSlotValue('severity', 'high', 'en'), 'Severe (A lot)');
  assert.strictEqual(renderSlotValue('severity', 'high', 'hi'), 'बहुत ज्यादा');
  assert.strictEqual(renderSlotValue('severity', 'high', 'ta'), 'மிக அதிகம்');

  assert.strictEqual(renderSlotValue('bodyLocation', 'chest', 'en'), 'Chest');
  assert.strictEqual(renderSlotValue('bodyLocation', 'chest', 'hi'), 'सीना');
  assert.strictEqual(renderSlotValue('bodyLocation', 'chest', 'ta'), 'நெஞ்சு');

  // Unknown/unmapped values must return the original text, never a guess
  assert.strictEqual(renderSlotValue('bodyLocation', 'Left elbow joint', 'hi'), 'Left elbow joint');
  assert.strictEqual(renderSlotValue('severity', 'custom-scale-99', 'ta'), 'custom-scale-99');
});

test('VC-38: renderSummary renders labels and values across en, hi, and ta', () => {
  const sum = {
    chiefComplaint: 'दो दिन से बुखार',
    duration: '2 days',
    severity: 'high',
    bodyLocation: 'head',
    associatedSymptoms: { fever: 'yes', vomiting: 'no' },
    medicinesTaken: 'none',
    existingIllnesses: 'none'
  };
  const en = renderSummary(sum, 'en');
  assert.strictEqual(en.fields.severity.label, 'Severity');
  assert.strictEqual(en.fields.severity.value, 'Severe (A lot)');

  const hi = renderSummary(sum, 'hi');
  assert.strictEqual(hi.fields.severity.label, 'गंभीरता');
  assert.strictEqual(hi.fields.severity.value, 'बहुत ज्यादा');
  assert.strictEqual(hi.fields.duration.value, '2 दिन');
  assert.strictEqual(hi.fields.bodyLocation.value, 'सिर');

  const ta = renderSummary(sum, 'ta');
  assert.strictEqual(ta.fields.severity.label, 'தீவிரம்');
  assert.strictEqual(ta.fields.severity.value, 'மிக அதிகம்');
  assert.strictEqual(ta.fields.duration.value, '2 நாட்கள்');
  assert.strictEqual(ta.fields.bodyLocation.value, 'தலை');
});

test('VC-39: toCanonicalSlots maps "None reported"/"Not specified" to unknown (never yes), "Reported" to yes, "Denied" to no, and preserves red-flag real symptoms', () => {
  const { toCanonicalSlots } = require('../src');

  const unanswered = toCanonicalSlots({ fever: 'None reported', vomiting: 'Not specified' });
  assert.strictEqual(unanswered.fever, 'unknown');
  assert.strictEqual(unanswered.vomiting, 'unknown');
  assert.notStrictEqual(unanswered.fever, 'yes');
  assert.notStrictEqual(unanswered.vomiting, 'yes');

  const affirmative = toCanonicalSlots({ fever: 'Reported', vomiting: 'Reported' });
  assert.strictEqual(affirmative.fever, 'yes');
  assert.strictEqual(affirmative.vomiting, 'yes');

  const denied = toCanonicalSlots({ fever: 'None reported (Denied)', vomiting: 'None reported (Denied)' });
  assert.strictEqual(denied.fever, 'no');
  assert.strictEqual(denied.vomiting, 'no');

  // Real symptom + red-flag regression
  const realSlots = extractCanonicalSlots('bukhar hai aur ulti ho rahi hai', 'hi');
  assert.strictEqual(realSlots.fever, 'yes');
  assert.strictEqual(realSlots.vomiting, 'yes');
  const rf = detectRedFlags('seene me dard aur pasina aa raha hai', 'hi');
  assert.strictEqual(rf.hasRedFlag, true);
});

test('VC-40: medicinesTaken/existingIllnesses unknown labels show "not specified" (never "none") in renderSlotValue, renderSummary, and readback', () => {
  // Unknown values -> Not specified / बताया नहीं / குறிப்பிடவில்லை
  assert.strictEqual(renderSlotValue('medicinesTaken', undefined, 'en'), 'Not specified');
  assert.strictEqual(renderSlotValue('medicinesTaken', undefined, 'hi'), 'बताया नहीं');
  assert.strictEqual(renderSlotValue('medicinesTaken', undefined, 'ta'), 'குறிப்பிடவில்லை');
  assert.strictEqual(renderSlotValue('existingIllnesses', undefined, 'en'), 'Not specified');
  assert.strictEqual(renderSlotValue('existingIllnesses', undefined, 'hi'), 'बताया नहीं');
  assert.strictEqual(renderSlotValue('existingIllnesses', undefined, 'ta'), 'குறிப்பிடவில்லை');

  // Explicit 'none' -> negative labels
  assert.strictEqual(renderSlotValue('medicinesTaken', 'none', 'en'), 'None taken');
  assert.strictEqual(renderSlotValue('medicinesTaken', 'none', 'hi'), 'कोई दवा नहीं ली');
  assert.strictEqual(renderSlotValue('medicinesTaken', 'none', 'ta'), 'மருந்து எதுவும் எடுக்கவில்லை');
  assert.strictEqual(renderSlotValue('existingIllnesses', 'none', 'hi'), 'कोई नहीं');
  assert.strictEqual(renderSlotValue('existingIllnesses', 'none', 'ta'), 'ஏதுமில்லை');

  // Full flow where medicines were never asked: doctor summary shows Not specified, readback must NOT say "कोई दवा नहीं" / "மருந்து இல்லை"
  const builtHi = buildSummary({ language: 'hi', extractedState: { chiefComplaint: 'Fever', duration: '2 days' } });
  const renderedHi = renderSummary(builtHi.structuredSummary, 'hi');
  assert.strictEqual(renderedHi.fields.medicinesTaken.value, 'बताया नहीं');
  assert.strictEqual(renderedHi.fields.existingIllnesses.value, 'बताया नहीं');
  assert.equal(builtHi.patientReadback.includes('कोई दवा नहीं'), false, `Readback must not claim no medicines when never asked: ${builtHi.patientReadback}`);

  const builtTa = buildSummary({ language: 'ta', extractedState: { chiefComplaint: 'Fever', duration: '2 days' } });
  assert.equal(builtTa.patientReadback.includes('மருந்து எதுவும் எடுக்கவில்லை'), false, `Tamil readback must not claim no medicines when never asked: ${builtTa.patientReadback}`);
  assert.equal(builtTa.patientReadback.includes('மருந்து இல்லை'), false, `Tamil readback must not contain old negative phrase: ${builtTa.patientReadback}`);
});

test('VC-41: renderSlotValue parses numeric legacy severity (n/10) into localized qualitative label + number, and returns original for out-of-range/malformed', () => {
  // Valid 1-10 values (with and without legacy label)
  assert.strictEqual(renderSlotValue('severity', '2/10', 'en'), '2/10 (Mild (Little))');
  assert.strictEqual(renderSlotValue('severity', '2/10', 'hi'), '2/10 (थोड़ा)');
  assert.strictEqual(renderSlotValue('severity', '2/10', 'ta'), '2/10 (குறைவு)');

  assert.strictEqual(renderSlotValue('severity', '5/10', 'en'), '5/10 (Moderate (Medium))');
  assert.strictEqual(renderSlotValue('severity', '5/10', 'hi'), '5/10 (मध्यम)');
  assert.strictEqual(renderSlotValue('severity', '5/10', 'ta'), '5/10 (நடுத்தரம்)');

  assert.strictEqual(renderSlotValue('severity', '8/10 (Severe)', 'en'), '8/10 (Severe (A lot))');
  assert.strictEqual(renderSlotValue('severity', '8/10 (Severe)', 'hi'), '8/10 (बहुत ज्यादा)');
  assert.strictEqual(renderSlotValue('severity', '8/10 (Severe)', 'ta'), '8/10 (மிக அதிகம்)');

  assert.strictEqual(renderSlotValue('severity', '10/10', 'en'), '10/10 (Severe (A lot))');
  assert.strictEqual(renderSlotValue('severity', '10/10', 'hi'), '10/10 (बहुत ज्यादा)');
  assert.strictEqual(renderSlotValue('severity', '10/10', 'ta'), '10/10 (மிக அதிகம்)');

  // Out-of-range or malformed -> original text
  for (const lang of ['en', 'hi', 'ta']) {
    assert.strictEqual(renderSlotValue('severity', '0/10', lang), '0/10');
    assert.strictEqual(renderSlotValue('severity', '11/10', lang), '11/10');
    assert.strictEqual(renderSlotValue('severity', 'abc', lang), 'abc');
  }
});

console.log('\n===============================================================');
console.log(` VOICE-CORE TEST RESULTS: ${passed} / ${total} PASSED`);
console.log('===============================================================\n');
if (passed !== total) {
  process.exit(1);
}
