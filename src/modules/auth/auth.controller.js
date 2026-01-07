const { login, registerUser, rotateRefreshToken, logout } = require('./auth.service');
const resetService = require('../password-reset/resetToken.service');

function parseExpiryToMs(str) {
  if (!str) return 7 * 24 * 60 * 60 * 1000; // default 7 days
  const matched = String(str).match(/^(\d+)([smhd])$/);
  if (!matched) return 7 * 24 * 60 * 60 * 1000;
  const value = Number(matched[1]);
  const unit = matched[2];
  switch (unit) {
    case 's':
      return value * 1000;
    case 'm':
      return value * 60 * 1000;
    case 'h':
      return value * 60 * 60 * 1000;
    case 'd':
      return value * 24 * 60 * 60 * 1000;
    default:
      return 7 * 24 * 60 * 60 * 1000;
  }
}

async function handleLogin(req, res, next) {
  try {
    const meta = { userAgent: req.get('User-Agent'), ipAddress: req.ip };
    const { user, accessToken, refreshToken } = await login(req.body, meta);

    const maxAge = parseExpiryToMs(process.env.REFRESH_TOKEN_EXPIRES_IN || '7d');
    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/api/auth/refresh',
      maxAge,
    });

    res.json({ user, accessToken });
  } catch (err) {
    next(err);
  }
}

async function handleRefresh(req, res, next) {
  try {
    const refreshToken = req.cookies && req.cookies.refreshToken;
    if (!refreshToken) return res.status(401).json({ error: 'Missing refresh token' });

    const result = await rotateRefreshToken(refreshToken, {
      userAgent: req.get('User-Agent'),
      ipAddress: req.ip,
    });

    const { accessToken, refreshToken: newRefreshToken } = result;

    const maxAge = parseExpiryToMs(process.env.REFRESH_TOKEN_EXPIRES_IN || '7d');
    res.cookie('refreshToken', newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/api/auth/refresh',
      maxAge,
    });

    res.json({ accessToken });
  } catch (err) {
    next(err);
  }
}

async function handleLogout(req, res, next) {
  try {
    const refreshToken = req.cookies && req.cookies.refreshToken;
    if (!refreshToken) {
      // Nothing to do
      return res.status(204).send();
    }

    await logout(refreshToken);

    res.clearCookie('refreshToken', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/api/auth/refresh',
    });

    res.json({ message: 'Logged out' });
  } catch (err) {
    next(err);
  }
}

async function handleRegister(req, res, next) {
  try {
    const result = await registerUser(req.body);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

async function handleVerifyEmail(req, res, next) {
  try {
    const { token } = req.query;
    if (!token) return res.status(400).json({ error: 'Missing token' });

    await require('./auth.service').verifyEmail(token);
    res.json({ message: 'Email verified' });
  } catch (err) {
    next(err);
  }
}

async function handleRequestPasswordReset(req, res, next) {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Missing email' });

    // find user
    const userService = require('../users/user.service');
    const user = await userService.findUserByEmail(email);
    if (!user) {
      // do not reveal whether user exists
      return res.json({ message: 'If an account exists, a reset email has been sent' });
    }

    await resetService.createResetToken({ userId: user._id });
    res.json({ message: 'If an account exists, a reset email has been sent' });
  } catch (err) {
    next(err);
  }
}

async function handleResetPassword(req, res, next) {
  try {
    const { token, password } = req.body;
    if (!token || !password) return res.status(400).json({ error: 'Missing token or password' });

    await resetService.resetPassword({ token, newPassword: password });
    res.json({ message: 'Password has been reset' });
  } catch (err) {
    next(err);
  }
}

module.exports = { handleLogin, handleRegister, handleRefresh, handleLogout, handleVerifyEmail, handleRequestPasswordReset, handleResetPassword };

