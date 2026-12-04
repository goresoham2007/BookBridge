import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { sendPasswordResetEmail, sendVerificationEmail } from '../config/mailer.js';

function hashToken(rawToken) {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function generateRandomToken() {
  return crypto.randomBytes(32).toString('hex');
}

export function sanitizeUserOutput(user) {
  if (!user) return null;
  const {
    passwordHash,
    emailVerifyTokenHash,
    emailVerifyExpiresAt,
    passwordResetTokenHash,
    passwordResetExpiresAt,
    tokenVersion,
    ...safeUser
  } = user;
  return {
    ...safeUser,
    hasPassword: Boolean(passwordHash),
  };
}

function getCookieBaseOptions() {
  const isProd = env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
    ...(env.COOKIE_DOMAIN && env.COOKIE_DOMAIN !== 'localhost' ? { domain: env.COOKIE_DOMAIN } : {}),
  };
}

export function issueAuthTokensAndCookies(res, user) {
  const accessToken = jwt.sign(
    { sub: user.id, role: user.role, tv: user.tokenVersion },
    env.JWT_ACCESS_SECRET,
    { expiresIn: env.JWT_ACCESS_EXPIRES_IN }
  );

  const refreshToken = jwt.sign(
    { sub: user.id, tv: user.tokenVersion, type: 'refresh' },
    env.JWT_REFRESH_SECRET,
    { expiresIn: env.JWT_REFRESH_EXPIRES_IN }
  );

  const base = getCookieBaseOptions();
  res.cookie('bb_access', accessToken, { ...base, maxAge: 15 * 60 * 1000 });
  res.cookie('bb_refresh', refreshToken, { ...base, maxAge: 7 * 24 * 60 * 60 * 1000 });

  return { accessToken, refreshToken };
}

export function clearAuthCookies(res) {
  const base = getCookieBaseOptions();
  res.clearCookie('bb_access', base);
  res.clearCookie('bb_refresh', base);
}

export async function registerUser({ email, password, fullName, role, accountKind, city }) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new AppError('An account with this email already exists', 409, 'EMAIL_EXISTS');
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const rawVerifyToken = generateRandomToken();
  const verifyHash = hashToken(rawVerifyToken);
  const verifyExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);

  let matchedLocation = null;
  if (city) {
    matchedLocation = await prisma.location.findFirst({
      where: { city: { equals: city, mode: 'insensitive' }, isActive: true },
    });
  }

  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      role,
      status: 'ACTIVE',
      isEmailVerified: false,
      emailVerifyTokenHash: verifyHash,
      emailVerifyExpiresAt: verifyExpires,
      profile: {
        create: {
          fullName,
          accountKind,
          city: matchedLocation?.city || city || null,
          locationId: matchedLocation?.id || null,
          latitude: matchedLocation?.latitude || null,
          longitude: matchedLocation?.longitude || null,
        },
      },
    },
    include: { profile: true },
  });

  await sendVerificationEmail({ to: user.email, fullName, token: rawVerifyToken }).catch(() => {});

  return {
    user,
    devVerificationToken: env.NODE_ENV === 'test' ? rawVerifyToken : undefined,
  };
}

export async function loginUser({ email, password }) {
  const user = await prisma.user.findUnique({
    where: { email },
    include: { profile: true },
  });

  if (!user || !user.passwordHash || user.deletedAt || user.status === 'DELETED') {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  if (user.status === 'BANNED') {
    throw new AppError('This account has been banned', 403, 'ACCOUNT_BANNED');
  }
  if (user.status === 'SUSPENDED') {
    throw new AppError('This account is currently suspended', 403, 'ACCOUNT_SUSPENDED');
  }

  const isValid = await bcrypt.compare(password, user.passwordHash);
  if (!isValid) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
    include: { profile: true },
  });

  return updated;
}

export async function refreshUserSession(refreshToken) {
  if (!refreshToken) {
    throw new AppError('Refresh token missing', 401, 'UNAUTHORIZED');
  }
  let payload;
  try {
    payload = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET);
  } catch {
    throw new AppError('Invalid or expired refresh token', 401, 'INVALID_TOKEN');
  }

  if (payload.type !== 'refresh') {
    throw new AppError('Invalid token type', 401, 'INVALID_TOKEN');
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    include: { profile: true },
  });

  if (!user || user.deletedAt || user.status === 'DELETED' || user.status === 'BANNED' || user.status === 'SUSPENDED') {
    throw new AppError('Account unavailable', 401, 'UNAUTHORIZED');
  }
  if (user.tokenVersion !== payload.tv) {
    throw new AppError('Session has been revoked', 401, 'SESSION_REVOKED');
  }

  return user;
}

export async function verifyUserEmail(rawToken) {
  const tokenHash = hashToken(rawToken);
  const user = await prisma.user.findFirst({
    where: {
      emailVerifyTokenHash: tokenHash,
      emailVerifyExpiresAt: { gt: new Date() },
      deletedAt: null,
    },
    include: { profile: true },
  });

  if (!user) {
    throw new AppError('Verification link is invalid or has expired', 400, 'INVALID_OR_EXPIRED_TOKEN');
  }

  return prisma.user.update({
    where: { id: user.id },
    data: {
      isEmailVerified: true,
      emailVerifyTokenHash: null,
      emailVerifyExpiresAt: null,
    },
    include: { profile: true },
  });
}

export async function resendUserVerification(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { profile: true },
  });

  if (!user) {
    throw new AppError('User not found', 404, 'NOT_FOUND');
  }
  if (user.isEmailVerified) {
    throw new AppError('Email is already verified', 400, 'ALREADY_VERIFIED');
  }

  const rawVerifyToken = generateRandomToken();
  await prisma.user.update({
    where: { id: user.id },
    data: {
      emailVerifyTokenHash: hashToken(rawVerifyToken),
      emailVerifyExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
  });

  await sendVerificationEmail({
    to: user.email,
    fullName: user.profile?.fullName || 'Reader',
    token: rawVerifyToken,
  }).catch(() => {});

  return { devVerificationToken: env.NODE_ENV === 'test' ? rawVerifyToken : undefined };
}

export async function requestPasswordReset(email) {
  const user = await prisma.user.findUnique({
    where: { email },
    include: { profile: true },
  });

  if (!user || user.deletedAt || user.status === 'BANNED' || user.status === 'DELETED') {
    return { devResetToken: undefined };
  }

  const rawResetToken = generateRandomToken();
  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordResetTokenHash: hashToken(rawResetToken),
      passwordResetExpiresAt: new Date(Date.now() + 60 * 60 * 1000),
    },
  });

  await sendPasswordResetEmail({
    to: user.email,
    fullName: user.profile?.fullName || 'Reader',
    token: rawResetToken,
  }).catch(() => {});

  return { devResetToken: env.NODE_ENV === 'test' ? rawResetToken : undefined };
}

export async function resetUserPassword({ token, newPassword }) {
  const tokenHash = hashToken(token);
  const user = await prisma.user.findFirst({
    where: {
      passwordResetTokenHash: tokenHash,
      passwordResetExpiresAt: { gt: new Date() },
      deletedAt: null,
    },
  });

  if (!user) {
    throw new AppError('Password reset link is invalid or has expired', 400, 'INVALID_OR_EXPIRED_TOKEN');
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash,
      passwordResetTokenHash: null,
      passwordResetExpiresAt: null,
      tokenVersion: { increment: 1 },
    },
  });
}

export async function changeUserPassword(userId, { currentPassword, newPassword }) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { profile: true },
  });

  if (!user) {
    throw new AppError('User not found', 404, 'NOT_FOUND');
  }

  if (user.passwordHash) {
    if (!currentPassword) {
      throw new AppError('Current password is required', 400, 'CURRENT_PASSWORD_REQUIRED');
    }
    const matches = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!matches) {
      throw new AppError('Current password is incorrect', 400, 'INVALID_PASSWORD');
    }
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  return prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash,
      tokenVersion: { increment: 1 },
    },
    include: { profile: true },
  });
}

export function getGoogleOAuthUrl() {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET || !env.GOOGLE_CALLBACK_URL) {
    throw new AppError('Google OAuth is not configured on this server', 501, 'OAUTH_NOT_CONFIGURED');
  }
  const params = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: env.GOOGLE_CALLBACK_URL,
    response_type: 'code',
    scope: 'openid email profile',
    access_type: 'offline',
    prompt: 'select_account',
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

export async function handleGoogleOAuthCallback(code) {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET || !env.GOOGLE_CALLBACK_URL) {
    throw new AppError('Google OAuth is not configured on this server', 501, 'OAUTH_NOT_CONFIGURED');
  }
  if (!code) {
    throw new AppError('Authorization code missing', 400, 'OAUTH_CODE_MISSING');
  }

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: env.GOOGLE_CALLBACK_URL,
      grant_type: 'authorization_code',
    }),
  });
  const tokenData = await tokenRes.json();
  if (!tokenRes.ok || !tokenData.access_token) {
    throw new AppError('Failed to exchange Google OAuth code', 401, 'OAUTH_FAILED');
  }

  const profileRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });
  const googleProfile = await profileRes.json();
  if (!profileRes.ok || !googleProfile.email) {
    throw new AppError('Failed to retrieve Google account details', 401, 'OAUTH_FAILED');
  }

  const email = googleProfile.email.toLowerCase();
  let user = await prisma.user.findFirst({
    where: { OR: [{ googleId: googleProfile.id }, { email }] },
    include: { profile: true },
  });

  if (user) {
    if (user.deletedAt || user.status === 'BANNED' || user.status === 'SUSPENDED') {
      throw new AppError('Account unavailable', 403, 'ACCOUNT_UNAVAILABLE');
    }
    user = await prisma.user.update({
      where: { id: user.id },
      data: {
        googleId: user.googleId || googleProfile.id,
        isEmailVerified: true,
        lastLoginAt: new Date(),
      },
      include: { profile: true },
    });
  } else {
    user = await prisma.user.create({
      data: {
        email,
        googleId: googleProfile.id,
        role: 'BOTH',
        status: 'ACTIVE',
        isEmailVerified: true,
        lastLoginAt: new Date(),
        profile: {
          create: {
            fullName: googleProfile.name || email.split('@')[0],
            avatarUrl: googleProfile.picture || null,
            accountKind: 'INDIVIDUAL',
          },
        },
      },
      include: { profile: true },
    });
  }

  return user;
}
