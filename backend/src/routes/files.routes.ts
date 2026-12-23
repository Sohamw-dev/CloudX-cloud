import express, { Router } from 'express';
import { z } from 'zod';
import { env, type AppEnv } from '../config/env.js';
import { createOptionalAuthMiddleware, type AuthenticatedRequest } from '../middleware/auth.js';
import { createUploadLimiter } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import type { CloudProviderKey } from '../models/ConnectedCloudAccount.model.js';
import { providerRegistry, type ProviderRegistry } from '../providers/ProviderRegistry.js';
import {
  getProviderAccessToken,
  recordCloudActivity,
  resolveOwnerKey,
} from '../services/cloudOAuth.service.js';
import {
  checkUploadDuplicate,
  listRecentFileActivity,
  listUnifiedCloudFiles,
  recordSessionFileActivity,
  type UnifiedFileCategory,
  type UnifiedSortBy,
  type UnifiedSortOrder,
} from '../services/unifiedFiles.service.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const unifiedListQuerySchema = z.object({
  provider: z.enum(['all', 'google_drive', 'onedrive', 'dropbox', 'icloud']).optional(),
  q: z.string().trim().max(120).optional(),
  type: z
    .enum(['all', 'folders', 'images', 'video', 'audio', 'apps', 'docs'])
    .optional(),
  sortBy: z.enum(['name', 'size', 'modifiedAt']).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(100).optional(),
  folderId: z.string().trim().optional(),
  folderPath: z.string().trim().optional(),
});

const duplicateCheckBodySchema = z.object({
  provider: z.enum(['google_drive', 'onedrive', 'dropbox', 'icloud']),
  fileName: z.string().trim().min(1).max(255),
  size: z.coerce.number().int().nonnegative().optional(),
  folderId: z.string().trim().optional(),
  folderPath: z.string().trim().optional(),
});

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
   * /files:
   *   get:
   *     tags:
   *       - Files
   *     summary: Unified cross-provider file listing, search, filtering, sorting, and pagination
   */
  router.get(
    '/',
    validate({ query: unifiedListQuerySchema }),
    asyncHandler(async (req, res) => {
      const ownerKey = resolveOwnerKey((req as AuthenticatedRequest).user?.sub);
      const q = req.query as {
        provider?: CloudProviderKey | 'all';
        q?: string;
        type?: UnifiedFileCategory | 'all';
        sortBy?: UnifiedSortBy;
        sortOrder?: UnifiedSortOrder;
        page?: number;
        pageSize?: number;
        folderId?: string;
        folderPath?: string;
      };

      const result = await listUnifiedCloudFiles({ config, registry }, ownerKey, q);
      return sendSuccess(res, {
        message: 'Unified cloud files retrieved',
        data: result,
      });
    })
  );

  /**
   * @openapi
   * /files/activity:
   *   get:
   *     tags:
   *       - Files
   *     summary: Retrieve recent file uploads and cloud operation audit logs
   */
  router.get(
    '/activity',
    asyncHandler(async (req, res) => {
      const ownerKey = resolveOwnerKey((req as AuthenticatedRequest).user?.sub);
      const limit = Math.min(50, Math.max(1, Number(req.query.limit || 25)));
      const items = await listRecentFileActivity(ownerKey, limit);
      return sendSuccess(res, {
        message: 'Recent file activity retrieved',
        data: { items },
      });
    })
  );

  /**
   * @openapi
   * /files/check-duplicate:
   *   post:
   *     tags:
   *       - Files
   *     summary: Check whether a file with the same name already exists in target cloud folder
   */
  router.post(
    '/check-duplicate',
    validate({ body: duplicateCheckBodySchema }),
    asyncHandler(async (req, res) => {
      const ownerKey = resolveOwnerKey((req as AuthenticatedRequest).user?.sub);
      const body = req.body as z.infer<typeof duplicateCheckBodySchema>;
      const result = await checkUploadDuplicate({ config, registry }, ownerKey, body);
      return sendSuccess(res, {
        message: 'Duplicate check completed',
        data: result,
      });
    })
  );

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
    createUploadLimiter(config),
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

      try {
        const accessToken = await getProviderAccessToken(
          provider as CloudProviderKey,
          config,
          ownerKey
        );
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

        recordSessionFileActivity(ownerKey, {
          action: 'cloud.file.uploaded',
          provider: provider as CloudProviderKey,
          fileName,
          size: uploaded.size,
          status: 'success',
        });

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
      } catch (err) {
        const errMsg = err instanceof Error ? err.message : 'Upload failed';
        recordSessionFileActivity(ownerKey, {
          action: 'cloud.file.upload_failed',
          provider: provider as CloudProviderKey,
          fileName,
          size: req.body.length,
          status: 'failure',
          errorMessage: errMsg,
        });
        await recordCloudActivity({
          ownerKey,
          action: 'cloud.file.upload_failed',
          provider: provider as CloudProviderKey,
          status: 'failure',
          metadata: { fileName, size: req.body.length, errorMessage: errMsg },
        });
        throw err;
      }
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

      recordSessionFileActivity(ownerKey, {
        action: 'cloud.file.downloaded',
        provider,
        fileName: file.fileName,
        size: file.size,
        status: 'success',
      });

      const safeFileName = file.fileName.replace(/["\r\n]/g, '_');
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-File-Name', encodeURIComponent(file.fileName));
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

      recordSessionFileActivity(ownerKey, {
        action: 'cloud.file.renamed',
        provider,
        fileName: name,
        status: 'success',
      });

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

      recordSessionFileActivity(ownerKey, {
        action: 'cloud.file.deleted',
        provider,
        fileName: targetId,
        status: 'success',
      });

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
