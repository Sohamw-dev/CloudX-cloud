import type { RequestHandler } from 'express';
import rateLimit from 'express-rate-limit';
import type { AppEnv } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

const WINDOW_MS = 15 * 60 * 1000;
const isDev = (config: AppEnv) => config.NODE_ENV === 'development';

function buildLimiter(limit: number, devLimit: number, config: AppEnv, message: string): RequestHandler {
  return rateLimit({
    windowMs: WINDOW_MS,
    limit: isDev(config) ? Math.max(limit, devLimit) : limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, _res, next) => {
      next(ApiError.tooManyRequests(message));
    },
  });
}

/** Brute-force protection for credential endpoints. */
export function createAuthLimiter(config: AppEnv): RequestHandler {
  return buildLimiter(10, 1000, config, 'Too many authentication attempts. Try again in 15 minutes.');
}

/** Protects provider uploads from request floods. */
export function createUploadLimiter(config: AppEnv): RequestHandler {
  return buildLimiter(60, 1000, config, 'Too many uploads. Try again in 15 minutes.');
}
