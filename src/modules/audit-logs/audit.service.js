const AuditLog = require('./audit.model');

async function logEvent({ userId = null, action, ipAddress, userAgent, metadata = {} }) {
  if (!action) throw new Error('Action is required for audit log');

  const entry = new AuditLog({ userId, action, ipAddress, userAgent, metadata });
  return entry.save();
}

module.exports = { logEvent };
