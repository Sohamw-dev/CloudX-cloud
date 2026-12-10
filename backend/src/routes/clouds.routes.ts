import { Router } from 'express';
import { z } from 'zod';
import { env, type AppEnv } from '../config/env.js';
import { createOptionalAuthMiddleware, type AuthenticatedRequest } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import type { CloudProviderKey } from '../models/ConnectedCloudAccount.model.js';
import { providerRegistry, type ProviderRegistry } from '../providers/ProviderRegistry.js';
import {
  completeOAuthCallback,
  createOAuthAuthorizationUrl,
  disconnectCloudProvider,
  getProviderAccessToken,
  listAllCloudConnections,
  listAllCloudQuotas,
  recordCloudActivity,
  refreshProviderToken,
  resolveOwnerKey,
  syncProviderQuota,
} from '../services/cloudOAuth.service.js';
import { recordSessionFileActivity } from '../services/unifiedFiles.service.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const providerParamsSchema = z.object({
  provider: z.enum(['google_drive', 'onedrive', 'dropbox', 'icloud']),
});

const createFolderBodySchema = z.object({
  name: z.string().trim().min(1, 'Folder name is required').max(120),
  parentId: z.string().trim().optional(),
  parentPath: z.string().trim().optional(),
});

export interface CloudRoutesDeps {
  config?: AppEnv;
  registry?: ProviderRegistry;
}

export function createCloudRoutes({
  config = env,
  registry = providerRegistry,
}: CloudRoutesDeps = {}) {
  const router = Router();
  const optionalAuth = createOptionalAuthMiddleware(config);
  const frontendOrigin = config.allowedOrigins[0] || 'http://localhost:5173';

  router.use(optionalAuth);

  /**
   * @openapi
   * /clouds/connections:
   *   get:
   *     tags:
   *       - Clouds
   *     summary: List cloud provider OAuth setup, connection state, and reported quota
   *     responses:
   *       200:
   *         description: Connection states retrieved
   */
  router.get(
    '/connections',
    asyncHandler(async (req, res) => {
      const ownerKey = resolveOwnerKey((req as AuthenticatedRequest).user?.sub);
      const providers = await listAllCloudConnections(config, ownerKey);
      return sendSuccess(res, {
        message: 'Cloud provider connection statuses retrieved',
        data: { providers },
      });
    })
  );

  /**
   * @openapi
   * /clouds/quotas:
   *   get:
   *     tags:
   *       - Clouds
   *     summary: Retrieve independent per-provider storage quotas (never pooled)
   *     responses:
   *       200:
   *         description: Per-provider quota summaries retrieved
   */
  router.get(
    '/quotas',
    asyncHandler(async (req, res) => {
      const ownerKey = resolveOwnerKey((req as AuthenticatedRequest).user?.sub);
      const quotas = await listAllCloudQuotas(config, ownerKey);
      return sendSuccess(res, {
        message: 'Per-provider storage quotas retrieved',
        data: { quotas, pooled: false },
      });
    })
  );

  /**
   * @openapi
   * /clouds/{provider}/quota:
   *   get:
   *     tags:
   *       - Clouds
   *     summary: Sync live storage quota for a connected cloud provider
   */
  router.get(
    '/:provider/quota',
    validate({ params: providerParamsSchema }),
    asyncHandler(async (req, res) => {
      const provider = req.params.provider as CloudProviderKey;
      const ownerKey = resolveOwnerKey((req as AuthenticatedRequest).user?.sub);
      const quota = await syncProviderQuota(provider, config, ownerKey);
      return sendSuccess(res, {
        message: `${provider} quota status retrieved`,
        data: quota,
      });
    })
  );

  /**
   * @openapi
   * /clouds/{provider}/oauth/url:
   *   get:
   *     tags:
   *       - Clouds
   *     summary: Generate PKCE OAuth 2.0 authorization URL for a provider
   */
  router.get(
    '/:provider/oauth/url',
    validate({ params: providerParamsSchema }),
    (req, res) => {
      const provider = req.params.provider as CloudProviderKey;
      const ownerKey = resolveOwnerKey((req as AuthenticatedRequest).user?.sub);
      const result = createOAuthAuthorizationUrl(provider, config, ownerKey);
      return sendSuccess(res, {
        message: 'OAuth 2.0 PKCE authorization URL generated',
        data: result,
      });
    }
  );

  /**
   * @openapi
   * /clouds/{provider}/callback:
   *   get:
   *     tags:
   *       - Clouds
   *     summary: OAuth 2.0 callback handler for cloud provider authorization
   */
  router.get(
    '/:provider/callback',
    validate({ params: providerParamsSchema }),
    asyncHandler(async (req, res) => {
      const provider = req.params.provider as CloudProviderKey;
      const oauthError = typeof req.query.error === 'string' ? req.query.error : '';
      if (oauthError) {
        return res.redirect(
          `${frontendOrigin}/files?provider=${provider}&oauth_error=${encodeURIComponent(oauthError)}`
        );
      }

      const code = typeof req.query.code === 'string' ? req.query.code : '';
      const state = typeof req.query.state === 'string' ? req.query.state : '';

      if (!code || !state) {
        return res.redirect(
          `${frontendOrigin}/files?provider=${provider}&oauth_error=missing_code_or_state`
        );
      }

      await completeOAuthCallback(provider, { code, state }, config);
      return res.redirect(`${frontendOrigin}/files?provider=${provider}&connected=1`);
    })
  );

  /**
   * @openapi
   * /clouds/{provider}/refresh:
   *   post:
   *     tags:
   *       - Clouds
   *     summary: Refresh OAuth access token for a connected cloud provider
   */
  router.post(
    '/:provider/refresh',
    validate({ params: providerParamsSchema }),
    asyncHandler(async (req, res) => {
      const provider = req.params.provider as CloudProviderKey;
      const ownerKey = resolveOwnerKey((req as AuthenticatedRequest).user?.sub);
      const updated = await refreshProviderToken(provider, config, ownerKey);
      return sendSuccess(res, {
        message: `${updated.displayName} OAuth token refreshed`,
        data: updated,
      });
    })
  );

  router.delete(
    '/:provider/connection',
    validate({ params: providerParamsSchema }),
    asyncHandler(async (req, res) => {
      const provider = req.params.provider as CloudProviderKey;
      const ownerKey = resolveOwnerKey((req as AuthenticatedRequest).user?.sub);
      await disconnectCloudProvider(provider, ownerKey);
      return sendSuccess(res, {
        message: `${provider} disconnected cleanly`,
        data: { providerKey: provider, connected: false },
      });
    })
  );

  router.get(
    '/:provider/files',
    validate({ params: providerParamsSchema }),
    asyncHandler(async (req, res) => {
      const provider = req.params.provider as CloudProviderKey;
      const ownerKey = resolveOwnerKey((req as AuthenticatedRequest).user?.sub);
      const accessToken = await getProviderAccessToken(provider, config, ownerKey);
      const adapter = registry.get(provider);

      const folderId = typeof req.query.folderId === 'string' ? req.query.folderId : undefined;
      const folderPath = typeof req.query.folderPath === 'string' ? req.query.folderPath : undefined;
      const pageToken = typeof req.query.pageToken === 'string' ? req.query.pageToken : undefined;
      const q = typeof req.query.q === 'string' ? req.query.q : undefined;

      const result = await adapter.listFiles(
        { userId: ownerKey, connectionId: provider, accessToken },
        { folderId, folderPath, pageToken, q }
      );

      return sendSuccess(res, {
        message: 'Cloud folder contents retrieved',
        data: result,
      });
    })
  );

  router.get(
    '/:provider/search',
    validate({ params: providerParamsSchema }),
    asyncHandler(async (req, res) => {
      const provider = req.params.provider as CloudProviderKey;
      const ownerKey = resolveOwnerKey((req as AuthenticatedRequest).user?.sub);
      const accessToken = await getProviderAccessToken(provider, config, ownerKey);
      const adapter = registry.get(provider);

      const q = typeof req.query.q === 'string' ? req.query.q : '';
      const result = await adapter.searchFiles(
        { userId: ownerKey, connectionId: provider, accessToken },
        { q }
      );

      return sendSuccess(res, {
        message: 'Cloud search completed',
        data: result,
      });
    })
  );

  router.post(
    '/:provider/folders',
    validate({ params: providerParamsSchema, body: createFolderBodySchema }),
    asyncHandler(async (req, res) => {
      const provider = req.params.provider as CloudProviderKey;
      const ownerKey = resolveOwnerKey((req as AuthenticatedRequest).user?.sub);
      const accessToken = await getProviderAccessToken(provider, config, ownerKey);
      const adapter = registry.get(provider);

      const body = req.body as { name: string; parentId?: string; parentPath?: string };
      const created = await adapter.createFolder(
        { userId: ownerKey, connectionId: provider, accessToken },
        body
      );

      recordSessionFileActivity(ownerKey, {
        action: 'cloud.folder.created',
        provider,
        fileName: body.name,
        status: 'success',
      });

      await recordCloudActivity({
        ownerKey,
        action: 'cloud.folder.created',
        provider,
        metadata: { folderName: body.name },
      });

      return sendSuccess(res, {
        statusCode: 201,
        message: 'Cloud folder created',
        data: created,
      });
    })
  );

  return router;
}
