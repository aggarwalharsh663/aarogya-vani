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
