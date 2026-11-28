const { Pool } = require('pg');

// Secure database pool with parameterized queries only
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  database: process.env.DB_NAME || 'aarogya_vani',
  user: process.env.DB_USER || 'aarogya_user',
  password: process.env.DB_PASSWORD || 'aarogya_password',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on('error', (err) => {
  // Do NOT log sensitive patient info or credentials
  console.error('[DB Error] Unexpected error on idle database client:', err.message);
});

/**
 * Executes a parameterized SQL query safely
 * Never concatenate unescaped input into SQL strings!
 */
async function query(text, params) {
  const start = Date.now();
  const res = await pool.query(text, params);
  const duration = Date.now() - start;
  if (process.env.NODE_ENV === 'development') {
    console.log('[DB Query] Executed query in %dms', duration);
  }
  return res;
}

module.exports = {
  pool,
  query
};
