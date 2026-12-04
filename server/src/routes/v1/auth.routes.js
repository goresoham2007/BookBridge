import { Router } from 'express';
import * as authController from '../../controllers/auth.controller.js';
import { requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { verifyCaptcha } from '../../middleware/captcha.js';
import {
  loginLimiter,
  passwordResetLimiter,
  registerLimiter,
} from '../../middleware/rateLimiters.js';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from '../../validators/auth.validator.js';

const router = Router();

router.post(
  '/register',
  registerLimiter,
  verifyCaptcha,
  validate({ body: registerSchema }),
  authController.register
);
router.post(
  '/login',
  loginLimiter,
  verifyCaptcha,
  validate({ body: loginSchema }),
  authController.login
);
router.post('/refresh', authController.refresh);
router.post('/logout', authController.logout);
router.get('/me', requireAuth, authController.me);

router.post('/verify-email', validate({ body: verifyEmailSchema }), authController.verifyEmail);
router.post('/resend-verification', requireAuth, passwordResetLimiter, authController.resendVerification);

router.post(
  '/forgot-password',
  passwordResetLimiter,
  validate({ body: forgotPasswordSchema }),
  authController.forgotPassword
);
router.post(
  '/reset-password',
  passwordResetLimiter,
  validate({ body: resetPasswordSchema }),
  authController.resetPassword
);
router.patch(
  '/change-password',
  requireAuth,
  validate({ body: changePasswordSchema }),
  authController.changePassword
);

router.get('/providers', authController.getProviders);
router.get('/google', authController.googleRedirect);
router.get('/google/callback', authController.googleCallback);

export default router;
