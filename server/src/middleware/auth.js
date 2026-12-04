import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';

function extractAccessToken(req) {
  if (req.cookies?.bb_access) {
    return req.cookies.bb_access;
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

async function resolveUserFromToken(token) {
  const payload = jwt.verify(token, env.JWT_ACCESS_SECRET);
  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    include: { profile: true },
  });

  if (!user || user.deletedAt || user.status === 'DELETED') {
    throw new AppError('Account no longer exists', 401, 'UNAUTHORIZED');
  }
  if (user.tokenVersion !== payload.tv) {
    throw new AppError('Session expired, please log in again', 401, 'SESSION_REVOKED');
  }
  if (user.status === 'BANNED') {
    throw new AppError('Your account has been banned', 403, 'ACCOUNT_BANNED');
  }
  if (user.status === 'SUSPENDED') {
    throw new AppError('Your account is currently suspended', 403, 'ACCOUNT_SUSPENDED');
  }

  return user;
}

export async function requireAuth(req, _res, next) {
  try {
    const token = extractAccessToken(req);
    if (!token) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    req.user = await resolveUserFromToken(token);
    next();
  } catch (err) {
    if (err instanceof AppError) {
      return next(err);
    }
    return next(new AppError('Invalid or expired session', 401, 'INVALID_TOKEN'));
  }
}

export async function optionalAuth(req, _res, next) {
  try {
    const token = extractAccessToken(req);
    if (token) {
      req.user = await resolveUserFromToken(token);
    }
  } catch {
    // Optional auth silently continues as guest when token is invalid/missing
  }
  next();
}

export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
    }
    const role = req.user.role;
    const isAllowed =
      allowedRoles.includes(role) ||
      (role === 'BOTH' && (allowedRoles.includes('DONOR') || allowedRoles.includes('RECEIVER'))) ||
      role === 'ADMIN';

    if (!isAllowed) {
      return next(new AppError('Insufficient permissions for this action', 403, 'FORBIDDEN'));
    }
    next();
  };
}

export function requireAdmin(req, _res, next) {
  if (!req.user) {
    return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
  }
  if (req.user.role !== 'ADMIN') {
    return next(new AppError('Admin access required', 403, 'FORBIDDEN'));
  }
  next();
}

export function requireVerifiedEmail(req, _res, next) {
  if (!req.user) {
    return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
  }
  if (!req.user.isEmailVerified) {
    return next(
      new AppError('Please verify your email address before continuing', 403, 'EMAIL_NOT_VERIFIED')
    );
  }
  next();
}
