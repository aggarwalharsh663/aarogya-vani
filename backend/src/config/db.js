const { Pool } = require('pg');

let isPgConnected = false;
const inMemoryStore = {
  users: [],
  sessions: [],
  consents: [],
  turns: [],
  summaries: [],
  tokenCounters: { A: 101, S: 100 }
};

const useDatabaseUrl = Boolean(process.env.DATABASE_URL);
const poolConfig = useDatabaseUrl
  ? {
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DB_SSL === 'false' ? false : { rejectUnauthorized: false },
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    }
  : {
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '5432', 10),
      database: process.env.DB_NAME || 'aarogya_vani',
      user: process.env.DB_USER || 'aarogya_user',
      password: process.env.DB_PASSWORD || 'aarogya_password',
      ...(process.env.DB_SSL === 'true' ? { ssl: { rejectUnauthorized: false } } : {}),
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 500,
    };

const pool = new Pool(poolConfig);

pool.on('error', (err) => {
  console.error('[DB] PostgreSQL pool client error:', err.message);
  isPgConnected = false;
});

async function checkConnection() {
  try {
    const client = await pool.connect();
    const res = await client.query('SELECT 1 as healthy');
    client.release();
    isPgConnected = res.rows[0]?.healthy === 1;
    return isPgConnected;
  } catch (err) {
    isPgConnected = false;
    return false;
  }
}

/**
 * Parameterized query executor with self-contained fallback transactional store
 */
async function query(text, params = []) {
  if (isPgConnected) {
    try {
      return await pool.query(text, params);
    } catch (err) {
      if (process.env.ALLOW_MEMORY_DB === 'false') {
        throw err;
      }
      console.warn('[DB] PostgreSQL query failed, attempting recovery or fallback:', err.message);
    }
  } else if (process.env.ALLOW_MEMORY_DB === 'false') {
    throw new Error('PostgreSQL database is unavailable and ALLOW_MEMORY_DB=false');
  }

  const normalized = text.trim();

  // DDL
  if (normalized.startsWith('CREATE TABLE') || normalized.startsWith('CREATE INDEX') || normalized.startsWith('ALTER TABLE')) {
    return { rows: [], rowCount: 0 };
  }

  // Users
  if (normalized.includes('FROM users WHERE email = $1')) {
    const found = inMemoryStore.users.find(u => u.email.toLowerCase() === (params[0] || '').toLowerCase());
    return { rows: found ? [found] : [], rowCount: found ? 1 : 0 };
  }

  if (normalized.includes('FROM users WHERE role = $1')) {
    const found = inMemoryStore.users.filter(u => u.role === params[0]);
    return { rows: found, rowCount: found.length };
  }

  if (normalized.includes('INSERT INTO users')) {
    const id = `usr-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const user = {
      id,
      email: params[0],
      password_hash: params[1],
      name: params[2],
      role: params[3],
      centre: params[4] || 'Aarogya Sub-Centre Rampur',
      created_at: new Date()
    };
    const existingIdx = inMemoryStore.users.findIndex(u => u.email.toLowerCase() === user.email.toLowerCase());
    if (existingIdx >= 0) {
      inMemoryStore.users[existingIdx] = user;
    } else {
      inMemoryStore.users.push(user);
    }
    return { rows: [user], rowCount: 1 };
  }

  // Token counters (atomic increment in memory store matching Postgres INSERT ... ON CONFLICT DO UPDATE RETURNING)
  if (normalized.includes('INTO token_counters')) {
    if (normalized.includes('GREATEST') || normalized.includes('DO NOTHING')) {
      const maxSuffix = (pfx) => {
        const re = new RegExp(`^${pfx}-(\\d+)$`);
        let max = 0;
        for (const s of inMemoryStore.sessions) {
          const m = typeof s.token_number === 'string' && s.token_number.match(re);
          if (m) {
            const n = parseInt(m[1], 10);
            if (!isNaN(n) && n > max) max = n;
          }
        }
        return max;
      };
      inMemoryStore.tokenCounters.A = Math.max(101, inMemoryStore.tokenCounters.A ?? 101, maxSuffix('A'));
      inMemoryStore.tokenCounters.S = Math.max(100, inMemoryStore.tokenCounters.S ?? 100, maxSuffix('S'));
      return { rows: [], rowCount: 0 };
    }
    const prefix = params[0] || 'A';
    const current = inMemoryStore.tokenCounters[prefix] !== undefined
      ? inMemoryStore.tokenCounters[prefix] + 1
      : 101;
    inMemoryStore.tokenCounters[prefix] = current;
    return { rows: [{ last_number: current }], rowCount: 1 };
  }

  // Sessions
  if (normalized.includes('SELECT token_number FROM sessions')) {
    const last = inMemoryStore.sessions.length > 0 ? inMemoryStore.sessions[inMemoryStore.sessions.length - 1] : null;
    return { rows: last ? [{ token_number: last.token_number }] : [], rowCount: last ? 1 : 0 };
  }

  if (normalized.includes('INSERT INTO sessions')) {
    const id = `ses-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const nurseId = params.length <= 4 ? params[2] : params[4];
    const isSample = params.length >= 4 ? params[3] === true : false;
    const session = {
      id,
      token_number: params[0],
      language: params[1] || 'hi',
      status: 'active',
      is_urgent: false,
      is_sample: isSample,
      nurse_id: nurseId,
      created_at: new Date(),
      updated_at: new Date()
    };
    inMemoryStore.sessions.push(session);
    return { rows: [session], rowCount: 1 };
  }

  if (normalized.includes('SELECT') && normalized.includes('FROM sessions WHERE id = $1')) {
    const found = inMemoryStore.sessions.find(s => s.id === params[0]);
    return { rows: found ? [found] : [], rowCount: found ? 1 : 0 };
  }

  if (normalized.includes('UPDATE sessions SET is_urgent = TRUE WHERE id = $1')) {
    const session = inMemoryStore.sessions.find(s => s.id === params[0]);
    if (session) {
      session.is_urgent = true;
      session.updated_at = new Date();
      return { rows: [session], rowCount: 1 };
    }
    return { rows: [], rowCount: 0 };
  }

  if (normalized.includes('UPDATE sessions SET status = $1 WHERE id = $2')) {
    const session = inMemoryStore.sessions.find(s => s.id === params[1]);
    if (session) {
      session.status = params[0];
      session.updated_at = new Date();
      return { rows: [session], rowCount: 1 };
    }
    return { rows: [], rowCount: 0 };
  }

  if (normalized.includes('DELETE FROM sessions WHERE id = $1')) {
    const idx = inMemoryStore.sessions.findIndex(s => s.id === params[0]);
    if (idx >= 0) {
      inMemoryStore.sessions.splice(idx, 1);
      inMemoryStore.turns = inMemoryStore.turns.filter(t => t.session_id !== params[0]);
      inMemoryStore.consents = inMemoryStore.consents.filter(c => c.session_id !== params[0]);
      inMemoryStore.summaries = inMemoryStore.summaries.filter(sm => sm.session_id !== params[0]);
      return { rows: [], rowCount: 1 };
    }
    return { rows: [], rowCount: 0 };
  }

  // Consents
  if (normalized.includes('INSERT INTO consents')) {
    const id = `con-${Date.now()}`;
    const consent = {
      id,
      session_id: params[0],
      accepted: params[1] === true,
      consent_type: params[2] || 'voice_tap',
      recorded_at: new Date()
    };
    inMemoryStore.consents.push(consent);
    return { rows: [consent], rowCount: 1 };
  }

  // Turns
  if (normalized.includes('INSERT INTO turns')) {
    const id = `turn-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const turn = {
      id,
      session_id: params[0],
      turn_index: params[1],
      question_id: params[2],
      question_text: params[3],
      encrypted_patient_speech: params[4],
      encrypted_canonical_slots: params[8] || null,
      confidence: params[5],
      is_urgent: params[6] === true,
      red_flag_id: params[7],
      created_at: new Date()
    };
    inMemoryStore.turns.push(turn);
    return { rows: [turn], rowCount: 1 };
  }

  if (normalized.includes('SELECT COUNT(*) as count FROM turns WHERE session_id = $1')) {
    const count = inMemoryStore.turns.filter(t => t.session_id === params[0]).length;
    return { rows: [{ count }], rowCount: 1 };
  }

  if (normalized.includes('FROM turns WHERE session_id = $1')) {
    const turns = inMemoryStore.turns
      .filter(t => t.session_id === params[0])
      .sort((a, b) => (a.turn_index || 0) - (b.turn_index || 0));
    return { rows: turns, rowCount: turns.length };
  }

  // Summaries
  if (normalized.includes('FROM summaries') && (normalized.includes('WHERE s.id = $1') || normalized.includes('WHERE s.id::text = $1') || normalized.includes('WHERE session_id = $1') || normalized.includes('WHERE id = $1'))) {
    const target = params[0];
    const found = inMemoryStore.summaries.find(sm => sm.id === target || sm.session_id === target || sm.token_number === target);
    if (found) {
      const matchSession = inMemoryStore.sessions.find(ses => ses.id === found.session_id);
      return {
        rows: [{
          ...found,
          intake_language: matchSession ? matchSession.language : 'hi',
          session_status: matchSession ? matchSession.status : 'active',
          is_sample: Boolean(matchSession?.is_sample)
        }],
        rowCount: 1
      };
    }
    return { rows: [], rowCount: 0 };
  }

  if (normalized.includes('UPDATE summaries SET is_confirmed = TRUE WHERE session_id = $1')) {
    const summary = inMemoryStore.summaries.find(sm => sm.session_id === params[0]);
    if (summary) {
      summary.is_confirmed = true;
      return { rows: [summary], rowCount: 1 };
    }
    return { rows: [], rowCount: 0 };
  }

  if (normalized.includes('SELECT COUNT(*) as count FROM summaries')) {
    return { rows: [{ count: inMemoryStore.summaries.length }], rowCount: 1 };
  }

  if (normalized.includes('INSERT INTO summaries')) {
    const id = `sum-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const summary = {
      id,
      session_id: params[0],
      token_number: params[1],
      is_urgent: params[2] === true,
      is_confirmed: params[3] === true,
      encrypted_chief_complaint: params[4],
      encrypted_duration: params[5],
      encrypted_severity: params[6],
      encrypted_location: params[7],
      encrypted_associated_symptoms: params[8],
      encrypted_medicines: params[9],
      encrypted_history: params[10],
      encrypted_readback: params[11],
      created_at: new Date(),
      updated_at: new Date()
    };
    const existingIdx = inMemoryStore.summaries.findIndex(s => s.session_id === summary.session_id);
    if (existingIdx >= 0) {
      inMemoryStore.summaries[existingIdx] = summary;
    } else {
      inMemoryStore.summaries.push(summary);
    }
    return { rows: [summary], rowCount: 1 };
  }

  if (normalized.includes('SELECT') && normalized.includes('FROM summaries')) {
    const sorted = [...inMemoryStore.summaries]
      .sort((a, b) => {
        if (a.is_urgent && !b.is_urgent) return -1;
        if (!a.is_urgent && b.is_urgent) return 1;
        return new Date(b.created_at) - new Date(a.created_at);
      })
      .map(s => {
        const matchingSession = inMemoryStore.sessions.find(ses => ses.id === s.session_id);
        return {
          summary_id: s.id,
          session_id: s.session_id,
          token_number: s.token_number,
          is_urgent: s.is_urgent,
          is_confirmed: s.is_confirmed,
          encrypted_chief_complaint: s.encrypted_chief_complaint,
          encrypted_duration: s.encrypted_duration,
          encrypted_severity: s.encrypted_severity,
          encrypted_location: s.encrypted_location,
          encrypted_associated_symptoms: s.encrypted_associated_symptoms,
          encrypted_medicines: s.encrypted_medicines,
          encrypted_history: s.encrypted_history,
          created_at: s.created_at,
          intake_language: matchingSession ? matchingSession.language : 'hi',
          session_status: matchingSession ? matchingSession.status : 'active',
          is_sample: Boolean(matchingSession?.is_sample)
        };
      });
    return { rows: sorted, rowCount: sorted.length };
  }

  return { rows: [], rowCount: 0 };
}

module.exports = {
  pool,
  query,
  checkConnection,
  getIsConnected: () => isPgConnected,
  getActiveStore: () => (isPgConnected ? 'postgres' : 'memory')
};
