import bcrypt from 'bcryptjs';
import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { deleteFromCloudinary, uploadBufferToCloudinary } from '../config/cloudinary.js';
import { sanitizeUserOutput } from './auth.service.js';

export async function getMyProfile(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      profile: { include: { location: true } },
      ngoVerifications: { orderBy: { createdAt: 'desc' }, take: 5 },
    },
  });

  if (!user || user.deletedAt) {
    throw new AppError('User not found', 404, 'NOT_FOUND');
  }

  return sanitizeUserOutput(user);
}

export async function getPublicProfile(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      role: true,
      status: true,
      isEmailVerified: true,
      createdAt: true,
      deletedAt: true,
      profile: {
        select: {
          fullName: true,
          avatarUrl: true,
          bio: true,
          accountKind: true,
          institutionName: true,
          classOrSemester: true,
          boardOrUniversity: true,
          ngoName: true,
          ngoWebsite: true,
          isNgoVerified: true,
          city: true,
          area: true,
          studentsHelpedCount: true,
          booksDonatedCount: true,
          booksReceivedCount: true,
          ratingAvg: true,
          ratingCount: true,
        },
      },
    },
  });

  if (!user || user.deletedAt || user.status === 'DELETED' || user.status === 'BANNED') {
    throw new AppError('User profile not found', 404, 'NOT_FOUND');
  }

  return user;
}

export async function updateMyProfile(userId, data) {
  const { role, city, ...profileFields } = data;

  let matchedLocation = null;
  if (city) {
    matchedLocation = await prisma.location.findFirst({
      where: { city: { equals: city, mode: 'insensitive' }, isActive: true },
    });
  }

  const currentUser = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });

  if (!currentUser) {
    throw new AppError('User not found', 404, 'NOT_FOUND');
  }

  const nextRole = currentUser.role === 'ADMIN' ? 'ADMIN' : role || currentUser.role;

  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      role: nextRole,
      profile: {
        update: {
          ...profileFields,
          ...(city !== undefined
            ? {
                city: matchedLocation?.city || city || null,
                locationId: matchedLocation?.id || null,
                ...(matchedLocation && profileFields.latitude === undefined
                  ? {
                      latitude: matchedLocation.latitude,
                      longitude: matchedLocation.longitude,
                    }
                  : {}),
              }
            : {}),
        },
      },
    },
    include: {
      profile: { include: { location: true } },
    },
  });

  return sanitizeUserOutput(updated);
}

export async function uploadProfileAvatar(userId, file) {
  if (!file?.buffer) {
    throw new AppError('Please select an image file to upload', 400, 'FILE_REQUIRED');
  }

  const existing = await prisma.profile.findUnique({
    where: { userId },
    select: { avatarPublicId: true },
  });

  const uploaded = await uploadBufferToCloudinary(file.buffer, {
    folder: 'bookbridge/avatars',
    allowedMimes: ['image/jpeg', 'image/png', 'image/webp'],
    resourceType: 'image',
  });

  const updatedProfile = await prisma.profile.update({
    where: { userId },
    data: {
      avatarUrl: uploaded.url,
      avatarPublicId: uploaded.publicId,
    },
  });

  if (existing?.avatarPublicId) {
    await deleteFromCloudinary(existing.avatarPublicId, 'image');
  }

  return updatedProfile;
}

export async function submitNgoVerification(userId, payload, file) {
  if (!file?.buffer) {
    throw new AppError('Please attach an NGO or institution verification document', 400, 'FILE_REQUIRED');
  }

  const pendingExists = await prisma.ngoVerification.findFirst({
    where: { userId, status: 'PENDING' },
  });
  if (pendingExists) {
    throw new AppError(
      'You already have a pending verification request under review',
      409,
      'VERIFICATION_PENDING'
    );
  }

  const isPdf = file.mimetype === 'application/pdf';
  const uploaded = await uploadBufferToCloudinary(file.buffer, {
    folder: 'bookbridge/ngo-documents',
    allowedMimes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
    resourceType: isPdf ? 'raw' : 'image',
  });

  const [verification] = await prisma.$transaction([
    prisma.ngoVerification.create({
      data: {
        userId,
        organizationName: payload.organizationName,
        registrationNumber: payload.registrationNumber,
        documentType: payload.documentType,
        notes: payload.notes || null,
        documentUrl: uploaded.url,
        documentPublicId: uploaded.publicId,
        status: 'PENDING',
      },
    }),
    prisma.profile.update({
      where: { userId },
      data: {
        ngoName: payload.organizationName,
        ngoRegistrationNo: payload.registrationNumber,
      },
    }),
  ]);

  return verification;
}

export async function getMyNgoVerifications(userId) {
  return prisma.ngoVerification.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
  });
}

export async function deleteMyAccount(userId, { password }) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { profile: true },
  });

  if (!user || user.deletedAt) {
    throw new AppError('Account not found', 404, 'NOT_FOUND');
  }

  if (user.passwordHash) {
    if (!password) {
      throw new AppError('Password is required to delete your account', 400, 'PASSWORD_REQUIRED');
    }
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      throw new AppError('Incorrect password', 400, 'INVALID_PASSWORD');
    }
  }

  if (user.profile?.avatarPublicId) {
    await deleteFromCloudinary(user.profile.avatarPublicId, 'image');
  }

  const anonymizedEmail = `deleted_${user.id}@deleted.bookbridge.local`;

  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: {
        email: anonymizedEmail,
        passwordHash: null,
        googleId: null,
        status: 'DELETED',
        deletedAt: new Date(),
        tokenVersion: { increment: 1 },
      },
    }),
    prisma.profile.update({
      where: { userId },
      data: {
        fullName: 'Deleted User',
        avatarUrl: null,
        avatarPublicId: null,
        phone: null,
        bio: null,
        addressLine: null,
      },
    }),
  ]);
}
