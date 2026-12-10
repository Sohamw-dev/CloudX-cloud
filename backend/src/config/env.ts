import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const optionalConnectionString = (prefixes: string[], label: string) =>
  z
    .string()
    .trim()
    .optional()
    .default('')
    .refine((val) => val === '' || prefixes.some((prefix) => val.startsWith(prefix)), {
      message: `${label} must start with one of: ${prefixes.join(', ')}`,
    });

const optionalMinSecret = (minLength: number, label: string) =>
  z
    .string()
    .trim()
    .optional()
    .default('')
    .refine((val) => val === '' || val.length >= minLength, {
      message: `${label} must be at least ${minLength} characters when set`,
    });

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5001),
  APP_NAME: z.string().trim().min(1).default('CloudX – Multi-Cloud Platform'),
  API_VERSION: z
    .string()
    .trim()
    .regex(/^v\d+$/, 'API_VERSION must look like v1')
    .default('v1'),
  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
    .default('info'),
  CORS_ORIGIN: z.string().trim().min(1).default('http://localhost:5173'),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().min(1000).default(15 * 60 * 1000),
  RATE_LIMIT_MAX: z.coerce.number().int().min(1).default(100),
  MONGO_URI: optionalConnectionString(['mongodb://', 'mongodb+srv://'], 'MONGO_URI'),
  REDIS_URL: optionalConnectionString(['redis://', 'rediss://'], 'REDIS_URL'),
  JWT_ACCESS_SECRET: optionalMinSecret(32, 'JWT_ACCESS_SECRET'),
  JWT_REFRESH_SECRET: optionalMinSecret(32, 'JWT_REFRESH_SECRET'),
  JWT_ACCESS_EXPIRES_IN: z.string().trim().min(1).default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().trim().min(1).default('7d'),
  COOKIE_SECURE: z
    .enum(['true', 'false'])
    .optional()
    .default('false')
    .transform((v) => v === 'true'),
  TOKEN_ENCRYPTION_KEY: z
    .string()
    .trim()
    .optional()
    .default('')
    .refine((val) => val === '' || /^[0-9a-fA-F]{64}$/.test(val), {
      message: 'TOKEN_ENCRYPTION_KEY must be a 64-character hex string (32 bytes)',
    }),
  GOOGLE_CLIENT_ID: z.string().trim().optional().default(''),
  GOOGLE_CLIENT_SECRET: z.string().trim().optional().default(''),
  GOOGLE_REDIRECT_URI: z.string().trim().optional().default(''),
  ONEDRIVE_CLIENT_ID: z.string().trim().optional().default(''),
  ONEDRIVE_CLIENT_SECRET: z.string().trim().optional().default(''),
  ONEDRIVE_REDIRECT_URI: z.string().trim().optional().default(''),
  DROPBOX_CLIENT_ID: z.string().trim().optional().default(''),
  DROPBOX_CLIENT_SECRET: z.string().trim().optional().default(''),
  DROPBOX_REDIRECT_URI: z.string().trim().optional().default(''),
  ICLOUD_CONTAINER_ID: z.string().trim().optional().default(''),
  ICLOUD_API_TOKEN: z.string().trim().optional().default(''),
});

export type AppEnv = ReturnType<typeof parseEnv>;

/**
 * Validates raw environment variables against the strict application schema.
 * Throws a descriptive error immediately on startup if any setting is malformed.
 */
export function parseEnv(rawEnv: Record<string, string | undefined> = process.env) {
  const parsed = envSchema.safeParse(rawEnv);

  if (!parsed.success) {
    const formatted = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${formatted}`);
  }

  const allowedOrigins = parsed.data.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  return {
    ...parsed.data,
    allowedOrigins,
    isProduction: parsed.data.NODE_ENV === 'production',
    isTest: parsed.data.NODE_ENV === 'test',
  };
}

export const env = parseEnv(process.env);
