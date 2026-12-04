import { jest } from '@jest/globals';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';

const adminId = '99999999-9999-4999-8999-999999999999';
const memberId = '11111111-1111-4111-8111-111111111111';
const offenderId = '22222222-2222-4222-8222-222222222222';
const bookId = '33333333-3333-4333-8333-333333333333';
const ngoVerifId = '44444444-4444-4444-8444-444444444444';

const usersMap = new Map([
  [adminId, { id: adminId, email: 'admin@bookbridge.org', role: 'ADMIN', status: 'ACTIVE', tokenVersion: 0, deletedAt: null, profile: { fullName: 'Admin' } }],
  [memberId, { id: memberId, email: 'member@bookbridge.org', role: 'BOTH', status: 'ACTIVE', tokenVersion: 0, deletedAt: null, profile: { fullName: 'Member', isNgoVerified: false } }],
  [offenderId, { id: offenderId, email: 'offender@bookbridge.org', role: 'BOTH', status: 'ACTIVE', tokenVersion: 0, deletedAt: null, profile: { fullName: 'Offender', isNgoVerified: false } }],
]);

const booksMap = new Map([
  [bookId, { id: bookId, donorId: offenderId, title: 'Suspicious Listing', status: 'AVAILABLE', city: 'Pune', categoryId: 'cat-1', deletedAt: null, donor: { id: offenderId, email: 'offender@bookbridge.org' } }],
]);

const verifsMap = new Map([
  [ngoVerifId, { id: ngoVerifId, userId: memberId, organizationName: 'Hope Foundation', status: 'PENDING' }],
]);

const reportsMap = new Map();
const blocksMap = new Map();
const auditLogs = [];

const mockPrisma = {
  user: {
    findUnique: jest.fn(async ({ where }) => usersMap.get(where.id) || null),
    count: jest.fn(async () => usersMap.size),
    update: jest.fn(async ({ where, data }) => {
      const u = usersMap.get(where.id);
      if (data.tokenVersion?.increment) u.tokenVersion += data.tokenVersion.increment;
      if (data.status) u.status = data.status;
      return structuredClone(u);
    }),
  },
  profile: {
    update: jest.fn(async ({ where, data }) => {
      const u = usersMap.get(where.userId);
      Object.assign(u.profile, data);
      return u.profile;
    }),
  },
  book: {
    findFirst: jest.fn(async ({ where }) => booksMap.get(where.id) || null),
    count: jest.fn(async () => 1),
    update: jest.fn(async ({ where, data }) => {
      const b = booksMap.get(where.id);
      Object.assign(b, data);
      return structuredClone(b);
    }),
    groupBy: jest.fn(async ({ by }) =>
      by[0] === 'city' ? [{ city: 'Pune', _count: { id: 4 } }] : [{ categoryId: 'cat-1', _count: { id: 4 } }]
    ),
  },
  category: {
    findMany: jest.fn(async () => [{ id: 'cat-1', name: 'Engineering' }]),
  },
  donation: {
    count: jest.fn(async ({ where } = {}) => (where?.status === 'COMPLETED' ? 3 : 4)),
  },
  ngoVerification: {
    findUnique: jest.fn(async ({ where }) => verifsMap.get(where.id) || null),
    count: jest.fn(async () => 1),
    update: jest.fn(async ({ where, data }) => {
      const v = verifsMap.get(where.id);
      Object.assign(v, data);
      return structuredClone(v);
    }),
  },
  report: {
    create: jest.fn(async ({ data }) => {
      const id = crypto.randomUUID();
      const r = { id, ...data, createdAt: new Date() };
      reportsMap.set(id, r);
      return structuredClone(r);
    }),
    findUnique: jest.fn(async ({ where }) => {
      const r = reportsMap.get(where.id);
      if (!r) return null;
      return { ...structuredClone(r), targetBook: booksMap.get(r.targetBookId) || null };
    }),
    count: jest.fn(async () => reportsMap.size),
    update: jest.fn(async ({ where, data }) => {
      const r = reportsMap.get(where.id);
      Object.assign(r, data);
      return structuredClone(r);
    }),
  },
  block: {
    upsert: jest.fn(async ({ where, create }) => {
      const key = `${where.blockerId_blockedId.blockerId}:${where.blockerId_blockedId.blockedId}`;
      const b = { id: crypto.randomUUID(), ...create };
      blocksMap.set(key, b);
      return b;
    }),
    deleteMany: jest.fn(async ({ where }) => {
      blocksMap.delete(`${where.blockerId}:${where.blockedId}`);
      return { count: 1 };
    }),
  },
  notification: {
    create: jest.fn(async ({ data }) => ({ id: crypto.randomUUID(), ...data })),
  },
  auditLog: {
    create: jest.fn(async ({ data }) => {
      const log = { id: crypto.randomUUID(), ...data, createdAt: new Date() };
      auditLogs.push(log);
      return log;
    }),
    findMany: jest.fn(async () => [...auditLogs]),
  },
  $transaction: jest.fn(async (ops) => Promise.all(ops)),
};

jest.unstable_mockModule('../src/config/prisma.js', () => ({ prisma: mockPrisma }));

const { default: request } = await import('supertest');
const { default: app } = await import('../src/app.js');
const { env } = await import('../src/config/env.js');

function cookieFor(id, role) {
  const token = jwt.sign({ sub: id, role, tv: 0 }, env.JWT_ACCESS_SECRET, { expiresIn: '15m' });
  return `bb_access=${token}`;
}

describe('Safety (Reports/Blocks) & Admin RBAC APIs', () => {
  beforeEach(() => {
    auditLogs.length = 0;
    reportsMap.clear();
    blocksMap.clear();
  });

  it('blocks non-admin users from accessing /api/v1/admin/*', async () => {
    const res = await request(app)
      .get('/api/v1/admin/analytics')
      .set('Cookie', cookieFor(memberId, 'BOTH'));

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('allows reporting & blocking, then admin verifies NGO, resolves report with removal, and records audit logs', async () => {
    const memberCookie = cookieFor(memberId, 'BOTH');
    const adminCookie = cookieFor(adminId, 'ADMIN');

    const reportRes = await request(app)
      .post('/api/v1/reports')
      .set('Cookie', memberCookie)
      .send({
        targetType: 'BOOK',
        targetBookId: bookId,
        reason: 'FAKE_LISTING',
        details: 'Seller asked for shipping money upfront',
      });
    expect(reportRes.status).toBe(201);
    const reportId = reportRes.body.data.report.id;

    const blockRes = await request(app)
      .post(`/api/v1/blocks/${offenderId}`)
      .set('Cookie', memberCookie)
      .send({ reason: 'Spam messages' });
    expect(blockRes.status).toBe(201);

    const analyticsRes = await request(app)
      .get('/api/v1/admin/analytics')
      .set('Cookie', adminCookie);
    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body.data.overview.completionRate).toBe(75);
    expect(analyticsRes.body.data.topCities[0].city).toBe('Pune');

    const verifyRes = await request(app)
      .patch(`/api/v1/admin/ngo-verifications/${ngoVerifId}`)
      .set('Cookie', adminCookie)
      .send({ status: 'APPROVED' });
    expect(verifyRes.status).toBe(200);
    expect(usersMap.get(memberId).profile.isNgoVerified).toBe(true);

    const resolveRes = await request(app)
      .patch(`/api/v1/admin/reports/${reportId}/resolve`)
      .set('Cookie', adminCookie)
      .send({
        status: 'RESOLVED',
        actionTaken: 'LISTING_REMOVED',
        resolutionNote: 'Confirmed scam listing',
      });
    expect(resolveRes.status).toBe(200);
    expect(booksMap.get(bookId).status).toBe('REJECTED');

    const suspendRes = await request(app)
      .patch(`/api/v1/admin/users/${offenderId}/status`)
      .set('Cookie', adminCookie)
      .send({ status: 'SUSPENDED', reason: 'Repeated scam reports' });
    expect(suspendRes.status).toBe(200);
    expect(usersMap.get(offenderId).tokenVersion).toBe(1);

    const logsRes = await request(app)
      .get('/api/v1/admin/audit-logs')
      .set('Cookie', adminCookie);
    expect(logsRes.status).toBe(200);
    expect(logsRes.body.data.logs.length).toBeGreaterThanOrEqual(4);
  });
});
