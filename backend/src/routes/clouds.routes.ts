import { Router } from 'express';
import { z } from 'zod';
import { env, type AppEnv } from '../config/env.js';
import { validate } from '../middleware/validate.js';
import type { CloudProviderKey } from '../models/ConnectedCloudAccount.model.js';
import { providerRegistry, type ProviderRegistry } from '../providers/ProviderRegistry.js';
import {
  completeOAuthCallback,
  createOAuthAuthorizationUrl,
  disconnectCloudProvider,
  getProviderAccessToken,
  listAllCloudConnections,
} from '../services/cloudOAuth.service.js';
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
  const frontendOrigin = config.allowedOrigins[0] || 'http://localhost:5173';

  /**
   * @openapi
   * /clouds/connections:
   *   get:
   *     tags:
   *       - Clouds
   *     summary: List cloud provider OAuth setup & live connection states
   *     responses:
   *       200:
   *         description: Connection states retrieved
   */
  router.get('/connections', (_req, res) => {
    return sendSuccess(res, {
      message: 'Cloud provider connection statuses retrieved',
      data: {
        providers: listAllCloudConnections(config),
      },
    });
  });

  /**
   * @openapi
   * /clouds/{provider}/oauth/url:
   *   get:
   *     tags:
   *       - Clouds
   *     summary: Generate PKCE OAuth 2.0 authorization URL for a provider
   *     parameters:
   *       - in: path
   *         name: provider
   *         required: true
   *         schema:
   *           type: string
   *           enum: [google_drive, onedrive, dropbox, icloud]
   *     responses:
   *       200:
   *         description: Authorization URL generated
   *       400:
   *         description: Missing provider OAuth credentials in environment
   */
  router.get(
    '/:provider/oauth/url',
    validate({ params: providerParamsSchema }),
    (req, res) => {
      const provider = req.params.provider as CloudProviderKey;
      const result = createOAuthAuthorizationUrl(provider, config);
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

  router.delete(
    '/:provider/connection',
    validate({ params: providerParamsSchema }),
    (req, res) => {
      const provider = req.params.provider as CloudProviderKey;
      disconnectCloudProvider(provider);
      return sendSuccess(res, {
        message: `${provider} disconnected cleanly`,
        data: { providerKey: provider, connected: false },
      });
    }
  );

  router.get(
    '/:provider/files',
    validate({ params: providerParamsSchema }),
    asyncHandler(async (req, res) => {
      const provider = req.params.provider as CloudProviderKey;
      const accessToken = getProviderAccessToken(provider, config);
      const adapter = registry.get(provider);

      const folderId = typeof req.query.folderId === 'string' ? req.query.folderId : undefined;
      const folderPath = typeof req.query.folderPath === 'string' ? req.query.folderPath : undefined;
      const q = typeof req.query.q === 'string' ? req.query.q : undefined;

      const result = await adapter.listFiles(
        { userId: 'oauth-session', connectionId: provider, accessToken },
        { folderId, folderPath, q }
      );

      return sendSuccess(res, {
        message: 'Cloud folder contents retrieved',
        data: result,
      });
    })
  );

  router.post(
    '/:provider/folders',
    validate({ params: providerParamsSchema, body: createFolderBodySchema }),
    asyncHandler(async (req, res) => {
      const provider = req.params.provider as CloudProviderKey;
      const accessToken = getProviderAccessToken(provider, config);
      const adapter = registry.get(provider);

      const created = await adapter.createFolder(
        { userId: 'oauth-session', connectionId: provider, accessToken },
        req.body as { name: string; parentId?: string; parentPath?: string }
      );

      return sendSuccess(res, {
        statusCode: 201,
        message: 'Cloud folder created',
        data: created,
      });
    })
  );

  return router;
}
