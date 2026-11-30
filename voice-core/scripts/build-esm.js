// Generates voice-core/src/voiceCore.mjs (ESM) from the CommonJS source modules
// so both Node CommonJS (backend) and Vite ESM (frontend) share identical logic.
const fs = require('fs');
const path = require('path');

const srcDir = path.resolve(__dirname, '../src');

function stripCjs(filePath, removeRequires = []) {
  let code = fs.readFileSync(filePath, 'utf8');
  for (const reqPattern of removeRequires) {
    code = code.replace(reqPattern, '');
  }
  code = code.replace(/module\.exports\s*=\s*\{[\s\S]*?\};?\s*$/m, '');
  return code.trim();
}

const hindiCode = fs.readFileSync(path.join(srcDir, 'languages/hindi.js'), 'utf8')
  .replace(/module\.exports\s*=\s*/, 'const hindi = ');
const tamilCode = fs.readFileSync(path.join(srcDir, 'languages/tamil.js'), 'utf8')
  .replace(/module\.exports\s*=\s*/, 'const tamil = ');
const englishCode = fs.readFileSync(path.join(srcDir, 'languages/english.js'), 'utf8')
  .replace(/module\.exports\s*=\s*/, 'const english = ');

const langIndexCode = `
const languages = { hi: hindi, ta: tamil, en: english };
function getLanguageConfig(langCode) {
  if (!langCode || typeof langCode !== 'string') return languages.hi;
  const code = langCode.trim().toLowerCase().slice(0, 2);
  return languages[code] || languages.hi;
}
function registerLanguage(config) {
  if (!config || typeof config !== 'object' || typeof config.code !== 'string') {
    throw new Error('Invalid language config: "code" string is required');
  }
  const code = config.code.trim().toLowerCase().slice(0, 2);
  languages[code] = config;
  return languages[code];
}
`;

const yesNoCode = stripCjs(path.join(srcDir, 'yesNoParser.js'), [
  /const\s*\{\s*getLanguageConfig\s*\}\s*=\s*require\(['"]\.\/languages['"]\);?\r?\n?/
]);

const slotCode = stripCjs(path.join(srcDir, 'slotExtractor.js'));

const redFlagsCode = stripCjs(path.join(srcDir, 'redFlags.js'), [
  /const\s*\{\s*getLanguageConfig\s*\}\s*=\s*require\(['"]\.\/languages['"]\);?\r?\n?/
]);

const questionFlowCode = stripCjs(path.join(srcDir, 'questionFlow.js'), [
  /const\s*\{\s*getLanguageConfig\s*\}\s*=\s*require\(['"]\.\/languages['"]\);?\r?\n?/,
  /const\s*\{\s*detectRedFlags\s*\}\s*=\s*require\(['"]\.\/redFlags['"]\);?\r?\n?/,
  /const\s*\{\s*extractSlots\s*\}\s*=\s*require\(['"]\.\/slotExtractor['"]\);?\r?\n?/
]);

const summaryCode = stripCjs(path.join(srcDir, 'summaryBuilder.js'), [
  /const\s*\{\s*getLanguageConfig\s*\}\s*=\s*require\(['"]\.\/languages['"]\);?\r?\n?/
]);

const esmBundle = `// AUTO-GENERATED ESM BUNDLE from @aarogya-vani/voice-core CommonJS sources
// Do not edit directly; run: node voice-core/scripts/build-esm.js

${hindiCode}

${tamilCode}

${englishCode}

${langIndexCode}

${yesNoCode}

${slotCode}

${redFlagsCode}

${questionFlowCode}

${summaryCode}

export {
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

export default {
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
`;

fs.writeFileSync(path.join(srcDir, 'voiceCore.mjs'), esmBundle, 'utf8');
console.log('[voice-core] Generated src/voiceCore.mjs successfully.');
