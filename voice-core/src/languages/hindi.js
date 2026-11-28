// Hindi language configuration for Aarogya Vani
module.exports = {
  code: 'hi',
  name: 'हिन्दी (Hindi)',
  greeting: 'नमस्ते। मुझे बताइए कि आपको क्या परेशानी हो रही है?',
  listening: 'सुन रहे हैं...',
  urgentAlert: 'कृपया तुरंत नर्स को बताएं। यह आपातकालीन लक्षण हो सकता है।',
  confirmPrompt: 'कृपया पुष्टि करें कि क्या यह जानकारी सही है:',
  confirmYes: 'हाँ',
  confirmNo: 'नहीं',
  repromptSilence: 'क्या आप सुन पा रहे हैं? कृपया बताएं कि आपको क्या तकलीफ है।',
  lowConfidence: 'मुझे ठीक से सुनाई नहीं दिया। कृपया माइक के थोड़ा पास आकर दोबारा बोलें।',
  twoFailuresSwitch: 'आवाज पहचानने में समस्या हो रही है। अब नर्स आपकी मदद करेंगी।',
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
  ]
};
