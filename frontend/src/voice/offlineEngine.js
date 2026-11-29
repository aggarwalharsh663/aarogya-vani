// Scripted/Mock speech engine with offline sample patients
// Works completely without internet or external API keys, using shared @aarogya-vani/voice-core logic.

import { nextQuestion, buildSummary, getLanguageConfig } from '../../../voice-core/src/voiceCore.mjs';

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
        questionId: 'severity',
        prompt: 'यह दर्द या परेशानी कितनी तेज है?',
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
        response: 'நெஞ்சு வலி மற்றும் வியர்வை (Nenju vali and viyarvai)',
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
    this.questionIndex = 0;
    this.askedCount = 0;
    this.extractedState = {};
    this.urgent = false;
    this.completed = false;
    this.summary = null;
    this.readback = null;
  }

  getCurrentStep() {
    return this.flow.steps[this.currentStep] || null;
  }

  simulateNextResponse(questionId) {
    if (questionId) {
      const idx = this.flow.steps.findIndex(s => s.questionId === questionId);
      if (idx >= 0) {
        this.currentStep = Math.max(this.currentStep, idx + 1);
        return this.flow.steps[idx];
      }
    }
    if (this.currentStep >= this.flow.steps.length) {
      return null;
    }
    const stepData = this.flow.steps[this.currentStep];
    this.currentStep++;
    return stepData;
  }

  /**
   * Runs one full scripted turn through @aarogya-vani/voice-core.
   * Matches the scripted response to the active questionId so skipped slots stay aligned.
   */
  advanceFlowTurn() {
    const cfg = getLanguageConfig(this.flow.language);
    const activeQ = cfg.questions[this.questionIndex];
    const step = (activeQ && this.flow.steps.find(s => s.questionId === activeQ.id))
      || this.simulateNextResponse();
    if (!step) {
      return null;
    }

    const turnResult = nextQuestion({
      language: this.flow.language,
      currentQuestionIndex: this.questionIndex,
      extractedState: this.extractedState,
      transcript: step.response,
      confidence: step.confidence || 0.95,
      askedCount: this.askedCount
    });

    this.extractedState = turnResult.extractedState || this.extractedState;

    if (turnResult.urgent) {
      this.urgent = true;
      this.completed = true;
      return { step, turnResult, summary: null, readback: null };
    }

    if (turnResult.completed) {
      this.completed = true;
      const built = buildSummary({
        language: this.flow.language,
        extractedState: this.extractedState
      });
      this.summary = built.structuredSummary;
      this.readback = {
        spokenText: built.patientReadback,
        confirmPrompt: built.confirmPrompt,
        buttons: built.buttons
      };
      return { step, turnResult, summary: this.summary, readback: this.readback };
    }

    this.questionIndex = turnResult.nextQuestionIndex;
    this.askedCount = turnResult.askedCount || (this.askedCount + 1);
    return { step, turnResult, summary: null, readback: null };
  }

  /**
   * Runs the entire scripted sample patient flow end-to-end without internet.
   */
  runWholeFlow() {
    const turns = [];
    let out = this.advanceFlowTurn();
    while (out) {
      turns.push(out);
      if (out.turnResult.urgent || out.turnResult.completed) break;
      out = this.advanceFlowTurn();
    }
    const cfg = getLanguageConfig(this.flow.language);
    return {
      language: this.flow.language,
      urgent: this.urgent,
      completed: this.completed,
      alertText: this.urgent ? cfg.urgentAlert : null,
      turns,
      summary: this.summary,
      readback: this.readback
    };
  }

  reset() {
    this.currentStep = 0;
    this.questionIndex = 0;
    this.askedCount = 0;
    this.extractedState = {};
    this.urgent = false;
    this.completed = false;
    this.summary = null;
    this.readback = null;
  }
}
