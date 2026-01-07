const User = require('./user.model');

async function createUser({ email, password, ...rest }) {
  if (!email || !password) throw new Error('Email and password are required');

  const existing = await User.findOne({ email });
  if (existing) throw new Error('User already exists');

  const user = new User({ email, password, ...rest });
  return user.save();
}

async function findUserByEmail(email, { withPassword = false } = {}) {
  if (withPassword) return User.findOne({ email }).select('+password');
  return User.findOne({ email });
}

async function findById(id) {
  return User.findById(id);
}

async function incrementFailedLogin(userOrId) {
  let user = userOrId;
  if (!user) throw new Error('User is required');

  if (!user._id) {
    user = await findById(user);
    if (!user) throw new Error('User not found');
  }

  return user.incrementFailedLogin();
}

async function resetFailedLogin(userOrId) {
  let user = userOrId;
  if (!user) throw new Error('User is required');

  if (!user._id) {
    user = await findById(user);
    if (!user) throw new Error('User not found');
  }

  return user.resetFailedLogin();
}

async function updatePassword(userId, newPassword) {
  const user = await findById(userId);
  if (!user) throw new Error('User not found');
  user.password = newPassword;
  return user.save();
}

module.exports = {
  createUser,
  findUserByEmail,
  findById,
  incrementFailedLogin,
  resetFailedLogin,
  updatePassword,
};
