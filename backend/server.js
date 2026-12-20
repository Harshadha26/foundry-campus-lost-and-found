const { config, assertStartupConfig } = require('./config/env');
const db = require('./config/db');
const { createApp } = require('./app');

async function start() {
  try {
    assertStartupConfig();
  } catch (err) {
    console.error(`[Startup Error] ${err.message}`);
    process.exit(1);
  }

  const app = createApp();

  try {
    await db.testConnection();
    console.log('[DB] Connected to PostgreSQL successfully.');
  } catch (err) {
    console.warn(
      `[DB Warning] Could not connect to PostgreSQL yet: ${err.message}\n` +
      `Check DATABASE_URL and DATABASE_SSL in backend/.env and ensure database/schema.sql has been executed.`
    );
  }

  const server = app.listen(config.port, () => {
    console.log(`\n========================================`);
    console.log(`  FOUNDRY API running on http://localhost:${config.port}`);
    console.log(`  Environment : ${config.nodeEnv}`);
    console.log(`  CORS Origin : ${config.clientUrl}`);
    console.log(
      `  Image Store : ${
        config.hasSupabaseStorage
          ? `Supabase Storage (bucket: ${config.supabaseStorageBucket})`
          : 'Local uploads/ fallback (add SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY for Supabase Storage)'
      }`
    );
    console.log(`========================================\n`);
  });

  const shutdown = async (signal) => {
    console.log(`\n[Server] Received ${signal}. Closing gracefully...`);
    server.close(async () => {
      await db.closePool();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start();
