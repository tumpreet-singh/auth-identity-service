const express = require('express');
const router = express.Router();
const controller = require('./auth.controller');
const { validate, loginSchema, registerSchema } = require('./auth.validation');
const { passwordResetRequestSchema, passwordResetSchema } = require('./auth.validation');
const { loginLimiter, registerLimiter, refreshLimiter } = require('../../middlewares/rateLimit.middleware');

router.post('/register', registerLimiter, validate(registerSchema), controller.handleRegister);
router.post('/login', loginLimiter, validate(loginSchema), controller.handleLogin);
router.post('/refresh', refreshLimiter, controller.handleRefresh);
router.post('/logout', controller.handleLogout);
router.get('/verify-email', controller.handleVerifyEmail);
router.post('/request-password-reset', validate(passwordResetRequestSchema), controller.handleRequestPasswordReset);
router.post('/reset-password', validate(passwordResetSchema), controller.handleResetPassword);

module.exports = router;
