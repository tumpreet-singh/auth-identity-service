const jwt = require('jsonwebtoken');
const {
  findUserByEmail,
  incrementFailedLogin,
  resetFailedLogin,
  createUser,
} = require('../users/user.service');
const { createSession, findSessionById, invalidateSession } = require('../sessions/session.service');
const { generateAccessToken, generateRefreshToken } = require('../../utils/token.util');
const { logEvent } = require('../audit-logs/audit.service');
const { createAndSendVerification, findByToken, markUsed } = require('../email-verification/emailToken.service');
const { registerSchema } = require('./auth.validation');

async function login({ email, password }, { userAgent, ipAddress } = {}) {
  // Use loginUser to authenticate and return tokens
  return await loginUser(email, password, { userAgent, ipAddress });
}

async function loginUser(email, password, { userAgent, ipAddress } = {}) {
  const user = await findUserByEmail(email, { withPassword: true });

  if (!user) {
    await logEvent({ userId: null, action: 'LOGIN_FAILED', ipAddress, userAgent, metadata: { email } });
    throw new Error('Invalid credentials');
  }

  if (typeof user.isAccountLocked === 'function' && user.isAccountLocked()) {
    await logEvent({ userId: user._id, action: 'LOGIN_FAILED', ipAddress, userAgent, metadata: { reason: 'ACCOUNT_LOCKED' } });
    throw new Error('Account is locked');
  }

  const passwordMatches = await user.comparePassword(password);
  if (!passwordMatches) {
    await incrementFailedLogin(user);
    await logEvent({ userId: user._id, action: 'LOGIN_FAILED', ipAddress, userAgent });
    throw new Error('Invalid credentials');
  }

  await resetFailedLogin(user);

  // Create a session for this login
  const session = await createSession({ userId: user._id, userAgent, ipAddress });

  const payload = {
    userId: String(user._id),
    role: user.role,
    sessionId: session.sessionId,
  };

  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);

  await logEvent({ userId: user._id, action: 'LOGIN_SUCCESS', ipAddress, userAgent, metadata: { sessionId: session.sessionId } });

  return { user: user.toJSON(), accessToken, refreshToken, session };
}

async function registerUser(data) {
  // Validate input using zod schema
  registerSchema.parse(data);

  const { email, password } = data;

  const user = await createUser({ email, password });

  // Create and send verification email (non-blocking)
  try {
    await createAndSendVerification(user);
  } catch (err) {
    console.error('Failed to send verification email:', err);
  }

  return { id: user._id, email: user.email };
}

async function verifyEmail(token) {
  const doc = await findByToken(token);
  if (!doc) throw new Error('Invalid or expired token');
  if (doc.used) throw new Error('Token already used');
  if (doc.expiresAt < new Date()) throw new Error('Token expired');

  // Mark user's email as verified
  const user = await require('../users/user.service').findById(doc.userId);
  if (!user) throw new Error('User not found');

  user.isEmailVerified = true;
  await user.save();

  await markUsed(doc);
  return true;
}

async function rotateRefreshToken(refreshToken, { userAgent, ipAddress } = {}) {
  try {
    const payload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET || 'refresh-secret');

    const { userId, sessionId } = payload || {};
    if (!userId || !sessionId) throw new Error('Invalid token payload');

    const existingSession = await findSessionById(sessionId);
    if (!existingSession || !existingSession.isValid) throw new Error('Invalid session');

    // Invalidate old session
    await invalidateSession(sessionId);

    // Create new session
    const newSession = await createSession({ userId, userAgent, ipAddress });

    const tokenPayload = {
      userId: String(userId),
      role: payload.role,
      sessionId: newSession.sessionId,
    };

    const accessToken = generateAccessToken(tokenPayload);
    const newRefreshToken = generateRefreshToken(tokenPayload);

    await logEvent({ userId, action: 'TOKEN_REFRESH', ipAddress, userAgent, metadata: { oldSessionId: sessionId, newSessionId: newSession.sessionId } });

    return { accessToken, refreshToken: newRefreshToken, session: newSession };
  } catch (err) {
    throw err;
  }
}

async function logout(refreshToken) {
  try {
    const payload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET || 'refresh-secret');
    const { sessionId, userId } = payload || {};
    if (!sessionId) return false;

    await invalidateSession(sessionId);
    await logEvent({ userId, action: 'LOGOUT', metadata: { sessionId } });
    return true;
  } catch (err) {
    // ignore errors - token may be invalid, still treat as logged out
    return false;
  }
}

module.exports = { login, registerUser, rotateRefreshToken, logout };
