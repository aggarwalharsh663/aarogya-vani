// Tamil language configuration for Aarogya Vani
// Adding a new language only requires creating a config file with this structure.
module.exports = {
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
