/**
 * BullMQ queue definitions for background provider sync, uploads, and AI indexing.
 * Consumers and job processors activate in Phases 3–5 alongside Redis.
 */
export const CLOUDX_QUEUES = {
  PROVIDER_SYNC: 'cloudx:provider-sync',
  FILE_TRANSFER: 'cloudx:file-transfer',
  AI_INDEXING: 'cloudx:ai-indexing',
  DUPLICATE_SCAN: 'cloudx:duplicate-scan',
} as const;
