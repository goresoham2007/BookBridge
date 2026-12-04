import { jest } from '@jest/globals';
import jwt from 'jsonwebtoken';

const userId = '55555555-5555-4555-8555-555555555555';

const sampleBooks = [
  {
    id: 'b1',
    slug: 'algo-pune',
    donorId: 'd1',
    title: 'Introduction to Algorithms',
    author: 'Thomas H. Cormen',
    isbn: '9780262033848',
    description: 'Classic CS textbook',
    condition: 'GOOD',
    listingType: 'SINGLE',
    language: 'English',
    classOrSemester: 'Semester 3',
    boardOrUniversity: 'SPPU',
    city: 'Pune',
    pincode: '411038',
    latitude: 18.5074,
    longitude: 73.8077,
    status: 'AVAILABLE',
    deletedAt: null,
    viewCount: 15,
    requestCount: 4,
    createdAt: new Date('2026-11-20'),
    category: { id: 'c1', name: 'Engineering', slug: 'engineering', icon: 'cpu' },
    subject: { id: 's1', name: 'Computer Science', slug: 'computer-science' },
    images: [{ id: 'i1', url: 'https://covers.openlibrary.org/b/isbn/9780262033848-L.jpg' }],
    donor: { id: 'd1', profile: { fullName: 'Aarav', city: 'Pune', ratingAvg: 4.9 } },
  },
  {
    id: 'b2',
    slug: 'physics-mumbai',
    donorId: 'd2',
    title: 'Concepts of Physics',
    author: 'H.C. Verma',
    isbn: '9788177091878',
    description: 'JEE prep physics',
    condition: 'NEW',
    listingType: 'SINGLE',
    language: 'English',
    classOrSemester: 'Class 11',
    boardOrUniversity: 'CBSE',
    city: 'Mumbai',
    pincode: '400014',
    latitude: 19.0178,
    longitude: 72.8478,
    status: 'AVAILABLE',
    deletedAt: null,
    viewCount: 30,
    requestCount: 9,
    createdAt: new Date('2026-11-25'),
    category: { id: 'c2', name: 'Competitive Exams', slug: 'competitive-exams', icon: 'award' },
    subject: { id: 's2', name: 'Physics', slug: 'physics' },
    images: [{ id: 'i2', url: 'https://covers.openlibrary.org/b/isbn/9788177091878-L.jpg' }],
    donor: { id: 'd2', profile: { fullName: 'VidyaSetu', city: 'Mumbai', ratingAvg: 5.0 } },
  },
];

const wishlistStore = new Map();
const favoriteStore = new Map();

function makeSavedDelegate(store) {
  return {
    findMany: jest.fn(async ({ where }) => {
      const results = [];
      for (const row of store.values()) {
        if (row.userId === where.userId) {
          const book = sampleBooks.find((b) => b.id === row.bookId);
          if (book) results.push({ ...row, book });
        }
      }
      return results;
    }),
    findUnique: jest.fn(async ({ where }) => {
      const key = `${where.userId_bookId.userId}:${where.userId_bookId.bookId}`;
      return store.get(key) || null;
    }),
    upsert: jest.fn(async ({ where, create }) => {
      const key = `${where.userId_bookId.userId}:${where.userId_bookId.bookId}`;
      const record = { ...create, createdAt: new Date() };
      store.set(key, record);
      return record;
    }),
    deleteMany: jest.fn(async ({ where }) => {
      const key = `${where.userId}:${where.bookId}`;
      const existed = store.delete(key);
      return { count: existed ? 1 : 0 };
    }),
  };
}

function filterMockBooks(where) {
  return sampleBooks.filter((b) => {
    if (where.condition && b.condition !== where.condition) return false;
    if (where.city?.contains && !b.city.toLowerCase().includes(where.city.contains.toLowerCase())) {
      return false;
    }
    if (where.category?.OR) {
      const matchesCat = where.category.OR.some(
        (c) => (c.slug && b.category.slug === c.slug) || (c.id && b.category.id === c.id)
      );
      if (!matchesCat) return false;
    }
    if (where.OR) {
      const matchesQ = where.OR.some((cond) => {
        const term = cond.title?.contains || cond.author?.contains || cond.isbn?.contains;
        if (!term) return false;
        const t = term.toLowerCase();
        return (
          b.title.toLowerCase().includes(t) ||
          b.author.toLowerCase().includes(t) ||
          (b.isbn || '').toLowerCase().includes(t)
        );
      });
      if (!matchesQ) return false;
    }
    return true;
  });
}

const mockPrisma = {
  user: {
    findUnique: jest.fn(async ({ where }) =>
      where.id === userId
        ? {
            id: userId,
            email: 'reader@bookbridge.org',
            role: 'BOTH',
            status: 'ACTIVE',
            isEmailVerified: true,
            tokenVersion: 0,
            deletedAt: null,
            profile: { fullName: 'Reader', city: 'Pune', latitude: 18.52, longitude: 73.85 },
          }
        : null
    ),
  },
  location: {
    findFirst: jest.fn(async () => null),
  },
  book: {
    findMany: jest.fn(async ({ where }) => filterMockBooks(where)),
    count: jest.fn(async ({ where }) => filterMockBooks(where).length),
    findFirst: jest.fn(async ({ where }) => {
      if (where.id) return sampleBooks.find((b) => b.id === where.id) || null;
      return null;
    }),
  },
  wishlist: makeSavedDelegate(wishlistStore),
  favorite: makeSavedDelegate(favoriteStore),
  $queryRaw: jest.fn(async () => {
    throw new Error('Mock FTS fallback');
  }),
};

jest.unstable_mockModule('../src/config/prisma.js', () => ({ prisma: mockPrisma }));

const { default: request } = await import('supertest');
const { default: app } = await import('../src/app.js');
const { env } = await import('../src/config/env.js');

function authCookie() {
  const token = jwt.sign({ sub: userId, role: 'BOTH', tv: 0 }, env.JWT_ACCESS_SECRET, {
    expiresIn: '15m',
  });
  return `bb_access=${token}`;
}

describe('Search, Location Discovery, Wishlist & Favorites APIs', () => {
  beforeEach(() => {
    wishlistStore.clear();
    favoriteStore.clear();
  });

  it('searches by query and filters by category/condition with pagination', async () => {
    const res = await request(app).get('/api/v1/books?q=Algorithms&category=engineering');
    expect(res.status).toBe(200);
    expect(res.body.data.books.length).toBe(1);
    expect(res.body.data.books[0].title).toBe('Introduction to Algorithms');
    expect(res.body.data.pagination.total).toBe(1);
  });

  it('sorts nearest books first using lat/lng coordinates and radiusKm', async () => {
    // Coordinates near Mumbai (19.076, 72.877) -> Mumbai book (b2) should come before Pune book (b1)
    const res = await request(app).get(
      '/api/v1/books?lat=19.076&lng=72.8777&sort=nearest'
    );
    expect(res.status).toBe(200);
    expect(res.body.data.books.length).toBe(2);
    expect(res.body.data.books[0].id).toBe('b2');
    expect(res.body.data.books[0].distanceKm).toBeLessThan(res.body.data.books[1].distanceKm);

    const radiusRes = await request(app).get(
      '/api/v1/books?lat=19.076&lng=72.8777&radiusKm=30&sort=nearest'
    );
    expect(radiusRes.status).toBe(200);
    expect(radiusRes.body.data.books.length).toBe(1);
    expect(radiusRes.body.data.books[0].id).toBe('b2');
  });

  it('adds, lists, and removes books in wishlist and favorites', async () => {
    const cookie = authCookie();

    const addWish = await request(app).post('/api/v1/wishlist/b1').set('Cookie', cookie);
    expect(addWish.status).toBe(201);

    const addFav = await request(app).post('/api/v1/favorites/b2').set('Cookie', cookie);
    expect(addFav.status).toBe(201);

    const listWish = await request(app).get('/api/v1/wishlist').set('Cookie', cookie);
    expect(listWish.status).toBe(200);
    expect(listWish.body.data.books.length).toBe(1);
    expect(listWish.body.data.books[0].id).toBe('b1');

    const listFav = await request(app).get('/api/v1/favorites').set('Cookie', cookie);
    expect(listFav.status).toBe(200);
    expect(listFav.body.data.books.length).toBe(1);
    expect(listFav.body.data.books[0].id).toBe('b2');

    const delWish = await request(app).delete('/api/v1/wishlist/b1').set('Cookie', cookie);
    expect(delWish.status).toBe(200);

    const afterDel = await request(app).get('/api/v1/wishlist').set('Cookie', cookie);
    expect(afterDel.body.data.books.length).toBe(0);
  });
});
