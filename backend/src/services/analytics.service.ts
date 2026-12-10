import { env, type AppEnv } from '../config/env.js';
import type { CloudProviderKey } from '../models/ConnectedCloudAccount.model.js';
import type { CloudQuotaReport } from '../providers/BaseCloudProvider.js';
import { providerRegistry, type ProviderRegistry } from '../providers/ProviderRegistry.js';
import { listAllCloudQuotas } from './cloudOAuth.service.js';
import {
  listRecentFileActivity,
  listUnifiedCloudFiles,
  type FileActivityRecord,
  type UnifiedFileCategory,
  type UnifiedFileItem,
} from './unifiedFiles.service.js';

export interface DuplicateFileGroup {
  groupKey: string;
  matchType: 'checksum' | 'name_and_size';
  size: number;
  checksum?: string;
  files: UnifiedFileItem[];
}

export interface TypeBreakdownItem {
  category: UnifiedFileCategory;
  count: number;
  totalBytes: number;
}

export interface StorageAnalyticsSummary {
  quotas: CloudQuotaReport[];
  pooled: false;
  totals: {
    connectedCount: number;
    reportedQuotaCount: number;
    unavailableQuotaCount: number;
    reportedUsedBytes: number;
    reportedQuotaBytes: number;
    totalFilesScanned: number;
  };
  typeBreakdown: TypeBreakdownItem[];
  largestFiles: UnifiedFileItem[];
  duplicateGroups: DuplicateFileGroup[];
  recentActivity: FileActivityRecord[];
  providerErrors: Array<{ providerKey: CloudProviderKey; message: string }>;
}

const ALL_CATEGORIES: UnifiedFileCategory[] = [
  'images',
  'video',
  'apps',
  'audio',
  'docs',
  'folders',
];

export async function getStorageAnalyticsSummary(
  {
    config = env,
    registry = providerRegistry,
  }: { config?: AppEnv; registry?: ProviderRegistry },
  ownerKey: string
): Promise<StorageAnalyticsSummary> {
  const [quotas, unified, recentActivity] = await Promise.all([
    listAllCloudQuotas(config, ownerKey),
    listUnifiedCloudFiles(
      { config, registry },
      ownerKey,
      { provider: 'all', sortBy: 'size', sortOrder: 'desc', page: 1, pageSize: 100 }
    ),
    listRecentFileActivity(ownerKey, 15),
  ]);

  let reportedUsedBytes = 0;
  let reportedQuotaBytes = 0;
  let reportedQuotaCount = 0;

  for (const q of quotas) {
    if (q.reportingStatus === 'reported' && q.usedBytes !== null) {
      reportedUsedBytes += q.usedBytes;
      if (q.totalBytes !== null) {
        reportedQuotaBytes += q.totalBytes;
      }
      reportedQuotaCount += 1;
    }
  }

  const categoryMap = new Map<UnifiedFileCategory, { count: number; totalBytes: number }>();
  for (const cat of ALL_CATEGORIES) {
    categoryMap.set(cat, { count: 0, totalBytes: 0 });
  }

  const dupBuckets = new Map<string, { matchType: 'checksum' | 'name_and_size'; size: number; checksum?: string; files: UnifiedFileItem[] }>();

  for (const item of unified.items) {
    const bucket = categoryMap.get(item.category);
    if (bucket) {
      bucket.count += 1;
      bucket.totalBytes += item.size;
    }

    if (!item.isFolder && item.size > 0) {
      const key = item.checksum
        ? `hash:${item.size}:${item.checksum}`
        : `name:${item.size}:${item.name.trim().toLowerCase()}`;
      const existing = dupBuckets.get(key);
      if (existing) {
        existing.files.push(item);
      } else {
        dupBuckets.set(key, {
          matchType: item.checksum ? 'checksum' : 'name_and_size',
          size: item.size,
          checksum: item.checksum,
          files: [item],
        });
      }
    }
  }

  const duplicateGroups: DuplicateFileGroup[] = [];
  for (const [groupKey, group] of dupBuckets.entries()) {
    if (group.files.length > 1) {
      duplicateGroups.push({ groupKey, ...group });
    }
  }

  const largestFiles = unified.items.filter((i) => !i.isFolder).slice(0, 10);

  const connectedCount = unified.connectedProviders.length;

  return {
    quotas,
    pooled: false,
    totals: {
      connectedCount,
      reportedQuotaCount,
      unavailableQuotaCount: Math.max(0, quotas.length - reportedQuotaCount),
      reportedUsedBytes,
      reportedQuotaBytes,
      totalFilesScanned: unified.items.length,
    },
    typeBreakdown: ALL_CATEGORIES.map((category) => ({
      category,
      count: categoryMap.get(category)?.count || 0,
      totalBytes: categoryMap.get(category)?.totalBytes || 0,
    })),
    largestFiles,
    duplicateGroups,
    recentActivity,
    providerErrors: unified.providerErrors,
  };
}
