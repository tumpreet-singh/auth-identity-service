const EmailToken = require('./emailToken.model');
const { v4: uuidv4 } = require('uuid');
const { sendEmail } = require('../../utils/email.util');

const EXPIRATION_MS = 24 * 60 * 60 * 1000; // 24 hours

async function createVerificationToken(user) {
  const token = uuidv4();
  const expiresAt = new Date(Date.now() + EXPIRATION_MS);
  const doc = new EmailToken({ userId: user._id, token, expiresAt });
  await doc.save();
  return doc;
}

async function createAndSendVerification(user) {
  const doc = await createVerificationToken(user);
  const verifyUrl = `${process.env.FRONTEND_URL || 'http://localhost:5000'}/api/auth/verify-email?token=${doc.token}`;
  const subject = 'Verify your email';
  const html = `<p>Hi,</p><p>Please verify your email by visiting <a href="${verifyUrl}">${verifyUrl}</a></p>`;
  await sendEmail({ to: user.email, subject, html });
  return doc;
}

async function findByToken(token) {
  return EmailToken.findOne({ token });
}

async function markUsed(tokenDoc) {
  tokenDoc.used = true;
  return tokenDoc.save();
}

module.exports = { createVerificationToken, createAndSendVerification, findByToken, markUsed };
