const fs = require('fs');
const path = require('path');
const { config } = require('../config/env');
const db = require('../config/db');

async function initDatabase() {
  if (!config.databaseUrl) {
    console.error(
      '[DB Init Error] DATABASE_URL is missing. Copy backend/.env.example to backend/.env and set your PostgreSQL/Supabase URI.'
    );
    process.exit(1);
  }

  const schemaPath = path.resolve(__dirname, '..', '..', 'database', 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');

  console.log(`[DB Init] Applying schema from ${schemaPath}...`);
  try {
    await db.query(sql);
    console.log('[DB Init] Schema applied successfully! Tables "users" and "lost_items" are ready.');
  } catch (err) {
    console.error('[DB Init Error] Failed to apply schema:', err.message);
    process.exitCode = 1;
  } finally {
    await db.closePool();
  }
}

initDatabase();
