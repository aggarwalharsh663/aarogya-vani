// Hindi language configuration for Aarogya Vani
// Adding a new language only requires creating a config file with this structure.
module.exports = {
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
  twoFailuresSwitch: 'आवाज पहचानने में समस्या हो रही है। अब नर्स आपकी मदद करेंगी।',
  rephraseYesNo: 'मुझे साफ समझ नहीं आया। कृपया केवल हाँ या नहीं बोलें, या नीचे बटन दबाएं।',
  askCorrection: 'क्या गलत है? कृपया बताएं कि क्या बदलना है।',
  micDenied: 'माइक की अनुमति नहीं मिली। नर्स अब टाइप करके मदद करेंगी।',
  offlineNotice: 'इंटरनेट नहीं है। ऑफलाइन मोड चालू है।',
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
  formatReadback: (s) =>
    `आपने बताया: मुख्य तकलीफ ${s.chiefComplaint}। अवधि ${s.duration}। ` +
    `गंभीरता ${s.severity}। स्थान ${s.bodyLocation}। ` +
    `दवाइयाँ ${s.medicinesTaken}। क्या यह जानकारी सही है?`
};
