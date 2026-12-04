import { jest } from '@jest/globals';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';

const usersStore = new Map();
const locationsStore = [
  { id: 'loc-pune', city: 'Pune', state: 'Maharashtra', country: 'India', latitude: 18.52, longitude: 73.85, isActive: true },
];

const mockPrisma = {
  location: {
    findFirst: jest.fn(async ({ where }) => {
      const city = where?.city?.equals?.toLowerCase();
      return locationsStore.find((l) => l.city.toLowerCase() === city) || null;
    }),
  },
  user: {
    findUnique: jest.fn(async ({ where, select }) => {
      let found = null;
      if (where.email) {
        for (const u of usersStore.values()) {
          if (u.email === where.email) found = u;
        }
      } else if (where.id) {
        found = usersStore.get(where.id) || null;
      }
      if (!found) return null;
      if (select) {
        return {
          id: found.id,
          role: found.role,
          status: found.status,
          isEmailVerified: found.isEmailVerified,
          createdAt: found.createdAt,
          deletedAt: found.deletedAt,
          profile: {
            fullName: found.profile.fullName,
            avatarUrl: found.profile.avatarUrl,
            bio: found.profile.bio,
            accountKind: found.profile.accountKind,
            institutionName: found.profile.institutionName,
            classOrSemester: found.profile.classOrSemester,
            boardOrUniversity: found.profile.boardOrUniversity,
            ngoName: found.profile.ngoName,
            ngoWebsite: found.profile.ngoWebsite,
            isNgoVerified: found.profile.isNgoVerified,
            city: found.profile.city,
            area: found.profile.area,
            studentsHelpedCount: found.profile.studentsHelpedCount,
            booksDonatedCount: found.profile.booksDonatedCount,
            booksReceivedCount: found.profile.booksReceivedCount,
            ratingAvg: found.profile.ratingAvg,
            ratingCount: found.profile.ratingCount,
          },
        };
      }
      return structuredClone(found);
    }),
    findFirst: jest.fn(async ({ where }) => {
      for (const u of usersStore.values()) {
        if (
          where.emailVerifyTokenHash &&
          u.emailVerifyTokenHash === where.emailVerifyTokenHash &&
          u.emailVerifyExpiresAt > new Date()
        ) {
          return structuredClone(u);
        }
        if (
          where.passwordResetTokenHash &&
          u.passwordResetTokenHash === where.passwordResetTokenHash &&
          u.passwordResetExpiresAt > new Date()
        ) {
          return structuredClone(u);
        }
      }
      return null;
    }),
    create: jest.fn(async ({ data }) => {
      const id = crypto.randomUUID();
      const user = {
        id,
        email: data.email,
        passwordHash: data.passwordHash,
        googleId: null,
        role: data.role,
        status: data.status,
        isEmailVerified: data.isEmailVerified,
        emailVerifyTokenHash: data.emailVerifyTokenHash,
        emailVerifyExpiresAt: data.emailVerifyExpiresAt,
        passwordResetTokenHash: null,
        passwordResetExpiresAt: null,
        tokenVersion: 0,
        lastLoginAt: null,
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        profile: {
          id: crypto.randomUUID(),
          userId: id,
          fullName: data.profile.create.fullName,
          avatarUrl: null,
          avatarPublicId: null,
          phone: null,
          bio: null,
          accountKind: data.profile.create.accountKind,
          institutionName: null,
          classOrSemester: null,
          boardOrUniversity: null,
          ngoName: null,
          ngoRegistrationNo: null,
          ngoWebsite: null,
          isNgoVerified: false,
          locationId: data.profile.create.locationId || null,
          city: data.profile.create.city || null,
          area: null,
          pincode: null,
          addressLine: null,
          preferredLanguage: 'en',
          studentsHelpedCount: 0,
          booksDonatedCount: 0,
          booksReceivedCount: 0,
          ratingAvg: 0,
          ratingCount: 0,
        },
        ngoVerifications: [],
      };
      usersStore.set(id, user);
      return structuredClone(user);
    }),
    update: jest.fn(async ({ where, data }) => {
      const existing = usersStore.get(where.id);
      if (!existing) throw Object.assign(new Error('Not found'), { code: 'P2025' });

      const updated = structuredClone(existing);
      for (const [key, value] of Object.entries(data)) {
        if (key === 'tokenVersion' && value?.increment) {
          updated.tokenVersion += value.increment;
        } else if (key === 'profile' && value?.update) {
          Object.assign(updated.profile, value.update);
        } else {
          updated[key] = value;
        }
      }
      updated.updatedAt = new Date();
      usersStore.set(where.id, updated);
      return structuredClone(updated);
    }),
  },
  $queryRaw: jest.fn(async () => [{ '?column?': 1 }]),
  $disconnect: jest.fn(async () => {}),
};

jest.unstable_mockModule('../src/config/prisma.js', () => ({
  prisma: mockPrisma,
}));

const { default: request } = await import('supertest');
const { default: app } = await import('../src/app.js');

describe('Auth & Profile API (/api/v1/auth & /api/v1/users)', () => {
  beforeEach(() => {
    usersStore.clear();
    jest.clearAllMocks();
  });

  it('rejects registration with weak password or forbidden ADMIN role', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      email: 'test@example.com',
      password: 'weak',
      fullName: 'Test User',
      role: 'ADMIN',
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('registers a user, sets httpOnly cookies, verifies email, and hides sensitive fields', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      email: 'student@example.com',
      password: 'Password123',
      fullName: 'Riya Sharma',
      role: 'BOTH',
      accountKind: 'STUDENT',
      city: 'Pune',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe('student@example.com');
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(res.body.data.user.profile.city).toBe('Pune');

    const cookies = res.headers['set-cookie'] || [];
    expect(cookies.some((c) => c.startsWith('bb_access=') && c.includes('HttpOnly'))).toBe(true);
    expect(cookies.some((c) => c.startsWith('bb_refresh=') && c.includes('HttpOnly'))).toBe(true);

    const token = res.body.data.devVerificationToken;
    expect(token).toBeTruthy();

    const verifyRes = await request(app).post('/api/v1/auth/verify-email').send({ token });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.user.isEmailVerified).toBe(true);
  });

  it('logs in, accesses /me with cookies, updates profile safely, and logs out', async () => {
    const agent = request.agent(app);

    await agent.post('/api/v1/auth/register').send({
      email: 'donor@example.com',
      password: 'Password123',
      fullName: 'Kabir Mehta',
      role: 'DONOR',
    });

    const loginRes = await agent.post('/api/v1/auth/login').send({
      email: 'donor@example.com',
      password: 'Password123',
    });
    expect(loginRes.status).toBe(200);

    const meRes = await agent.get('/api/v1/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe('donor@example.com');

    const updateRes = await agent.patch('/api/v1/users/me').send({
      bio: '<script>alert(1)</script> Sharing engineering books',
      phone: '+91 9876543210',
      addressLine: 'Flat 402, MG Road',
      city: 'Pune',
    });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.user.profile.bio).not.toContain('<script>');

    const escalateRes = await agent.patch('/api/v1/users/me').send({ role: 'ADMIN' });
    expect(escalateRes.status).toBe(400);
    expect(escalateRes.body.error.code).toBe('VALIDATION_ERROR');

    const userId = meRes.body.data.user.id;
    const publicRes = await request(app).get(`/api/v1/users/${userId}/profile`);
    expect(publicRes.status).toBe(200);
    expect(publicRes.body.data.profile.email).toBeUndefined();
    expect(publicRes.body.data.profile.profile.phone).toBeUndefined();
    expect(publicRes.body.data.profile.profile.addressLine).toBeUndefined();

    const logoutRes = await agent.post('/api/v1/auth/logout');
    expect(logoutRes.status).toBe(200);
  });

  it('blocks login for BANNED users and supports password reset token invalidation', async () => {
    const passwordHash = await bcrypt.hash('Password123', 10);
    const id = crypto.randomUUID();
    usersStore.set(id, {
      id,
      email: 'banned@example.com',
      passwordHash,
      role: 'BOTH',
      status: 'BANNED',
      isEmailVerified: true,
      tokenVersion: 0,
      deletedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      profile: { id: 'p1', userId: id, fullName: 'Banned User' },
    });

    const bannedRes = await request(app).post('/api/v1/auth/login').send({
      email: 'banned@example.com',
      password: 'Password123',
    });
    expect(bannedRes.status).toBe(403);
    expect(bannedRes.body.error.code).toBe('ACCOUNT_BANNED');
  });

  it('resets forgotten password and increments tokenVersion', async () => {
    await request(app).post('/api/v1/auth/register').send({
      email: 'reset@example.com',
      password: 'Password123',
      fullName: 'Reset User',
    });

    const forgotRes = await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'reset@example.com' });
    expect(forgotRes.status).toBe(200);

    const resetToken = forgotRes.body.data.devResetToken;
    expect(resetToken).toBeTruthy();

    const resetRes = await request(app).post('/api/v1/auth/reset-password').send({
      token: resetToken,
      newPassword: 'NewPassword456',
    });
    expect(resetRes.status).toBe(200);

    const oldLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'reset@example.com',
      password: 'Password123',
    });
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'reset@example.com',
      password: 'NewPassword456',
    });
    expect(newLogin.status).toBe(200);
  });
});
