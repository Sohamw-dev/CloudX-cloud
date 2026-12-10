import express, { Router } from 'express';
import { z } from 'zod';
import { env, type AppEnv } from '../config/env.js';
import type { CloudProviderKey } from '../models/ConnectedCloudAccount.model.js';
import { providerRegistry, type ProviderRegistry } from '../providers/ProviderRegistry.js';
import { getProviderAccessToken } from '../services/cloudOAuth.service.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const uploadMetaSchema = z.object({
  provider: z.enum(['google_drive', 'onedrive', 'dropbox', 'icloud']),
  fileName: z.string().trim().min(1, 'File name is required').max(255),
  mimeType: z.string().trim().optional().default('application/octet-stream'),
  folderId: z.string().trim().optional(),
  folderPath: z.string().trim().optional(),
});

export interface FileRoutesDeps {
  config?: AppEnv;
  registry?: ProviderRegistry;
}

export function createFileRoutes({
  config = env,
  registry = providerRegistry,
}: FileRoutesDeps = {}) {
  const router = Router();

  /**
   * @openapi
   * /files/upload:
   *   post:
   *     tags:
   *       - Files
   *     summary: Stream a selected file to an authorized cloud storage provider
   *     description: Accepts application/octet-stream payloads and forwards them via the selected provider adapter when OAuth credentials and connection tokens exist.
   *     responses:
   *       201:
   *         description: File uploaded to remote cloud provider
   *       400:
   *         description: Missing payload or invalid upload headers
   *       412:
   *         description: Cloud provider not authorized yet
   */
  router.post(
    '/upload',
    express.raw({ type: 'application/octet-stream', limit: '50mb' }),
    asyncHandler(async (req, res) => {
      const rawName = req.header('x-file-name') || '';
      let decodedName = rawName;
      try {
        decodedName = rawName ? decodeURIComponent(rawName) : '';
      } catch {
        throw ApiError.badRequest('Malformed x-file-name header encoding', null, 'VALIDATION_ERROR');
      }

      const parsed = uploadMetaSchema.safeParse({
        provider: req.header('x-provider'),
        fileName: decodedName,
        mimeType: req.header('x-mime-type') || 'application/octet-stream',
        folderId: req.header('x-folder-id') || undefined,
        folderPath: req.header('x-folder-path') || undefined,
      });

      if (!parsed.success) {
        const message = parsed.error.issues
          .map((issue) => `${issue.path.join('.') || 'header'}: ${issue.message}`)
          .join('; ');
        throw ApiError.badRequest(`Invalid upload metadata: ${message}`, parsed.error.issues, 'VALIDATION_ERROR');
      }

      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        throw ApiError.badRequest(
          'Upload payload is empty. Send raw file bytes with Content-Type: application/octet-stream.',
          null,
          'EMPTY_FILE_PAYLOAD'
        );
      }

      const { provider, fileName, mimeType, folderId, folderPath } = parsed.data;
      const accessToken = getProviderAccessToken(provider as CloudProviderKey, config);
      const adapter = registry.get(provider as CloudProviderKey);

      const uploaded = await adapter.uploadFile(
        { userId: 'oauth-session', connectionId: provider, accessToken },
        {
          name: fileName,
          mimeType,
          buffer: req.body,
          parentId: folderId,
          parentPath: folderPath,
        }
      );

      return sendSuccess(res, {
        statusCode: 201,
        message: `Uploaded '${fileName}' to ${adapter.displayName}`,
        data: uploaded,
      });
    })
  );

  return router;
}
