import { z } from 'zod';

export const createRequestSchema = z.object({
  bookId: z.string().uuid('Invalid book ID'),
  message: z.string().trim().max(600).optional().or(z.literal('')),
  quantityRequested: z.coerce.number().int().min(1).max(50).default(1),
  captchaToken: z.string().optional(),
});

export const respondRequestSchema = z.object({
  action: z.enum(['APPROVE', 'DECLINE']),
  declineReason: z.string().trim().max(400).optional().or(z.literal('')),
});

export const createReviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(600).optional().or(z.literal('')),
});
