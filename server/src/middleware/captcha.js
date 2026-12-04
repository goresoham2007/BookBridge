import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

export async function verifyCaptcha(req, _res, next) {
  if (!env.CAPTCHA_SECRET_KEY || env.NODE_ENV === 'test') {
    return next();
  }

  const token = req.body?.captchaToken;
  if (!token) {
    return next(new AppError('CAPTCHA verification is required', 400, 'CAPTCHA_REQUIRED'));
  }

  try {
    const form = new URLSearchParams();
    form.append('secret', env.CAPTCHA_SECRET_KEY);
    form.append('response', token);
    if (req.ip) form.append('remoteip', req.ip);

    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: form,
    });
    const result = await response.json();
    if (!result.success) {
      return next(new AppError('CAPTCHA verification failed', 400, 'CAPTCHA_FAILED'));
    }
    return next();
  } catch {
    return next(new AppError('Unable to verify CAPTCHA right now', 503, 'CAPTCHA_ERROR'));
  }
}
