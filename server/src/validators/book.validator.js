import { z } from 'zod';

const optionalTrimmed = z.string().trim().max(500).optional().nullable().or(z.literal(''));

export const createBookSchema = z.object({
  title: z.string().trim().min(2, 'Title must be at least 2 characters').max(180),
  author: z.string().trim().min(2, 'Author must be at least 2 characters').max(140),
  isbn: z
    .string()
    .trim()
    .max(20)
    .optional()
    .nullable()
    .or(z.literal('')),
  publisher: optionalTrimmed,
  edition: z.string().trim().max(80).optional().nullable().or(z.literal('')),
  description: z.string().trim().max(2000).optional().nullable().or(z.literal('')),
  categoryId: z.string().uuid('Please choose a valid category'),
  subjectId: z.string().uuid().optional().nullable().or(z.literal('')),
  classOrSemester: z.string().trim().max(80).optional().nullable().or(z.literal('')),
  boardOrUniversity: z.string().trim().max(120).optional().nullable().or(z.literal('')),
  language: z.string().trim().min(2).max(40).default('English'),
  condition: z.enum(['NEW', 'GOOD', 'FAIR']).default('GOOD'),
  listingType: z.enum(['SINGLE', 'BULK', 'DIGITAL_NOTES']).default('SINGLE'),
  quantity: z.coerce.number().int().min(1).max(200).default(1),
  bulkDetails: z.string().trim().max(2000).optional().nullable().or(z.literal('')),
  handoverMode: z.enum(['PICKUP', 'MEETUP', 'COURIER', 'ANY']).default('ANY'),
  city: z.string().trim().min(2, 'Pickup city is required').max(80),
  area: z.string().trim().max(100).optional().nullable().or(z.literal('')),
  pincode: z
    .string()
    .trim()
    .regex(/^\d{5,8}$/, 'Pincode must be 5-8 digits')
    .optional()
    .nullable()
    .or(z.literal('')),
  latitude: z.coerce.number().min(-90).max(90).optional().nullable(),
  longitude: z.coerce.number().min(-180).max(180).optional().nullable(),
  autofillCoverUrl: z
    .string()
    .trim()
    .url()
    .refine(
      (url) =>
        url.startsWith('https://covers.openlibrary.org/') ||
        url.startsWith('https://books.google.com/') ||
        url.startsWith('https://books.googleusercontent.com/'),
      'Cover URL must come from Open Library or Google Books'
    )
    .optional()
    .nullable()
    .or(z.literal('')),
  autofillCoverSource: z.enum(['OPEN_LIBRARY', 'GOOGLE_BOOKS']).optional(),
});

export const updateBookSchema = createBookSchema.partial().extend({
  removeImageIds: z
    .union([z.array(z.string().uuid()), z.string().transform((v) => JSON.parse(v))])
    .optional(),
});

export const updateBookStatusSchema = z.object({
  status: z.enum(['AVAILABLE', 'PAUSED', 'CANCELLED']),
});

export const lookupBookQuerySchema = z.object({
  isbn: z.string().trim().optional(),
  title: z.string().trim().optional(),
});

export const searchBooksQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  category: z.string().trim().max(80).optional(),
  subject: z.string().trim().max(80).optional(),
  classOrSemester: z.string().trim().max(80).optional(),
  board: z.string().trim().max(120).optional(),
  condition: z.enum(['NEW', 'GOOD', 'FAIR']).optional(),
  listingType: z.enum(['SINGLE', 'BULK', 'DIGITAL_NOTES']).optional(),
  language: z.string().trim().max(40).optional(),
  city: z.string().trim().max(80).optional(),
  pincode: z.string().trim().max(10).optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  radiusKm: z.coerce.number().positive().max(2000).optional(),
  sort: z.enum(['newest', 'nearest', 'relevance', 'popular']).default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(40).default(12),
});
