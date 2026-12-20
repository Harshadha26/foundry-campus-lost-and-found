const jwt = require('jsonwebtoken');
const { config } = require('../config/env');

const AUTH_COOKIE_NAME = 'foundry_token';

function signAuthToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      studentId: user.student_id,
    },
    config.jwtSecret,
    {
      expiresIn: config.jwtExpiresIn,
      issuer: 'foundry-api',
      audience: 'foundry-web',
    }
  );
}

function verifyAuthToken(token) {
  return jwt.verify(token, config.jwtSecret, {
    issuer: 'foundry-api',
    audience: 'foundry-web',
  });
}

function setAuthCookie(res, token) {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: config.isProduction ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

function clearAuthCookie(res) {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: config.isProduction ? 'none' : 'lax',
    path: '/',
  });
}

module.exports = {
  AUTH_COOKIE_NAME,
  signAuthToken,
  verifyAuthToken,
  setAuthCookie,
  clearAuthCookie,
};
