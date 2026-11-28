// Structured summary builder for doctor and patient readback
const { getLanguageConfig } = require('./languages');

/**
 * Builds structured summary for doctor (in English) and simplified readback for patient (in chosen language).
 * NEVER diagnoses or suggests medicines. Pure intake record.
 */
function buildSummary({ language = 'hi', extractedState = {}, tokenNumber = 'A-101', patientId = 'demo-patient' }) {
  const langConfig = getLanguageConfig(language);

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

  // Build conversational patient readback in their regional language
  let patientReadback = '';
  if (language === 'ta') {
    patientReadback = `நீங்கள் கூறிய விவரங்கள்: உங்கள் பிரச்சனை ${structuredSummary.chiefComplaint}, ` +
      `கால அளவு ${structuredSummary.duration}, தீவிரம் ${structuredSummary.severity}, ` +
      `எடுத்த மருந்துகள் ${structuredSummary.medicinesTaken}. இந்த விவரங்கள் சரியானவையா?`;
  } else {
    // Hindi default
    patientReadback = `आपने बताया: मुख्य तकलीफ ${structuredSummary.chiefComplaint}, ` +
      `अवधि ${structuredSummary.duration}, गंभीरता ${structuredSummary.severity}, ` +
      `ली गई दवाएं ${structuredSummary.medicinesTaken}. क्या यह जानकारी सही है?`;
  }

  return {
    structuredSummary,
    patientReadback,
    confirmPrompt: langConfig.confirmPrompt,
    buttons: {
      yes: langConfig.confirmYes,
      no: langConfig.confirmNo
    }
  };
}

module.exports = {
  buildSummary
};
