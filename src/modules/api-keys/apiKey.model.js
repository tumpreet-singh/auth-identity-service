const mongoose = require('mongoose');

const { Schema } = mongoose;

const apiKeySchema = new Schema(
  {
    key: { type: String, required: true, unique: true }, // stored hashed
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String },
    description: { type: String },
    permissions: { type: [String], default: [] },
    isActive: { type: Boolean, default: true },
    lastUsedAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ApiKey', apiKeySchema);
