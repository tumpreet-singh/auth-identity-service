const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const { Schema } = mongoose;

const SALT_ROUNDS = 12;

const userSchema = new Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      index: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      select: false,
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    role: {
      type: String,
      enum: ['USER', 'ADMIN'],
      default: 'USER',
    },
    failedLoginAttempts: {
      type: Number,
      default: 0,
    },
    lockUntil: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

// Clean JSON output: remove password and __v
userSchema.set('toJSON', {
  transform: function (doc, ret) {
    delete ret.password;
    delete ret.__v;
    return ret;
  },
});

// Instance method: compare plain password with hashed password
userSchema.methods.comparePassword = async function (plainPassword) {
  if (!this.password) return false;
  try {
    return await bcrypt.compare(plainPassword, this.password);
  } catch (err) {
    return false;
  }
};

// Instance method: whether account is currently locked
userSchema.methods.isAccountLocked = function () {
  if (!this.lockUntil) return false;
  return this.lockUntil > Date.now();
};

// Constants for locking policy
const MAX_FAILED_LOGIN = 5;
const LOCK_TIME = 15 * 60 * 1000; // 15 minutes in ms

// Increment failed login attempts and set lockUntil when threshold reached
userSchema.methods.incrementFailedLogin = async function () {
  this.failedLoginAttempts = (this.failedLoginAttempts || 0) + 1;
  if (this.failedLoginAttempts >= MAX_FAILED_LOGIN && (!this.lockUntil || this.lockUntil < Date.now())) {
    this.lockUntil = new Date(Date.now() + LOCK_TIME);
  }
  return this.save();
};

// Reset failed login counters (e.g., on successful login)
userSchema.methods.resetFailedLogin = async function () {
  this.failedLoginAttempts = 0;
  this.lockUntil = null;
  return this.save();
};

// Pre-save hook: hash password if modified
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  try {
    const salt = await bcrypt.genSalt(SALT_ROUNDS);
    this.password = await bcrypt.hash(this.password, salt);
    return next();
  } catch (err) {
    return next(err);
  }
});

module.exports = mongoose.model('User', userSchema);
