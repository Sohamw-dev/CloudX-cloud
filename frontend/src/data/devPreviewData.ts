import type { CloudProviderKey, ProviderCardKey } from '../types/cloudx';

export interface DevProviderSample {
  usedLabel: string;
  totalLabel: string;
  percent: number;
  badgeLabel: string;
  badgeTone: 'cyan' | 'blue' | 'slate';
}

/**
 * Clearly labeled Development Preview sample data matching the CloudX dark UI.
 * Shown only during development preview; live backend readiness and provider integration
 * states come directly from GET /api/v1/health, /health/ready, and /system/info.
 */
export const DEV_PREVIEW_PROVIDERS: Record<ProviderCardKey, DevProviderSample> = {
  dropbox: {
    usedLabel: '30',
    totalLabel: '120GB',
    percent: 25,
    badgeLabel: 'SAMPLE',
    badgeTone: 'slate',
  },
  google_drive: {
    usedLabel: '112',
    totalLabel: '300GB',
    percent: 37,
    badgeLabel: 'SAMPLE',
    badgeTone: 'cyan',
  },
  onedrive: {
    usedLabel: '19',
    totalLabel: '20GB',
    percent: 95,
    badgeLabel: 'SAMPLE',
    badgeTone: 'blue',
  },
  icloud: {
    usedLabel: '30',
    totalLabel: '59GB',
    percent: 51,
    badgeLabel: 'SAMPLE',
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
    filesCount: '1,221',
    sizeLabel: '30 GB',
    percent: 31,
  },
  {
    id: 'video',
    title: 'Video',
    filesCount: '863',
    sizeLabel: '30 GB',
    percent: 42,
  },
  {
    id: 'apps',
    title: 'Apps',
    filesCount: '1,243',
    sizeLabel: '30 GB',
    percent: 28,
  },
  {
    id: 'audio',
    title: 'Audio',
    filesCount: '6,743',
    sizeLabel: '30 GB',
    percent: 54,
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
