import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';

const BOOK_INCLUDE = {
  category: { select: { id: true, name: true, slug: true } },
  subject: { select: { id: true, name: true, slug: true } },
  images: { orderBy: { sortOrder: 'asc' }, take: 1 },
  donor: {
    select: {
      id: true,
      profile: {
        select: {
          fullName: true,
          avatarUrl: true,
          isNgoVerified: true,
          city: true,
          ratingAvg: true,
        },
      },
    },
  },
};

function getDelegate(kind) {
  return kind === 'favorite' ? prisma.favorite : prisma.wishlist;
}

export async function listSavedBooks(kind, userId) {
  const delegate = getDelegate(kind);
  const rows = await delegate.findMany({
    where: {
      userId,
      book: { deletedAt: null },
    },
    orderBy: { createdAt: 'desc' },
    include: {
      book: { include: BOOK_INCLUDE },
    },
  });

  return rows.map((r) => ({
    ...r.book,
    savedAt: r.createdAt,
    isWishlisted: kind === 'wishlist' ? true : undefined,
    isFavorited: kind === 'favorite' ? true : undefined,
  }));
}

export async function addSavedBook(kind, userId, bookId) {
  const book = await prisma.book.findFirst({
    where: { id: bookId, deletedAt: null },
    select: { id: true },
  });
  if (!book) {
    throw new AppError('Book listing not found', 404, 'NOT_FOUND');
  }

  const delegate = getDelegate(kind);
  await delegate.upsert({
    where: { userId_bookId: { userId, bookId } },
    update: {},
    create: { userId, bookId },
  });
}

export async function removeSavedBook(kind, userId, bookId) {
  const delegate = getDelegate(kind);
  await delegate.deleteMany({
    where: { userId, bookId },
  });
}
