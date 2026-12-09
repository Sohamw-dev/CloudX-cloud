import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const optionalConnectionString = (prefixes, label) =>
  z
    .string()
    .trim()
    .optional()
    .default('')
    .refine(
      (val) => val === '' || prefixes.some((prefix) => val.startsWith(prefix)),
      { message: `${label} must start with one of: ${prefixes.join(', ')}` }
    );

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5001),
  APP_NAME: z.string().trim().min(1).default('CloudFusion AI (CloudX)'),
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
});

/**
 * Validates raw environment variables against the strict application schema.
 * Throws a descriptive error immediately on startup if any setting is malformed.
 */
export function parseEnv(rawEnv = process.env) {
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
