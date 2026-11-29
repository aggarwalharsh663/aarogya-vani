// Question flow state manager (One question at a time, max 8 questions, skipping answered slots)
const { getLanguageConfig } = require('./languages');
const { detectRedFlags } = require('./redFlags');
const { extractSlots } = require('./slotExtractor');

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

module.exports = {
  nextQuestion,
  processTurn,
  LOW_CONFIDENCE_THRESHOLD,
  MAX_QUESTIONS
};
