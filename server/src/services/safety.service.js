import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';

export async function createReport(reporterId, payload) {
  if (payload.targetUserId === reporterId) {
    throw new AppError('You cannot report yourself', 400, 'SELF_REPORT_FORBIDDEN');
  }

  return prisma.report.create({
    data: {
      reporterId,
      targetType: payload.targetType,
      targetBookId: payload.targetBookId || null,
      targetUserId: payload.targetUserId || null,
      targetWantedPostId: payload.targetWantedPostId || null,
      reason: payload.reason,
      details: payload.details || null,
      status: 'OPEN',
    },
  });
}

export async function listBlockedUsers(blockerId) {
  return prisma.block.findMany({
    where: { blockerId },
    orderBy: { createdAt: 'desc' },
    include: {
      blocked: {
        select: {
          id: true,
          profile: { select: { fullName: true, avatarUrl: true, city: true } },
        },
      },
    },
  });
}

export async function blockUser(blockerId, blockedId, reason) {
  if (blockerId === blockedId) {
    throw new AppError('You cannot block yourself', 400, 'SELF_BLOCK_FORBIDDEN');
  }

  const target = await prisma.user.findUnique({
    where: { id: blockedId },
    select: { id: true, deletedAt: true },
  });
  if (!target || target.deletedAt) {
    throw new AppError('User not found', 404, 'NOT_FOUND');
  }

  return prisma.block.upsert({
    where: { blockerId_blockedId: { blockerId, blockedId } },
    update: { reason: reason || null },
    create: { blockerId, blockedId, reason: reason || null },
  });
}

export async function unblockUser(blockerId, blockedId) {
  await prisma.block.deleteMany({
    where: { blockerId, blockedId },
  });
}
