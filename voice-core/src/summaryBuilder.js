// Structured summary builder for doctor and simplified patient readback
// NEVER diagnoses or suggests medicines. Pure intake record.
const { getLanguageConfig } = require('./languages');

/**
 * Generates a short-sentence, jargon-free readback in the patient's language.
 * Accepts either (summaryOrState, lang) or ({ language, extractedState }).
 */
function buildReadback(summaryOrState = {}, language = 'hi') {
  const targetLang = summaryOrState.language || summaryOrState.intakeLanguage || language || 'hi';
  const langConfig = getLanguageConfig(targetLang);
  const src = summaryOrState.extractedState || summaryOrState;

  const summary = {
    chiefComplaint: src.chiefComplaint || 'Not reported',
    duration: src.duration || 'Not specified',
    severity: src.severity || 'Not specified',
    bodyLocation: src.bodyLocation || 'Not specified',
    medicinesTaken: src.medicinesTaken || 'None reported'
  };

  let spokenText = '';
  if (typeof langConfig.formatReadback === 'function') {
    spokenText = langConfig.formatReadback(summary);
  } else {
    spokenText = `You reported: ${summary.chiefComplaint}. Duration: ${summary.duration}. ` +
      `Severity: ${summary.severity}. Medicines: ${summary.medicinesTaken}. ${langConfig.confirmPrompt}`;
  }

  return {
    spokenText,
    confirmPrompt: langConfig.confirmPrompt,
    buttons: {
      yes: langConfig.confirmYes,
      no: langConfig.confirmNo
    }
  };
}

/**
 * Builds structured summary for doctor (in English) and simplified readback for patient (in chosen language).
 * NEVER diagnoses or suggests medicines. Pure intake record.
 */
function buildSummary({ language = 'hi', extractedState = {}, tokenNumber = 'A-101', patientId = 'demo-patient' } = {}) {
  const structuredSummary = {
    tokenNumber,
    patientId,
    intakeTimestamp: new Date().toISOString(),
    intakeLanguage: language,
    chiefComplaint: extractedState.chiefComplaint || 'Not reported',
    duration: extractedState.duration || 'Not specified',
    severity: extractedState.severity || 'Not specified',
    bodyLocation: extractedState.bodyLocation || 'Not specified',
    associatedSymptoms: {
      fever: extractedState.fever || 'None reported',
      vomiting: extractedState.vomiting || 'None reported'
    },
    medicinesTaken: extractedState.medicinesTaken || 'None reported',
    existingIllnesses: extractedState.existingIllnesses || 'None reported',
    redFlags: extractedState.redFlags || [],
    isUrgent: Array.isArray(extractedState.redFlags) && extractedState.redFlags.length > 0,
    clinicalNotice: 'INTAKE SUMMARY ONLY - NOT A MEDICAL DIAGNOSIS OR PRESCRIPTION'
  };

  const readback = buildReadback(structuredSummary, language);

  return {
    structuredSummary,
    patientReadback: readback.spokenText,
    confirmPrompt: readback.confirmPrompt,
    buttons: readback.buttons
  };
}

module.exports = {
  buildSummary,
  buildReadback
};
