import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { createBookSlug } from '../utils/slugify.js';
import { assertBookTransition } from '../utils/bookTransitions.js';
import { haversineDistanceKm } from '../utils/distance.js';
import { geocodeAddress } from './geocode.service.js';
import { deleteFromCloudinary, uploadBufferToCloudinary } from '../config/cloudinary.js';

const PUBLIC_DONOR_SELECT = {
  id: true,
  profile: {
    select: {
      fullName: true,
      avatarUrl: true,
      accountKind: true,
      isNgoVerified: true,
      city: true,
      area: true,
      ratingAvg: true,
      ratingCount: true,
      booksDonatedCount: true,
      studentsHelpedCount: true,
    },
  },
};

function cleanNullable(val) {
  if (val === undefined || val === '') return null;
  return val;
}

export async function createBookListing(donorId, payload, files = []) {
  const category = await prisma.category.findUnique({ where: { id: payload.categoryId } });
  if (!category || !category.isActive) {
    throw new AppError('Selected category does not exist', 400, 'INVALID_CATEGORY');
  }

  const subjectId = cleanNullable(payload.subjectId);
  if (subjectId) {
    const subject = await prisma.subject.findUnique({ where: { id: subjectId } });
    if (!subject || !subject.isActive) {
      throw new AppError('Selected subject does not exist', 400, 'INVALID_SUBJECT');
    }
  }

  const uploadedImages = [];
  if (Array.isArray(files) && files.length > 0) {
    if (files.length > 5) {
      throw new AppError('Maximum 5 photos allowed per listing', 400, 'TOO_MANY_IMAGES');
    }
    for (let i = 0; i < files.length; i += 1) {
      const uploaded = await uploadBufferToCloudinary(files[i].buffer, {
        folder: 'bookbridge/books',
        allowedMimes: ['image/jpeg', 'image/png', 'image/webp'],
        resourceType: 'image',
      });
      uploadedImages.push({
        url: uploaded.url,
        publicId: uploaded.publicId,
        isPrimary: i === 0,
        sortOrder: i,
        source: 'UPLOAD',
      });
    }
  }

  if (payload.autofillCoverUrl && uploadedImages.length < 5) {
    uploadedImages.push({
      url: payload.autofillCoverUrl,
      publicId: null,
      isPrimary: uploadedImages.length === 0,
      sortOrder: uploadedImages.length,
      source: payload.autofillCoverSource || 'OPEN_LIBRARY',
    });
  }

  const matchedLocation = await prisma.location.findFirst({
    where: { city: { equals: payload.city, mode: 'insensitive' }, isActive: true },
  });

  let finalLat =
    typeof payload.latitude === 'number' && !Number.isNaN(payload.latitude)
      ? payload.latitude
      : null;
  let finalLng =
    typeof payload.longitude === 'number' && !Number.isNaN(payload.longitude)
      ? payload.longitude
      : null;

  if (finalLat === null || finalLng === null) {
    const queryStr = [payload.area, payload.city, payload.pincode].filter(Boolean).join(', ');
    if (queryStr.length >= 2) {
      const geocoded = await geocodeAddress(queryStr).catch(() => []);
      if (geocoded[0]?.latitude !== null && geocoded[0]?.longitude !== null && geocoded[0]?.latitude !== undefined) {
        finalLat = geocoded[0].latitude;
        finalLng = geocoded[0].longitude;
      }
    }
  }

  const initialStatus = env.REQUIRE_LISTING_MODERATION ? 'PENDING_VERIFICATION' : 'AVAILABLE';
  const expiresAt = new Date(Date.now() + env.LISTING_EXPIRY_DAYS * 24 * 60 * 60 * 1000);
  const slug = createBookSlug(payload.title);

  const book = await prisma.book.create({
    data: {
      slug,
      donorId,
      title: payload.title,
      author: payload.author,
      isbn: cleanNullable(payload.isbn),
      publisher: cleanNullable(payload.publisher),
      edition: cleanNullable(payload.edition),
      description: cleanNullable(payload.description),
      categoryId: payload.categoryId,
      subjectId,
      classOrSemester: cleanNullable(payload.classOrSemester),
      boardOrUniversity: cleanNullable(payload.boardOrUniversity),
      language: payload.language || 'English',
      condition: payload.condition || 'GOOD',
      listingType: payload.listingType || 'SINGLE',
      quantity: payload.quantity || 1,
      availableQuantity: payload.quantity || 1,
      bulkDetails: cleanNullable(payload.bulkDetails),
      handoverMode: payload.handoverMode || 'ANY',
      locationId: matchedLocation?.id || null,
      city: matchedLocation?.city || payload.city,
      area: cleanNullable(payload.area),
      pincode: cleanNullable(payload.pincode),
      latitude: finalLat ?? matchedLocation?.latitude ?? null,
      longitude: finalLng ?? matchedLocation?.longitude ?? null,
      status: initialStatus,
      expiresAt,
      images: uploadedImages.length > 0 ? { create: uploadedImages } : undefined,
    },
    include: {
      category: true,
      subject: true,
      images: { orderBy: { sortOrder: 'asc' } },
      donor: { select: PUBLIC_DONOR_SELECT },
    },
  });

  return book;
}

export async function getDonorDashboard(donorId, statusFilter) {
  const where = {
    donorId,
    deletedAt: null,
    ...(statusFilter ? { status: statusFilter } : {}),
  };

  const [books, profile, pendingRequestsCount, activeListingsCount, completedDonationsCount] =
    await Promise.all([
      prisma.book.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        include: {
          category: { select: { id: true, name: true, slug: true } },
          subject: { select: { id: true, name: true, slug: true } },
          images: { orderBy: { sortOrder: 'asc' } },
          _count: {
            select: {
              requests: { where: { status: 'PENDING' } },
            },
          },
        },
      }),
      prisma.profile.findUnique({
        where: { userId: donorId },
        select: { studentsHelpedCount: true, booksDonatedCount: true },
      }),
      prisma.request.count({
        where: { donorId, status: 'PENDING' },
      }),
      prisma.book.count({
        where: { donorId, deletedAt: null, status: { in: ['AVAILABLE', 'REQUESTED', 'APPROVED'] } },
      }),
      prisma.donation.count({
        where: { donorId, status: 'COMPLETED' },
      }),
    ]);

  return {
    stats: {
      activeListingsCount,
      pendingRequestsCount,
      completedDonationsCount,
      studentsHelpedCount: profile?.studentsHelpedCount || 0,
    },
    books,
  };
}

export async function getBookDetail(idOrSlug, viewer) {
  const book = await prisma.book.findFirst({
    where: {
      deletedAt: null,
      OR: [{ id: idOrSlug }, { slug: idOrSlug }],
    },
    include: {
      category: true,
      subject: true,
      images: { orderBy: { sortOrder: 'asc' } },
      donor: { select: PUBLIC_DONOR_SELECT },
    },
  });

  if (!book) {
    throw new AppError('Book listing not found', 404, 'NOT_FOUND');
  }

  const isOwnerOrAdmin = viewer && (viewer.id === book.donorId || viewer.role === 'ADMIN');
  if (
    ['PENDING_VERIFICATION', 'REJECTED', 'CANCELLED', 'PAUSED'].includes(book.status) &&
    !isOwnerOrAdmin
  ) {
    throw new AppError('Book listing is not currently available', 404, 'NOT_FOUND');
  }

  if (!isOwnerOrAdmin) {
    await prisma.book
      .update({
        where: { id: book.id },
        data: { viewCount: { increment: 1 } },
      })
      .catch(() => {});
  }

  let isWishlisted = false;
  let isFavorited = false;
  if (viewer) {
    const [wish, fav] = await Promise.all([
      prisma.wishlist.findUnique({ where: { userId_bookId: { userId: viewer.id, bookId: book.id } } }).catch(() => null),
      prisma.favorite.findUnique({ where: { userId_bookId: { userId: viewer.id, bookId: book.id } } }).catch(() => null),
    ]);
    isWishlisted = Boolean(wish);
    isFavorited = Boolean(fav);
  }

  return {
    ...book,
    isWishlisted,
    isFavorited,
  };
}

export async function updateBookListing(bookId, actor, payload, files = []) {
  const existing = await prisma.book.findFirst({
    where: { id: bookId, deletedAt: null },
    include: { images: true },
  });

  if (!existing) {
    throw new AppError('Book listing not found', 404, 'NOT_FOUND');
  }
  if (existing.donorId !== actor.id && actor.role !== 'ADMIN') {
    throw new AppError('You do not have permission to edit this listing', 403, 'FORBIDDEN');
  }
  if (['COMPLETED', 'CANCELLED', 'HANDED_OVER'].includes(existing.status)) {
    throw new AppError('Cannot edit a listing that is already completed or cancelled', 400, 'LISTING_LOCKED');
  }

  const removeIds = Array.isArray(payload.removeImageIds) ? payload.removeImageIds : [];
  const remainingImages = existing.images.filter((img) => !removeIds.includes(img.id));

  if (remainingImages.length + files.length > 5) {
    throw new AppError('A listing can have at most 5 photos', 400, 'TOO_MANY_IMAGES');
  }

  const newImages = [];
  for (let i = 0; i < files.length; i += 1) {
    const uploaded = await uploadBufferToCloudinary(files[i].buffer, {
      folder: 'bookbridge/books',
      allowedMimes: ['image/jpeg', 'image/png', 'image/webp'],
      resourceType: 'image',
    });
    newImages.push({
      url: uploaded.url,
      publicId: uploaded.publicId,
      isPrimary: remainingImages.length === 0 && i === 0,
      sortOrder: remainingImages.length + i,
      source: 'UPLOAD',
    });
  }

  const imagesToDelete = existing.images.filter((img) => removeIds.includes(img.id));
  for (const img of imagesToDelete) {
    if (img.publicId) {
      await deleteFromCloudinary(img.publicId, 'image');
    }
  }

  let matchedLocation = null;
  if (payload.city) {
    matchedLocation = await prisma.location.findFirst({
      where: { city: { equals: payload.city, mode: 'insensitive' }, isActive: true },
    });
  }

  const { removeImageIds: _ignore, autofillCoverUrl: _ignoreUrl, autofillCoverSource: _ignoreSrc, ...fields } = payload;

  const updateData = {
    ...(fields.title !== undefined ? { title: fields.title } : {}),
    ...(fields.author !== undefined ? { author: fields.author } : {}),
    ...(fields.isbn !== undefined ? { isbn: cleanNullable(fields.isbn) } : {}),
    ...(fields.publisher !== undefined ? { publisher: cleanNullable(fields.publisher) } : {}),
    ...(fields.edition !== undefined ? { edition: cleanNullable(fields.edition) } : {}),
    ...(fields.description !== undefined ? { description: cleanNullable(fields.description) } : {}),
    ...(fields.categoryId !== undefined ? { categoryId: fields.categoryId } : {}),
    ...(fields.subjectId !== undefined ? { subjectId: cleanNullable(fields.subjectId) } : {}),
    ...(fields.classOrSemester !== undefined ? { classOrSemester: cleanNullable(fields.classOrSemester) } : {}),
    ...(fields.boardOrUniversity !== undefined ? { boardOrUniversity: cleanNullable(fields.boardOrUniversity) } : {}),
    ...(fields.language !== undefined ? { language: fields.language } : {}),
    ...(fields.condition !== undefined ? { condition: fields.condition } : {}),
    ...(fields.listingType !== undefined ? { listingType: fields.listingType } : {}),
    ...(fields.quantity !== undefined
      ? { quantity: fields.quantity, availableQuantity: fields.quantity }
      : {}),
    ...(fields.bulkDetails !== undefined ? { bulkDetails: cleanNullable(fields.bulkDetails) } : {}),
    ...(fields.handoverMode !== undefined ? { handoverMode: fields.handoverMode } : {}),
    ...(fields.city !== undefined
      ? {
          city: matchedLocation?.city || fields.city,
          locationId: matchedLocation?.id || null,
          ...(matchedLocation && fields.latitude === undefined
            ? { latitude: matchedLocation.latitude, longitude: matchedLocation.longitude }
            : {}),
        }
      : {}),
    ...(fields.latitude !== undefined ? { latitude: fields.latitude } : {}),
    ...(fields.longitude !== undefined ? { longitude: fields.longitude } : {}),
    ...(fields.area !== undefined ? { area: cleanNullable(fields.area) } : {}),
    ...(fields.pincode !== undefined ? { pincode: cleanNullable(fields.pincode) } : {}),
  };

  if (removeIds.length > 0) {
    await prisma.bookImage.deleteMany({
      where: { bookId, id: { in: removeIds } },
    });
  }

  const updated = await prisma.book.update({
    where: { id: bookId },
    data: {
      ...updateData,
      ...(newImages.length > 0 ? { images: { create: newImages } } : {}),
    },
    include: {
      category: true,
      subject: true,
      images: { orderBy: { sortOrder: 'asc' } },
      donor: { select: PUBLIC_DONOR_SELECT },
    },
  });

  if (updated.images.length > 0 && !updated.images.some((img) => img.isPrimary)) {
    await prisma.bookImage.update({
      where: { id: updated.images[0].id },
      data: { isPrimary: true },
    });
    updated.images[0].isPrimary = true;
  }

  return updated;
}

export async function changeBookStatus(bookId, actor, targetStatus) {
  const existing = await prisma.book.findFirst({
    where: { id: bookId, deletedAt: null },
  });

  if (!existing) {
    throw new AppError('Book listing not found', 404, 'NOT_FOUND');
  }
  if (existing.donorId !== actor.id && actor.role !== 'ADMIN') {
    throw new AppError('You do not have permission to update this listing', 403, 'FORBIDDEN');
  }

  assertBookTransition(existing.status, targetStatus);

  return prisma.book.update({
    where: { id: bookId },
    data: { status: targetStatus },
    include: {
      category: true,
      subject: true,
      images: { orderBy: { sortOrder: 'asc' } },
    },
  });
}

export async function deleteBookListing(bookId, actor) {
  const existing = await prisma.book.findFirst({
    where: { id: bookId, deletedAt: null },
    include: { images: true },
  });

  if (!existing) {
    throw new AppError('Book listing not found', 404, 'NOT_FOUND');
  }
  if (existing.donorId !== actor.id && actor.role !== 'ADMIN') {
    throw new AppError('You do not have permission to delete this listing', 403, 'FORBIDDEN');
  }
  if (['APPROVED', 'HANDED_OVER'].includes(existing.status)) {
    throw new AppError(
      'Cannot delete a listing with an active approved handover',
      400,
      'ACTIVE_DONATION_EXISTS'
    );
  }

  for (const img of existing.images) {
    if (img.publicId) {
      await deleteFromCloudinary(img.publicId, 'image');
    }
  }

  await prisma.book.update({
    where: { id: bookId },
    data: {
      status: 'CANCELLED',
      deletedAt: new Date(),
    },
  });
}

export async function getHomeFeed({ categorySlug, sort = 'recent', limit = 12 } = {}) {
  const safeLimit = Math.min(Math.max(Number(limit) || 12, 1), 24);
  const baseWhere = {
    deletedAt: null,
    status: { in: ['AVAILABLE', 'REQUESTED'] },
    ...(categorySlug && categorySlug !== 'all' ? { category: { slug: categorySlug } } : {}),
  };

  const orderBy =
    sort === 'popular'
      ? [{ requestCount: 'desc' }, { viewCount: 'desc' }, { createdAt: 'desc' }]
      : [{ createdAt: 'desc' }];

  const [books, categories, totalBooksDonated, totalDonationsCompleted, activeCitiesCount] =
    await Promise.all([
      prisma.book.findMany({
        where: baseWhere,
        take: safeLimit,
        orderBy,
        include: {
          category: { select: { id: true, name: true, slug: true, icon: true } },
          subject: { select: { id: true, name: true, slug: true } },
          images: { orderBy: { sortOrder: 'asc' }, take: 1 },
          donor: { select: PUBLIC_DONOR_SELECT },
        },
      }),
      prisma.category.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: 'asc' },
        select: { id: true, name: true, slug: true, icon: true },
      }),
      prisma.book.count({ where: { deletedAt: null, status: { not: 'REJECTED' } } }),
      prisma.donation.count({ where: { status: 'COMPLETED' } }),
      prisma.location.count({ where: { isActive: true } }),
    ]);

  return {
    books,
    categories,
    impact: {
      booksDonated: totalBooksDonated,
      studentsHelped: totalDonationsCompleted,
      cities: activeCitiesCount,
    },
  };
}

export async function searchBooks(params, viewer = null) {
  const {
    q,
    category,
    subject,
    classOrSemester,
    board,
    condition,
    listingType,
    language,
    city,
    pincode,
    lat,
    lng,
    radiusKm,
    sort = 'newest',
    page = 1,
    limit = 12,
  } = params;

  let ftsRanks = null;
  if (q && q.trim().length > 0) {
    const trimmed = q.trim();
    const likePattern = `%${trimmed}%`;
    try {
      const ftsRows = await prisma.$queryRaw`
        SELECT
          b."id",
          ts_rank(b."searchVector", websearch_to_tsquery('english', ${trimmed})) AS rank
        FROM "Book" b
        LEFT JOIN "Subject" s ON s."id" = b."subjectId"
        WHERE b."deletedAt" IS NULL
          AND b."status" IN ('AVAILABLE', 'REQUESTED')
          AND (
            b."searchVector" @@ websearch_to_tsquery('english', ${trimmed})
            OR b."title" ILIKE ${likePattern}
            OR b."author" ILIKE ${likePattern}
            OR b."isbn" ILIKE ${likePattern}
            OR s."name" ILIKE ${likePattern}
          )
      `;
      if (Array.isArray(ftsRows)) {
        ftsRanks = new Map(ftsRows.map((r) => [r.id, Number(r.rank) || 0]));
      }
    } catch {
      // Fallback handled cleanly below if raw FTS is unavailable (e.g. unit test mocks)
      ftsRanks = null;
    }
  }

  const where = {
    deletedAt: null,
    status: { in: ['AVAILABLE', 'REQUESTED'] },
    ...(category && category !== 'all'
      ? { category: { OR: [{ slug: category }, { id: category }] } }
      : {}),
    ...(subject
      ? { subject: { OR: [{ slug: subject }, { id: subject }] } }
      : {}),
    ...(classOrSemester
      ? { classOrSemester: { contains: classOrSemester, mode: 'insensitive' } }
      : {}),
    ...(board
      ? { boardOrUniversity: { contains: board, mode: 'insensitive' } }
      : {}),
    ...(condition ? { condition } : {}),
    ...(listingType ? { listingType } : {}),
    ...(language ? { language: { equals: language, mode: 'insensitive' } } : {}),
    ...(city && !radiusKm ? { city: { contains: city, mode: 'insensitive' } } : {}),
    ...(pincode ? { pincode: { startsWith: pincode } } : {}),
  };

  if (ftsRanks) {
    where.id = { in: Array.from(ftsRanks.keys()) };
  } else if (q && q.trim().length > 0) {
    const term = q.trim();
    where.OR = [
      { title: { contains: term, mode: 'insensitive' } },
      { author: { contains: term, mode: 'insensitive' } },
      { isbn: { contains: term, mode: 'insensitive' } },
      { description: { contains: term, mode: 'insensitive' } },
      { subject: { name: { contains: term, mode: 'insensitive' } } },
    ];
  }

  let refLat = typeof lat === 'number' ? lat : viewer?.profile?.latitude ?? null;
  let refLng = typeof lng === 'number' ? lng : viewer?.profile?.longitude ?? null;
  if ((refLat === null || refLng === null) && city) {
    const cityLoc = await prisma.location.findFirst({
      where: { city: { equals: city, mode: 'insensitive' }, isActive: true },
      select: { latitude: true, longitude: true },
    });
    if (cityLoc) {
      refLat = cityLoc.latitude;
      refLng = cityLoc.longitude;
    }
  }

  const needsInMemorySort =
    sort === 'nearest' || (sort === 'relevance' && ftsRanks !== null) || Boolean(radiusKm);

  const orderBy =
    sort === 'popular'
      ? [{ requestCount: 'desc' }, { viewCount: 'desc' }, { createdAt: 'desc' }]
      : [{ createdAt: 'desc' }];

  const includeConfig = {
    category: { select: { id: true, name: true, slug: true, icon: true } },
    subject: { select: { id: true, name: true, slug: true } },
    images: { orderBy: { sortOrder: 'asc' }, take: 2 },
    donor: { select: PUBLIC_DONOR_SELECT },
  };

  let items = [];
  let total = 0;

  if (needsInMemorySort) {
    const candidates = await prisma.book.findMany({
      where,
      orderBy,
      include: includeConfig,
      take: 300,
    });

    let enriched = candidates.map((b) => {
      const distanceKm = haversineDistanceKm(refLat, refLng, b.latitude, b.longitude);
      const relevanceScore = ftsRanks ? ftsRanks.get(b.id) ?? 0 : 0;
      return { ...b, distanceKm, relevanceScore };
    });

    if (radiusKm && refLat !== null && refLng !== null) {
      enriched = enriched.filter(
        (b) => b.distanceKm !== null && b.distanceKm <= radiusKm
      );
    }

    if (sort === 'nearest') {
      const preferredCity = (city || viewer?.profile?.city || '').toLowerCase();
      enriched.sort((a, b) => {
        if (a.distanceKm !== null && b.distanceKm !== null) {
          return a.distanceKm - b.distanceKm;
        }
        if (a.distanceKm !== null) return -1;
        if (b.distanceKm !== null) return 1;
        const aCityMatch = preferredCity && a.city?.toLowerCase() === preferredCity ? 0 : 1;
        const bCityMatch = preferredCity && b.city?.toLowerCase() === preferredCity ? 0 : 1;
        if (aCityMatch !== bCityMatch) return aCityMatch - bCityMatch;
        return new Date(b.createdAt) - new Date(a.createdAt);
      });
    } else if (sort === 'relevance' && ftsRanks) {
      enriched.sort((a, b) => b.relevanceScore - a.relevanceScore);
    }

    total = enriched.length;
    const offset = (page - 1) * limit;
    items = enriched.slice(offset, offset + limit);
  } else {
    const offset = (page - 1) * limit;
    const [found, count] = await Promise.all([
      prisma.book.findMany({
        where,
        orderBy,
        include: includeConfig,
        skip: offset,
        take: limit,
      }),
      prisma.book.count({ where }),
    ]);

    total = count;
    items = found.map((b) => ({
      ...b,
      distanceKm: haversineDistanceKm(refLat, refLng, b.latitude, b.longitude),
    }));
  }

  let wishSet = new Set();
  let favSet = new Set();
  if (viewer && items.length > 0) {
    const ids = items.map((b) => b.id);
    const [wishes, favs] = await Promise.all([
      prisma.wishlist.findMany({
        where: { userId: viewer.id, bookId: { in: ids } },
        select: { bookId: true },
      }).catch(() => []),
      prisma.favorite.findMany({
        where: { userId: viewer.id, bookId: { in: ids } },
        select: { bookId: true },
      }).catch(() => []),
    ]);
    wishSet = new Set(wishes.map((w) => w.bookId));
    favSet = new Set(favs.map((f) => f.bookId));
  }

  const books = items.map(({ relevanceScore: _rel, ...b }) => ({
    ...b,
    isWishlisted: wishSet.has(b.id),
    isFavorited: favSet.has(b.id),
  }));

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return {
    books,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasMore: page < totalPages,
    },
  };
}
