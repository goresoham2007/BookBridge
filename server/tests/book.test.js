import { jest } from '@jest/globals';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';

const catId = '11111111-1111-4111-8111-111111111111';
const subId = '22222222-2222-4222-8222-222222222222';
const donorId = '33333333-3333-4333-8333-333333333333';
const receiverId = '44444444-4444-4444-8444-444444444444';

const booksStore = new Map();

const usersMap = new Map([
  [
    donorId,
    {
      id: donorId,
      email: 'donor@bookbridge.org',
      role: 'BOTH',
      status: 'ACTIVE',
      isEmailVerified: true,
      tokenVersion: 0,
      deletedAt: null,
      profile: { fullName: 'Aarav Donor', studentsHelpedCount: 6, booksDonatedCount: 8 },
    },
  ],
  [
    receiverId,
    {
      id: receiverId,
      email: 'receiver@bookbridge.org',
      role: 'RECEIVER',
      status: 'ACTIVE',
      isEmailVerified: true,
      tokenVersion: 0,
      deletedAt: null,
      profile: { fullName: 'Student Receiver', studentsHelpedCount: 0, booksDonatedCount: 0 },
    },
  ],
]);

const mockPrisma = {
  user: {
    findUnique: jest.fn(async ({ where }) => usersMap.get(where.id) || null),
  },
  profile: {
    findUnique: jest.fn(async ({ where }) => {
      const u = usersMap.get(where.userId);
      return u ? u.profile : null;
    }),
  },
  category: {
    findUnique: jest.fn(async ({ where }) =>
      where.id === catId ? { id: catId, name: 'Engineering', slug: 'engineering', isActive: true } : null
    ),
    findMany: jest.fn(async () => [
      { id: catId, name: 'Engineering', slug: 'engineering', icon: 'cpu' },
    ]),
  },
  subject: {
    findUnique: jest.fn(async ({ where }) =>
      where.id === subId ? { id: subId, name: 'Computer Science', slug: 'cs', isActive: true } : null
    ),
  },
  location: {
    findFirst: jest.fn(async ({ where }) =>
      where?.city?.equals?.toLowerCase() === 'pune'
        ? { id: 'loc-pune', city: 'Pune', state: 'Maharashtra', latitude: 18.52, longitude: 73.85 }
        : null
    ),
    count: jest.fn(async () => 10),
  },
  request: {
    count: jest.fn(async () => 2),
  },
  donation: {
    count: jest.fn(async () => 3),
  },
  bookImage: {
    deleteMany: jest.fn(async () => ({ count: 0 })),
    update: jest.fn(async () => ({})),
  },
  book: {
    create: jest.fn(async ({ data }) => {
      const id = crypto.randomUUID();
      const record = {
        id,
        ...data,
        images: (data.images?.create || []).map((img, idx) => ({ id: `img-${idx}`, ...img })),
        category: { id: catId, name: 'Engineering', slug: 'engineering' },
        subject: data.subjectId ? { id: subId, name: 'Computer Science', slug: 'cs' } : null,
        donor: { id: donorId, profile: usersMap.get(donorId).profile },
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null,
      };
      booksStore.set(id, record);
      return structuredClone(record);
    }),
    findMany: jest.fn(async ({ where }) => {
      const list = [];
      for (const b of booksStore.values()) {
        if (b.deletedAt) continue;
        if (where?.donorId && b.donorId !== where.donorId) continue;
        list.push({ ...structuredClone(b), _count: { requests: 1 } });
      }
      return list;
    }),
    count: jest.fn(async ({ where }) => {
      let c = 0;
      for (const b of booksStore.values()) {
        if (b.deletedAt) continue;
        if (where?.donorId && b.donorId !== where.donorId) continue;
        c += 1;
      }
      return c;
    }),
    findFirst: jest.fn(async ({ where }) => {
      for (const b of booksStore.values()) {
        if (b.deletedAt) continue;
        if (where.id && b.id === where.id) return structuredClone(b);
        if (where.OR && where.OR.some((cond) => cond.id === b.id || cond.slug === b.slug)) {
          return structuredClone(b);
        }
      }
      return null;
    }),
    update: jest.fn(async ({ where, data }) => {
      const existing = booksStore.get(where.id);
      if (!existing) throw Object.assign(new Error('Not found'), { code: 'P2025' });
      const updated = { ...structuredClone(existing), ...data, updatedAt: new Date() };
      booksStore.set(where.id, updated);
      return structuredClone(updated);
    }),
  },
};

jest.unstable_mockModule('../src/config/prisma.js', () => ({ prisma: mockPrisma }));

const { default: request } = await import('supertest');
const { default: app } = await import('../src/app.js');
const { env } = await import('../src/config/env.js');

function authCookie(userId, role) {
  const token = jwt.sign({ sub: userId, role, tv: 0 }, env.JWT_ACCESS_SECRET, { expiresIn: '15m' });
  return `bb_access=${token}`;
}

describe('Books API (/api/v1/books)', () => {
  beforeEach(() => {
    booksStore.clear();
  });

  it('rejects RECEIVER-only users from creating a book donation', async () => {
    const res = await request(app)
      .post('/api/v1/books')
      .set('Cookie', authCookie(receiverId, 'RECEIVER'))
      .send({
        title: 'Clean Code',
        author: 'Robert Martin',
        categoryId: catId,
        city: 'Pune',
      });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('rejects untrusted autofill cover URLs', async () => {
    const res = await request(app)
      .post('/api/v1/books')
      .set('Cookie', authCookie(donorId, 'BOTH'))
      .send({
        title: 'Clean Code',
        author: 'Robert Martin',
        categoryId: catId,
        city: 'Pune',
        autofillCoverUrl: 'https://evil.example.com/cover.jpg',
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('creates, pauses, resumes, updates, and deletes a book listing + returns donor dashboard', async () => {
    const createRes = await request(app)
      .post('/api/v1/books')
      .set('Cookie', authCookie(donorId, 'BOTH'))
      .send({
        title: 'Introduction to Algorithms',
        author: 'Thomas Cormen',
        isbn: '9780262033848',
        categoryId: catId,
        subjectId: subId,
        condition: 'GOOD',
        listingType: 'SINGLE',
        quantity: 2,
        handoverMode: 'PICKUP',
        city: 'Pune',
        area: 'Kothrud',
        pincode: '411038',
        autofillCoverUrl: 'https://covers.openlibrary.org/b/isbn/9780262033848-L.jpg',
        autofillCoverSource: 'OPEN_LIBRARY',
      });

    expect(createRes.status).toBe(201);
    const book = createRes.body.data.book;
    expect(book.status).toBe('AVAILABLE');
    expect(book.images[0].source).toBe('OPEN_LIBRARY');

    const dashRes = await request(app)
      .get('/api/v1/books/mine')
      .set('Cookie', authCookie(donorId, 'BOTH'));
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.data.stats.studentsHelpedCount).toBe(6);
    expect(dashRes.body.data.books.length).toBe(1);

    const pauseRes = await request(app)
      .patch(`/api/v1/books/${book.id}/status`)
      .set('Cookie', authCookie(donorId, 'BOTH'))
      .send({ status: 'PAUSED' });
    expect(pauseRes.status).toBe(200);
    expect(pauseRes.body.data.book.status).toBe('PAUSED');

    const resumeRes = await request(app)
      .patch(`/api/v1/books/${book.id}/status`)
      .set('Cookie', authCookie(donorId, 'BOTH'))
      .send({ status: 'AVAILABLE' });
    expect(resumeRes.status).toBe(200);
    expect(resumeRes.body.data.book.status).toBe('AVAILABLE');

    const editRes = await request(app)
      .patch(`/api/v1/books/${book.id}`)
      .set('Cookie', authCookie(donorId, 'BOTH'))
      .send({ edition: '4th Edition', quantity: 3 });
    expect(editRes.status).toBe(200);
    expect(editRes.body.data.book.edition).toBe('4th Edition');

    const delRes = await request(app)
      .delete(`/api/v1/books/${book.id}`)
      .set('Cookie', authCookie(donorId, 'BOTH'));
    expect(delRes.status).toBe(200);
  });

  it('requires isbn or title on /lookup', async () => {
    const res = await request(app).get('/api/v1/books/lookup');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('LOOKUP_QUERY_REQUIRED');
  });

  it('returns public home feed with categories and impact counters', async () => {
    await request(app)
      .post('/api/v1/books')
      .set('Cookie', authCookie(donorId, 'BOTH'))
      .send({
        title: 'Clean Code',
        author: 'Robert C. Martin',
        categoryId: catId,
        city: 'Pune',
      });

    const homeRes = await request(app).get('/api/v1/books/home');
    expect(homeRes.status).toBe(200);
    expect(homeRes.body.data.books.length).toBe(1);
    expect(homeRes.body.data.categories.length).toBe(1);
    expect(homeRes.body.data.impact.cities).toBe(10);
  });

  it('preserves exact latitude and longitude on book creation and validates reverse-geocode coords', async () => {
    const exactRes = await request(app)
      .post('/api/v1/books')
      .set('Cookie', authCookie(donorId, 'BOTH'))
      .send({
        title: 'Clean Architecture',
        author: 'Robert C. Martin',
        categoryId: catId,
        city: 'Pune',
        area: 'FC Road',
        pincode: '411004',
        latitude: 18.5236,
        longitude: 73.8412,
      });

    expect(exactRes.status).toBe(201);
    expect(exactRes.body.data.book.latitude).toBe(18.5236);
    expect(exactRes.body.data.book.longitude).toBe(73.8412);

    const badGeo = await request(app).get('/api/v1/taxonomy/reverse-geocode?lat=999&lng=73');
    expect(badGeo.status).toBe(400);
    expect(badGeo.body.error.code).toBe('INVALID_COORDINATES');
  });
});
