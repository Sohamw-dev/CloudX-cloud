import type { CookieOptions } from 'express';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { env, type AppEnv } from '../config/env.js';
import type { UserRole } from '../models/User.model.js';
import { ApiError } from '../utils/ApiError.js';

export interface AuthTokenPayload {
  sub: string;
  email: string;
  role: UserRole;
  type: 'access' | 'refresh';
  /** Refresh-token generation; only present on refresh tokens. */
  version: number;
}

export const REFRESH_COOKIE_NAME = 'cloudx_refresh_token';

function assertJwtSecrets(config: AppEnv): { accessSecret: string; refreshSecret: string } {
  if (!config.JWT_ACCESS_SECRET || !config.JWT_REFRESH_SECRET) {
    throw ApiError.serviceUnavailable(
      'JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be configured before issuing authentication tokens'
    );
  }
  return {
    accessSecret: config.JWT_ACCESS_SECRET,
    refreshSecret: config.JWT_REFRESH_SECRET,
  };
}

export function issueTokenPair(
  user: { id: string; email: string; role: UserRole; refreshTokenVersion?: number },
  config: AppEnv = env
): { accessToken: string; refreshToken: string } {
  const { accessSecret, refreshSecret } = assertJwtSecrets(config);

  const accessToken = jwt.sign(
    { email: user.email, role: user.role, type: 'access' },
    accessSecret,
    {
      subject: user.id,
      expiresIn: config.JWT_ACCESS_EXPIRES_IN as SignOptions['expiresIn'],
    }
  );

  const refreshToken = jwt.sign(
    {
      email: user.email,
      role: user.role,
      type: 'refresh',
      ver: user.refreshTokenVersion ?? 0,
    },
    refreshSecret,
    {
      subject: user.id,
      expiresIn: config.JWT_REFRESH_EXPIRES_IN as SignOptions['expiresIn'],
    }
  );

  return { accessToken, refreshToken };
}

function verifyToken(token: string, secret: string, expectedType: 'access' | 'refresh'): AuthTokenPayload {
  try {
    const decoded = jwt.verify(token, secret) as jwt.JwtPayload & Partial<AuthTokenPayload>;
    if (!decoded.sub || !decoded.email || !decoded.role || decoded.type !== expectedType) {
      throw ApiError.unauthorized('Invalid token payload');
    }
    return {
      sub: decoded.sub,
      email: decoded.email,
      role: decoded.role,
      type: decoded.type,
      version: typeof decoded.ver === 'number' ? decoded.ver : 0,
    };
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw ApiError.unauthorized('Token is invalid or expired', 'INVALID_TOKEN');
  }
}

export function verifyAccessToken(token: string, config: AppEnv = env): AuthTokenPayload {
  const { accessSecret } = assertJwtSecrets(config);
  return verifyToken(token, accessSecret, 'access');
}

export function verifyRefreshToken(token: string, config: AppEnv = env): AuthTokenPayload {
  const { refreshSecret } = assertJwtSecrets(config);
  return verifyToken(token, refreshSecret, 'refresh');
}

export function getRefreshCookieOptions(config: AppEnv = env): CookieOptions {
  return {
    httpOnly: true,
    secure: config.COOKIE_SECURE || config.isProduction,
    sameSite: 'lax',
    path: `/api/${config.API_VERSION}/auth`,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}
