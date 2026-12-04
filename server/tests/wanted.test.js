import { jest } from '@jest/globals';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';

const studentId = '11111111-1111-4111-8111-111111111111';
const donorId = '22222222-2222-4222-8222-222222222222';
const wantedStore = new Map();

const mockPrisma = {
  user: {
    findUnique: jest.fn(async ({ where }) =>
      where.id === studentId || where.id === donorId
        ? { id: where.id, role: 'BOTH', status: 'ACTIVE', tokenVersion: 0, deletedAt: null, profile: { fullName: 'Member' } }
        : null
    ),
  },
  location: {
    findFirst: jest.fn(async () => ({ id: 'loc-pune', city: 'Pune' })),
  },
  block: {
    findFirst: jest.fn(async () => null),
  },
  book: {
    findMany: jest.fn(async () => [{ slug: 'clean-code', updatedAt: new Date() }]),
  },
  wantedPost: {
    findMany: jest.fn(async () => Array.from(wantedStore.values())),
    count: jest.fn(async () => wantedStore.size),
    findUnique: jest.fn(async ({ where }) => wantedStore.get(where.id) || null),
    create: jest.fn(async ({ data }) => {
      const id = crypto.randomUUID();
      const post = { id, ...data, createdAt: new Date() };
      wantedStore.set(id, post);
      return post;
    }),
    update: jest.fn(async ({ where, data }) => {
      const p = wantedStore.get(where.id);
      Object.assign(p, data);
      return p;
    }),
  },
  conversation: {
    findFirst: jest.fn(async () => null),
    findUnique: jest.fn(async () => ({
      id: 'conv-1',
      participants: [{ userId: donorId }, { userId: studentId }],
    })),
    create: jest.fn(async () => ({
      id: 'conv-1',
      type: 'DIRECT',
      participants: [{ userId: donorId }, { userId: studentId }],
    })),
    update: jest.fn(async () => ({})),
  },
  message: {
    create: jest.fn(async ({ data }) => ({ id: 'm1', ...data, sender: { profile: { fullName: 'Donor' } } })),
  },
  notification: {
    create: jest.fn(async ({ data }) => ({ id: 'n1', ...data })),
  },
  $transaction: jest.fn(async (ops) => Promise.all(ops)),
};

jest.unstable_mockModule('../src/config/prisma.js', () => ({ prisma: mockPrisma }));

const { default: request } = await import('supertest');
const { default: app } = await import('../src/app.js');
const { env } = await import('../src/config/env.js');

function cookieFor(id) {
  const token = jwt.sign({ sub: id, role: 'BOTH', tv: 0 }, env.JWT_ACCESS_SECRET, { expiresIn: '15m' });
  return `bb_access=${token}`;
}

describe('Wanted Board & Sitemap APIs', () => {
  beforeEach(() => {
    wantedStore.clear();
  });

  it('creates, lists, responds to, and closes a wanted book post', async () => {
    const createRes = await request(app)
      .post('/api/v1/wanted')
      .set('Cookie', cookieFor(studentId))
      .send({
        title: 'Operating System Concepts',
        author: 'Abraham Silberschatz',
        city: 'Pune',
      });
    expect(createRes.status).toBe(201);
    const postId = createRes.body.data.post.id;

    const listRes = await request(app).get('/api/v1/wanted?city=Pune');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.posts.length).toBe(1);

    const respondRes = await request(app)
      .post(`/api/v1/wanted/${postId}/respond`)
      .set('Cookie', cookieFor(donorId))
      .send({ message: 'I have the 9th edition in Kothrud!' });
    expect(respondRes.status).toBe(200);
    expect(respondRes.body.data.conversationId).toBe('conv-1');

    const closeRes = await request(app)
      .patch(`/api/v1/wanted/${postId}/status`)
      .set('Cookie', cookieFor(studentId))
      .send({ status: 'FULFILLED' });
    expect(closeRes.status).toBe(200);
    expect(closeRes.body.data.post.status).toBe('FULFILLED');
  });

  it('serves dynamic XML sitemap', async () => {
    const res = await request(app).get('/sitemap.xml');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('application/xml');
    expect(res.text).toContain('/books/clean-code');
  });
});
