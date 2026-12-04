import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { logger } from '../config/logger.js';

function parseCookies(cookieHeader = '') {
  const cookies = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    if (key) cookies[key] = val;
  }
  return cookies;
}

async function authenticateSocket(socket, next) {
  try {
    const cookies = parseCookies(socket.handshake.headers?.cookie || '');
    const token = cookies.bb_access || socket.handshake.auth?.token;
    if (!token) {
      return next(new Error('UNAUTHORIZED'));
    }

    const payload = jwt.verify(token, env.JWT_ACCESS_SECRET);
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        role: true,
        status: true,
        tokenVersion: true,
        deletedAt: true,
        profile: { select: { fullName: true, avatarUrl: true } },
      },
    });

    if (
      !user ||
      user.deletedAt ||
      user.status === 'DELETED' ||
      user.status === 'BANNED' ||
      user.status === 'SUSPENDED' ||
      user.tokenVersion !== payload.tv
    ) {
      return next(new Error('UNAUTHORIZED'));
    }

    socket.user = user;
    return next();
  } catch {
    return next(new Error('UNAUTHORIZED'));
  }
}

export function registerSocketNamespaces(io) {
  const notificationsNs = io.of('/notifications');
  notificationsNs.use(authenticateSocket);

  notificationsNs.on('connection', (socket) => {
    const userId = socket.user.id;
    socket.join(`user:${userId}`);
    logger.debug({ userId }, 'Socket connected to /notifications');
  });

  const chatNs = io.of('/chat');
  chatNs.use(authenticateSocket);

  chatNs.on('connection', (socket) => {
    const userId = socket.user.id;
    socket.join(`user:${userId}`);
    logger.debug({ userId }, 'Socket connected to /chat');

    socket.on('chat:join', async (conversationId, ack) => {
      try {
        if (!conversationId) return ack?.({ ok: false });
        const participant = await prisma.conversationParticipant.findUnique({
          where: { conversationId_userId: { conversationId, userId } },
        });
        if (!participant) {
          return ack?.({ ok: false, error: 'FORBIDDEN' });
        }
        socket.join(`conv:${conversationId}`);
        return ack?.({ ok: true });
      } catch {
        return ack?.({ ok: false });
      }
    });

    socket.on('chat:leave', (conversationId) => {
      if (conversationId) {
        socket.leave(`conv:${conversationId}`);
      }
    });

    socket.on('chat:typing', ({ conversationId, isTyping }) => {
      if (!conversationId) return;
      socket.to(`conv:${conversationId}`).emit('chat:typing', {
        conversationId,
        userId,
        fullName: socket.user.profile?.fullName || 'Someone',
        isTyping: Boolean(isTyping),
      });
    });
  });
}
