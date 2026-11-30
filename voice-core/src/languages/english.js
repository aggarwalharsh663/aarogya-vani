// English language configuration for Aarogya Vani (Doctor / Nurse display & rendering)
// Adding a new language only requires creating a config file with this structure.
module.exports = {
  code: 'en',
  name: 'English',
  speechLocale: 'en-IN',
  questions: [
    {
      id: 'chiefComplaint',
      text: 'What is your main health problem?',
      shortText: 'Chief complaint'
    },
    {
      id: 'duration',
      text: 'How many days or hours has this problem lasted?',
      shortText: 'Duration'
    },
    {
      id: 'severity',
      text: 'How severe is the pain or discomfort? (Mild, Moderate, or Severe)',
      shortText: 'Severity'
    },
    {
      id: 'bodyLocation',
      text: 'Which part of the body is affected?',
      shortText: 'Body location'
    },
    {
      id: 'fever',
      text: 'Have you had fever or chills?',
      shortText: 'Fever'
    },
    {
      id: 'vomiting',
      text: 'Have you had vomiting or nausea?',
      shortText: 'Vomiting'
    },
    {
      id: 'medicinesTaken',
      text: 'Have you taken any medicines or tablets for this?',
      shortText: 'Medicines taken'
    },
    {
      id: 'existingIllnesses',
      text: 'Do you have any existing conditions like diabetes, BP, or breathing problems?',
      shortText: 'Existing illnesses'
    }
  ],
  summaryFieldLabels: {
    chiefComplaint: 'Chief Complaint',
    duration: 'Duration',
    severity: 'Severity',
    bodyLocation: 'Body Location',
    fever: 'Fever',
    vomiting: 'Vomiting',
    medicinesTaken: 'Medicines Taken',
    existingIllnesses: 'Existing Illnesses',
    redFlags: 'Red Flags',
    patientSaid: 'Patient said',
    structuredValue: 'Structured value'
  },
  slotLabels: {
    severity: {
      low: 'Mild (Little)',
      medium: 'Moderate (Medium)',
      high: 'Severe (A lot)',
      unknown: 'Not specified'
    },
    bodyLocation: {
      head: 'Head',
      throat: 'Throat',
      chest: 'Chest',
      stomach: 'Stomach / Abdomen',
      back: 'Back',
      whole_body: 'Whole body',
      limbs: 'Legs / Joints',
      arms: 'Arms / Hands',
      unknown: 'Not specified'
    },
    fever: {
      yes: 'Reported',
      high: 'High fever',
      chills: 'Fever with chills',
      high_chills: 'High fever with chills',
      no: 'None reported (Denied)',
      unknown: 'Not specified'
    },
    vomiting: {
      yes: 'Reported',
      no: 'None reported (Denied)',
      unknown: 'Not specified'
    },
    medicinesTaken: {
      none: 'None taken',
      unknown: 'None reported'
    },
    existingIllnesses: {
      none: 'None reported',
      unknown: 'None reported',
      diabetes: 'Diabetes',
      bp: 'High Blood Pressure (BP)',
      asthma: 'Asthma / Breathing difficulty',
      heart: 'Heart condition'
    }
  }
};
