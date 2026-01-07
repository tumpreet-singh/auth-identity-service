const crypto = require('crypto');
const ApiKey = require('./apiKey.model');

const HASH_SECRET = process.env.API_KEY_HASH_SECRET || 'default_api_key_secret';

function hashKey(raw) {
  return crypto.createHmac('sha256', HASH_SECRET).update(raw).digest('hex');
}

async function createApiKey({ owner, permissions = [], name, description } = {}) {
  const raw = crypto.randomBytes(32).toString('hex');
  const hashed = hashKey(raw);
  const doc = await ApiKey.create({ key: hashed, owner, permissions, name, description });
  return { id: doc._id, key: raw, createdAt: doc.createdAt };
}

async function validateKey(rawKey) {
  if (!rawKey) return null;
  const hashed = hashKey(rawKey);
  const doc = await ApiKey.findOne({ key: hashed, isActive: true });
  if (!doc) return null;
  doc.lastUsedAt = new Date();
  await doc.save();
  return { id: doc._id, owner: doc.owner, permissions: doc.permissions };
}

async function revokeKeyById(id) {
  return ApiKey.findByIdAndUpdate(id, { isActive: false }, { new: true });
}

async function revokeKeyByRaw(rawKey) {
  const hashed = hashKey(rawKey);
  return ApiKey.findOneAndUpdate({ key: hashed }, { isActive: false }, { new: true });
}

async function listKeysByOwner(ownerId) {
  return ApiKey.find({ owner: ownerId }).select('-key');
}

module.exports = { createApiKey, validateKey, revokeKeyById, revokeKeyByRaw, listKeysByOwner };
