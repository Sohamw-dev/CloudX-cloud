import type { CloudProviderKey, ProviderCardKey } from '../types/cloudx';

export interface DevProviderSample {
  usedLabel: string;
  totalLabel: string;
  freeTierGb: number;
  percent: number;
  badgeLabel: string;
  badgeTone: 'cyan' | 'blue' | 'slate';
}

/**
 * Official free-tier storage limits offered by each provider (not pooled across accounts).
 */
export const PROVIDER_FREE_TIERS: Record<CloudProviderKey, { limitLabel: string; limitGb: number }> = {
  google_drive: { limitLabel: '15 GB free', limitGb: 15 },
  onedrive: { limitLabel: '5 GB free', limitGb: 5 },
  icloud: { limitLabel: '5 GB free', limitGb: 5 },
  dropbox: { limitLabel: '2 GB free', limitGb: 2 },
};

/**
 * Clearly labeled Development Preview sample data aligned to each provider's real free tier.
 * Live readiness and provider integration states come directly from backend API endpoints.
 */
export const DEV_PREVIEW_PROVIDERS: Record<ProviderCardKey, DevProviderSample> = {
  dropbox: {
    usedLabel: '0.8',
    totalLabel: '2 GB',
    freeTierGb: 2,
    percent: 40,
    badgeLabel: 'FREE · 2 GB',
    badgeTone: 'slate',
  },
  google_drive: {
    usedLabel: '6.4',
    totalLabel: '15 GB',
    freeTierGb: 15,
    percent: 43,
    badgeLabel: 'FREE · 15 GB',
    badgeTone: 'cyan',
  },
  onedrive: {
    usedLabel: '2.1',
    totalLabel: '5 GB',
    freeTierGb: 5,
    percent: 42,
    badgeLabel: 'FREE · 5 GB',
    badgeTone: 'blue',
  },
  icloud: {
    usedLabel: '1.9',
    totalLabel: '5 GB',
    freeTierGb: 5,
    percent: 38,
    badgeLabel: 'FREE · 5 GB',
    badgeTone: 'cyan',
  },
};

export interface DevCategorySample {
  id: 'images' | 'video' | 'apps' | 'audio';
  title: string;
  filesCount: string;
  sizeLabel: string;
  percent: number;
}

export const DEV_PREVIEW_CATEGORIES: DevCategorySample[] = [
  {
    id: 'images',
    title: 'Images',
    filesCount: '412',
    sizeLabel: '3.6 GB',
    percent: 32,
  },
  {
    id: 'video',
    title: 'Video',
    filesCount: '48',
    sizeLabel: '4.2 GB',
    percent: 38,
  },
  {
    id: 'apps',
    title: 'Apps',
    filesCount: '124',
    sizeLabel: '2.1 GB',
    percent: 19,
  },
  {
    id: 'audio',
    title: 'Audio',
    filesCount: '196',
    sizeLabel: '1.3 GB',
    percent: 11,
  },
];

export interface DevWorkloadRow {
  id: string;
  name: string;
  provider: CloudProviderKey;
  category: 'video' | 'apps' | 'audio' | 'images';
  size: string;
  modifiedAt: string;
}

export const DEV_PREVIEW_WORKLOAD: DevWorkloadRow[] = [
  {
    id: 'wl-1',
    name: 'CloudX_Architecture_Demo.mp4',
    provider: 'google_drive',
    category: 'video',
    size: '454 MB',
    modifiedAt: '12 Dec 2026',
  },
  {
    id: 'wl-2',
    name: 'ML_Semester_Notes_Bundle.zip',
    provider: 'dropbox',
    category: 'apps',
    size: '182 MB',
    modifiedAt: '11 Dec 2026',
  },
  {
    id: 'wl-3',
    name: 'Quarterly_Infra_Review.wav',
    provider: 'onedrive',
    category: 'audio',
    size: '96 MB',
    modifiedAt: '09 Dec 2026',
  },
  {
    id: 'wl-4',
    name: 'UI_Spec_Export_v2.png',
    provider: 'icloud',
    category: 'images',
    size: '24 MB',
    modifiedAt: '08 Dec 2026',
  },
];
