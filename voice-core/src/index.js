// Main exports for @aarogya-vani/voice-core
const { languages, getLanguageConfig } = require('./languages');
const { RED_FLAGS, detectRedFlags } = require('./redFlags');
const { processTurn } = require('./questionFlow');
const { buildSummary } = require('./summaryBuilder');

module.exports = {
  languages,
  getLanguageConfig,
  RED_FLAGS,
  detectRedFlags,
  processTurn,
  buildSummary
};
