import type { ProviderCardKey } from '../types/cloudx';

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
  cloudx_core: {
    usedLabel: '30',
    totalLabel: '59GB',
    percent: 51,
    badgeLabel: 'PHASE 1',
    badgeTone: 'cyan',
  },
};

export interface DevCategorySample {
  id: 'images' | 'video' | 'apps' | 'audio';
  title: string;
  filesCount: string;
  sizeLabel: string;
  percent: number;
  dotsFilled: number;
  extraMembers: number;
  tone: 'cyan' | 'blue' | 'slate' | 'ice';
}

export const DEV_PREVIEW_CATEGORIES: DevCategorySample[] = [
  {
    id: 'images',
    title: 'Images',
    filesCount: '1 221',
    sizeLabel: '30 GB',
    percent: 31,
    dotsFilled: 2,
    extraMembers: 12,
    tone: 'cyan',
  },
  {
    id: 'video',
    title: 'Video',
    filesCount: '863',
    sizeLabel: '30 GB',
    percent: 42,
    dotsFilled: 3,
    extraMembers: 6,
    tone: 'blue',
  },
  {
    id: 'apps',
    title: 'Apps',
    filesCount: '1 243',
    sizeLabel: '30 GB',
    percent: 28,
    dotsFilled: 2,
    extraMembers: 11,
    tone: 'ice',
  },
  {
    id: 'audio',
    title: 'Audio',
    filesCount: '6 743',
    sizeLabel: '30 GB',
    percent: 54,
    dotsFilled: 4,
    extraMembers: 4,
    tone: 'slate',
  },
];

export const DEV_PREVIEW_WORKLOAD = [
  {
    id: 'wl-1',
    name: 'vid00933243443324.mp4',
    provider: 'google_drive' as const,
    category: 'video' as const,
    size: '454 MB',
    duration: '32 min',
    date: '12.12.2026',
    owner: 'Sample User',
  },
  {
    id: 'wl-2',
    name: 'ML_Semester_Notes_Bundle.zip',
    provider: 'dropbox' as const,
    category: 'apps' as const,
    size: '182 MB',
    duration: '14 min',
    date: '12.12.2026',
    owner: 'Sample User',
  },
  {
    id: 'wl-3',
    name: 'CloudX_Architecture_Brief.wav',
    provider: 'onedrive' as const,
    category: 'audio' as const,
    size: '96 MB',
    duration: '08 min',
    date: '12.12.2026',
    owner: 'Sample User',
  },
];

export const WORKSPACE_AVATARS = [
  { id: 'u1', initials: 'SW', gradient: 'from-[#00B8F4] to-[#2563eb]' },
  { id: 'u2', initials: 'AK', gradient: 'from-slate-700 to-slate-900' },
  { id: 'u3', initials: 'MR', gradient: 'from-sky-500 to-blue-700' },
];
