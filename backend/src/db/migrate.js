const { query } = require('../config/db');

/**
 * Automatically creates all tables and indexes on database startup
 * Parameterized and idempotent (CREATE TABLE IF NOT EXISTS)
 */
async function runMigrations() {
  console.log('[MIGRATION] Running automated database migrations...');

  // 1. Users table (nurse, doctor, admin)
  await query(`
    CREATE TABLE IF NOT EXISTS users (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      email VARCHAR(255) UNIQUE NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      name VARCHAR(255) NOT NULL,
      role VARCHAR(32) NOT NULL CHECK (role IN ('nurse', 'doctor', 'admin')),
      centre VARCHAR(255) NOT NULL DEFAULT 'Aarogya Sub-Centre Rampur',
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );
  `);

  // 2. Patient Intake Sessions table
  await query(`
    CREATE TABLE IF NOT EXISTS sessions (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      token_number VARCHAR(16) NOT NULL,
      language VARCHAR(8) NOT NULL DEFAULT 'hi',
      status VARCHAR(32) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'cancelled')),
      is_urgent BOOLEAN NOT NULL DEFAULT FALSE,
      is_sample BOOLEAN NOT NULL DEFAULT FALSE,
      nurse_id UUID REFERENCES users(id) ON DELETE SET NULL,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );
  `);
  await query(`ALTER TABLE sessions ADD COLUMN IF NOT EXISTS is_sample BOOLEAN NOT NULL DEFAULT FALSE;`);

  // 3. Consents table
  await query(`
    CREATE TABLE IF NOT EXISTS consents (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
      accepted BOOLEAN NOT NULL,
      consent_type VARCHAR(16) NOT NULL DEFAULT 'voice_tap',
      recorded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );
  `);

  // 4. Voice Intake Turns table
  await query(`
    CREATE TABLE IF NOT EXISTS turns (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
      turn_index INT NOT NULL,
      question_id VARCHAR(64) NOT NULL,
      question_text TEXT NOT NULL,
      encrypted_patient_speech TEXT NOT NULL,
      encrypted_canonical_slots TEXT,
      confidence NUMERIC(4,3) NOT NULL DEFAULT 0.900,
      is_urgent BOOLEAN NOT NULL DEFAULT FALSE,
      red_flag_id VARCHAR(64),
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );
  `);
  await query(`ALTER TABLE turns ADD COLUMN IF NOT EXISTS encrypted_canonical_slots TEXT;`);

  // 4b. Atomic Token Counters table (guarantees unique sequential tokens under concurrency)
  await query(`
    CREATE TABLE IF NOT EXISTS token_counters (
      prefix VARCHAR(8) PRIMARY KEY,
      last_number INT NOT NULL DEFAULT 100
    );
  `);
  await query(`
    INSERT INTO token_counters (prefix, last_number)
    SELECT
      v.prefix,
      GREATEST(
        v.min_val,
        COALESCE(
          (
            SELECT MAX(CAST(SUBSTRING(s.token_number FROM '^[A-Z]+-(\\d+)$') AS INT))
            FROM sessions s
            WHERE s.token_number ~ ('^' || v.prefix || '-\\d+$')
          ),
          v.min_val
        )
      )
    FROM (VALUES ('A', 101), ('S', 100)) AS v(prefix, min_val)
    ON CONFLICT (prefix) DO UPDATE
      SET last_number = GREATEST(token_counters.last_number, EXCLUDED.last_number);
  `);

  // 5. Patient Summaries table with AES-256 encrypted clinical fields at rest
  await query(`
    CREATE TABLE IF NOT EXISTS summaries (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      session_id UUID UNIQUE NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
      token_number VARCHAR(16) NOT NULL,
      is_urgent BOOLEAN NOT NULL DEFAULT FALSE,
      is_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
      encrypted_chief_complaint TEXT NOT NULL,
      encrypted_duration TEXT,
      encrypted_severity TEXT,
      encrypted_location TEXT,
      encrypted_associated_symptoms TEXT,
      encrypted_medicines TEXT,
      encrypted_history TEXT,
      encrypted_readback TEXT,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );
  `);

  // Indexes for query optimization
  await query(`CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token_number);`);
  await query(`CREATE INDEX IF NOT EXISTS idx_sessions_created ON sessions(created_at DESC);`);
  await query(`CREATE INDEX IF NOT EXISTS idx_summaries_urgent ON summaries(is_urgent DESC, created_at DESC);`);
  await query(`CREATE INDEX IF NOT EXISTS idx_turns_session ON turns(session_id, turn_index);`);

  console.log('[MIGRATION] Database migrations completed successfully.');
}

module.exports = {
  runMigrations
};
