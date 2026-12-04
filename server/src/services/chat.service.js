import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { uploadBufferToCloudinary } from '../config/cloudinary.js';
import { createAndEmitNotification } from './notification.service.js';

const CONVERSATION_INCLUDE = {
  book: {
    select: {
      id: true,
      slug: true,
      title: true,
      images: { orderBy: { sortOrder: 'asc' }, take: 1 },
    },
  },
  participants: {
    include: {
      user: {
        select: {
          id: true,
          role: true,
          profile: {
            select: { fullName: true, avatarUrl: true, city: true, isNgoVerified: true },
          },
        },
      },
    },
  },
};

function formatConversation(conv, currentUserId, unreadCount = 0) {
  const myPart = conv.participants.find((p) => p.userId === currentUserId);
  const otherPart = conv.participants.find((p) => p.userId !== currentUserId);
  return {
    id: conv.id,
    type: conv.type,
    bookId: conv.bookId,
    book: conv.book || null,
    requestId: conv.requestId,
    wantedPostId: conv.wantedPostId,
    isPinned: Boolean(myPart?.isPinned),
    lastMessageAt: conv.lastMessageAt,
    lastMessagePreview: conv.lastMessagePreview,
    otherUser: otherPart?.user || null,
    unreadCount,
  };
}

async function assertNotBlocked(userA, userB) {
  const block = await prisma.block.findFirst({
    where: {
      OR: [
        { blockerId: userA, blockedId: userB },
        { blockerId: userB, blockedId: userA },
      ],
    },
  });
  if (block) {
    throw new AppError('Messaging is unavailable with this user', 403, 'USER_BLOCKED');
  }
}

export async function listUserConversations(userId) {
  const conversations = await prisma.conversation.findMany({
    where: {
      participants: { some: { userId } },
    },
    orderBy: [{ lastMessageAt: 'desc' }, { updatedAt: 'desc' }],
    include: CONVERSATION_INCLUDE,
  });

  const enriched = await Promise.all(
    conversations.map(async (conv) => {
      const unreadCount = await prisma.message.count({
        where: {
          conversationId: conv.id,
          senderId: { not: userId },
          isRead: false,
        },
      });
      return formatConversation(conv, userId, unreadCount);
    })
  );

  enriched.sort((a, b) => Number(b.isPinned) - Number(a.isPinned));
  return enriched;
}

export async function getOrCreateDirectConversation(
  userId,
  { recipientId, bookId, requestId, wantedPostId }
) {
  if (userId === recipientId) {
    throw new AppError('Cannot start a chat with yourself', 400, 'SELF_CHAT_FORBIDDEN');
  }

  const recipient = await prisma.user.findUnique({
    where: { id: recipientId },
    select: { id: true, status: true, deletedAt: true },
  });
  if (!recipient || recipient.deletedAt || recipient.status === 'BANNED') {
    throw new AppError('Recipient user not found', 404, 'NOT_FOUND');
  }

  await assertNotBlocked(userId, recipientId);

  const existing = await prisma.conversation.findFirst({
    where: {
      type: 'DIRECT',
      ...(bookId ? { bookId } : {}),
      AND: [
        { participants: { some: { userId } } },
        { participants: { some: { userId: recipientId } } },
      ],
    },
    include: CONVERSATION_INCLUDE,
  });

  if (existing) {
    return formatConversation(existing, userId, 0);
  }

  const created = await prisma.conversation.create({
    data: {
      type: 'DIRECT',
      bookId: bookId || null,
      requestId: requestId || null,
      wantedPostId: wantedPostId || null,
      lastMessageAt: new Date(),
      lastMessagePreview: 'Conversation started',
      participants: {
        create: [{ userId }, { userId: recipientId }],
      },
    },
    include: CONVERSATION_INCLUDE,
  });

  return formatConversation(created, userId, 0);
}

export async function getOrCreateSupportConversation(userId) {
  const existing = await prisma.conversation.findFirst({
    where: {
      type: 'SUPPORT',
      participants: { some: { userId } },
    },
    include: CONVERSATION_INCLUDE,
  });

  if (existing) {
    return formatConversation(existing, userId, 0);
  }

  const supportAdmin = await prisma.user.findFirst({
    where: { role: 'ADMIN', status: 'ACTIVE', deletedAt: null },
    select: { id: true },
  });

  const participantCreates = [{ userId, isPinned: true }];
  if (supportAdmin && supportAdmin.id !== userId) {
    participantCreates.push({ userId: supportAdmin.id, isPinned: true });
  }

  const created = await prisma.conversation.create({
    data: {
      type: 'SUPPORT',
      lastMessageAt: new Date(),
      lastMessagePreview: 'Privacy & Support — How can we help?',
      participants: { create: participantCreates },
      messages: supportAdmin
        ? {
            create: [
              {
                senderId: supportAdmin.id,
                messageType: 'TEXT',
                content:
                  'Welcome to BookBridge Privacy & Support! Ask us anything about safe book handovers, NGO verification, or reporting issues.',
              },
            ],
          }
        : undefined,
    },
    include: CONVERSATION_INCLUDE,
  });

  return formatConversation(created, userId, 0);
}

export async function getConversationMessages(conversationId, userId, { limit = 50 } = {}) {
  const participant = await prisma.conversationParticipant.findUnique({
    where: { conversationId_userId: { conversationId, userId } },
  });
  if (!participant) {
    throw new AppError('You do not have access to this conversation', 403, 'FORBIDDEN');
  }

  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 50));
  const messages = await prisma.message.findMany({
    where: { conversationId },
    orderBy: { createdAt: 'asc' },
    take: safeLimit,
    include: {
      sender: {
        select: {
          id: true,
          profile: { select: { fullName: true, avatarUrl: true } },
        },
      },
      suggestedBook: {
        select: {
          id: true,
          slug: true,
          title: true,
          author: true,
          city: true,
          images: { orderBy: { sortOrder: 'asc' }, take: 1 },
        },
      },
    },
  });

  await Promise.all([
    prisma.message.updateMany({
      where: { conversationId, senderId: { not: userId }, isRead: false },
      data: { isRead: true, readAt: new Date() },
    }),
    prisma.conversationParticipant.update({
      where: { conversationId_userId: { conversationId, userId } },
      data: { lastReadAt: new Date() },
    }),
  ]).catch(() => {});

  return messages;
}

export async function sendChatMessage(
  conversationId,
  senderId,
  { content, suggestedBookId },
  file,
  io
) {
  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    include: { participants: true },
  });

  if (!conversation) {
    throw new AppError('Conversation not found', 404, 'NOT_FOUND');
  }

  const isMember = conversation.participants.some((p) => p.userId === senderId);
  if (!isMember) {
    throw new AppError('You do not have access to this conversation', 403, 'FORBIDDEN');
  }

  const otherParticipants = conversation.participants.filter((p) => p.userId !== senderId);
  for (const p of otherParticipants) {
    await assertNotBlocked(senderId, p.userId);
  }

  const cleanContent = content?.trim() || null;
  const cleanBookId = suggestedBookId || null;

  if (!cleanContent && !file?.buffer && !cleanBookId) {
    throw new AppError('Message content, image, or book suggestion is required', 400, 'EMPTY_MESSAGE');
  }

  let attachmentUrl = null;
  let attachmentPublicId = null;
  let messageType = 'TEXT';

  if (file?.buffer) {
    const uploaded = await uploadBufferToCloudinary(file.buffer, {
      folder: 'bookbridge/chat',
      allowedMimes: ['image/jpeg', 'image/png', 'image/webp'],
      resourceType: 'image',
    });
    attachmentUrl = uploaded.url;
    attachmentPublicId = uploaded.publicId;
    messageType = 'IMAGE';
  } else if (cleanBookId) {
    const bookExists = await prisma.book.findFirst({
      where: { id: cleanBookId, deletedAt: null },
      select: { id: true },
    });
    if (!bookExists) {
      throw new AppError('Suggested book not found', 404, 'NOT_FOUND');
    }
    messageType = 'BOOK_SUGGESTION';
  }

  const previewText =
    cleanContent ||
    (messageType === 'IMAGE' ? 'Sent an image' : 'Shared a book suggestion');

  const [message] = await prisma.$transaction([
    prisma.message.create({
      data: {
        conversationId,
        senderId,
        messageType,
        content: cleanContent,
        attachmentUrl,
        attachmentPublicId,
        suggestedBookId: cleanBookId,
      },
      include: {
        sender: {
          select: {
            id: true,
            profile: { select: { fullName: true, avatarUrl: true } },
          },
        },
        suggestedBook: {
          select: {
            id: true,
            slug: true,
            title: true,
            author: true,
            city: true,
            images: { orderBy: { sortOrder: 'asc' }, take: 1 },
          },
        },
      },
    }),
    prisma.conversation.update({
      where: { id: conversationId },
      data: {
        lastMessageAt: new Date(),
        lastMessagePreview: previewText.slice(0, 120),
      },
    }),
  ]);

  if (io) {
    const chatNs = io.of('/chat');
    chatNs.to(`conv:${conversationId}`).emit('chat:message', message);
    for (const p of otherParticipants) {
      chatNs.to(`user:${p.userId}`).emit('chat:message', message);
    }
  }

  for (const p of otherParticipants) {
    await createAndEmitNotification(io, {
      userId: p.userId,
      type: 'NEW_MESSAGE',
      title: `Message from ${message.sender?.profile?.fullName || 'BookBridge Member'}`,
      body: previewText.slice(0, 140),
      link: `/chat?conv=${conversationId}`,
      metadata: { conversationId, messageId: message.id },
    }).catch(() => {});
  }

  return message;
}
