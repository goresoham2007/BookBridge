import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

function createAuthLimiter(max, windowMs, message) {
  return rateLimit({
    windowMs,
    max: env.NODE_ENV === 'test' ? 1000 : max,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      error: {
        code: 'RATE_LIMITED',
        message,
      },
    },
  });
}

export const loginLimiter = createAuthLimiter(
  10,
  15 * 60 * 1000,
  'Too many login attempts. Please wait 15 minutes and try again.'
);

export const registerLimiter = createAuthLimiter(
  8,
  60 * 60 * 1000,
  'Too many registration attempts from this IP. Please try again later.'
);

export const passwordResetLimiter = createAuthLimiter(
  5,
  60 * 60 * 1000,
  'Too many password reset requests. Please try again later.'
);

export const requestCreateLimiter = createAuthLimiter(
  20,
  60 * 60 * 1000,
  'Too many book requests sent recently. Please try again later.'
);
