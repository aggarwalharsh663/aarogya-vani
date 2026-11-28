// Question flow state manager (Max 8 questions, skipping anything already answered)
const { getLanguageConfig } = require('./languages');
const { detectRedFlags } = require('./redFlags');

/**
 * Evaluates current patient turn and determines next question or action.
 * Pure function - runs in Node.js backend and browser frontend offline engine.
 */
function processTurn({ language = 'hi', currentQuestionIndex = 0, extractedState = {}, transcript = '', confidence = 1.0 }) {
  const langConfig = getLanguageConfig(language);
  const redFlagCheck = detectRedFlags(transcript);

  // If a red flag is detected at any point:
  if (redFlagCheck.hasRedFlag) {
    return {
      urgent: true,
      redFlag: redFlagCheck.flags[0],
      alertText: langConfig.urgentAlert,
      completed: true,
      nextQuestion: null,
      extractedState: {
        ...extractedState,
        redFlags: redFlagCheck.flags
      }
    };
  }

  // Update extracted state with answer to current question if available
  const currentQ = langConfig.questions[currentQuestionIndex];
  const updatedState = { ...extractedState };

  if (currentQ && transcript && transcript.trim().length > 0) {
    updatedState[currentQ.id] = transcript.trim();
  }

  // Find next unanswered question (up to max 8 questions)
  let nextIndex = currentQuestionIndex + 1;
  while (nextIndex < langConfig.questions.length && updatedState[langConfig.questions[nextIndex].id]) {
    nextIndex++;
  }

  // Check if complete
  if (nextIndex >= langConfig.questions.length || nextIndex >= 8) {
    return {
      urgent: false,
      redFlag: null,
      completed: true,
      nextQuestion: null,
      extractedState: updatedState
    };
  }

  const nextQuestion = langConfig.questions[nextIndex];
  return {
    urgent: false,
    redFlag: null,
    completed: false,
    nextQuestionIndex: nextIndex,
    nextQuestion: {
      id: nextQuestion.id,
      text: nextQuestion.text,
      shortText: nextQuestion.shortText
    },
    extractedState: updatedState
  };
}

module.exports = {
  processTurn
};
