import { jest } from '@jest/globals';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';

const donorId = '11111111-1111-4111-8111-111111111111';
const receiver1Id = '22222222-2222-4222-8222-222222222222';
const receiver2Id = '33333333-3333-4333-8333-333333333333';
const bookId = '44444444-4444-4444-8444-444444444444';

const usersMap = new Map([
  [
    donorId,
    {
      id: donorId,
      email: 'donor-secret@bookbridge.org',
      role: 'BOTH',
      status: 'ACTIVE',
      isEmailVerified: true,
      tokenVersion: 0,
      deletedAt: null,
      profile: {
        fullName: 'Aarav Donor',
        phone: '+91 9800000001',
        addressLine: 'Secret Donor Lane 12',
        city: 'Pune',
        area: 'Kothrud',
        pincode: '411038',
        booksDonatedCount: 0,
        studentsHelpedCount: 0,
        ratingAvg: 0,
        ratingCount: 0,
      },
    },
  ],
  [
    receiver1Id,
    {
      id: receiver1Id,
      email: 'student1@bookbridge.org',
      role: 'RECEIVER',
      status: 'ACTIVE',
      isEmailVerified: true,
      tokenVersion: 0,
      deletedAt: null,
      profile: {
        fullName: 'Ananya Student',
        phone: '+91 9800000002',
        addressLine: 'Student Hostel 3',
        city: 'Pune',
        area: 'Shivajinagar',
        pincode: '411004',
        booksReceivedCount: 0,
        ratingAvg: 0,
        ratingCount: 0,
      },
    },
  ],
  [
    receiver2Id,
    {
      id: receiver2Id,
      email: 'student2@bookbridge.org',
      role: 'RECEIVER',
      status: 'ACTIVE',
      isEmailVerified: true,
      tokenVersion: 0,
      deletedAt: null,
      profile: {
        fullName: 'Rohan Student',
        phone: '+91 9800000003',
        addressLine: 'Hostel 8',
        city: 'Pune',
        area: 'Deccan',
        pincode: '411004',
        booksReceivedCount: 0,
        ratingAvg: 0,
        ratingCount: 0,
      },
    },
  ],
]);

let bookState;
const requestsStore = new Map();
const donationsStore = new Map();
const reviewsStore = [];
const notificationsStore = [];

function resetData() {
  bookState = {
    id: bookId,
    donorId,
    title: 'Introduction to Algorithms',
    status: 'AVAILABLE',
    quantity: 1,
    availableQuantity: 1,
    handoverMode: 'PICKUP',
    requestCount: 0,
    deletedAt: null,
    images: [],
  };
  requestsStore.clear();
  donationsStore.clear();
  reviewsStore.length = 0;
  notificationsStore.length = 0;
}

const mockPrisma = {
  user: {
    findUnique: jest.fn(async ({ where }) => usersMap.get(where.id) || null),
  },
  profile: {
    update: jest.fn(async ({ where, data }) => {
      const u = usersMap.get(where.userId);
      if (!u) return null;
      for (const [k, v] of Object.entries(data)) {
        if (v && typeof v === 'object' && 'increment' in v) {
          u.profile[k] = (u.profile[k] || 0) + v.increment;
        } else {
          u.profile[k] = v;
        }
      }
      return u.profile;
    }),
  },
  block: {
    findFirst: jest.fn(async () => null),
  },
  book: {
    findFirst: jest.fn(async ({ where }) => {
      if (where.id === bookId && !bookState.deletedAt) {
        return { ...bookState, donor: usersMap.get(donorId) };
      }
      return null;
    }),
    update: jest.fn(async ({ where, data }) => {
      if (where.id !== bookId) return null;
      for (const [k, v] of Object.entries(data)) {
        if (v && typeof v === 'object' && 'increment' in v) {
          bookState[k] += v.increment;
        } else {
          bookState[k] = v;
        }
      }
      return { ...bookState };
    }),
  },
  request: {
    findFirst: jest.fn(async ({ where }) => {
      for (const r of requestsStore.values()) {
        if (
          r.bookId === where.bookId &&
          r.requesterId === where.requesterId &&
          where.status?.in?.includes(r.status)
        ) {
          return structuredClone(r);
        }
      }
      return null;
    }),
    count: jest.fn(async ({ where }) => {
      let c = 0;
      for (const r of requestsStore.values()) {
        if (where.requesterId && r.requesterId !== where.requesterId) continue;
        if (where.bookId && r.bookId !== where.bookId) continue;
        if (where.status?.in && !where.status.in.includes(r.status)) continue;
        if (typeof where.status === 'string' && r.status !== where.status) continue;
        c += 1;
      }
      return c;
    }),
    findUnique: jest.fn(async ({ where }) => {
      const r = requestsStore.get(where.id);
      if (!r) return null;
      return {
        ...structuredClone(r),
        book: { ...bookState },
        donor: usersMap.get(r.donorId),
        requester: usersMap.get(r.requesterId),
        donation: Array.from(donationsStore.values()).find((d) => d.requestId === r.id) || null,
      };
    }),
    findMany: jest.fn(async ({ where }) => {
      const out = [];
      for (const r of requestsStore.values()) {
        if (where.requesterId && r.requesterId !== where.requesterId) continue;
        if (where.donorId && r.donorId !== where.donorId) continue;
        if (where.bookId && r.bookId !== where.bookId) continue;
        if (where.id?.not && r.id === where.id.not) continue;
        if (typeof where.status === 'string' && r.status !== where.status) continue;
        out.push({
          ...structuredClone(r),
          book: { ...bookState },
          donor: usersMap.get(r.donorId),
          requester: usersMap.get(r.requesterId),
          donation: Array.from(donationsStore.values()).find((d) => d.requestId === r.id) || null,
        });
      }
      return out;
    }),
    create: jest.fn(async ({ data }) => {
      const id = crypto.randomUUID();
      const record = {
        id,
        ...data,
        donorConfirmedHandover: false,
        receiverConfirmedHandover: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      requestsStore.set(id, record);
      return {
        ...structuredClone(record),
        book: { ...bookState },
        donor: usersMap.get(record.donorId),
        requester: usersMap.get(record.requesterId),
      };
    }),
    update: jest.fn(async ({ where, data }) => {
      const existing = requestsStore.get(where.id);
      const updated = { ...existing, ...data, updatedAt: new Date() };
      requestsStore.set(where.id, updated);
      return {
        ...structuredClone(updated),
        book: { ...bookState },
        donor: usersMap.get(updated.donorId),
        requester: usersMap.get(updated.requesterId),
        donation: Array.from(donationsStore.values()).find((d) => d.requestId === updated.id) || null,
      };
    }),
    updateMany: jest.fn(async ({ where, data }) => {
      let count = 0;
      for (const id of where.id.in) {
        const existing = requestsStore.get(id);
        if (existing) {
          requestsStore.set(id, { ...existing, ...data });
          count += 1;
        }
      }
      return { count };
    }),
  },
  donation: {
    create: jest.fn(async ({ data }) => {
      const id = crypto.randomUUID();
      const d = { id, ...data, createdAt: new Date() };
      donationsStore.set(id, d);
      return structuredClone(d);
    }),
    update: jest.fn(async ({ where, data }) => {
      const existing = donationsStore.get(where.id);
      const updated = { ...existing, ...data };
      donationsStore.set(where.id, updated);
      return structuredClone(updated);
    }),
    findUnique: jest.fn(async ({ where }) => donationsStore.get(where.id) || null),
    findMany: jest.fn(async () => Array.from(donationsStore.values())),
  },
  review: {
    findUnique: jest.fn(async ({ where }) =>
      reviewsStore.find(
        (rv) =>
          rv.donationId === where.donationId_reviewerId.donationId &&
          rv.reviewerId === where.donationId_reviewerId.reviewerId
      ) || null
    ),
    create: jest.fn(async ({ data }) => {
      const rv = { id: crypto.randomUUID(), ...data, createdAt: new Date() };
      reviewsStore.push(rv);
      return rv;
    }),
    aggregate: jest.fn(async ({ where }) => {
      const matching = reviewsStore.filter((rv) => rv.revieweeId === where.revieweeId);
      const sum = matching.reduce((acc, r) => acc + r.rating, 0);
      return {
        _avg: { rating: matching.length ? sum / matching.length : 0 },
        _count: { rating: matching.length },
      };
    }),
  },
  notification: {
    create: jest.fn(async ({ data }) => {
      const n = { id: crypto.randomUUID(), ...data, isRead: false, createdAt: new Date() };
      notificationsStore.push(n);
      return n;
    }),
  },
  $transaction: jest.fn(async (fn) => fn(mockPrisma)),
};

jest.unstable_mockModule('../src/config/prisma.js', () => ({ prisma: mockPrisma }));

const { default: request } = await import('supertest');
const { default: app } = await import('../src/app.js');
const { env } = await import('../src/config/env.js');

function cookieFor(id, role) {
  const token = jwt.sign({ sub: id, role, tv: 0 }, env.JWT_ACCESS_SECRET, { expiresIn: '15m' });
  return `bb_access=${token}`;
}

describe('Requests, Approval, Contact Privacy, Handover & Reviews API', () => {
  beforeEach(() => {
    resetData();
  });

  it('prevents donor from requesting own book', async () => {
    const res = await request(app)
      .post('/api/v1/requests')
      .set('Cookie', cookieFor(donorId, 'BOTH'))
      .send({ bookId });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('SELF_REQUEST_FORBIDDEN');
  });

  it('masks contact before approval, auto-declines competing requests on approval, completes dual handover, and accepts review', async () => {
    const r1Res = await request(app)
      .post('/api/v1/requests')
      .set('Cookie', cookieFor(receiver1Id, 'RECEIVER'))
      .send({ bookId, message: 'Need this for Sem 3 exams' });

    expect(r1Res.status).toBe(201);
    const req1 = r1Res.body.data.request;
    expect(req1.status).toBe('PENDING');
    expect(req1.donor.email).toBeUndefined();
    expect(req1.donor.profile.phone).toBeUndefined();
    expect(req1.donor.profile.addressLine).toBeUndefined();

    const r2Res = await request(app)
      .post('/api/v1/requests')
      .set('Cookie', cookieFor(receiver2Id, 'RECEIVER'))
      .send({ bookId, message: 'Would love to pick up today' });
    expect(r2Res.status).toBe(201);
    const req2 = r2Res.body.data.request;

    // Duplicate request blocked
    const dupRes = await request(app)
      .post('/api/v1/requests')
      .set('Cookie', cookieFor(receiver1Id, 'RECEIVER'))
      .send({ bookId });
    expect(dupRes.status).toBe(409);

    // Donor approves req1 -> req2 auto-declined, contact unlocked!
    const approveRes = await request(app)
      .patch(`/api/v1/requests/${req1.id}/respond`)
      .set('Cookie', cookieFor(donorId, 'BOTH'))
      .send({ action: 'APPROVE' });

    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.request.status).toBe('APPROVED');
    expect(approveRes.body.data.request.donor.profile.phone).toBe('+91 9800000001');
    expect(approveRes.body.data.request.donor.profile.addressLine).toBe('Secret Donor Lane 12');

    expect(requestsStore.get(req2.id).status).toBe('DECLINED');
    expect(bookState.availableQuantity).toBe(0);

    // Dual handover confirmation
    const donorConfirm = await request(app)
      .patch(`/api/v1/requests/${req1.id}/confirm-handover`)
      .set('Cookie', cookieFor(donorId, 'BOTH'));
    expect(donorConfirm.status).toBe(200);
    expect(donorConfirm.body.data.request.status).toBe('HANDED_OVER');

    const receiverConfirm = await request(app)
      .patch(`/api/v1/requests/${req1.id}/confirm-handover`)
      .set('Cookie', cookieFor(receiver1Id, 'RECEIVER'));
    expect(receiverConfirm.status).toBe(200);
    expect(receiverConfirm.body.data.request.status).toBe('COMPLETED');
    expect(bookState.status).toBe('COMPLETED');
    expect(usersMap.get(donorId).profile.studentsHelpedCount).toBe(1);

    // Leave review after completion
    const donationId = receiverConfirm.body.data.request.donation.id;
    const reviewRes = await request(app)
      .post(`/api/v1/donations/${donationId}/reviews`)
      .set('Cookie', cookieFor(receiver1Id, 'RECEIVER'))
      .send({ rating: 5, comment: 'Smooth pickup and spotless book!' });

    expect(reviewRes.status).toBe(201);
    expect(usersMap.get(donorId).profile.ratingAvg).toBe(5);
  });
});
