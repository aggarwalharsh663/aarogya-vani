// AUTO-GENERATED ESM BUNDLE from @aarogya-vani/voice-core CommonJS sources
// Do not edit directly; run: node voice-core/scripts/build-esm.js

// Hindi language configuration for Aarogya Vani
// Adding a new language only requires creating a config file with this structure.
const hindi = {
  code: 'hi',
  name: 'हिन्दी (Hindi)',
  speechLocale: 'hi-IN',
  greeting: 'नमस्ते। मुझे बताइए कि आपको क्या परेशानी हो रही है?',
  listening: 'सुन रहे हैं...',
  urgentAlert: 'कृपया तुरंत नर्स को बताएं। यह आपातकालीन लक्षण हो सकता है।',
  confirmPrompt: 'क्या यह जानकारी सही है?',
  confirmYes: 'हाँ',
  confirmNo: 'नहीं',
  repromptSilence: 'क्या आप सुन पा रहे हैं? कृपया बताएं कि आपको क्या तकलीफ है।',
  lowConfidence: 'मुझे ठीक से सुनाई नहीं दिया। कृपया माइक के थोड़ा पास आकर दोबारा बोलें।',
  twoFailuresSwitch: 'आवाज पहचानने में समस्या हो रही है। अब नर्स आपकी मदद करेंगी। (Nurse: Speech recognition failed twice — please type patient response below.)',
  rephraseYesNo: 'मुझे साफ समझ नहीं आया। कृपया केवल हाँ या नहीं बोलें, या नीचे बटन दबाएं।',
  askCorrection: 'क्या गलत है? कृपया बताएं कि क्या बदलना है।',
  micDenied: 'माइक की अनुमति नहीं मिली। नर्स अब टाइप करके मदद करेंगी। (Nurse: Microphone permission denied — please type patient response below.)',
  networkError: 'इंटरनेट या आवाज सेवा से संपर्क नहीं हो पा रहा है। नर्स अब टाइप करके मदद करेंगी। (Nurse: Speech recognition network error — please type patient response below.)',
  serviceNotAllowed: 'ब्राउज़र में आवाज पहचान सेवा उपलब्ध नहीं है। नर्स अब टाइप करके मदद करेंगी। (Nurse: Speech service not allowed — please type patient response below.)',
  audioCaptureError: 'माइक से आवाज नहीं मिल रही है। नर्स अब टाइप करके मदद करेंगी। (Nurse: No microphone audio detected — please check mic or type below.)',
  noSpeechFallback: 'आवाज सुनाई नहीं दी। नर्स अब टाइप करके मदद करेंगी। (Nurse: Repeated no-speech — please type patient response below.)',
  offlineNotice: 'इंटरनेट नहीं है। लाइव आवाज पहचान नहीं चल सकती — नर्स टाइप करके मदद करेंगी। (Nurse: Offline — live SpeechRecognition unavailable, please type below.)',
  yesWords: [
    'हाँ', 'हां', 'हा', 'जी', 'जी हाँ', 'ठीक', 'ठीक है', 'सही', 'सही है', 'बिल्कुल',
    'haan', 'han', 'ha', 'ji', 'ji haan', 'theek', 'thik', 'sahi', 'yes', 'yeah', 'yep', 'ok', 'okay', 'correct'
  ],
  noWords: [
    'नहीं', 'नही', 'ना', 'मत', 'गलत', 'गलत है',
    'nahi', 'nahin', 'na', 'naa', 'galat', 'no', 'nope', 'wrong', 'incorrect'
  ],
  symptomKeywords: {
    fever: ['बुखार', 'बदन गरम', 'कंपकंपी', 'ठंड लगना', 'ताउ', 'bukhar', 'bukhaar', 'fever', 'temperature', 'temp', 'chills', 'kampkampi', 'thandi'],
    cough: ['खांसी', 'खाँसी', 'खराश', 'khansi', 'khaansi', 'cough', 'dry cough'],
    pain: ['दर्द', 'पीड़ा', 'जलन', 'चुभन', 'dard', 'peeda', 'pain', 'ache', 'jalan'],
    vomiting: ['उल्टी', 'उलटी', 'जी मिचलाना', 'मतली', 'ulti', 'ultee', 'vomit', 'vomiting', 'nausea', 'ji michlana', 'ubkai']
  },
  redFlagPhrases: {
    CHEST_PAIN_SWEATING: [
      'सीने में दर्द', 'छाती में दर्द', 'सीने में जलन', 'पसीना आ रहा', 'पसीना',
      'seene me dard', 'chhati me dard', 'chaati me dard', 'dil me dard', 'pasina', 'paseena'
    ],
    BREATHING_DIFFICULTY: [
      'सांस लेने में तकलीफ', 'सांस फूलना', 'सांस नहीं आ रही', 'दम घुट रहा',
      'saans lene me takleef', 'saans phoolna', 'saans me dikkat', 'dam ghutna'
    ],
    FAINTING_UNCONSCIOUS: [
      'बेहोश', 'बेहोशी', 'चक्कर आकर गिर', 'गश खाकर', 'होश नहीं',
      'behosh', 'behoshi', 'chakkar aakar gir', 'hosh kho gaya'
    ],
    HEAVY_BLEEDING: [
      'ज्यादा खून', 'खून बह रहा', 'खून की उल्टी', 'खून आ रहा',
      'jyada khoon', 'bahut khoon', 'khoon beh raha', 'khoon ki ulti'
    ]
  },
  questions: [
    {
      id: 'chiefComplaint',
      text: 'आपको मुख्य समस्या क्या है?',
      shortText: 'समस्या'
    },
    {
      id: 'duration',
      text: 'यह तकलीफ कितने दिनों या घंटों से है?',
      shortText: 'अवधि'
    },
    {
      id: 'severity',
      text: 'यह दर्द या परेशानी कितनी तेज है? 1 से 10 के बीच बताएं, या थोड़ा, मध्यम या बहुत ज्यादा?',
      shortText: 'गंभीरता'
    },
    {
      id: 'bodyLocation',
      text: 'तकलीफ शरीर के किस हिस्से में हो रही है?',
      shortText: 'स्थान'
    },
    {
      id: 'fever',
      text: 'क्या आपको बुखार या कंपकंपी महसूस हुई है?',
      shortText: 'बुखार'
    },
    {
      id: 'vomiting',
      text: 'क्या उल्टी या जी मिचलाने की शिकायत है?',
      shortText: 'उल्टी'
    },
    {
      id: 'medicinesTaken',
      text: 'क्या आपने इसके लिए कोई दवा या गोली ली है?',
      shortText: 'दवाइयाँ'
    },
    {
      id: 'existingIllnesses',
      text: 'क्या आपको पहले से कोई बीमारी जैसे शुगर, बीपी या सांस की तकलीफ है?',
      shortText: 'पुरानी बीमारी'
    }
  ],
  summaryFieldLabels: {
    chiefComplaint: 'मुख्य समस्या',
    duration: 'अवधि',
    severity: 'गंभीरता',
    bodyLocation: 'शरीर का स्थान',
    fever: 'बुखार',
    vomiting: 'उल्टी',
    medicinesTaken: 'ली गई दवाइयाँ',
    existingIllnesses: 'पुरानी बीमारियाँ',
    redFlags: 'आपातकालीन संकेत',
    patientSaid: 'मरीज़ ने कहा',
    structuredValue: 'दर्ज विवरण'
  },
  slotLabels: {
    severity: {
      low: 'थोड़ा',
      medium: 'मध्यम',
      high: 'बहुत ज्यादा',
      unknown: 'बताया नहीं'
    },
    bodyLocation: {
      head: 'सिर',
      throat: 'गला',
      chest: 'सीना',
      stomach: 'पेट',
      back: 'कमर',
      whole_body: 'पूरा बदन',
      limbs: 'पैर और जोड़',
      arms: 'हाथ',
      unknown: 'बताया नहीं'
    },
    fever: {
      yes: 'हाँ',
      high: 'तेज बुखार',
      chills: 'कंपकंपी के साथ बुखार',
      high_chills: 'कंपकंपी के साथ तेज बुखार',
      no: 'नहीं',
      unknown: 'बताया नहीं'
    },
    vomiting: {
      yes: 'हाँ',
      no: 'नहीं',
      unknown: 'बताया नहीं'
    },
    medicinesTaken: {
      none: 'कोई दवा नहीं ली',
      unknown: 'बताया नहीं'
    },
    existingIllnesses: {
      none: 'कोई नहीं',
      unknown: 'बताया नहीं',
      diabetes: 'शुगर (मधुमेह)',
      bp: 'बीपी (उच्च रक्तचाप)',
      asthma: 'सांस / दमा की बीमारी',
      heart: 'दिल की बीमारी'
    }
  },
  formatReadback: (s) => {
    const parts = [];
    if (s.complaint) parts.push(`लक्षण ${s.complaint}`);
    if (s.duration) parts.push(`अवधि ${s.duration}`);
    if (s.severity) parts.push(`तकलीफ ${s.severity}`);
    if (s.bodyLocation) parts.push(`जगह ${s.bodyLocation}`);
    if (s.medicinesTaken) parts.push(`दवा ${s.medicinesTaken}`);
    const body = parts.length > 0 ? parts.join(', ') : 'जानकारी दर्ज हो गई है';
    return `आपने बताया: ${body}। क्या यह जानकारी सही है?`.replace(/।+/g, '।');
  }
};


// Tamil language configuration for Aarogya Vani
// Adding a new language only requires creating a config file with this structure.
const tamil = {
  code: 'ta',
  name: 'தமிழ் (Tamil)',
  speechLocale: 'ta-IN',
  greeting: 'வணக்கம். உங்களுக்கு என்ன பிரச்சனை அல்லது உடல் உபாதை என்று கூறுங்கள்.',
  listening: 'கேட்கிறது...',
  urgentAlert: 'தயவுசெய்து உடனடியாக செவிலியரிடம் (Nurse) தெரிவியுங்கள்.',
  confirmPrompt: 'இந்த விவரங்கள் சரியானவையா?',
  confirmYes: 'ஆம்',
  confirmNo: 'இல்லை',
  repromptSilence: 'உங்களால் கேட்க முடிகிறதா? உங்களுக்கு என்ன சிரமம் என்று கூறுங்கள்.',
  lowConfidence: 'சரியாகக் கேட்கவில்லை. மைக்கிற்கு அருகில் வந்து மீண்டும் கூறவும்.',
  twoFailuresSwitch: 'குரல் பதிவில் சிரமம் உள்ளது. செவிலியர் உங்களுக்கு உதவுவார். (Nurse: Speech recognition failed twice — please type patient response below.)',
  rephraseYesNo: 'தெளிவாகப் புரியவில்லை. தயவுசெய்து ஆம் அல்லது இல்லை என்று சொல்லவும், அல்லது கீழே உள்ள பொத்தானை அழுத்தவும்.',
  askCorrection: 'என்ன தவறாக உள்ளது? எதை மாற்ற வேண்டும் என்று கூறுங்கள்.',
  micDenied: 'மைக் அனுமதி கிடைக்கவில்லை. செவிலியர் தட்டச்சு செய்து உதவுவார். (Nurse: Microphone permission denied — please type patient response below.)',
  networkError: 'இணையம் அல்லது குரல் சேவை இணைப்பு கிடைக்கவில்லை. செவிலியர் தட்டச்சு செய்து உதவுவார். (Nurse: Speech recognition network error — please type patient response below.)',
  serviceNotAllowed: 'உலாவியில் குரல் சேவை அனுமதிக்கப்படவில்லை. செவிலியர் தட்டச்சு செய்து உதவுவார். (Nurse: Speech service not allowed — please type patient response below.)',
  audioCaptureError: 'மைக்ரோஃபோன் சத்தம் கேட்கவில்லை. செவிலியர் தட்டச்சு செய்து உதவுவார். (Nurse: No microphone audio detected — please check mic or type below.)',
  noSpeechFallback: 'குரல் எதுவும் கேட்கவில்லை. செவிலியர் தட்டச்சு செய்து உதவுவார். (Nurse: Repeated no-speech — please type patient response below.)',
  offlineNotice: 'இணையம் இல்லை. நேரடி குரல் பதிவு இயங்காது — செவிலியர் தட்டச்சு செய்து உதவுவார். (Nurse: Offline — live SpeechRecognition unavailable, please type below.)',
  yesWords: [
    'ஆம்', 'ஆமாம்', 'ஆமா', 'சரி', 'சரிதான்', 'உண்மை',
    'aam', 'aama', 'aamam', 'ama', 'sari', 'seri', 'yes', 'yeah', 'yep', 'ok', 'okay', 'correct'
  ],
  noWords: [
    'இல்லை', 'இல்ல', 'தப்பு', 'தவறு', 'வேண்டாம்',
    'illai', 'illa', 'ille', 'thappu', 'thavaru', 'no', 'nope', 'wrong', 'incorrect'
  ],
  symptomKeywords: {
    fever: ['காய்ச்சல்', 'நடுக்கம்', 'உடல் சூடு', 'kaichal', 'kaaichal', 'kaychal', 'fever', 'temperature', 'nadukkam'],
    cough: ['இருமல்', 'தொண்டை வலி', 'irumal', 'cough'],
    pain: ['வலி', 'எரிச்சல்', 'நோவு', 'vali', 'pain', 'ache'],
    vomiting: ['வாந்தி', 'குமட்டல்', 'vanthi', 'vaanthi', 'kumattal', 'vomit', 'vomiting', 'nausea']
  },
  redFlagPhrases: {
    CHEST_PAIN_SWEATING: [
      'நெஞ்சு வலி', 'நெஞ்சில் வலி', 'வியர்வை', 'நெஞ்சு பாரம்',
      'nenju vali', 'nenjil vali', 'viyarvai', 'viyartu', 'nenjil baram'
    ],
    BREATHING_DIFFICULTY: [
      'மூச்சு திணறல்', 'மூச்சு விட முடியவில்லை', 'சுவாசம்',
      'moochu thinaral', 'moochu vanga mudiyala', 'swasam vida mudiyavillai'
    ],
    FAINTING_UNCONSCIOUS: [
      'மயக்கம்', 'மயங்கி விழுந்தார்', 'நினைவில்லை',
      'mayakkam', 'mayangi vizhundhar', 'ninaivillai'
    ],
    HEAVY_BLEEDING: [
      'அதிக ரத்தம்', 'ரத்த வாந்தி', 'ரத்தம் கொட்டுகிறது',
      'adhiga ratham', 'ratha vanthi', 'ratham kottudhu'
    ]
  },
  questions: [
    {
      id: 'chiefComplaint',
      text: 'உங்களுக்கு என்ன முக்கியமான பிரச்சனை?',
      shortText: 'பிரச்சனை'
    },
    {
      id: 'duration',
      text: 'இந்த சிரமம் எத்தனை நாட்களாக அல்லது மணிநேரமாக உள்ளது?',
      shortText: 'கால அளவு'
    },
    {
      id: 'severity',
      text: 'வலி அல்லது சிரமம் எந்த அளவில் உள்ளது? 1 முதல் 10 வரை சொல்லுங்கள், அல்லது குறைவாக, நடுத்தரமாக அல்லது மிக அதிகமாக?',
      shortText: 'தீவிரம்'
    },
    {
      id: 'bodyLocation',
      text: 'உடலின் எந்த பகுதியில் பிரச்சனை உள்ளது?',
      shortText: 'இடம்'
    },
    {
      id: 'fever',
      text: 'காய்ச்சல் அல்லது நடுக்கம் ஏதேனும் உள்ளதா?',
      shortText: 'காய்ச்சல்'
    },
    {
      id: 'vomiting',
      text: 'வாந்தி அல்லது குமட்டல் உள்ளதா?',
      shortText: 'வாந்தி'
    },
    {
      id: 'medicinesTaken',
      text: 'இதற்காக ஏதேனும் மாத்திரை அல்லது மருந்து உட்கொண்டீர்களா?',
      shortText: 'மருந்துகள்'
    },
    {
      id: 'existingIllnesses',
      text: 'உங்களுக்கு சர்க்கரை நோய், BP அல்லது ஆஸ்துமா போன்ற வேறு ஏதேனும் பழைய பிரச்சனைகள் உள்ளதா?',
      shortText: 'பழைய நோய்கள்'
    }
  ],
  summaryFieldLabels: {
    chiefComplaint: 'முக்கிய பிரச்சனை',
    duration: 'கால அளவு',
    severity: 'தீவிரம்',
    bodyLocation: 'உடல் பகுதி',
    fever: 'காய்ச்சல்',
    vomiting: 'வாந்தி',
    medicinesTaken: 'எடுத்த மருந்துகள்',
    existingIllnesses: 'பழைய நோய்கள்',
    redFlags: 'அவசர அறிகுறிகள்',
    patientSaid: 'நோயாளி கூறியது',
    structuredValue: 'பதிவு செய்த விவரம்'
  },
  slotLabels: {
    severity: {
      low: 'குறைவு',
      medium: 'நடுத்தரம்',
      high: 'மிக அதிகம்',
      unknown: 'குறிப்பிடவில்லை'
    },
    bodyLocation: {
      head: 'தலை',
      throat: 'தொண்டை',
      chest: 'நெஞ்சு',
      stomach: 'வயிறு',
      back: 'முதுகு',
      whole_body: 'முழு உடல்',
      limbs: 'கால் மற்றும் மூட்டு',
      arms: 'கை',
      unknown: 'குறிப்பிடவில்லை'
    },
    fever: {
      yes: 'ஆம்',
      high: 'அதிக காய்ச்சல்',
      chills: 'நடுக்கத்துடன் காய்ச்சல்',
      high_chills: 'நடுக்கத்துடன் அதிக காய்ச்சல்',
      no: 'இல்லை',
      unknown: 'குறிப்பிடவில்லை'
    },
    vomiting: {
      yes: 'ஆம்',
      no: 'இல்லை',
      unknown: 'குறிப்பிடவில்லை'
    },
    medicinesTaken: {
      none: 'மருந்து எதுவும் எடுக்கவில்லை',
      unknown: 'குறிப்பிடவில்லை'
    },
    existingIllnesses: {
      none: 'ஏதுமில்லை',
      unknown: 'குறிப்பிடவில்லை',
      diabetes: 'சர்க்கரை நோய்',
      bp: 'இரத்த அழுத்தம் (BP)',
      asthma: 'ஆஸ்துமா / மூச்சுத் திணறல்',
      heart: 'இதய நோய்'
    }
  },
  formatReadback: (s) => {
    const parts = [];
    if (s.complaint) parts.push(`பிரச்சனை ${s.complaint}`);
    if (s.duration) parts.push(`காலம் ${s.duration}`);
    if (s.severity) parts.push(`அளவு ${s.severity}`);
    if (s.bodyLocation) parts.push(`இடம் ${s.bodyLocation}`);
    if (s.medicinesTaken) parts.push(`மருந்து ${s.medicinesTaken}`);
    const body = parts.length > 0 ? parts.join(', ') : 'விவரங்கள் பதிவு செய்யப்பட்டுள்ளன';
    return `நீங்கள் கூறியது: ${body}. இந்த விவரங்கள் சரியானவையா?`.replace(/\.+/g, '.');
  }
};


// English language configuration for Aarogya Vani (Doctor / Nurse display & rendering)
// Adding a new language only requires creating a config file with this structure.
const english = {
  code: 'en',
  name: 'English',
  speechLocale: 'en-IN',
  questions: [
    {
      id: 'chiefComplaint',
      text: 'What is your main health problem?',
      shortText: 'Chief complaint'
    },
    {
      id: 'duration',
      text: 'How many days or hours has this problem lasted?',
      shortText: 'Duration'
    },
    {
      id: 'severity',
      text: 'How severe is the pain or discomfort? (Mild, Moderate, or Severe)',
      shortText: 'Severity'
    },
    {
      id: 'bodyLocation',
      text: 'Which part of the body is affected?',
      shortText: 'Body location'
    },
    {
      id: 'fever',
      text: 'Have you had fever or chills?',
      shortText: 'Fever'
    },
    {
      id: 'vomiting',
      text: 'Have you had vomiting or nausea?',
      shortText: 'Vomiting'
    },
    {
      id: 'medicinesTaken',
      text: 'Have you taken any medicines or tablets for this?',
      shortText: 'Medicines taken'
    },
    {
      id: 'existingIllnesses',
      text: 'Do you have any existing conditions like diabetes, BP, or breathing problems?',
      shortText: 'Existing illnesses'
    }
  ],
  summaryFieldLabels: {
    chiefComplaint: 'Chief Complaint',
    duration: 'Duration',
    severity: 'Severity',
    bodyLocation: 'Body Location',
    fever: 'Fever',
    vomiting: 'Vomiting',
    medicinesTaken: 'Medicines Taken',
    existingIllnesses: 'Existing Illnesses',
    redFlags: 'Red Flags',
    patientSaid: 'Patient said',
    structuredValue: 'Structured value'
  },
  slotLabels: {
    severity: {
      low: 'Mild (Little)',
      medium: 'Moderate (Medium)',
      high: 'Severe (A lot)',
      unknown: 'Not specified'
    },
    bodyLocation: {
      head: 'Head',
      throat: 'Throat',
      chest: 'Chest',
      stomach: 'Stomach / Abdomen',
      back: 'Back',
      whole_body: 'Whole body',
      limbs: 'Legs / Joints',
      arms: 'Arms / Hands',
      unknown: 'Not specified'
    },
    fever: {
      yes: 'Reported',
      high: 'High fever',
      chills: 'Fever with chills',
      high_chills: 'High fever with chills',
      no: 'None reported (Denied)',
      unknown: 'Not specified'
    },
    vomiting: {
      yes: 'Reported',
      no: 'None reported (Denied)',
      unknown: 'Not specified'
    },
    medicinesTaken: {
      none: 'None taken',
      unknown: 'Not specified'
    },
    existingIllnesses: {
      none: 'None reported',
      unknown: 'Not specified',
      diabetes: 'Diabetes',
      bp: 'High Blood Pressure (BP)',
      asthma: 'Asthma / Breathing difficulty',
      heart: 'Heart condition'
    }
  }
};



const languages = { hi: hindi, ta: tamil, en: english };
function getLanguageConfig(langCode) {
  if (!langCode || typeof langCode !== 'string') return languages.hi;
  const code = langCode.trim().toLowerCase().slice(0, 2);
  return languages[code] || languages.hi;
}
function registerLanguage(config) {
  if (!config || typeof config !== 'object' || typeof config.code !== 'string') {
    throw new Error('Invalid language config: "code" string is required');
  }
  const code = config.code.trim().toLowerCase().slice(0, 2);
  languages[code] = config;
  return languages[code];
}


// Yes/No parser for confirmation & binary symptom questions
// Returns 'yes' | 'no' | 'unclear' so the caller can rephrase when unclear.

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

// Question flow state manager (One question at a time, max 8 questions, skipping answered slots)

const LOW_CONFIDENCE_THRESHOLD = 0.55;
const MAX_QUESTIONS = 8;

/**
 * Evaluates current patient turn and determines next question or action.
 * Pure function - runs in Node.js backend and browser frontend offline engine.
 */
function nextQuestion({
  language = 'hi',
  currentQuestionIndex = 0,
  extractedState = {},
  transcript = '',
  confidence = 1.0,
  askedCount = 0
} = {}) {
  const langConfig = getLanguageConfig(language);
  const safeIndex = Number.isInteger(currentQuestionIndex) && currentQuestionIndex >= 0 ? currentQuestionIndex : 0;
  const safeAskedCount = Number.isInteger(askedCount) && askedCount >= 0 ? askedCount : 0;
  const safeTranscript = typeof transcript === 'string' ? transcript.trim().slice(0, 5000) : '';

  const safeExtractedState = {};
  if (extractedState && typeof extractedState === 'object') {
    for (const [k, v] of Object.entries(extractedState)) {
      if (k !== '__proto__' && k !== 'constructor' && k !== 'prototype') {
        safeExtractedState[k] = v;
      }
    }
  }

  // 1. Always check red flags first (even on lower confidence if clearly stated)
  const redFlagCheck = detectRedFlags(safeTranscript, language);
  if (redFlagCheck.hasRedFlag) {
    return {
      urgent: true,
      redFlag: redFlagCheck.flags[0],
      alertText: langConfig.urgentAlert,
      completed: true,
      nextQuestion: null,
      extractedState: {
        ...safeExtractedState,
        redFlags: redFlagCheck.flags
      }
    };
  }

  // 2. Handle low-confidence speech: do not advance question, prompt patient to repeat closer
  if (typeof confidence === 'number' && confidence < LOW_CONFIDENCE_THRESHOLD) {
    const currentQ = langConfig.questions[safeIndex] || langConfig.questions[0];
    return {
      urgent: false,
      redFlag: null,
      lowConfidence: true,
      promptText: langConfig.lowConfidence,
      completed: false,
      nextQuestionIndex: safeIndex,
      nextQuestion: currentQ ? { id: currentQ.id, text: currentQ.text, shortText: currentQ.shortText } : null,
      extractedState: safeExtractedState
    };
  }

  // 3. Extract any slots mentioned in free-form speech and merge into state
  const newlyExtracted = extractSlots(safeTranscript, language);
  const updatedState = { ...safeExtractedState };
  for (const [key, val] of Object.entries(newlyExtracted)) {
    if (val && !updatedState[key]) {
      updatedState[key] = val;
    }
  }

  // Record explicit answer for the current question slot if not already filled
  const currentQ = langConfig.questions[safeIndex];
  if (currentQ && safeTranscript.length > 0 && !updatedState[currentQ.id]) {
    updatedState[currentQ.id] = safeTranscript;
  }

  const nextAskedCount = safeAskedCount + 1;
  const maxLimit = Math.min(langConfig.questions.length, MAX_QUESTIONS);

  // 4. Find next unanswered question, skipping any slot already answered
  let nextIndex = safeIndex + 1;
  while (nextIndex < maxLimit && updatedState[langConfig.questions[nextIndex].id]) {
    nextIndex++;
  }

  // 5. Check completion (max 8 questions or all slots answered)
  if (nextIndex >= maxLimit || nextAskedCount >= MAX_QUESTIONS) {
    return {
      urgent: false,
      redFlag: null,
      completed: true,
      nextQuestion: null,
      extractedState: updatedState
    };
  }

  const nextQ = langConfig.questions[nextIndex];
  return {
    urgent: false,
    redFlag: null,
    completed: false,
    nextQuestionIndex: nextIndex,
    askedCount: nextAskedCount,
    nextQuestion: {
      id: nextQ.id,
      text: nextQ.text,
      shortText: nextQ.shortText
    },
    extractedState: updatedState
  };
}

// Alias preserved for backward compatibility with backend voiceCoreAdapter
const processTurn = nextQuestion;

// Structured summary builder for doctor and simplified patient readback
// NEVER diagnoses or suggests medicines. Pure intake record.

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

export {
  languages,
  getLanguageConfig,
  registerLanguage,
  RED_FLAGS,
  detectRedFlags,
  extractSlots,
  toCanonicalSlots,
  extractCanonicalSlots,
  parseYesNo,
  nextQuestion,
  processTurn,
  buildSummary,
  buildReadback,
  renderQuestion,
  renderSlotValue,
  renderSummary
};

export default {
  languages,
  getLanguageConfig,
  registerLanguage,
  RED_FLAGS,
  detectRedFlags,
  extractSlots,
  toCanonicalSlots,
  extractCanonicalSlots,
  parseYesNo,
  nextQuestion,
  processTurn,
  buildSummary,
  buildReadback,
  renderQuestion,
  renderSlotValue,
  renderSummary
};
