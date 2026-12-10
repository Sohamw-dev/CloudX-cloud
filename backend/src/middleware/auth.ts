import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { env, type AppEnv } from '../config/env.js';
import type { UserRole } from '../models/User.model.js';
import { verifyAccessToken, type AuthTokenPayload } from '../services/token.service.js';
import { ApiError } from '../utils/ApiError.js';

export interface AuthenticatedRequest extends Request {
  user?: AuthTokenPayload;
}

/**
 * Verifies Bearer JWT access tokens on protected API routes and injects req.user.
 */
export function createAuthMiddleware(config: AppEnv = env): RequestHandler {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
    const authHeader = req.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(ApiError.unauthorized('Missing or invalid Authorization header'));
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      return next(ApiError.unauthorized('Bearer token is required'));
    }

    try {
      req.user = verifyAccessToken(token, config);
      return next();
    } catch (err) {
      return next(err);
    }
  };
}

/**
 * Attaches req.user when a valid Bearer token is present, without blocking anonymous/standalone access.
 */
export function createOptionalAuthMiddleware(config: AppEnv = env): RequestHandler {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
    const authHeader = req.get('authorization');
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice('Bearer '.length).trim();
      if (token) {
        try {
          req.user = verifyAccessToken(token, config);
        } catch {
          // Ignore invalid optional token rather than leaking error on public/standalone endpoints
        }
      }
    }
    return next();
  };
}

/**
 * Enforces role-based access control on authenticated endpoints.
 */
export function authorizeRoles(...allowedRoles: UserRole[]): RequestHandler {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(ApiError.unauthorized('Authentication required'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(ApiError.forbidden('Insufficient permissions for this resource'));
    }
    return next();
  };
}
