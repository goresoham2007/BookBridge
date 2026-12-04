import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { sendBookEventEmail } from '../config/mailer.js';
import { createAndEmitNotification } from './notification.service.js';

const REVEALED_STATUSES = new Set(['APPROVED', 'HANDED_OVER', 'COMPLETED']);

const PARTY_SELECT = {
  id: true,
  email: true,
  profile: {
    select: {
      fullName: true,
      avatarUrl: true,
      phone: true,
      addressLine: true,
      city: true,
      area: true,
      pincode: true,
      isNgoVerified: true,
      ratingAvg: true,
    },
  },
};

function sanitizeParty(party, revealContact) {
  if (!party) return null;
  const profile = party.profile || {};
  return {
    id: party.id,
    ...(revealContact ? { email: party.email } : {}),
    profile: {
      fullName: profile.fullName,
      avatarUrl: profile.avatarUrl,
      city: profile.city,
      area: profile.area,
      isNgoVerified: profile.isNgoVerified,
      ratingAvg: profile.ratingAvg,
      ...(revealContact
        ? {
            phone: profile.phone,
            addressLine: profile.addressLine,
            pincode: profile.pincode,
          }
        : {}),
    },
  };
}

function formatRequestOutput(reqRecord) {
  const reveal = REVEALED_STATUSES.has(reqRecord.status);
  return {
    ...reqRecord,
    donor: sanitizeParty(reqRecord.donor, reveal),
    requester: sanitizeParty(reqRecord.requester, reveal),
  };
}

export async function createBookRequest(requesterId, { bookId, message, quantityRequested = 1 }, io) {
  const book = await prisma.book.findFirst({
    where: { id: bookId, deletedAt: null },
    include: {
      donor: { select: { id: true, email: true, profile: { select: { fullName: true } } } },
    },
  });

  if (!book) {
    throw new AppError('Book listing not found', 404, 'NOT_FOUND');
  }
  if (book.donorId === requesterId) {
    throw new AppError('You cannot request your own donated book', 400, 'SELF_REQUEST_FORBIDDEN');
  }
  if (!['AVAILABLE', 'REQUESTED'].includes(book.status) || book.availableQuantity < quantityRequested) {
    throw new AppError('This book does not have enough available copies', 400, 'BOOK_UNAVAILABLE');
  }

  const blockExists = await prisma.block.findFirst({
    where: {
      OR: [
        { blockerId: book.donorId, blockedId: requesterId },
        { blockerId: requesterId, blockedId: book.donorId },
      ],
    },
  });
  if (blockExists) {
    throw new AppError('Unable to send a request to this user', 403, 'USER_BLOCKED');
  }

  const existingActive = await prisma.request.findFirst({
    where: {
      bookId,
      requesterId,
      status: { in: ['PENDING', 'APPROVED', 'HANDED_OVER'] },
    },
  });
  if (existingActive) {
    throw new AppError('You already have an active request for this book', 409, 'DUPLICATE_REQUEST');
  }

  const activeCount = await prisma.request.count({
    where: {
      requesterId,
      status: { in: ['PENDING', 'APPROVED', 'HANDED_OVER'] },
    },
  });
  if (activeCount >= env.MAX_ACTIVE_REQUESTS_PER_USER) {
    throw new AppError(
      `You can have at most ${env.MAX_ACTIVE_REQUESTS_PER_USER} active requests at a time`,
      400,
      'REQUEST_LIMIT_REACHED'
    );
  }

  const expiresAt = new Date(Date.now() + env.REQUEST_EXPIRY_DAYS * 24 * 60 * 60 * 1000);

  const created = await prisma.$transaction(async (tx) => {
    const reqRecord = await tx.request.create({
      data: {
        bookId,
        requesterId,
        donorId: book.donorId,
        message: message || null,
        quantityRequested,
        status: 'PENDING',
        expiresAt,
      },
      include: {
        book: {
          include: { images: { orderBy: { sortOrder: 'asc' }, take: 1 } },
        },
        donor: { select: PARTY_SELECT },
        requester: { select: PARTY_SELECT },
      },
    });

    await tx.book.update({
      where: { id: bookId },
      data: {
        requestCount: { increment: 1 },
        ...(book.status === 'AVAILABLE' ? { status: 'REQUESTED' } : {}),
      },
    });

    return reqRecord;
  });

  await createAndEmitNotification(io, {
    userId: book.donorId,
    type: 'REQUEST_RECEIVED',
    title: 'New Book Request',
    body: `${created.requester?.profile?.fullName || 'A reader'} requested "${book.title}"`,
    link: '/requests?tab=incoming',
    metadata: { requestId: created.id, bookId: book.id },
  }).catch(() => {});

  await sendBookEventEmail({
    to: book.donor.email,
    subject: `New request for "${book.title}"`,
    heading: 'Someone needs your book!',
    body: `${created.requester?.profile?.fullName || 'A student'} requested "${book.title}"${
      message ? `: "${message}"` : '.'
    }`,
    ctaLabel: 'Review Request',
    ctaPath: '/requests?tab=incoming',
  }).catch(() => {});

  return formatRequestOutput(created);
}

export async function listSentRequests(requesterId) {
  const rows = await prisma.request.findMany({
    where: { requesterId },
    orderBy: { createdAt: 'desc' },
    include: {
      book: {
        include: { images: { orderBy: { sortOrder: 'asc' }, take: 1 } },
      },
      donor: { select: PARTY_SELECT },
      requester: { select: PARTY_SELECT },
      donation: { include: { reviews: true } },
    },
  });
  return rows.map(formatRequestOutput);
}

export async function listIncomingRequests(donorId) {
  const rows = await prisma.request.findMany({
    where: { donorId },
    orderBy: { createdAt: 'desc' },
    include: {
      book: {
        include: { images: { orderBy: { sortOrder: 'asc' }, take: 1 } },
      },
      donor: { select: PARTY_SELECT },
      requester: { select: PARTY_SELECT },
      donation: { include: { reviews: true } },
    },
  });
  return rows.map(formatRequestOutput);
}

export async function respondToBookRequest(requestId, donorId, { action, declineReason }, io) {
  const existing = await prisma.request.findUnique({
    where: { id: requestId },
    include: {
      book: true,
      requester: { select: PARTY_SELECT },
      donor: { select: PARTY_SELECT },
    },
  });

  if (!existing) {
    throw new AppError('Request not found', 404, 'NOT_FOUND');
  }
  if (existing.donorId !== donorId) {
    throw new AppError('Only the donor can respond to this request', 403, 'FORBIDDEN');
  }
  if (existing.status !== 'PENDING') {
    throw new AppError(`Cannot ${action.toLowerCase()} a ${existing.status} request`, 400, 'INVALID_STATUS_TRANSITION');
  }

  if (action === 'DECLINE') {
    const declined = await prisma.$transaction(async (tx) => {
      const updated = await tx.request.update({
        where: { id: requestId },
        data: {
          status: 'DECLINED',
          declineReason: declineReason || null,
          respondedAt: new Date(),
        },
        include: {
          book: { include: { images: { orderBy: { sortOrder: 'asc' }, take: 1 } } },
          donor: { select: PARTY_SELECT },
          requester: { select: PARTY_SELECT },
        },
      });

      const remainingPending = await tx.request.count({
        where: { bookId: existing.bookId, status: 'PENDING' },
      });
      if (remainingPending === 0 && existing.book.status === 'REQUESTED' && existing.book.availableQuantity > 0) {
        await tx.book.update({
          where: { id: existing.bookId },
          data: { status: 'AVAILABLE' },
        });
      }

      return updated;
    });

    await createAndEmitNotification(io, {
      userId: existing.requesterId,
      type: 'REQUEST_DECLINED',
      title: 'Request Declined',
      body: `Your request for "${existing.book.title}" was declined.`,
      link: '/requests',
      metadata: { requestId, bookId: existing.bookId },
    }).catch(() => {});

    return formatRequestOutput(declined);
  }

  if (existing.book.availableQuantity < existing.quantityRequested) {
    throw new AppError('Not enough copies available to approve this request', 400, 'INSUFFICIENT_QUANTITY');
  }

  const newAvailableQty = existing.book.availableQuantity - existing.quantityRequested;

  const { approved, autoDeclined } = await prisma.$transaction(async (tx) => {
    const updated = await tx.request.update({
      where: { id: requestId },
      data: {
        status: 'APPROVED',
        respondedAt: new Date(),
      },
      include: {
        book: { include: { images: { orderBy: { sortOrder: 'asc' }, take: 1 } } },
        donor: { select: PARTY_SELECT },
        requester: { select: PARTY_SELECT },
      },
    });

    const donation = await tx.donation.create({
      data: {
        bookId: existing.bookId,
        requestId: existing.id,
        donorId,
        receiverId: existing.requesterId,
        quantity: existing.quantityRequested,
        handoverMode: existing.book.handoverMode,
        status: 'APPROVED',
      },
    });
    updated.donation = donation;

    await tx.book.update({
      where: { id: existing.bookId },
      data: {
        availableQuantity: newAvailableQty,
        status: newAvailableQty === 0 ? 'APPROVED' : existing.book.status,
      },
    });

    let othersToDecline = [];
    if (newAvailableQty === 0) {
      othersToDecline = await tx.request.findMany({
        where: {
          bookId: existing.bookId,
          id: { not: requestId },
          status: 'PENDING',
        },
        include: {
          requester: { select: { id: true, email: true, profile: { select: { fullName: true } } } },
        },
      });

      if (othersToDecline.length > 0) {
        await tx.request.updateMany({
          where: { id: { in: othersToDecline.map((r) => r.id) } },
          data: {
            status: 'DECLINED',
            declineReason: 'Another request for this book was approved',
            respondedAt: new Date(),
          },
        });
      }
    }

    return { approved: updated, autoDeclined: othersToDecline };
  });

  await createAndEmitNotification(io, {
    userId: existing.requesterId,
    type: 'REQUEST_APPROVED',
    title: 'Request Approved!',
    body: `Your request for "${existing.book.title}" was approved. Contact details are now unlocked.`,
    link: '/requests',
    metadata: { requestId, bookId: existing.bookId },
  }).catch(() => {});

  await sendBookEventEmail({
    to: existing.requester.email,
    subject: `Approved: "${existing.book.title}"`,
    heading: 'Your book request was approved!',
    body: `The donor approved your request for "${existing.book.title}". Coordinate handover safely on BookBridge.`,
    ctaLabel: 'View Contact & Handover',
    ctaPath: '/requests',
  }).catch(() => {});

  for (const other of autoDeclined) {
    await createAndEmitNotification(io, {
      userId: other.requesterId,
      type: 'REQUEST_DECLINED',
      title: 'Book No Longer Available',
      body: `"${existing.book.title}" was assigned to another requester.`,
      link: '/explore',
      metadata: { requestId: other.id, bookId: existing.bookId },
    }).catch(() => {});
  }

  return formatRequestOutput(approved);
}

export async function cancelBookRequest(requestId, requesterId, io) {
  const existing = await prisma.request.findUnique({
    where: { id: requestId },
    include: { book: true, donation: true },
  });

  if (!existing) {
    throw new AppError('Request not found', 404, 'NOT_FOUND');
  }
  if (existing.requesterId !== requesterId) {
    throw new AppError('You can only cancel your own request', 403, 'FORBIDDEN');
  }
  if (!['PENDING', 'APPROVED'].includes(existing.status)) {
    throw new AppError(`Cannot cancel a ${existing.status} request`, 400, 'INVALID_STATUS_TRANSITION');
  }

  const cancelled = await prisma.$transaction(async (tx) => {
    const updated = await tx.request.update({
      where: { id: requestId },
      data: { status: 'CANCELLED' },
      include: {
        book: { include: { images: { orderBy: { sortOrder: 'asc' }, take: 1 } } },
        donor: { select: PARTY_SELECT },
        requester: { select: PARTY_SELECT },
      },
    });

    if (existing.status === 'APPROVED') {
      if (existing.donation) {
        await tx.donation.update({
          where: { id: existing.donation.id },
          data: { status: 'CANCELLED' },
        });
      }
      await tx.book.update({
        where: { id: existing.bookId },
        data: {
          availableQuantity: { increment: existing.quantityRequested },
          status: 'AVAILABLE',
        },
      });
    }

    return updated;
  });

  await createAndEmitNotification(io, {
    userId: existing.donorId,
    type: 'REQUEST_CANCELLED',
    title: 'Request Cancelled',
    body: `A request for "${existing.book.title}" was cancelled by the requester.`,
    link: '/requests?tab=incoming',
    metadata: { requestId, bookId: existing.bookId },
  }).catch(() => {});

  return formatRequestOutput(cancelled);
}

export async function confirmBookHandover(requestId, actorId, io) {
  const existing = await prisma.request.findUnique({
    where: { id: requestId },
    include: {
      book: true,
      donation: true,
      donor: { select: PARTY_SELECT },
      requester: { select: PARTY_SELECT },
    },
  });

  if (!existing) {
    throw new AppError('Request not found', 404, 'NOT_FOUND');
  }

  const isDonor = existing.donorId === actorId;
  const isRequester = existing.requesterId === actorId;
  if (!isDonor && !isRequester) {
    throw new AppError('Only participants can confirm handover', 403, 'FORBIDDEN');
  }
  if (!['APPROVED', 'HANDED_OVER'].includes(existing.status)) {
    throw new AppError('Handover can only be confirmed on approved requests', 400, 'INVALID_STATUS_TRANSITION');
  }

  const now = new Date();
  const nextDonorConfirmed = existing.donorConfirmedHandover || isDonor;
  const nextReceiverConfirmed = existing.receiverConfirmedHandover || isRequester;
  const bothConfirmed = nextDonorConfirmed && nextReceiverConfirmed;

  const updated = await prisma.$transaction(async (tx) => {
    const reqUpdated = await tx.request.update({
      where: { id: requestId },
      data: {
        donorConfirmedHandover: nextDonorConfirmed,
        ...(isDonor && !existing.donorConfirmedHandover ? { donorConfirmedAt: now } : {}),
        receiverConfirmedHandover: nextReceiverConfirmed,
        ...(isRequester && !existing.receiverConfirmedHandover ? { receiverConfirmedAt: now } : {}),
        status: bothConfirmed ? 'COMPLETED' : 'HANDED_OVER',
      },
      include: {
        book: { include: { images: { orderBy: { sortOrder: 'asc' }, take: 1 } } },
        donor: { select: PARTY_SELECT },
        requester: { select: PARTY_SELECT },
        donation: true,
      },
    });

    if (existing.donation) {
      await tx.donation.update({
        where: { id: existing.donation.id },
        data: {
          status: bothConfirmed ? 'COMPLETED' : 'HANDED_OVER',
          handedOverAt: existing.donation.handedOverAt || now,
          ...(bothConfirmed ? { completedAt: now } : {}),
        },
      });
    }

    if (existing.book.availableQuantity === 0) {
      await tx.book.update({
        where: { id: existing.bookId },
        data: { status: bothConfirmed ? 'COMPLETED' : 'HANDED_OVER' },
      });
    }

    if (bothConfirmed) {
      await tx.profile.update({
        where: { userId: existing.donorId },
        data: {
          booksDonatedCount: { increment: existing.quantityRequested },
          studentsHelpedCount: { increment: 1 },
        },
      });
      await tx.profile.update({
        where: { userId: existing.requesterId },
        data: {
          booksReceivedCount: { increment: existing.quantityRequested },
        },
      });
    }

    return reqUpdated;
  });

  const otherUserId = isDonor ? existing.requesterId : existing.donorId;
  await createAndEmitNotification(io, {
    userId: otherUserId,
    type: bothConfirmed ? 'DONATION_COMPLETED' : 'HANDOVER_CONFIRMED',
    title: bothConfirmed ? 'Donation Completed!' : 'Handover Confirmation Needed',
    body: bothConfirmed
      ? `"${existing.book.title}" donation is complete! You can now leave a review.`
      : `The other party confirmed handover for "${existing.book.title}". Please confirm on your side.`,
    link: '/requests',
    metadata: { requestId, bookId: existing.bookId },
  }).catch(() => {});

  return formatRequestOutput(updated);
}

export async function getDonationHistory(userId) {
  return prisma.donation.findMany({
    where: {
      OR: [{ donorId: userId }, { receiverId: userId }],
    },
    orderBy: { createdAt: 'desc' },
    include: {
      book: {
        include: { images: { orderBy: { sortOrder: 'asc' }, take: 1 } },
      },
      donor: {
        select: {
          id: true,
          profile: { select: { fullName: true, avatarUrl: true, city: true, isNgoVerified: true } },
        },
      },
      receiver: {
        select: {
          id: true,
          profile: { select: { fullName: true, avatarUrl: true, city: true, isNgoVerified: true } },
        },
      },
      reviews: true,
    },
  });
}

export async function createDonationReview(donationId, reviewerId, { rating, comment }) {
  const donation = await prisma.donation.findUnique({
    where: { id: donationId },
  });

  if (!donation) {
    throw new AppError('Donation record not found', 404, 'NOT_FOUND');
  }
  if (donation.status !== 'COMPLETED') {
    throw new AppError('Reviews can only be submitted after donation completion', 400, 'DONATION_NOT_COMPLETED');
  }
  if (donation.donorId !== reviewerId && donation.receiverId !== reviewerId) {
    throw new AppError('Only donation participants can leave a review', 403, 'FORBIDDEN');
  }

  const revieweeId = donation.donorId === reviewerId ? donation.receiverId : donation.donorId;

  const existing = await prisma.review.findUnique({
    where: { donationId_reviewerId: { donationId, reviewerId } },
  });
  if (existing) {
    throw new AppError('You have already reviewed this donation', 409, 'REVIEW_EXISTS');
  }

  const review = await prisma.$transaction(async (tx) => {
    const created = await tx.review.create({
      data: {
        donationId,
        reviewerId,
        revieweeId,
        rating,
        comment: comment || null,
      },
    });

    const stats = await tx.review.aggregate({
      where: { revieweeId },
      _avg: { rating: true },
      _count: { rating: true },
    });

    await tx.profile.update({
      where: { userId: revieweeId },
      data: {
        ratingAvg: Math.round((stats._avg.rating || rating) * 10) / 10,
        ratingCount: stats._count.rating || 1,
      },
    });

    return created;
  });

  return review;
}
