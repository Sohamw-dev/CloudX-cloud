import express, { Router } from 'express';
import { z } from 'zod';
import { env, type AppEnv } from '../config/env.js';
import { createOptionalAuthMiddleware, type AuthenticatedRequest } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import type { CloudProviderKey } from '../models/ConnectedCloudAccount.model.js';
import { providerRegistry, type ProviderRegistry } from '../providers/ProviderRegistry.js';
import {
  getProviderAccessToken,
  recordCloudActivity,
  resolveOwnerKey,
} from '../services/cloudOAuth.service.js';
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

const fileActionParamsSchema = z.object({
  provider: z.enum(['google_drive', 'onedrive', 'dropbox', 'icloud']),
  fileId: z.string().trim().min(1, 'File ID is required'),
});

const renameBodySchema = z.object({
  name: z.string().trim().min(1, 'New file name is required').max(255),
});

export interface FileRoutesDeps {
  config?: AppEnv;
  registry?: ProviderRegistry;
}

function resolveTargetFileId(req: express.Request): string {
  if (typeof req.query.path === 'string' && req.query.path.trim()) {
    return req.query.path;
  }
  const paramId = req.params.fileId;
  return Array.isArray(paramId) ? paramId[0] : paramId;
}

export function createFileRoutes({
  config = env,
  registry = providerRegistry,
}: FileRoutesDeps = {}) {
  const router = Router();
  const optionalAuth = createOptionalAuthMiddleware(config);

  router.use(optionalAuth);

  /**
   * @openapi
   * /files/upload:
   *   post:
   *     tags:
   *       - Files
   *     summary: Stream a selected file to an authorized cloud storage provider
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
        throw ApiError.badRequest(
          `Invalid upload metadata: ${message}`,
          parsed.error.issues,
          'VALIDATION_ERROR'
        );
      }

      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        throw ApiError.badRequest(
          'Upload payload is empty. Send raw file bytes with Content-Type: application/octet-stream.',
          null,
          'EMPTY_FILE_PAYLOAD'
        );
      }

      const ownerKey = resolveOwnerKey((req as AuthenticatedRequest).user?.sub);
      const { provider, fileName, mimeType, folderId, folderPath } = parsed.data;
      const accessToken = await getProviderAccessToken(provider as CloudProviderKey, config, ownerKey);
      const adapter = registry.get(provider as CloudProviderKey);

      const uploaded = await adapter.uploadFile(
        { userId: ownerKey, connectionId: provider, accessToken },
        {
          name: fileName,
          mimeType,
          buffer: req.body,
          parentId: folderId,
          parentPath: folderPath,
        }
      );

      await recordCloudActivity({
        ownerKey,
        action: 'cloud.file.uploaded',
        provider: provider as CloudProviderKey,
        metadata: { fileName, size: uploaded.size },
      });

      return sendSuccess(res, {
        statusCode: 201,
        message: `Uploaded '${fileName}' to ${adapter.displayName}`,
        data: uploaded,
      });
    })
  );

  /**
   * @openapi
   * /files/{provider}/{fileId}/download:
   *   get:
   *     tags:
   *       - Files
   *     summary: Download a file through the authorized cloud provider API
   */
  router.get(
    '/:provider/:fileId/download',
    validate({ params: fileActionParamsSchema }),
    asyncHandler(async (req, res) => {
      const provider = req.params.provider as CloudProviderKey;
      const targetId = resolveTargetFileId(req);
      const ownerKey = resolveOwnerKey((req as AuthenticatedRequest).user?.sub);
      const accessToken = await getProviderAccessToken(provider, config, ownerKey);
      const adapter = registry.get(provider);

      const file = await adapter.downloadFile(
        { userId: ownerKey, connectionId: provider, accessToken },
        targetId
      );

      const safeFileName = file.fileName.replace(/["\r\n]/g, '_');
      res.setHeader('Content-Type', file.mimeType || 'application/octet-stream');
      res.setHeader('Content-Disposition', `attachment; filename="${safeFileName}"`);
      return res.send(file.buffer);
    })
  );

  /**
   * @openapi
   * /files/{provider}/{fileId}/rename:
   *   patch:
   *     tags:
   *       - Files
   *     summary: Rename a file inside a connected cloud provider
   */
  router.patch(
    '/:provider/:fileId/rename',
    validate({ params: fileActionParamsSchema, body: renameBodySchema }),
    asyncHandler(async (req, res) => {
      const provider = req.params.provider as CloudProviderKey;
      const targetId = resolveTargetFileId(req);
      const ownerKey = resolveOwnerKey((req as AuthenticatedRequest).user?.sub);
      const accessToken = await getProviderAccessToken(provider, config, ownerKey);
      const adapter = registry.get(provider);
      const { name } = req.body as { name: string };

      const updated = await adapter.renameFile(
        { userId: ownerKey, connectionId: provider, accessToken },
        targetId,
        name
      );

      await recordCloudActivity({
        ownerKey,
        action: 'cloud.file.renamed',
        provider,
        metadata: { fileId: targetId, newName: name },
      });

      return sendSuccess(res, {
        message: `Renamed file to '${name}'`,
        data: updated,
      });
    })
  );

  /**
   * @openapi
   * /files/{provider}/{fileId}:
   *   delete:
   *     tags:
   *       - Files
   *     summary: Delete a file inside a connected cloud provider
   */
  router.delete(
    '/:provider/:fileId',
    validate({ params: fileActionParamsSchema }),
    asyncHandler(async (req, res) => {
      const provider = req.params.provider as CloudProviderKey;
      const targetId = resolveTargetFileId(req);
      const ownerKey = resolveOwnerKey((req as AuthenticatedRequest).user?.sub);
      const accessToken = await getProviderAccessToken(provider, config, ownerKey);
      const adapter = registry.get(provider);

      const deleted = await adapter.deleteFile(
        { userId: ownerKey, connectionId: provider, accessToken },
        targetId
      );

      await recordCloudActivity({
        ownerKey,
        action: 'cloud.file.deleted',
        provider,
        metadata: { fileId: targetId },
      });

      return sendSuccess(res, {
        message: 'File deleted from cloud provider',
        data: deleted,
      });
    })
  );

  return router;
}
