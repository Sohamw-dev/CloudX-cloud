import crypto from 'node:crypto';
import type { Request, RequestHandler, Response } from 'express';
import { env, type AppEnv } from '../config/env.js';
import { REFRESH_COOKIE_NAME } from '../services/token.service.js';
import { ApiError } from '../utils/ApiError.js';

export const CSRF_COOKIE_NAME = 'cloudx_csrf_token';
export const CSRF_HEADER_NAME = 'x-csrf-token';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const CSRF_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Issues a fresh CSRF token: a readable (non-HttpOnly) cookie plus the same value
 * in the response body so the SPA can echo it back through the X-CSRF-Token header.
 */
export function issueCsrfToken(res: Response, config: AppEnv = env): string {
  const token = crypto.randomBytes(32).toString('hex');
  res.cookie(CSRF_COOKIE_NAME, token, {
    httpOnly: false,
    secure: config.COOKIE_SECURE || config.isProduction,
    sameSite: 'lax',
    path: '/',
    maxAge: CSRF_TTL_MS,
  });
  return token;
}

/**
 * Double-submit CSRF protection for cookie-authenticated mutations.
 *
 * Skipped when:
 *  - the request is a safe method (GET/HEAD/OPTIONS)
 *  - the caller authenticates with a Bearer token (not cookie-vulnerable)
 *  - no auth cookies are present at all (anonymous request)
 */
export function csrfProtection(_config: AppEnv = env): RequestHandler {
  return (req: Request, _res: Response, next) => {
    if (SAFE_METHODS.has(req.method)) return next();
    if (req.get('authorization')?.startsWith('Bearer ')) return next();

    const cookies = (req.cookies || {}) as Record<string, string | undefined>;
    const hasCookieSession = Boolean(cookies[REFRESH_COOKIE_NAME] || cookies[CSRF_COOKIE_NAME]);
    if (!hasCookieSession) return next();

    const cookieToken = cookies[CSRF_COOKIE_NAME];
    const headerToken = req.get(CSRF_HEADER_NAME);

    if (!cookieToken || !headerToken || cookieToken !== headerToken) {
      return next(
        ApiError.forbidden(
          'CSRF token missing or invalid. Fetch /auth/csrf and resend the X-CSRF-Token header.',
          'CSRF_TOKEN_INVALID'
        )
      );
    }

    return next();
  };
}
