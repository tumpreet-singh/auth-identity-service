const jwt = require('jsonwebtoken');
const { findSessionById } = require('../modules/sessions/session.service');

module.exports = async function authMiddleware(req, res, next) {
  try {
    const authHeader = req.get('Authorization') || req.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing access token' });
    }

    const token = authHeader.split(' ')[1];
    const payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET || 'access-secret');

    const { userId, role, sessionId } = payload || {};
    if (!userId || !sessionId) return res.status(401).json({ error: 'Invalid token payload' });

    const session = await findSessionById(sessionId);
    if (!session || !session.isValid) return res.status(401).json({ error: 'Invalid session' });

    req.user = { id: String(userId), role, sessionId };
    return next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};
