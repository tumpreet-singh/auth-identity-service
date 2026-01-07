const jwt = require('jsonwebtoken');

const ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'access-secret';
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'refresh-secret';
const ACCESS_EXPIRES = process.env.ACCESS_TOKEN_EXPIRES_IN || '15m';
const REFRESH_EXPIRES = process.env.REFRESH_TOKEN_EXPIRES_IN || '7d';

function ensurePayload(payload) {
  const { userId, role, sessionId } = payload || {};
  if (!userId || !role || !sessionId) {
    throw new Error('Payload must include userId, role, and sessionId');
  }
  return { userId, role, sessionId };
}

function generateAccessToken(payload) {
  const tokenPayload = ensurePayload(payload);
  return jwt.sign(tokenPayload, ACCESS_SECRET, { expiresIn: ACCESS_EXPIRES });
}

function generateRefreshToken(payload) {
  const tokenPayload = ensurePayload(payload);
  return jwt.sign(tokenPayload, REFRESH_SECRET, { expiresIn: REFRESH_EXPIRES });
}

module.exports = { generateAccessToken, generateRefreshToken };
