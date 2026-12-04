import { z } from 'zod';

export const createWantedSchema = z.object({
  title: z.string().trim().min(2, 'Book title is required').max(180),
  author: z.string().trim().max(140).optional().or(z.literal('')),
  isbn: z.string().trim().max(20).optional().or(z.literal('')),
  categoryId: z.string().uuid().optional().nullable().or(z.literal('')),
  subjectId: z.string().uuid().optional().nullable().or(z.literal('')),
  classOrSemester: z.string().trim().max(80).optional().or(z.literal('')),
  boardOrUniversity: z.string().trim().max(120).optional().or(z.literal('')),
  language: z.string().trim().min(2).max(40).default('English'),
  description: z.string().trim().max(1000).optional().or(z.literal('')),
  city: z.string().trim().min(2, 'City is required').max(80),
});

export const respondWantedSchema = z.object({
  message: z.string().trim().min(2, 'Please write a short note').max(600),
  bookId: z.string().uuid().optional().nullable().or(z.literal('')),
});

export const updateWantedStatusSchema = z.object({
  status: z.enum(['OPEN', 'FULFILLED', 'CLOSED']),
  fulfilledByBookId: z.string().uuid().optional().nullable(),
});
