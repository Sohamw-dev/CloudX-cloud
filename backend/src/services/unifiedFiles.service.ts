import mongoose from 'mongoose';
import { env, type AppEnv } from '../config/env.js';
import { ActivityLogModel } from '../models/ActivityLog.model.js';
import type { CloudProviderKey } from '../models/ConnectedCloudAccount.model.js';
import { FileMetadataModel } from '../models/FileMetadata.model.js';
import type { CloudFileEntry } from '../providers/BaseCloudProvider.js';
import { providerRegistry, type ProviderRegistry } from '../providers/ProviderRegistry.js';
import {
  getProviderAccessToken,
  listAllCloudConnections,
} from './cloudOAuth.service.js';

export type UnifiedFileCategory = 'folders' | 'images' | 'video' | 'audio' | 'apps' | 'docs';
export type UnifiedSortBy = 'name' | 'size' | 'modifiedAt';
export type UnifiedSortOrder = 'asc' | 'desc';

export interface UnifiedFileItem extends CloudFileEntry {
  providerKey: CloudProviderKey;
  providerLabel: string;
  category: UnifiedFileCategory;
}

export interface UnifiedFilesQuery {
  provider?: CloudProviderKey | 'all';
  q?: string;
  type?: UnifiedFileCategory | 'all';
  sortBy?: UnifiedSortBy;
  sortOrder?: UnifiedSortOrder;
  page?: number;
  pageSize?: number;
  folderId?: string;
  folderPath?: string;
}

export interface UnifiedFilesResult {
  items: UnifiedFileItem[];
  totalItems: number;
  page: number;
  pageSize: number;
  totalPages: number;
  connectedProviders: CloudProviderKey[];
  providerErrors: Array<{ providerKey: CloudProviderKey; message: string }>;
}

export interface FileActivityRecord {
  id: string;
  action: string;
  provider: CloudProviderKey | 'system';
  fileName: string;
  size?: number;
  status: 'success' | 'failure' | 'pending';
  errorMessage?: string;
  timestamp: string;
}

const PROVIDER_LABELS: Record<CloudProviderKey, string> = {
  google_drive: 'Google Drive',
  dropbox: 'Dropbox',
  onedrive: 'Microsoft OneDrive',
  icloud: 'iCloud',
};

const inMemoryFileActivity = new Map<string, FileActivityRecord[]>();
const MAX_ACTIVITY_PER_OWNER = 100;

export function classifyUnifiedCategory(
  name: string,
  mimeType: string,
  isFolder: boolean
): UnifiedFileCategory {
  if (isFolder) return 'folders';
  const lower = name.toLowerCase();
  const mime = mimeType.toLowerCase();

  if (mime.startsWith('image/') || /\.(png|jpe?g|gif|webp|svg|heic|bmp|ico)$/.test(lower)) {
    return 'images';
  }
  if (mime.startsWith('video/') || /\.(mp4|mov|mkv|avi|webm|m4v)$/.test(lower)) {
    return 'video';
  }
  if (mime.startsWith('audio/') || /\.(mp3|wav|m4a|flac|aac|ogg)$/.test(lower)) {
    return 'audio';
  }
  if (/\.(zip|dmg|pkg|exe|apk|ipa|app|tar|gz|iso|deb)$/.test(lower)) {
    return 'apps';
  }
  return 'docs';
}

export function recordSessionFileActivity(
  ownerKey: string,
  entry: Omit<FileActivityRecord, 'id' | 'timestamp'>
): FileActivityRecord {
  const item: FileActivityRecord = {
    ...entry,
    id: `act_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
  };

  const existing = inMemoryFileActivity.get(ownerKey) || [];
  const next = [item, ...existing].slice(0, MAX_ACTIVITY_PER_OWNER);
  inMemoryFileActivity.set(ownerKey, next);
  return item;
}

export async function listRecentFileActivity(ownerKey: string, limit = 25): Promise<FileActivityRecord[]> {
  if (ownerKey !== 'standalone' && mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(ownerKey)) {
    try {
      const docs = await ActivityLogModel.find({
        userId: new mongoose.Types.ObjectId(ownerKey),
      })
        .sort({ timestamp: -1 })
        .limit(limit)
        .lean();

      if (docs.length > 0) {
        return docs.map((doc) => ({
          id: String(doc._id),
          action: doc.action,
          provider: doc.provider || 'system',
          fileName: String(doc.metadata?.fileName || doc.metadata?.folderName || doc.action),
          size: typeof doc.metadata?.size === 'number' ? doc.metadata.size : undefined,
          status: doc.status,
          errorMessage:
            typeof doc.metadata?.errorMessage === 'string' ? doc.metadata.errorMessage : undefined,
          timestamp: new Date(doc.timestamp).toISOString(),
        }));
      }
    } catch {
      // Fall back to session activity memory cleanly
    }
  }

  return (inMemoryFileActivity.get(ownerKey) || []).slice(0, limit);
}

async function syncMetadataIfConnected(
  ownerKey: string,
  provider: CloudProviderKey,
  entries: CloudFileEntry[]
): Promise<void> {
  if (
    ownerKey === 'standalone' ||
    mongoose.connection.readyState !== 1 ||
    !mongoose.Types.ObjectId.isValid(ownerKey)
  ) {
    return;
  }

  try {
    const userId = new mongoose.Types.ObjectId(ownerKey);
    const ops = entries.slice(0, 100).map((entry) => ({
      updateOne: {
        filter: { userId, provider, providerFileId: entry.id },
        update: {
          $set: {
            name: entry.name,
            mimeType: entry.mimeType,
            isFolder: entry.isFolder,
            size: entry.size,
            checksum: entry.checksum || null,
            modifiedAt: entry.modifiedAt ? new Date(entry.modifiedAt) : null,
          },
          $setOnInsert: {
            userId,
            connectedAccountId: userId,
            provider,
            providerFileId: entry.id,
          },
        },
        upsert: true,
      },
    }));
    if (ops.length > 0) {
      await FileMetadataModel.bulkWrite(ops, { ordered: false });
    }
  } catch {
    // Metadata indexing should never block live file listing
  }
}

export async function listUnifiedCloudFiles(
  {
    config = env,
    registry = providerRegistry,
  }: { config?: AppEnv; registry?: ProviderRegistry },
  ownerKey: string,
  query: UnifiedFilesQuery
): Promise<UnifiedFilesResult> {
  const providerFilter = query.provider || 'all';
  const searchQuery = (query.q || '').trim();
  const typeFilter = query.type || 'all';
  const sortBy: UnifiedSortBy = query.sortBy || 'modifiedAt';
  const sortOrder: UnifiedSortOrder = query.sortOrder || 'desc';
  const page = Math.max(1, Number(query.page || 1));
  const pageSize = Math.min(100, Math.max(1, Number(query.pageSize || 25)));

  const connections = await listAllCloudConnections(config, ownerKey);
  const connectedList = connections
    .filter((c) => c.connected && (providerFilter === 'all' || c.providerKey === providerFilter))
    .map((c) => c.providerKey);

  if (connectedList.length === 0) {
    return {
      items: [],
      totalItems: 0,
      page,
      pageSize,
      totalPages: 1,
      connectedProviders: connections.filter((c) => c.connected).map((c) => c.providerKey),
      providerErrors: [],
    };
  }

  const allItems: UnifiedFileItem[] = [];
  const providerErrors: Array<{ providerKey: CloudProviderKey; message: string }> = [];

  await Promise.all(
    connectedList.map(async (providerKey) => {
      try {
        const accessToken = await getProviderAccessToken(providerKey, config, ownerKey);
        const adapter = registry.get(providerKey);
        const ctx = { userId: ownerKey, connectionId: providerKey, accessToken };

        const result = searchQuery
          ? await adapter.searchFiles(ctx, { q: searchQuery, pageSize: 50 })
          : await adapter.listFiles(ctx, {
              folderId: providerKey !== 'dropbox' ? query.folderId : undefined,
              folderPath: providerKey === 'dropbox' ? query.folderPath : undefined,
              pageSize: 50,
            });

        await syncMetadataIfConnected(ownerKey, providerKey, result.items);

        for (const item of result.items) {
          allItems.push({
            ...item,
            providerKey,
            providerLabel: PROVIDER_LABELS[providerKey],
            category: classifyUnifiedCategory(item.name, item.mimeType, item.isFolder),
          });
        }
      } catch (err) {
        providerErrors.push({
          providerKey,
          message: err instanceof Error ? err.message : `Failed to load files from ${providerKey}`,
        });
      }
    })
  );

  const filtered = allItems.filter((item) => {
    const matchesType = typeFilter === 'all' || item.category === typeFilter;
    const matchesSearch =
      !searchQuery || item.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesType && matchesSearch;
  });

  filtered.sort((a, b) => {
    if (a.isFolder !== b.isFolder && sortBy === 'name') {
      return a.isFolder ? -1 : 1;
    }

    let cmp = 0;
    if (sortBy === 'name') {
      cmp = a.name.localeCompare(b.name);
    } else if (sortBy === 'size') {
      cmp = a.size - b.size;
    } else {
      cmp = new Date(a.modifiedAt).getTime() - new Date(b.modifiedAt).getTime();
    }

    return sortOrder === 'asc' ? cmp : -cmp;
  });

  const totalItems = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;

  return {
    items: filtered.slice(start, start + pageSize),
    totalItems,
    page: safePage,
    pageSize,
    totalPages,
    connectedProviders: connections.filter((c) => c.connected).map((c) => c.providerKey),
    providerErrors,
  };
}

export async function checkUploadDuplicate(
  {
    config = env,
    registry = providerRegistry,
  }: { config?: AppEnv; registry?: ProviderRegistry },
  ownerKey: string,
  input: {
    provider: CloudProviderKey;
    fileName: string;
    size?: number;
    folderId?: string;
    folderPath?: string;
  }
): Promise<{
  checked: boolean;
  isDuplicate: boolean;
  matches: CloudFileEntry[];
  reason?: string;
}> {
  if (input.provider === 'icloud') {
    return {
      checked: false,
      isDuplicate: false,
      matches: [],
      reason: 'Remote duplicate check is not available for Apple CloudKit consumer accounts.',
    };
  }

  try {
    const accessToken = await getProviderAccessToken(input.provider, config, ownerKey);
    const adapter = registry.get(input.provider);
    const result = await adapter.listFiles(
      { userId: ownerKey, connectionId: input.provider, accessToken },
      { folderId: input.folderId, folderPath: input.folderPath, pageSize: 100 }
    );

    const normalizedTarget = input.fileName.trim().toLowerCase();
    const matches = result.items.filter(
      (entry) => !entry.isFolder && entry.name.trim().toLowerCase() === normalizedTarget
    );

    return {
      checked: true,
      isDuplicate: matches.length > 0,
      matches,
    };
  } catch (err) {
    return {
      checked: false,
      isDuplicate: false,
      matches: [],
      reason: err instanceof Error ? err.message : 'Provider is not currently connected.',
    };
  }
}

export function __clearFileActivityForTest(): void {
  inMemoryFileActivity.clear();
}
