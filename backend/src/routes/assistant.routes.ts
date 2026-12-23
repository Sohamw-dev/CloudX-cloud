import { Router } from 'express';
import { z } from 'zod';
import { env, type AppEnv } from '../config/env.js';
import { createOptionalAuthMiddleware, type AuthenticatedRequest } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { providerRegistry, type ProviderRegistry } from '../providers/ProviderRegistry.js';
import {
  getAssistantCapabilities,
  queryCloudxAssistant,
} from '../services/assistant.service.js';
import { resolveOwnerKey } from '../services/cloudOAuth.service.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const assistantQuerySchema = z.object({
  query: z.string().trim().min(2, 'Ask at least two characters').max(200),
  provider: z.enum(['all', 'google_drive', 'onedrive', 'dropbox', 'icloud']).optional(),
});

export interface AssistantRoutesDeps {
  config?: AppEnv;
  registry?: ProviderRegistry;
}

export function createAssistantRoutes({
  config = env,
  registry = providerRegistry,
}: AssistantRoutesDeps = {}) {
  const router = Router();
  router.use(createOptionalAuthMiddleware(config));

  /**
   * @openapi
   * /assistant/capabilities:
   *   get:
   *     tags:
   *       - Assistant
   *     summary: CloudX Intelligence engine capabilities and consent policy
   *     description: Describes the active retrieval engine, supported intents, and whether file contents are read.
   *     responses:
   *       200:
   *         description: Capabilities retrieved
   */
  router.get('/capabilities', (_req, res) => {
    return sendSuccess(res, {
      message: 'Assistant capabilities retrieved',
      data: getAssistantCapabilities(),
    });
  });

  /**
   * @openapi
   * /assistant/query:
   *   post:
   *     tags:
   *       - Assistant
   *     summary: Ask CloudX Intelligence a question over connected cloud accounts
   *     description: |
   *       Deterministic metadata retrieval across connected providers. Supports keyword file search,
   *       largest files, recently modified files, and connection inventory. Every answer returns
   *       citations pointing at real files; document bodies are never read.
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required: [query]
   *             properties:
   *               query:
   *                 type: string
   *                 minLength: 2
   *                 maxLength: 200
   *               provider:
   *                 type: string
   *                 enum: [all, google_drive, onedrive, dropbox, icloud]
   *     responses:
   *       200:
   *         description: Answer with citations
   *       400:
   *         description: Invalid query payload
   */
  router.post(
    '/query',
    validate({ body: assistantQuerySchema }),
    asyncHandler(async (req, res) => {
      const ownerKey = resolveOwnerKey((req as AuthenticatedRequest).user?.sub);
      const { query, provider } = req.body as z.infer<typeof assistantQuerySchema>;

      const answer = await queryCloudxAssistant({ config, registry }, ownerKey, {
        query,
        provider,
      });

      return sendSuccess(res, {
        message: 'Assistant answer generated',
        data: answer,
      });
    })
  );

  return router;
}
