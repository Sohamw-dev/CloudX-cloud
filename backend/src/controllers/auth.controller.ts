import type { Request, Response } from 'express';
import { env, type AppEnv } from '../config/env.js';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import { issueCsrfToken } from '../middleware/csrf.js';
import { createAuthService, type AuthServiceDeps } from '../services/auth.service.js';
import { getRefreshCookieOptions, REFRESH_COOKIE_NAME } from '../services/token.service.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';

export function createAuthController(deps: AuthServiceDeps = {}) {
  const config: AppEnv = deps.config || env;
  const authService = createAuthService(deps);

  const register = async (req: Request, res: Response) => {
    const result = await authService.register(req.body, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent') || null,
    });

    res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, getRefreshCookieOptions(config));
    const csrfToken = issueCsrfToken(res, config);

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Account registered successfully',
      data: {
        user: result.user,
        accessToken: result.accessToken,
        csrfToken,
      },
    });
  };

  const login = async (req: Request, res: Response) => {
    const result = await authService.login(req.body, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent') || null,
    });

    res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, getRefreshCookieOptions(config));
    const csrfToken = issueCsrfToken(res, config);

    return sendSuccess(res, {
      message: 'Signed in successfully',
      data: {
        user: result.user,
        accessToken: result.accessToken,
        csrfToken,
      },
    });
  };

  const refresh = async (req: Request, res: Response) => {
    const refreshToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    const result = await authService.refresh(refreshToken);

    res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, getRefreshCookieOptions(config));
    const csrfToken = issueCsrfToken(res, config);

    return sendSuccess(res, {
      message: 'Session refreshed',
      data: {
        user: result.user,
        accessToken: result.accessToken,
        csrfToken,
      },
    });
  };

  const getCsrfToken = (_req: Request, res: Response) => {
    const csrfToken = issueCsrfToken(res, config);
    return sendSuccess(res, {
      message: 'CSRF token issued',
      data: { csrfToken },
    });
  };

  const logout = async (_req: Request, res: Response) => {
    const clearOptions = { ...getRefreshCookieOptions(config) };
    delete clearOptions.maxAge;
    res.clearCookie(REFRESH_COOKIE_NAME, clearOptions);

    return sendSuccess(res, {
      message: 'Signed out successfully',
      data: { signedOut: true },
    });
  };

  const me = async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) {
      throw ApiError.unauthorized('Authentication required');
    }
    const profile = await authService.getCurrentProfile(req.user.sub);
    return sendSuccess(res, {
      message: 'User profile retrieved',
      data: profile,
    });
  };

  const updatePreferences = async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) {
      throw ApiError.unauthorized('Authentication required');
    }
    const preferences = await authService.updatePreferences(req.user.sub, req.body);
    return sendSuccess(res, {
      message: 'User preferences updated',
      data: { preferences },
    });
  };

  const getActivity = async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) {
      throw ApiError.unauthorized('Authentication required');
    }
    const rawLimit = Number(req.query.limit || 10);
    const items = await authService.getRecentActivity(
      req.user.sub,
      Number.isFinite(rawLimit) ? rawLimit : 10
    );
    return sendSuccess(res, {
      message: 'Recent activity retrieved',
      data: { activities: items },
    });
  };

  return {
    register,
    login,
    refresh,
    logout,
    getCsrfToken,
    me,
    updatePreferences,
    getActivity,
  };
}
