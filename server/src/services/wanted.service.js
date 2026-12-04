import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { createAndEmitNotification } from './notification.service.js';
import { getOrCreateDirectConversation, sendChatMessage } from './chat.service.js';

export async function listWantedPosts({ q, city, category, status = 'OPEN', page = 1, limit = 12 } = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(40, Math.max(1, Number(limit) || 12));

  const where = {
    ...(status ? { status } : {}),
    ...(city ? { city: { contains: city, mode: 'insensitive' } } : {}),
    ...(category && category !== 'all'
      ? { category: { OR: [{ slug: category }, { id: category }] } }
      : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: 'insensitive' } },
            { author: { contains: q, mode: 'insensitive' } },
            { isbn: { contains: q, mode: 'insensitive' } },
            { description: { contains: q, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const [posts, total] = await Promise.all([
    prisma.wantedPost.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (safePage - 1) * safeLimit,
      take: safeLimit,
      include: {
        category: { select: { id: true, name: true, slug: true } },
        subject: { select: { id: true, name: true, slug: true } },
        requester: {
          select: {
            id: true,
            profile: {
              select: { fullName: true, avatarUrl: true, city: true, accountKind: true, isNgoVerified: true },
            },
          },
        },
        fulfilledByBook: { select: { id: true, slug: true, title: true } },
      },
    }),
    prisma.wantedPost.count({ where }),
  ]);

  return {
    posts,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  };
}

export async function createWantedPost(requesterId, payload) {
  const matchedLocation = await prisma.location.findFirst({
    where: { city: { equals: payload.city, mode: 'insensitive' }, isActive: true },
  });

  return prisma.wantedPost.create({
    data: {
      requesterId,
      title: payload.title,
      author: payload.author || null,
      isbn: payload.isbn || null,
      categoryId: payload.categoryId || null,
      subjectId: payload.subjectId || null,
      classOrSemester: payload.classOrSemester || null,
      boardOrUniversity: payload.boardOrUniversity || null,
      language: payload.language || 'English',
      description: payload.description || null,
      locationId: matchedLocation?.id || null,
      city: matchedLocation?.city || payload.city,
      status: 'OPEN',
      expiresAt: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
    },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      subject: { select: { id: true, name: true, slug: true } },
      requester: {
        select: {
          id: true,
          profile: { select: { fullName: true, avatarUrl: true, city: true, isNgoVerified: true } },
        },
      },
    },
  });
}

export async function respondToWantedPost(wantedId, donorId, { message, bookId }, io) {
  const post = await prisma.wantedPost.findUnique({ where: { id: wantedId } });
  if (!post) {
    throw new AppError('Wanted post not found', 404, 'NOT_FOUND');
  }
  if (post.status !== 'OPEN') {
    throw new AppError('This wanted post is no longer open', 400, 'WANTED_CLOSED');
  }
  if (post.requesterId === donorId) {
    throw new AppError('You cannot respond to your own wanted post', 400, 'SELF_RESPONSE_FORBIDDEN');
  }

  const conversation = await getOrCreateDirectConversation(donorId, {
    recipientId: post.requesterId,
    bookId: bookId || undefined,
    wantedPostId: post.id,
  });

  await sendChatMessage(
    conversation.id,
    donorId,
    {
      content: `Regarding your wanted book "${post.title}": ${message}`,
      suggestedBookId: bookId || undefined,
    },
    null,
    io
  );

  await createAndEmitNotification(io, {
    userId: post.requesterId,
    type: 'WANTED_RESPONSE',
    title: 'A Donor Responded to Your Wanted Post!',
    body: `Someone has "${post.title}" available to share.`,
    link: `/chat?conv=${conversation.id}`,
    metadata: { wantedPostId: post.id, conversationId: conversation.id },
  }).catch(() => {});

  return { conversationId: conversation.id };
}

export async function updateWantedPostStatus(wantedId, userId, { status, fulfilledByBookId }) {
  const post = await prisma.wantedPost.findUnique({ where: { id: wantedId } });
  if (!post) {
    throw new AppError('Wanted post not found', 404, 'NOT_FOUND');
  }
  if (post.requesterId !== userId) {
    throw new AppError('Only the requester can update this wanted post', 403, 'FORBIDDEN');
  }

  return prisma.wantedPost.update({
    where: { id: wantedId },
    data: {
      status,
      ...(fulfilledByBookId ? { fulfilledByBookId } : {}),
    },
  });
}
