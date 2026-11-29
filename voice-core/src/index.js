// Main exports for @aarogya-vani/voice-core (pure JS, zero dependencies)
const { languages, getLanguageConfig, registerLanguage } = require('./languages');
const { RED_FLAGS, detectRedFlags } = require('./redFlags');
const { extractSlots } = require('./slotExtractor');
const { parseYesNo } = require('./yesNoParser');
const { nextQuestion, processTurn } = require('./questionFlow');
const { buildSummary, buildReadback } = require('./summaryBuilder');

module.exports = {
  languages,
  getLanguageConfig,
  registerLanguage,
  RED_FLAGS,
  detectRedFlags,
  extractSlots,
  parseYesNo,
  nextQuestion,
  processTurn,
  buildSummary,
  buildReadback
};
