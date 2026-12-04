import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { sendBookEventEmail } from '../config/mailer.js';
import { createAndEmitNotification } from './notification.service.js';
import { recordAuditLog } from './audit.service.js';

export async function getAdminAnalytics() {
  const [
    totalUsers,
    activeListings,
    pendingBooks,
    totalDonations,
    completedDonations,
    openReports,
    pendingNgos,
    topCitiesRaw,
    topSubjectsRaw,
  ] = await Promise.all([
    prisma.user.count({ where: { deletedAt: null } }),
    prisma.book.count({ where: { deletedAt: null, status: { in: ['AVAILABLE', 'REQUESTED'] } } }),
    prisma.book.count({ where: { deletedAt: null, status: 'PENDING_VERIFICATION' } }),
    prisma.donation.count(),
    prisma.donation.count({ where: { status: 'COMPLETED' } }),
    prisma.report.count({ where: { status: 'OPEN' } }),
    prisma.ngoVerification.count({ where: { status: 'PENDING' } }),
    prisma.book.groupBy({
      by: ['city'],
      where: { deletedAt: null },
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
      take: 6,
    }),
    prisma.book.groupBy({
      by: ['categoryId'],
      where: { deletedAt: null },
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
      take: 6,
    }),
  ]);

  const catIds = topSubjectsRaw.map((c) => c.categoryId);
  const categories = catIds.length
    ? await prisma.category.findMany({
        where: { id: { in: catIds } },
        select: { id: true, name: true },
      })
    : [];
  const catMap = new Map(categories.map((c) => [c.id, c.name]));

  const completionRate =
    totalDonations > 0 ? Math.round((completedDonations / totalDonations) * 1000) / 10 : 0;

  return {
    overview: {
      totalUsers,
      activeListings,
      pendingBooks,
      totalDonations,
      completedDonations,
      completionRate,
      openReports,
      pendingNgos,
    },
    topCities: topCitiesRaw.map((row) => ({ city: row.city, count: row._count.id })),
    topCategories: topSubjectsRaw.map((row) => ({
      category: catMap.get(row.categoryId) || 'Other',
      count: row._count.id,
    })),
  };
}

export async function listNgoVerifications(status) {
  return prisma.ngoVerification.findMany({
    where: status ? { status } : {},
    orderBy: { createdAt: 'desc' },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          profile: { select: { fullName: true, city: true } },
        },
      },
    },
  });
}

export async function reviewNgoVerification(id, adminId, { status, rejectionReason }, io, req) {
  const existing = await prisma.ngoVerification.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Verification request not found', 404, 'NOT_FOUND');
  }

  const [updated] = await prisma.$transaction([
    prisma.ngoVerification.update({
      where: { id },
      data: {
        status,
        reviewedById: adminId,
        reviewedAt: new Date(),
        rejectionReason: status === 'REJECTED' ? rejectionReason || 'Document could not be verified' : null,
      },
    }),
    prisma.profile.update({
      where: { userId: existing.userId },
      data: { isNgoVerified: status === 'APPROVED' },
    }),
  ]);

  await createAndEmitNotification(io, {
    userId: existing.userId,
    type: status === 'APPROVED' ? 'NGO_VERIFIED' : 'NGO_REJECTED',
    title: status === 'APPROVED' ? 'NGO Verification Approved!' : 'NGO Verification Rejected',
    body:
      status === 'APPROVED'
        ? `${existing.organizationName} is now a Verified NGO on BookBridge.`
        : `Your verification for ${existing.organizationName} was rejected: ${
            rejectionReason || 'Please upload a clearer registration document.'
          }`,
    link: '/profile',
  }).catch(() => {});

  await recordAuditLog({
    actorId: adminId,
    action: `NGO_VERIFICATION_${status}`,
    entityType: 'NgoVerification',
    entityId: id,
    metadata: { organizationName: existing.organizationName, rejectionReason },
    req,
  });

  return updated;
}

export async function listAdminBooks(status) {
  return prisma.book.findMany({
    where: {
      deletedAt: null,
      ...(status ? { status } : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: {
      category: { select: { name: true } },
      images: { take: 1, orderBy: { sortOrder: 'asc' } },
      donor: {
        select: {
          id: true,
          email: true,
          profile: { select: { fullName: true, city: true } },
        },
      },
    },
  });
}

export async function moderateBook(bookId, adminId, { status, rejectionReason }, io, req) {
  const book = await prisma.book.findFirst({
    where: { id: bookId, deletedAt: null },
    include: { donor: { select: { id: true, email: true } } },
  });
  if (!book) {
    throw new AppError('Book listing not found', 404, 'NOT_FOUND');
  }

  const updated = await prisma.book.update({
    where: { id: bookId },
    data: {
      status,
      reviewedById: adminId,
      reviewedAt: new Date(),
      rejectionReason: status === 'REJECTED' ? rejectionReason || 'Violates listing guidelines' : null,
    },
  });

  await createAndEmitNotification(io, {
    userId: book.donorId,
    type: status === 'AVAILABLE' ? 'LISTING_APPROVED' : 'LISTING_REJECTED',
    title: status === 'AVAILABLE' ? 'Listing Approved' : 'Listing Rejected',
    body:
      status === 'AVAILABLE'
        ? `Your book "${book.title}" is now live on BookBridge.`
        : `Your book "${book.title}" was rejected: ${rejectionReason || 'Policy violation'}.`,
    link: '/my-donations',
  }).catch(() => {});

  await sendBookEventEmail({
    to: book.donor.email,
    subject: status === 'AVAILABLE' ? `Listing Approved: ${book.title}` : `Listing Update: ${book.title}`,
    heading: status === 'AVAILABLE' ? 'Your donated book is now live!' : 'Listing Needs Attention',
    body:
      status === 'AVAILABLE'
        ? `"${book.title}" has been approved and is visible to students and NGOs.`
        : `"${book.title}" was rejected: ${rejectionReason || 'Please review listing guidelines.'}`,
    ctaLabel: 'View My Donations',
    ctaPath: '/my-donations',
  }).catch(() => {});

  await recordAuditLog({
    actorId: adminId,
    action: status === 'AVAILABLE' ? 'LISTING_APPROVED' : 'LISTING_REJECTED',
    entityType: 'Book',
    entityId: bookId,
    metadata: { title: book.title, rejectionReason },
    req,
  });

  return updated;
}

export async function listAdminUsers({ q, status } = {}) {
  return prisma.user.findMany({
    where: {
      deletedAt: null,
      ...(status ? { status } : {}),
      ...(q
        ? {
            OR: [
              { email: { contains: q, mode: 'insensitive' } },
              { profile: { fullName: { contains: q, mode: 'insensitive' } } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
    select: {
      id: true,
      email: true,
      role: true,
      status: true,
      isEmailVerified: true,
      createdAt: true,
      profile: {
        select: {
          fullName: true,
          city: true,
          accountKind: true,
          isNgoVerified: true,
          booksDonatedCount: true,
        },
      },
    },
  });
}

export async function updateAdminUserStatus(targetUserId, adminId, { status, reason }, io, req) {
  if (targetUserId === adminId) {
    throw new AppError('You cannot change your own admin status', 400, 'SELF_MODERATION_FORBIDDEN');
  }

  const user = await prisma.user.findUnique({ where: { id: targetUserId } });
  if (!user || user.deletedAt) {
    throw new AppError('User not found', 404, 'NOT_FOUND');
  }

  const revokeSessions = status === 'SUSPENDED' || status === 'BANNED';
  const updated = await prisma.user.update({
    where: { id: targetUserId },
    data: {
      status,
      ...(revokeSessions ? { tokenVersion: { increment: 1 } } : {}),
    },
    select: { id: true, email: true, role: true, status: true },
  });

  if (status === 'WARNED') {
    await createAndEmitNotification(io, {
      userId: targetUserId,
      type: 'ACCOUNT_WARNING',
      title: 'Community Guidelines Warning',
      body: reason || 'Your account received a warning from BookBridge moderators.',
      link: '/safety-tips',
    }).catch(() => {});
  }

  await recordAuditLog({
    actorId: adminId,
    action: `USER_STATUS_${status}`,
    entityType: 'User',
    entityId: targetUserId,
    metadata: { reason },
    req,
  });

  return updated;
}

export async function listAdminReports(status) {
  return prisma.report.findMany({
    where: status ? { status } : {},
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: {
      reporter: { select: { id: true, email: true, profile: { select: { fullName: true } } } },
      targetBook: { select: { id: true, title: true, slug: true, status: true, donorId: true } },
      targetUser: { select: { id: true, email: true, status: true, profile: { select: { fullName: true } } } },
    },
  });
}

export async function resolveAdminReport(
  reportId,
  adminId,
  { status, actionTaken, resolutionNote },
  io,
  req
) {
  const report = await prisma.report.findUnique({
    where: { id: reportId },
    include: { targetBook: true },
  });
  if (!report) {
    throw new AppError('Report not found', 404, 'NOT_FOUND');
  }

  const updated = await prisma.report.update({
    where: { id: reportId },
    data: {
      status,
      actionTaken,
      resolutionNote: resolutionNote || null,
      reviewedById: adminId,
      reviewedAt: new Date(),
    },
  });

  if (actionTaken === 'LISTING_REMOVED' && report.targetBookId) {
    await moderateBook(
      report.targetBookId,
      adminId,
      { status: 'REJECTED', rejectionReason: resolutionNote || 'Removed after user report' },
      io,
      req
    );
  } else if (
    (actionTaken === 'WARNED' || actionTaken === 'SUSPENDED' || actionTaken === 'BANNED') &&
    (report.targetUserId || report.targetBook?.donorId)
  ) {
    const offendingUserId = report.targetUserId || report.targetBook.donorId;
    await updateAdminUserStatus(
      offendingUserId,
      adminId,
      { status: actionTaken, reason: resolutionNote },
      io,
      req
    );
  }

  await recordAuditLog({
    actorId: adminId,
    action: `REPORT_${status}`,
    entityType: 'Report',
    entityId: reportId,
    metadata: { actionTaken, resolutionNote },
    req,
  });

  return updated;
}

export async function createCategory(adminId, data, req) {
  const category = await prisma.category.create({ data });
  await recordAuditLog({
    actorId: adminId,
    action: 'CATEGORY_CREATED',
    entityType: 'Category',
    entityId: category.id,
    metadata: { name: category.name },
    req,
  });
  return category;
}

export async function createSubject(adminId, data, req) {
  const subject = await prisma.subject.create({ data });
  await recordAuditLog({
    actorId: adminId,
    action: 'SUBJECT_CREATED',
    entityType: 'Subject',
    entityId: subject.id,
    metadata: { name: subject.name },
    req,
  });
  return subject;
}

export async function createLocation(adminId, data, req) {
  const location = await prisma.location.create({ data });
  await recordAuditLog({
    actorId: adminId,
    action: 'LOCATION_CREATED',
    entityType: 'Location',
    entityId: location.id,
    metadata: { city: location.city, state: location.state },
    req,
  });
  return location;
}

export async function listAuditLogs(limit = 50) {
  return prisma.auditLog.findMany({
    orderBy: { createdAt: 'desc' },
    take: Math.min(100, Math.max(1, Number(limit) || 50)),
    include: {
      actor: {
        select: {
          id: true,
          email: true,
          profile: { select: { fullName: true } },
        },
      },
    },
  });
}
