const Session = require('./session.model');
const { v4: uuidv4 } = require('uuid');

async function createSession({ userId, userAgent, ipAddress, sessionId } = {}) {
  const sid = sessionId || uuidv4();
  const session = new Session({ userId, sessionId: sid, userAgent, ipAddress });
  return session.save();
}

async function findSessionBySessionId(sessionId) {
  return Session.findOne({ sessionId });
}

// Alias to match requested API
async function findSessionById(sessionId) {
  return findSessionBySessionId(sessionId);
}

async function invalidateSession(sessionId) {
  return Session.findOneAndUpdate({ sessionId }, { isValid: false }, { new: true });
}

async function findSessionsByUser(userId) {
  return Session.find({ userId, isValid: true }).sort({ createdAt: -1 });
}

module.exports = { createSession, findSessionById, findSessionBySessionId, invalidateSession, findSessionsByUser };
