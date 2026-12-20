const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const NODE_ENV = process.env.NODE_ENV || 'development';
const isProduction = NODE_ENV === 'production';

const hasSupabaseStorage = Boolean(
  process.env.SUPABASE_URL &&
  process.env.SUPABASE_SERVICE_ROLE_KEY &&
  !process.env.SUPABASE_URL.includes('YOUR_PROJECT_REF') &&
  !process.env.SUPABASE_SERVICE_ROLE_KEY.includes('your_supabase_')
);

const config = {
  port: Number(process.env.PORT) || 5001,
  nodeEnv: NODE_ENV,
  isProduction,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  databaseUrl: process.env.DATABASE_URL || '',
  databaseSsl: process.env.DATABASE_SSL === 'true',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  supabaseStorageBucket: process.env.SUPABASE_STORAGE_BUCKET || 'lost-items',
  hasSupabaseStorage,
  maxImageSizeMb: Number(process.env.MAX_IMAGE_SIZE_MB) || 5,
  defaultCurrency: process.env.DEFAULT_CURRENCY || '₹',
  uploadsDir: path.resolve(__dirname, '..', 'uploads'),
};

function assertStartupConfig() {
  const missing = [];
  if (!config.databaseUrl) missing.push('DATABASE_URL');
  if (!config.jwtSecret) missing.push('JWT_SECRET');
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables in backend/.env: ${missing.join(', ')}. ` +
      `Copy backend/.env.example to backend/.env and fill in your values.`
    );
  }
  if (config.jwtSecret.length < 16) {
    throw new Error('JWT_SECRET must be at least 16 characters long (32+ recommended).');
  }
}

module.exports = { config, assertStartupConfig };
