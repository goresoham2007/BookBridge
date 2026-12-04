import { jest } from '@jest/globals';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';

const user1Id = '11111111-1111-4111-8111-111111111111';
const user2Id = '22222222-2222-4222-8222-222222222222';
const adminId = '99999999-9999-4999-8999-999999999999';
const bookId = '44444444-4444-4444-8444-444444444444';

const users = new Map([
  [user1Id, { id: user1Id, role: 'BOTH', status: 'ACTIVE', tokenVersion: 0, deletedAt: null, profile: { fullName: 'Ananya', city: 'Pune' } }],
  [user2Id, { id: user2Id, role: 'BOTH', status: 'ACTIVE', tokenVersion: 0, deletedAt: null, profile: { fullName: 'Aarav', city: 'Pune' } }],
  [adminId, { id: adminId, role: 'ADMIN', status: 'ACTIVE', tokenVersion: 0, deletedAt: null, profile: { fullName: 'BookBridge Support', city: 'Mumbai' } }],
]);

const conversations = new Map();
const messages = [];
const notifications = [];
const blocks = [];

const mockPrisma = {
  user: {
    findUnique: jest.fn(async ({ where }) => users.get(where.id) || null),
    findFirst: jest.fn(async ({ where }) => {
      if (where.role === 'ADMIN') return users.get(adminId);
      return null;
    }),
  },
  block: {
    findFirst: jest.fn(async ({ where }) =>
      blocks.find((b) =>
        where.OR.some((cond) => cond.blockerId === b.blockerId && cond.blockedId === b.blockedId)
      ) || null
    ),
  },
  book: {
    findFirst: jest.fn(async ({ where }) =>
      where.id === bookId
        ? { id: bookId, slug: 'algo', title: 'Algorithms', author: 'Cormen', city: 'Pune', images: [] }
        : null
    ),
    findMany: jest.fn(async () => [
      {
        id: bookId,
        slug: 'algo',
        title: 'Algorithms',
        author: 'Cormen',
        city: 'Pune',
        condition: 'GOOD',
        images: [{ url: 'https://covers.openlibrary.org/b/isbn/9780262033848-L.jpg' }],
      },
    ]),
  },
  conversation: {
    findFirst: jest.fn(async ({ where }) => {
      for (const c of conversations.values()) {
        if (where.type && c.type !== where.type) continue;
        const pIds = c.participants.map((p) => p.userId);
        if (where.participants?.some?.userId && !pIds.includes(where.participants.some.userId)) continue;
        if (where.AND && !where.AND.every((a) => pIds.includes(a.participants.some.userId))) continue;
        return structuredClone(c);
      }
      return null;
    }),
    findUnique: jest.fn(async ({ where }) => structuredClone(conversations.get(where.id) || null)),
    findMany: jest.fn(async ({ where }) => {
      const uid = where.participants?.some?.userId;
      return Array.from(conversations.values())
        .filter((c) => c.participants.some((p) => p.userId === uid))
        .map((c) => structuredClone(c));
    }),
    create: jest.fn(async ({ data }) => {
      const id = crypto.randomUUID();
      const conv = {
        id,
        type: data.type,
        bookId: data.bookId || null,
        requestId: data.requestId || null,
        wantedPostId: data.wantedPostId || null,
        lastMessageAt: data.lastMessageAt,
        lastMessagePreview: data.lastMessagePreview,
        book: null,
        participants: data.participants.create.map((p) => ({
          conversationId: id,
          userId: p.userId,
          isPinned: Boolean(p.isPinned),
          user: users.get(p.userId),
        })),
        updatedAt: new Date(),
      };
      conversations.set(id, conv);
      if (data.messages?.create) {
        for (const m of data.messages.create) {
          messages.push({
            id: crypto.randomUUID(),
            conversationId: id,
            ...m,
            isRead: false,
            sender: users.get(m.senderId),
            suggestedBook: null,
            createdAt: new Date(),
          });
        }
      }
      return structuredClone(conv);
    }),
    update: jest.fn(async ({ where, data }) => {
      const conv = conversations.get(where.id);
      Object.assign(conv, data);
      return structuredClone(conv);
    }),
  },
  conversationParticipant: {
    findUnique: jest.fn(async ({ where }) => {
      const { conversationId, userId } = where.conversationId_userId;
      const conv = conversations.get(conversationId);
      return conv?.participants.find((p) => p.userId === userId) || null;
    }),
    update: jest.fn(async () => ({})),
  },
  message: {
    count: jest.fn(async ({ where }) =>
      messages.filter(
        (m) =>
          m.conversationId === where.conversationId &&
          m.senderId !== where.senderId?.not &&
          !m.isRead
      ).length
    ),
    findMany: jest.fn(async ({ where }) =>
      messages.filter((m) => m.conversationId === where.conversationId).map((m) => structuredClone(m))
    ),
    create: jest.fn(async ({ data }) => {
      const m = {
        id: crypto.randomUUID(),
        ...data,
        isRead: false,
        sender: users.get(data.senderId),
        suggestedBook: data.suggestedBookId
          ? { id: bookId, slug: 'algo', title: 'Algorithms', author: 'Cormen', city: 'Pune', images: [] }
          : null,
        createdAt: new Date(),
      };
      messages.push(m);
      return structuredClone(m);
    }),
    updateMany: jest.fn(async ({ where, data }) => {
      let count = 0;
      for (const m of messages) {
        if (m.conversationId === where.conversationId && m.senderId !== where.senderId?.not && !m.isRead) {
          Object.assign(m, data);
          count += 1;
        }
      }
      return { count };
    }),
  },
  notification: {
    create: jest.fn(async ({ data }) => {
      const n = { id: crypto.randomUUID(), ...data, isRead: false, createdAt: new Date() };
      notifications.push(n);
      return structuredClone(n);
    }),
    findMany: jest.fn(async ({ where }) =>
      notifications.filter((n) => n.userId === where.userId && (!where.isRead === false || !n.isRead))
    ),
    count: jest.fn(async ({ where }) =>
      notifications.filter(
        (n) => n.userId === where.userId && (where.isRead === undefined || n.isRead === where.isRead)
      ).length
    ),
    updateMany: jest.fn(async ({ where, data }) => {
      let count = 0;
      for (const n of notifications) {
        if (n.userId === where.userId && (!where.id || n.id === where.id) && !n.isRead) {
          Object.assign(n, data);
          count += 1;
        }
      }
      return { count };
    }),
  },
  $transaction: jest.fn(async (ops) => Promise.all(ops)),
};

jest.unstable_mockModule('../src/config/prisma.js', () => ({ prisma: mockPrisma }));

const { default: request } = await import('supertest');
const { default: app } = await import('../src/app.js');
const { env } = await import('../src/config/env.js');

function cookieFor(id, role = 'BOTH') {
  const token = jwt.sign({ sub: id, role, tv: 0 }, env.JWT_ACCESS_SECRET, { expiresIn: '15m' });
  return `bb_access=${token}`;
}

describe('Chat & Notifications API (/api/v1/chat & /api/v1/notifications)', () => {
  beforeEach(() => {
    conversations.clear();
    messages.length = 0;
    notifications.length = 0;
    blocks.length = 0;
  });

  it('starts direct and support conversations, sends text & book suggestions, and triggers notifications', async () => {
    const c1 = cookieFor(user1Id);
    const c2 = cookieFor(user2Id);

    const supportRes = await request(app).post('/api/v1/chat/support').set('Cookie', c1);
    expect(supportRes.status).toBe(200);
    expect(supportRes.body.data.conversation.type).toBe('SUPPORT');
    expect(supportRes.body.data.conversation.isPinned).toBe(true);

    const directRes = await request(app)
      .post('/api/v1/chat/conversations')
      .set('Cookie', c1)
      .send({ recipientId: user2Id, bookId });
    expect(directRes.status).toBe(200);
    const convId = directRes.body.data.conversation.id;

    const msgRes = await request(app)
      .post(`/api/v1/chat/conversations/${convId}/messages`)
      .set('Cookie', c1)
      .send({ content: 'Hi Aarav, is Algorithms available this weekend?' });
    expect(msgRes.status).toBe(201);

    const suggestRes = await request(app)
      .post(`/api/v1/chat/conversations/${convId}/messages`)
      .set('Cookie', c2)
      .send({ suggestedBookId: bookId });
    expect(suggestRes.status).toBe(201);
    expect(suggestRes.body.data.message.messageType).toBe('BOOK_SUGGESTION');

    const notifRes = await request(app).get('/api/v1/notifications').set('Cookie', c2);
    expect(notifRes.status).toBe(200);
    expect(notifRes.body.data.unreadCount).toBe(1);

    const markAllRes = await request(app).patch('/api/v1/notifications/read-all').set('Cookie', c2);
    expect(markAllRes.status).toBe(200);
    expect(markAllRes.body.data.updatedCount).toBe(1);

    const msgsRes = await request(app)
      .get(`/api/v1/chat/conversations/${convId}/messages`)
      .set('Cookie', c1);
    expect(msgsRes.status).toBe(200);
    expect(msgsRes.body.data.messages.length).toBe(2);
  });

  it('prevents messaging when a block exists between users', async () => {
    blocks.push({ blockerId: user2Id, blockedId: user1Id });
    const res = await request(app)
      .post('/api/v1/chat/conversations')
      .set('Cookie', cookieFor(user1Id))
      .send({ recipientId: user2Id });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('USER_BLOCKED');
  });

  it('replies from BookBridge AI assistant with matching book suggestions', async () => {
    const res = await request(app)
      .post('/api/v1/chat/ai')
      .set('Cookie', cookieFor(user1Id))
      .send({ message: 'Find Algorithms in Pune' });

    expect(res.status).toBe(200);
    expect(res.body.data.reply.role).toBe('assistant');
    expect(res.body.data.reply.suggestions.length).toBe(1);
    expect(res.body.data.reply.suggestions[0].title).toBe('Algorithms');
    expect(Array.isArray(res.body.data.reply.quickReplies)).toBe(true);
  });
});
