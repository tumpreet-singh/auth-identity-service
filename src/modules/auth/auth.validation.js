const { z } = require('zod');

const passwordRegexUpper = /[A-Z]/;
const passwordRegexLower = /[a-z]/;
const passwordRegexNumber = /[0-9]/;
const passwordRegexSpecial = /[^A-Za-z0-9]/;

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(passwordRegexUpper, 'Password must contain at least one uppercase letter')
  .regex(passwordRegexLower, 'Password must contain at least one lowercase letter')
  .regex(passwordRegexNumber, 'Password must contain at least one number')
  .regex(passwordRegexSpecial, 'Password must contain at least one special character');

const registerSchema = z.object({
  email: z.string().email(),
  password: passwordSchema,
});

const loginSchema = z.object({
  email: z.string().email(),
  password: passwordSchema,
});

const passwordResetRequestSchema = z.object({
  email: z.string().email(),
});

const passwordResetSchema = z.object({
  token: z.string().min(1),
  password: passwordSchema,
});

function validate(schema) {
  return (req, res, next) => {
    try {
      req.body = schema.parse(req.body);
      return next();
    } catch (err) {
      return res.status(400).json({ error: err.errors || err.message });
    }
  };
}

module.exports = { registerSchema, loginSchema, passwordResetRequestSchema, passwordResetSchema, validate };

