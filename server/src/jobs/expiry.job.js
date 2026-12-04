import { prisma } from '../config/prisma.js';
import { logger } from '../config/logger.js';

export async function expireStaleListingsAndRequests() {
  const now = new Date();

  const [expiredBooks, expiredRequests] = await Promise.all([
    prisma.book.findMany({
      where: {
        deletedAt: null,
        status: { in: ['AVAILABLE', 'REQUESTED'] },
        expiresAt: { lte: now },
      },
      select: { id: true, donorId: true, title: true },
    }),
    prisma.request.findMany({
      where: {
        status: 'PENDING',
        expiresAt: { lte: now },
      },
      select: { id: true, requesterId: true, book: { select: { title: true } } },
    }),
  ]);

  if (expiredBooks.length > 0) {
    await prisma.book.updateMany({
      where: { id: { in: expiredBooks.map((b) => b.id) } },
      data: { status: 'EXPIRED' },
    });

    await prisma.notification.createMany({
      data: expiredBooks.map((b) => ({
        userId: b.donorId,
        type: 'LISTING_EXPIRED',
        title: 'Listing Expired',
        body: `Your listing "${b.title}" expired after inactivity. You can re-activate it from My Donations.`,
        link: '/my-donations',
      })),
    });
  }

  if (expiredRequests.length > 0) {
    await prisma.request.updateMany({
      where: { id: { in: expiredRequests.map((r) => r.id) } },
      data: { status: 'EXPIRED' },
    });

    await prisma.notification.createMany({
      data: expiredRequests.map((r) => ({
        userId: r.requesterId,
        type: 'REQUEST_EXPIRED',
        title: 'Request Expired',
        body: `Your pending request for "${r.book?.title || 'a book'}" expired.`,
        link: '/requests',
      })),
    });
  }

  return {
    expiredBooksCount: expiredBooks.length,
    expiredRequestsCount: expiredRequests.length,
  };
}

export function startExpiryCron(intervalMs = 60 * 60 * 1000) {
  const runJob = async () => {
    try {
      const result = await expireStaleListingsAndRequests();
      if (result.expiredBooksCount > 0 || result.expiredRequestsCount > 0) {
        logger.info(result, 'Expired stale listings and requests');
      }
    } catch (err) {
      logger.warn({ err: err.message }, 'Expiry cron skipped (database may be unavailable)');
    }
  };

  const timer = setInterval(runJob, intervalMs);
  timer.unref();
  return () => clearInterval(timer);
}
