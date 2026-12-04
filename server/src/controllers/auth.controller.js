import { asyncHandler } from '../utils/asyncHandler.js';
import { env, primaryClientUrl } from '../config/env.js';
import {
  changeUserPassword,
  clearAuthCookies,
  getGoogleOAuthUrl,
  handleGoogleOAuthCallback,
  issueAuthTokensAndCookies,
  loginUser,
  refreshUserSession,
  registerUser,
  requestPasswordReset,
  resendUserVerification,
  resetUserPassword,
  sanitizeUserOutput,
  verifyUserEmail,
} from '../services/auth.service.js';

export const register = asyncHandler(async (req, res) => {
  const { user, devVerificationToken } = await registerUser(req.body);
  issueAuthTokensAndCookies(res, user);

  res.status(201).json({
    success: true,
    message: 'Account created. Please check your email to verify your address.',
    data: {
      user: sanitizeUserOutput(user),
      ...(devVerificationToken ? { devVerificationToken } : {}),
    },
  });
});

export const login = asyncHandler(async (req, res) => {
  const user = await loginUser(req.body);
  issueAuthTokensAndCookies(res, user);

  res.status(200).json({
    success: true,
    message: 'Signed in successfully',
    data: { user: sanitizeUserOutput(user) },
  });
});

export const refresh = asyncHandler(async (req, res) => {
  const user = await refreshUserSession(req.cookies?.bb_refresh);
  issueAuthTokensAndCookies(res, user);

  res.status(200).json({
    success: true,
    data: { user: sanitizeUserOutput(user) },
  });
});

export const logout = asyncHandler(async (_req, res) => {
  clearAuthCookies(res);
  res.status(200).json({
    success: true,
    message: 'Signed out successfully',
  });
});

export const me = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: { user: sanitizeUserOutput(req.user) },
  });
});

export const verifyEmail = asyncHandler(async (req, res) => {
  const user = await verifyUserEmail(req.body.token);
  res.status(200).json({
    success: true,
    message: 'Email verified successfully',
    data: { user: sanitizeUserOutput(user) },
  });
});

export const resendVerification = asyncHandler(async (req, res) => {
  const result = await resendUserVerification(req.user.id);
  res.status(200).json({
    success: true,
    message: 'Verification email sent',
    ...(result.devVerificationToken ? { data: result } : {}),
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const result = await requestPasswordReset(req.body.email);
  res.status(200).json({
    success: true,
    message: 'If an account with that email exists, a password reset link has been sent.',
    ...(result.devResetToken ? { data: result } : {}),
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  await resetUserPassword(req.body);
  clearAuthCookies(res);
  res.status(200).json({
    success: true,
    message: 'Password reset successfully. Please sign in with your new password.',
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  const user = await changeUserPassword(req.user.id, req.body);
  issueAuthTokensAndCookies(res, user);
  res.status(200).json({
    success: true,
    message: 'Password updated successfully',
    data: { user: sanitizeUserOutput(user) },
  });
});

export const googleRedirect = asyncHandler(async (_req, res) => {
  const url = getGoogleOAuthUrl();
  res.redirect(url);
});

export const googleCallback = asyncHandler(async (req, res) => {
  const user = await handleGoogleOAuthCallback(req.query.code);
  issueAuthTokensAndCookies(res, user);
  res.redirect(`${primaryClientUrl}/`);
});

export const getProviders = asyncHandler(async (_req, res) => {
  res.status(200).json({
    success: true,
    data: {
      google: Boolean(
        env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && env.GOOGLE_CALLBACK_URL
      ),
    },
  });
});
