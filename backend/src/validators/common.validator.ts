import { z } from 'zod';

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  sortBy: z.enum(['name', 'size', 'modifiedAt']).default('modifiedAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export const objectIdParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid MongoDB ObjectId format'),
});

export const providerParamSchema = z.object({
  provider: z.enum(['google_drive', 'onedrive', 'dropbox', 'icloud']),
});
