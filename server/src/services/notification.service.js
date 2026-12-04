import { prisma } from '../config/prisma.js';

/**
 * Persists an in-app notification and emits a real-time Socket.IO event if the user is connected.
 */
export async function createAndEmitNotification(io, { userId, type, title, body, link, metadata }) {
  const notification = await prisma.notification.create({
    data: {
      userId,
      type,
      title,
      body,
      link: link || null,
      metadata: metadata || undefined,
    },
  });

  if (io) {
    io.of('/notifications').to(`user:${userId}`).emit('notification:new', notification);
  }

  return notification;
}

export async function listUserNotifications(userId, { page = 1, limit = 20, unreadOnly = false } = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 20));
  const where = {
    userId,
    ...(unreadOnly ? { isRead: false } : {}),
  };

  const [notifications, total, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (safePage - 1) * safeLimit,
      take: safeLimit,
    }),
    prisma.notification.count({ where }),
    prisma.notification.count({ where: { userId, isRead: false } }),
  ]);

  return {
    notifications,
    unreadCount,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  };
}

export async function markNotificationRead(notificationId, userId) {
  const res = await prisma.notification.updateMany({
    where: { id: notificationId, userId, isRead: false },
    data: { isRead: true, readAt: new Date() },
  });
  return res.count > 0;
}

export async function markAllNotificationsRead(userId) {
  const res = await prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true, readAt: new Date() },
  });
  return res.count;
}
