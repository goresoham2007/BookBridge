import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  CLIENT_URL: z
    .string()
    .min(1)
    .default('http://localhost:5173')
    .refine(
      (val) =>
        val
          .split(',')
          .map((u) => u.trim())
          .every((u) => /^https?:\/\/.+/.test(u)),
      'CLIENT_URL must be one or more valid http(s) URLs'
    ),
  DATABASE_URL: z.string().min(1).optional(),
  JWT_ACCESS_SECRET: z.string().min(16).default('dev_access_secret_change_in_production'),
  JWT_REFRESH_SECRET: z.string().min(16).default('dev_refresh_secret_change_in_production'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  COOKIE_DOMAIN: z.string().optional(),
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GOOGLE_CALLBACK_URL: z.string().optional(),
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  EMAIL_FROM: z.string().default('BookBridge <no-reply@bookbridge.org>'),
  CAPTCHA_SECRET_KEY: z.string().optional(),
  GEMINI_API_KEY: z.string().optional(),
  MAX_ACTIVE_REQUESTS_PER_USER: z.coerce.number().int().positive().default(5),
  LISTING_EXPIRY_DAYS: z.coerce.number().int().positive().default(45),
  REQUEST_EXPIRY_DAYS: z.coerce.number().int().positive().default(14),
  REQUIRE_LISTING_MODERATION: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const data = parsed.data;

if (data.NODE_ENV === 'production') {
  if (!data.DATABASE_URL) {
    console.error('DATABASE_URL is required in production');
    process.exit(1);
  }
  if (
    data.JWT_ACCESS_SECRET.startsWith('dev_') ||
    data.JWT_ACCESS_SECRET.length < 32 ||
    data.JWT_REFRESH_SECRET.startsWith('dev_') ||
    data.JWT_REFRESH_SECRET.length < 32 ||
    data.JWT_ACCESS_SECRET === data.JWT_REFRESH_SECRET
  ) {
    console.error('Production JWT secrets must be distinct, non-default, and at least 32 characters.');
    process.exit(1);
  }
}

export const env = data;
export const primaryClientUrl = data.CLIENT_URL.split(',')[0].trim();
