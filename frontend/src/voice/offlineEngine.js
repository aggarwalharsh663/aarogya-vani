// Scripted/Mock speech engine with offline sample patients
// Works completely without internet or external API keys

export const SAMPLE_PATIENT_FLOWS = {
  hindiFever: {
    id: 'sample-hi-fever',
    title: 'Sample 1: Ram Singh (Hindi, Fever & Cough)',
    language: 'hi',
    steps: [
      {
        questionId: 'chiefComplaint',
        prompt: 'नमस्ते। मुझे बताइए कि आपको क्या परेशानी हो रही है?',
        response: 'मुझे दो दिन से बहुत तेज बुखार और सूखी खांसी आ रही है।',
        confidence: 0.95
      },
      {
        questionId: 'duration',
        prompt: 'यह तकलीफ कितने दिनों या घंटों से है?',
        response: 'लगभग दो दिनों से है, रात को ज्यादा बढ़ जाता है।',
        confidence: 0.94
      },
      {
        questionId: 'severity',
        prompt: 'यह दर्द या परेशानी कितनी तेज है? 1 से 10 के बीच बताएं, या थोड़ा, मध्यम या बहुत ज्यादा?',
        response: 'बहुत ज्यादा तकलीफ है, सिर भी फट रहा है, करीब 7 नंबर।',
        confidence: 0.92
      },
      {
        questionId: 'bodyLocation',
        prompt: 'तकलीफ शरीर के किस हिस्से में हो रही है?',
        response: 'पूरे बदन में और गले में दर्द है।',
        confidence: 0.96
      },
      {
        questionId: 'fever',
        prompt: 'क्या आपको बुखार या कंपकंपी महसूस हुई है?',
        response: 'हाँ बहुत तेज बुखार है और कंपकंपी भी होती है।',
        confidence: 0.98
      },
      {
        questionId: 'vomiting',
        prompt: 'क्या उल्टी या जी मिचलाने की शिकायत है?',
        response: 'नहीं, उल्टी नहीं हुई है।',
        confidence: 0.97
      },
      {
        questionId: 'medicinesTaken',
        prompt: 'क्या आपने इसके लिए कोई दवा या गोली ली है?',
        response: 'गाँव की दुकान से एक पैरासिटामोल ली थी पर आराम नहीं मिला।',
        confidence: 0.91
      },
      {
        questionId: 'existingIllnesses',
        prompt: 'क्या आपको पहले से कोई बीमारी जैसे शुगर, बीपी या सांस की तकलीफ है?',
        response: 'मुझे बीपी की शिकायत है, रोजाना बीपी की गोली लेता हूँ।',
        confidence: 0.93
      }
    ]
  },
  tamilEmergency: {
    id: 'sample-ta-urgent',
    title: 'Sample 2: Murugan (Tamil, Chest Pain - RED FLAG)',
    language: 'ta',
    steps: [
      {
        questionId: 'chiefComplaint',
        prompt: 'வணக்கம். உங்களுக்கு என்ன பிரச்சனை என்று கூறுங்கள்.',
        response: 'நெஞ்சில் கடுமையான வலி மற்றும் அதிக வியர்வை கொட்டுகிறது (Nenju vali and viyarvai)',
        confidence: 0.96,
        triggersUrgent: true
      }
    ]
  }
};

export class OfflineSpeechEngine {
  constructor(flowKey = 'hindiFever') {
    this.flow = SAMPLE_PATIENT_FLOWS[flowKey] || SAMPLE_PATIENT_FLOWS.hindiFever;
    this.currentStep = 0;
  }

  getCurrentStep() {
    return this.flow.steps[this.currentStep] || null;
  }

  simulateNextResponse() {
    if (this.currentStep >= this.flow.steps.length) {
      return null;
    }
    const stepData = this.flow.steps[this.currentStep];
    this.currentStep++;
    return stepData;
  }

  reset() {
    this.currentStep = 0;
  }
}
