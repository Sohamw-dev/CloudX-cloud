import { Router } from 'express';
import { createAuthController } from '../controllers/auth.controller.js';
import { createAuthMiddleware } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import type { AuthServiceDeps } from '../services/auth.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  loginSchema,
  registerSchema,
  updatePreferencesSchema,
} from '../validators/auth.validator.js';

export function createAuthRoutes(deps: AuthServiceDeps = {}) {
  const router = Router();
  const controller = createAuthController(deps);
  const requireAuth = createAuthMiddleware(deps.config);

  /**
   * @openapi
   * /auth/register:
   *   post:
   *     tags:
   *       - Auth
   *     summary: Register a new CloudX user account
   *     responses:
   *       201:
   *         description: Account created and JWT issued
   *       409:
   *         description: Email already registered
   *       503:
   *         description: Database or JWT secrets not configured
   */
  router.post('/register', validate({ body: registerSchema }), asyncHandler(controller.register));

  /**
   * @openapi
   * /auth/login:
   *   post:
   *     tags:
   *       - Auth
   *     summary: Sign in with email and password
   *     responses:
   *       200:
   *         description: Authenticated and JWT issued
   *       401:
   *         description: Invalid credentials
   */
  router.post('/login', validate({ body: loginSchema }), asyncHandler(controller.login));

  /**
   * @openapi
   * /auth/refresh:
   *   post:
   *     tags:
   *       - Auth
   *     summary: Refresh access token from HttpOnly refresh cookie
   *     responses:
   *       200:
   *         description: New access token issued
   *       401:
   *         description: Missing or invalid refresh cookie
   */
  router.post('/refresh', asyncHandler(controller.refresh));

  /**
   * @openapi
   * /auth/logout:
   *   post:
   *     tags:
   *       - Auth
   *     summary: Clear HttpOnly refresh session cookie
   *     responses:
   *       200:
   *         description: Signed out
   */
  router.post('/logout', asyncHandler(controller.logout));

  /**
   * @openapi
   * /auth/me:
   *   get:
   *     tags:
   *       - Auth
   *     summary: Get authenticated user profile and preferences
   *     security:
   *       - bearerAuth: []
   *     responses:
   *       200:
   *         description: Profile retrieved
   *       401:
   *         description: Unauthorized
   */
  router.get('/me', requireAuth, asyncHandler(controller.me));

  /**
   * @openapi
   * /auth/preferences:
   *   patch:
   *     tags:
   *       - Auth
   *     summary: Update authenticated user preferences
   *     security:
   *       - bearerAuth: []
   *     responses:
   *       200:
   *         description: Preferences updated
   */
  router.patch(
    '/preferences',
    requireAuth,
    validate({ body: updatePreferencesSchema }),
    asyncHandler(controller.updatePreferences)
  );

  /**
   * @openapi
   * /auth/activity:
   *   get:
   *     tags:
   *       - Auth
   *     summary: List authenticated user audit activity logs
   *     security:
   *       - bearerAuth: []
   *     responses:
   *       200:
   *         description: Recent user activity retrieved
   */
  router.get('/activity', requireAuth, asyncHandler(controller.getActivity));

  return router;
}
