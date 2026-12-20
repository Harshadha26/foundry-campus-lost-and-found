const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const fs = require('fs');
const { config } = require('./config/env');
const db = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const itemRoutes = require('./routes/itemRoutes');
const userRoutes = require('./routes/userRoutes');
const { apiLimiter } = require('./middleware/rateLimit');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  // Security headers (allow cross-origin images from uploads/ in local dev)
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  // CORS restricted to configured frontend origins
  const allowedOrigins = config.clientUrl
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin) return cb(null, true);
        if (allowedOrigins.includes(origin)) return cb(null, true);
        return cb(new Error('CORS origin not allowed'));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser());

  // Serve local development uploads safely if folder exists
  if (!fs.existsSync(config.uploadsDir)) {
    fs.mkdirSync(config.uploadsDir, { recursive: true });
  }
  app.use(
    '/uploads',
    express.static(config.uploadsDir, {
      dotfiles: 'ignore',
      index: false,
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Cache-Control', 'public, max-age=86400');
      },
    })
  );

  // Rate limit API endpoints
  app.use('/api', apiLimiter);

  // Health endpoint
  app.get('/api/health', async (_req, res) => {
    try {
      const dbTime = await db.testConnection();
      return res.status(200).json({
        success: true,
        status: 'ok',
        service: 'foundry-api',
        storage: config.hasSupabaseStorage ? 'supabase' : 'local-dev-fallback',
        currency: config.defaultCurrency,
        databaseTime: dbTime,
      });
    } catch (err) {
      return res.status(503).json({
        success: false,
        status: 'degraded',
        message: 'Database connection unavailable. Check DATABASE_URL in backend/.env.',
      });
    }
  });

  // REST API routes
  app.use('/api/auth', authRoutes);
  app.use('/api/items', itemRoutes);
  app.use('/api/users', userRoutes);

  // Error handlers
  app.use('/api', notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
