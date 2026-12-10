import { Router } from 'express';
import { env, type AppEnv } from '../config/env.js';
import { createOptionalAuthMiddleware, type AuthenticatedRequest } from '../middleware/auth.js';
import { providerRegistry, type ProviderRegistry } from '../providers/ProviderRegistry.js';
import { getStorageAnalyticsSummary } from '../services/analytics.service.js';
import { resolveOwnerKey } from '../services/cloudOAuth.service.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export interface AnalyticsRoutesDeps {
  config?: AppEnv;
  registry?: ProviderRegistry;
}

export function createAnalyticsRoutes({
  config = env,
  registry = providerRegistry,
}: AnalyticsRoutesDeps = {}) {
  const router = Router();
  router.use(createOptionalAuthMiddleware(config));

  /**
   * @openapi
   * /analytics/summary:
   *   get:
   *     tags:
   *       - Analytics
   *     summary: Live per-provider storage analytics, file-type distribution, largest files, and cross-provider duplicate report
   *     responses:
   *       200:
   *         description: Storage analytics summary retrieved
   */
  router.get(
    '/summary',
    asyncHandler(async (req, res) => {
      const ownerKey = resolveOwnerKey((req as AuthenticatedRequest).user?.sub);
      const summary = await getStorageAnalyticsSummary({ config, registry }, ownerKey);
      return sendSuccess(res, {
        message: 'Storage analytics summary retrieved',
        data: summary,
      });
    })
  );

  return router;
}
