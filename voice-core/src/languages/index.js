const hindi = require('./hindi');
const tamil = require('./tamil');

const languages = {
  hi: hindi,
  ta: tamil
};

function getLanguageConfig(langCode) {
  const code = (langCode || 'hi').toLowerCase().slice(0, 2);
  return languages[code] || languages['hi'];
}

module.exports = {
  languages,
  getLanguageConfig
};
