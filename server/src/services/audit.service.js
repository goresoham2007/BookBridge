import { prisma } from '../config/prisma.js';

export async function recordAuditLog({ actorId, action, entityType, entityId, metadata, req }) {
  return prisma.auditLog
    .create({
      data: {
        actorId: actorId || null,
        action,
        entityType,
        entityId: String(entityId),
        metadata: metadata || undefined,
        ipAddress: req?.ip || null,
        userAgent: req?.headers?.['user-agent']?.slice(0, 250) || null,
      },
    })
    .catch(() => null);
}
