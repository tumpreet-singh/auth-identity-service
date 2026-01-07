const { v4: uuidv4 } = require('uuid');

const ResetToken = require('./resetToken.model');
const userService = require('../users/user.service');
const sessionService = require('../sessions/session.service');
const auditService = require('../audit-logs/audit.service');
const emailUtil = require('../../utils/email.util');

const RESET_TOKEN_TTL_MINUTES = 15;

async function createResetToken({ userId }) {
  const token = uuidv4();
  const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MINUTES * 60 * 1000);

  const doc = await ResetToken.create({ userId, token, expiresAt });

  // send email with token (mocked send)
  const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password?token=${token}`;
  await emailUtil.sendEmail({
    to: (await userService.findById(userId)).email,
    subject: 'Password reset',
    text: `Reset your password using this link: ${resetUrl}`,
  });

  await auditService.logEvent({ userId, action: 'PASSWORD_RESET_REQUEST' });

  return doc;
}

async function findValidToken(token) {
  if (!token) return null;
  const doc = await ResetToken.findOne({ token });
  if (!doc) return null;
  if (doc.used) return null;
  if (doc.expiresAt < new Date()) return null;
  return doc;
}

async function markTokenUsed(token) {
  return ResetToken.findOneAndUpdate({ token }, { used: true }, { new: true });
}

async function resetPassword({ token, newPassword }) {
  const doc = await findValidToken(token);
  if (!doc) throw new Error('Invalid or expired token');

  // update user password
  const user = await userService.findById(doc.userId);
  if (!user) throw new Error('User not found');

  await userService.updatePassword(user.id || user._id, newPassword);

  // invalidate all sessions for this user
  const sessions = await sessionService.findSessionsByUser(user._id || user.id);
  await Promise.all(sessions.map((s) => sessionService.invalidateSession(s.sessionId || s._id)));

  // mark token as used
  await markTokenUsed(token);

  await auditService.logEvent({ userId: user._id || user.id, action: 'PASSWORD_RESET' });

  return true;
}

module.exports = {
  createResetToken,
  findValidToken,
  markTokenUsed,
  resetPassword,
};
