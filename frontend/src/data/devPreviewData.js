/**
 * Clearly labeled Development Preview sample data matching the Phase 1 UI design.
 * Only displayed during development preview; live backend readiness and provider
 * registration state come directly from GET /api/v1/health, /health/ready, and /system/info.
 */
export const DEV_PREVIEW_PROVIDERS = {
  dropbox: {
    usedLabel: '30',
    totalLabel: '120GB',
    percent: 25,
    badgeLabel: 'SAMPLE · PHASE 6',
    badgeTone: 'emerald',
  },
  google_drive: {
    usedLabel: '112',
    totalLabel: '300GB',
    percent: 37,
    badgeLabel: 'SAMPLE · PHASE 3',
    badgeTone: 'blue',
  },
  onedrive: {
    usedLabel: '19',
    totalLabel: '20GB',
    percent: 95,
    badgeLabel: 'SAMPLE · PHASE 5',
    badgeTone: 'rose',
  },
  cloudx_core: {
    usedLabel: '30',
    totalLabel: '59GB',
    percent: 51,
    badgeLabel: 'PHASE 1 · ACTIVE',
    badgeTone: 'emerald',
  },
};

export const DEV_PREVIEW_CATEGORIES = [
  {
    id: 'images',
    title: 'Images',
    filesCount: '1 221',
    sizeLabel: '30 GB',
    percent: 31,
    dotsFilled: 2,
    extraMembers: 12,
    tone: 'rose',
  },
  {
    id: 'video',
    title: 'Video',
    filesCount: '863',
    sizeLabel: '30 GB',
    percent: 42,
    dotsFilled: 3,
    extraMembers: 6,
    tone: 'fuchsia',
  },
  {
    id: 'apps',
    title: 'Apps',
    filesCount: '1 243',
    sizeLabel: '30 GB',
    percent: 28,
    dotsFilled: 2,
    extraMembers: 11,
    tone: 'indigo',
  },
  {
    id: 'audio',
    title: 'Audio',
    filesCount: '6 743',
    sizeLabel: '30 GB',
    percent: 54,
    dotsFilled: 4,
    extraMembers: 4,
    tone: 'amber',
  },
];

export const DEV_PREVIEW_WORKLOAD = [
  {
    id: 'wl-1',
    name: 'vid00933243443324.mp4',
    provider: 'google_drive',
    category: 'video',
    size: '454 MB',
    duration: '32 min',
    date: '12.12.2026',
    owner: 'Sample User',
  },
  {
    id: 'wl-2',
    name: 'ML_Semester_Notes_Bundle.zip',
    provider: 'dropbox',
    category: 'apps',
    size: '182 MB',
    duration: '14 min',
    date: '12.12.2026',
    owner: 'Sample User',
  },
  {
    id: 'wl-3',
    name: 'CloudX_Architecture_Brief.wav',
    provider: 'onedrive',
    category: 'audio',
    size: '96 MB',
    duration: '08 min',
    date: '12.12.2026',
    owner: 'Sample User',
  },
];

export const WORKSPACE_AVATARS = [
  { id: 'u1', initials: 'SW', gradient: 'from-cyan-400 to-blue-600' },
  { id: 'u2', initials: 'AK', gradient: 'from-rose-400 to-orange-500' },
  { id: 'u3', initials: 'MR', gradient: 'from-emerald-400 to-teal-600' },
];
