import { z } from 'zod';

export const createReportSchema = z
  .object({
    targetType: z.enum(['BOOK', 'USER', 'WANTED_POST', 'MESSAGE']),
    targetBookId: z.string().uuid().optional(),
    targetUserId: z.string().uuid().optional(),
    targetWantedPostId: z.string().uuid().optional(),
    reason: z.enum(['FAKE_LISTING', 'SPAM', 'ABUSE', 'INAPPROPRIATE_CONTENT', 'SCAM', 'OTHER']),
    details: z.string().trim().max(1000).optional().or(z.literal('')),
  })
  .refine(
    (d) => Boolean(d.targetBookId || d.targetUserId || d.targetWantedPostId),
    'A target ID is required to submit a report'
  );

export const blockUserSchema = z.object({
  reason: z.string().trim().max(300).optional().or(z.literal('')),
});

export const verifyNgoDecisionSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  rejectionReason: z.string().trim().max(500).optional().or(z.literal('')),
});

export const moderateBookSchema = z.object({
  status: z.enum(['AVAILABLE', 'REJECTED']),
  rejectionReason: z.string().trim().max(500).optional().or(z.literal('')),
});

export const resolveReportSchema = z.object({
  status: z.enum(['RESOLVED', 'DISMISSED']),
  actionTaken: z.enum(['NONE', 'WARNED', 'LISTING_REMOVED', 'SUSPENDED', 'BANNED']).default('NONE'),
  resolutionNote: z.string().trim().max(500).optional().or(z.literal('')),
});

export const updateUserStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'WARNED', 'SUSPENDED', 'BANNED']),
  reason: z.string().trim().max(400).optional().or(z.literal('')),
});

export const createCategorySchema = z.object({
  name: z.string().trim().min(2).max(60),
  slug: z.string().trim().min(2).max(60).regex(/^[a-z0-9-]+$/),
  icon: z.string().trim().max(40).default('book'),
  description: z.string().trim().max(300).optional(),
  sortOrder: z.coerce.number().int().min(0).default(0),
});

export const createSubjectSchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/),
  categoryId: z.string().uuid().optional().nullable(),
});

export const createLocationSchema = z.object({
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  country: z.string().trim().min(2).max(80).default('India'),
  pincodePrefix: z.string().trim().max(10).optional(),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
});
