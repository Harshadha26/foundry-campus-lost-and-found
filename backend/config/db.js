const { Pool } = require('pg');
const { config } = require('./env');

let pool = null;

function getPool() {
  if (pool) return pool;

  if (!config.databaseUrl) {
    throw new Error('DATABASE_URL is not configured in backend/.env');
  }

  pool = new Pool({
    connectionString: config.databaseUrl,
    ssl: config.databaseSsl ? { rejectUnauthorized: false } : false,
    max: 15,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  });

  pool.on('error', (err) => {
    console.error('[DB] Unexpected idle client error:', err.message);
  });

  return pool;
}

/**
 * Allows automated test suites to inject a test pool (e.g., isolated test DB).
 */
function setPool(customPool) {
  pool = customPool;
}

async function query(text, params) {
  return getPool().query(text, params);
}

async function closePool() {
  if (pool && typeof pool.end === 'function') {
    await pool.end();
    pool = null;
  }
}

async function testConnection() {
  const res = await query('SELECT NOW() AS now');
  return res.rows[0]?.now;
}

module.exports = {
  getPool,
  setPool,
  query,
  closePool,
  testConnection,
};
