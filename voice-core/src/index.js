// Main exports for @aarogya-vani/voice-core (pure JS, zero dependencies)
const { languages, getLanguageConfig, registerLanguage } = require('./languages');
const { RED_FLAGS, detectRedFlags } = require('./redFlags');
const { extractSlots, toCanonicalSlots, extractCanonicalSlots } = require('./slotExtractor');
const { parseYesNo } = require('./yesNoParser');
const { nextQuestion, processTurn } = require('./questionFlow');
const { buildSummary, buildReadback, renderQuestion, renderSlotValue, renderSummary } = require('./summaryBuilder');

module.exports = {
  languages,
  getLanguageConfig,
  registerLanguage,
  RED_FLAGS,
  detectRedFlags,
  extractSlots,
  toCanonicalSlots,
  extractCanonicalSlots,
  parseYesNo,
  nextQuestion,
  processTurn,
  buildSummary,
  buildReadback,
  renderQuestion,
  renderSlotValue,
  renderSummary
};
