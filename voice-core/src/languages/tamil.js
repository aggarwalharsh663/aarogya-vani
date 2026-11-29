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
  twoFailuresSwitch: 'குரல் பதிவில் சிரமம் உள்ளது. செவிலியர் உங்களுக்கு உதவுவார்.',
  rephraseYesNo: 'தெளிவாகப் புரியவில்லை. தயவுசெய்து ஆம் அல்லது இல்லை என்று சொல்லவும், அல்லது கீழே உள்ள பொத்தானை அழுத்தவும்.',
  askCorrection: 'என்ன தவறாக உள்ளது? எதை மாற்ற வேண்டும் என்று கூறுங்கள்.',
  micDenied: 'மைக் அனுமதி கிடைக்கவில்லை. செவிலியர் தட்டச்சு செய்து உதவுவார்.',
  offlineNotice: 'இணையம் இல்லை. ஆஃப்லைன் முறை இயக்கத்தில் உள்ளது.',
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
  formatReadback: (s) =>
    `நீங்கள் கூறியது: முக்கிய பிரச்சனை ${s.chiefComplaint}. கால அளவு ${s.duration}. ` +
    `தீவிரம் ${s.severity}. இடம் ${s.bodyLocation}. ` +
    `மருந்துகள் ${s.medicinesTaken}. இந்த விவரங்கள் சரியானவையா?`
};
