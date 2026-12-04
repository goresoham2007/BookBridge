import { z } from 'zod';

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(80).optional(),
  role: z.enum(['DONOR', 'RECEIVER', 'BOTH']).optional(),
  bio: z.string().trim().max(500).optional().nullable(),
  phone: z
    .string()
    .trim()
    .regex(/^[+\d\s-]{7,18}$/, 'Please enter a valid phone number')
    .optional()
    .nullable()
    .or(z.literal('')),
  accountKind: z.enum(['INDIVIDUAL', 'STUDENT', 'NGO', 'INSTITUTION']).optional(),
  institutionName: z.string().trim().max(120).optional().nullable(),
  classOrSemester: z.string().trim().max(60).optional().nullable(),
  boardOrUniversity: z.string().trim().max(120).optional().nullable(),
  ngoName: z.string().trim().max(120).optional().nullable(),
  ngoRegistrationNo: z.string().trim().max(80).optional().nullable(),
  ngoWebsite: z.string().trim().url('Please enter a valid URL').optional().nullable().or(z.literal('')),
  city: z.string().trim().max(80).optional().nullable(),
  area: z.string().trim().max(100).optional().nullable(),
  pincode: z
    .string()
    .trim()
    .regex(/^\d{5,8}$/, 'Pincode must be 5-8 digits')
    .optional()
    .nullable()
    .or(z.literal('')),
  addressLine: z.string().trim().max(240).optional().nullable(),
  latitude: z.coerce.number().min(-90).max(90).optional().nullable(),
  longitude: z.coerce.number().min(-180).max(180).optional().nullable(),
  preferredLanguage: z.enum(['en', 'hi', 'mr']).optional(),
});

export const ngoVerificationSchema = z.object({
  organizationName: z.string().trim().min(2).max(140),
  registrationNumber: z.string().trim().min(2).max(80),
  documentType: z.string().trim().min(2).max(100),
  notes: z.string().trim().max(500).optional(),
});

export const deleteAccountSchema = z.object({
  password: z.string().optional(),
  confirmation: z.literal('DELETE', {
    errorMap: () => ({ message: 'Type DELETE to confirm account deletion' }),
  }),
});
