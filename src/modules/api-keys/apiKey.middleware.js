const apiKeyService = require('./apiKey.service');

module.exports = async function apiKeyMiddleware(req, res, next) {
  const rawKey = req.get('x-api-key') || req.headers['x-api-key'];
  if (!rawKey) return res.status(401).json({ error: 'Missing API key' });

  try {
    const result = await apiKeyService.validateKey(rawKey);
    if (!result) return res.status(401).json({ error: 'Invalid API key' });

    req.apiKey = { id: result.id, owner: result.owner, permissions: result.permissions };
    return next();
  } catch (err) {
    return next(err);
  }
};
