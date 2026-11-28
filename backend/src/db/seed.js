const bcrypt = require('bcryptjs');
const { query } = require('../config/db');
const { encrypt } = require('../utils/crypto');

/**
 * Seeds demo accounts and sample summaries on initial boot if empty
 */
async function seedDatabase() {
  console.log('[SEED] Checking seed accounts...');

  const nursePassword = await bcrypt.hash('NursePass123!', 10);
  const doctorPassword = await bcrypt.hash('DoctorPass123!', 10);
  const adminPassword = await bcrypt.hash('AdminPass123!', 10);

  // 1. Seed Nurse
  await query(`
    INSERT INTO users (email, password_hash, name, role, centre)
    VALUES ($1, $2, $3, $4, $5)
    ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash;
  `, ['nurse@aarogya.in', nursePassword, 'Sunita Devi (Nurse)', 'nurse', 'Aarogya Sub-Centre Rampur']);

  // 2. Seed Doctor
  await query(`
    INSERT INTO users (email, password_hash, name, role, centre)
    VALUES ($1, $2, $3, $4, $5)
    ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash;
  `, ['doctor@aarogya.in', doctorPassword, 'Dr. A. Sharma (Doctor)', 'doctor', 'Aarogya Sub-Centre Rampur']);

  // 3. Seed Admin
  await query(`
    INSERT INTO users (email, password_hash, name, role, centre)
    VALUES ($1, $2, $3, $4, $5)
    ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash;
  `, ['admin@aarogya.in', adminPassword, 'Aarogya Administrator', 'admin', 'Aarogya Sub-Centre Rampur']);

  // 4. Seed initial pre-consultation summary if no summaries exist
  const existingSummaries = await query(`SELECT COUNT(*) as count FROM summaries;`);
  if (parseInt(existingSummaries.rows[0].count, 10) === 0) {
    const nurseRes = await query(`SELECT id FROM users WHERE email = 'nurse@aarogya.in' LIMIT 1;`);
    const nurseId = nurseRes.rows[0]?.id;

    const sessionRes = await query(`
      INSERT INTO sessions (token_number, language, status, is_urgent, nurse_id)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id;
    `, ['A-101', 'hi', 'completed', false, nurseId]);

    const sessionId = sessionRes.rows[0].id;

    await query(`
      INSERT INTO consents (session_id, accepted, consent_type)
      VALUES ($1, TRUE, 'voice_tap');
    `, [sessionId]);

    await query(`
      INSERT INTO summaries (
        session_id, token_number, is_urgent, is_confirmed,
        encrypted_chief_complaint, encrypted_duration, encrypted_severity,
        encrypted_location, encrypted_associated_symptoms, encrypted_medicines,
        encrypted_history, encrypted_readback
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12);
    `, [
      sessionId,
      'A-101',
      false,
      true,
      encrypt('High fever with chills and dry cough'),
      encrypt('2 days'),
      encrypt('7/10 (Severe)'),
      encrypt('Throat and body aches'),
      encrypt({ fever: 'Reported with chills', vomiting: 'None' }),
      encrypt('Paracetamol 650mg OTC'),
      encrypt('Hypertension on daily medication'),
      encrypt('आपने बताया: मुख्य तकलीफ तेज बुखार, अवधि दो दिन, गंभीरता 7 नंबर। क्या यह जानकारी सही है?')
    ]);

    console.log('[SEED] Initial seed patient summary (Token #A-101) created.');
  }

  console.log('[SEED] Seed verification complete.');
}

module.exports = {
  seedDatabase
};
