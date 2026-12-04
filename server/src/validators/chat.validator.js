import { z } from 'zod';

export const startConversationSchema = z.object({
  recipientId: z.string().uuid('Invalid recipient ID'),
  bookId: z.string().uuid().optional(),
  requestId: z.string().uuid().optional(),
  wantedPostId: z.string().uuid().optional(),
});

export const sendMessageSchema = z.object({
  content: z.string().trim().max(2000).optional().or(z.literal('')),
  suggestedBookId: z.string().uuid().optional().or(z.literal('')),
});

export const aiChatSchema = z.object({
  message: z.string().trim().min(1, 'Please enter a message').max(1000),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(1200),
      })
    )
    .max(12)
    .optional(),
});
