const hindi = require('./hindi');
const tamil = require('./tamil');
const english = require('./english');

const languages = {
  hi: hindi,
  ta: tamil,
  en: english
};

function getLanguageConfig(langCode) {
  if (!langCode || typeof langCode !== 'string') {
    return languages.hi;
  }
  const code = langCode.trim().toLowerCase().slice(0, 2);
  return Object.prototype.hasOwnProperty.call(languages, code) ? languages[code] : languages.hi;
}

function registerLanguage(config) {
  if (!config || typeof config !== 'object' || typeof config.code !== 'string') {
    throw new Error('Invalid language config: "code" string is required');
  }
  const code = config.code.trim().toLowerCase().slice(0, 2);
  if (!/^[a-z]{2}$/.test(code)) {
    throw new Error('Invalid language code: must be 2 ASCII letters');
  }
  languages[code] = config;
  return languages[code];
}

module.exports = {
  languages,
  getLanguageConfig,
  registerLanguage
};
