const { AppError } = require('../utils/constants');
const { AUTH_COOKIE_NAME, verifyAuthToken } = require('../utils/token');
const userModel = require('../models/userModel');

function extractToken(req) {
  if (req.cookies && req.cookies[AUTH_COOKIE_NAME]) {
    return req.cookies[AUTH_COOKIE_NAME];
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    return token || null;
  }
  return null;
}

async function requireAuth(req, _res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      return next(new AppError('Authentication required. Please log in to continue.', 401));
    }

    const payload = verifyAuthToken(token);
    const user = await userModel.findById(payload.sub);
    if (!user) {
      return next(new AppError('Your session is no longer valid. Please log in again.', 401));
    }

    req.user = user;
    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new AppError('Your session has expired. Please log in again.', 401));
    }
    return next(new AppError('Invalid authentication token. Please log in again.', 401));
  }
}

async function optionalAuth(req, _res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      req.user = null;
      return next();
    }
    const payload = verifyAuthToken(token);
    const user = await userModel.findById(payload.sub);
    req.user = user || null;
    return next();
  } catch {
    req.user = null;
    return next();
  }
}

module.exports = {
  requireAuth,
  optionalAuth,
};
