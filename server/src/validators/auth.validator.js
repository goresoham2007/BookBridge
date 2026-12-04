import { z } from 'zod';

const passwordRule = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password cannot exceed 72 characters')
  .regex(/[A-Za-z]/, 'Password must include at least one letter')
  .regex(/[0-9]/, 'Password must include at least one number');

export const registerSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please provide a valid email address'),
  password: passwordRule,
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80),
  role: z.enum(['DONOR', 'RECEIVER', 'BOTH']).default('BOTH'),
  accountKind: z.enum(['INDIVIDUAL', 'STUDENT', 'NGO', 'INSTITUTION']).default('INDIVIDUAL'),
  city: z.string().trim().max(80).optional().or(z.literal('')),
  captchaToken: z.string().optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please provide a valid email address'),
  password: z.string().min(1, 'Password is required'),
  captchaToken: z.string().optional(),
});

export const verifyEmailSchema = z.object({
  token: z.string().min(16, 'Invalid verification token'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please provide a valid email address'),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(16, 'Invalid reset token'),
  newPassword: passwordRule,
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().optional(),
  newPassword: passwordRule,
});
