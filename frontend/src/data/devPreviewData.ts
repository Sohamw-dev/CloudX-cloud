import type { CloudProviderKey, ProviderCardKey } from '../types/cloudx';

export interface DevProviderSample {
  usedLabel: string;
  totalLabel: string;
  freeTierGb: number;
  percent: number;
}

/**
 * Standard provider capacity references (not pooled across accounts).
 */
export const PROVIDER_FREE_TIERS: Record<CloudProviderKey, { limitLabel: string; limitGb: number }> = {
  google_drive: { limitLabel: '15 GB', limitGb: 15 },
  onedrive: { limitLabel: '5 GB', limitGb: 5 },
  icloud: { limitLabel: '5 GB', limitGb: 5 },
  dropbox: { limitLabel: '2 GB', limitGb: 2 },
};

/**
 * Clearly labeled Development Preview sample data aligned to each provider's capacity.
 * Live readiness and provider integration states come directly from backend API endpoints.
 */
export const DEV_PREVIEW_PROVIDERS: Record<ProviderCardKey, DevProviderSample> = {
  dropbox: {
    usedLabel: '0.8',
    totalLabel: '2 GB',
    freeTierGb: 2,
    percent: 40,
  },
  google_drive: {
    usedLabel: '6.4',
    totalLabel: '15 GB',
    freeTierGb: 15,
    percent: 43,
  },
  onedrive: {
    usedLabel: '2.1',
    totalLabel: '5 GB',
    freeTierGb: 5,
    percent: 42,
  },
  icloud: {
    usedLabel: '1.9',
    totalLabel: '5 GB',
    freeTierGb: 5,
    percent: 38,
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
  category: 'video' | 'apps' | 'audio' | 'images' | 'docs' | 'folders';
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
  {
    id: 'wl-5',
    name: 'Q4_Cloud_Security_Audit.pdf',
    provider: 'google_drive',
    category: 'docs',
    size: '14.8 MB',
    modifiedAt: '07 Dec 2026',
  },
  {
    id: 'wl-6',
    name: 'Design_System_Tokens_2026',
    provider: 'dropbox',
    category: 'folders',
    size: 'Folder',
    modifiedAt: '06 Dec 2026',
  },
  {
    id: 'wl-7',
    name: 'Product_Launch_Keynote_1080p.mov',
    provider: 'onedrive',
    category: 'video',
    size: '612 MB',
    modifiedAt: '05 Dec 2026',
  },
  {
    id: 'wl-8',
    name: 'Customer_Onboarding_Recording.m4a',
    provider: 'icloud',
    category: 'audio',
    size: '41 MB',
    modifiedAt: '04 Dec 2026',
  },
  {
    id: 'wl-9',
    name: 'Terraform_AWS_MultiRegion.tar.gz',
    provider: 'google_drive',
    category: 'apps',
    size: '128 MB',
    modifiedAt: '03 Dec 2026',
  },
  {
    id: 'wl-10',
    name: 'Board_Deck_Q4_Financials.xlsx',
    provider: 'onedrive',
    category: 'docs',
    size: '8.4 MB',
    modifiedAt: '02 Dec 2026',
  },
  {
    id: 'wl-11',
    name: 'Brand_Typography_Grid.png',
    provider: 'dropbox',
    category: 'images',
    size: '19.2 MB',
    modifiedAt: '01 Dec 2026',
  },
  {
    id: 'wl-12',
    name: 'Photos_RAW_SanFrancisco',
    provider: 'icloud',
    category: 'folders',
    size: 'Folder',
    modifiedAt: '29 Nov 2026',
  },
  {
    id: 'wl-13',
    name: 'Vector_Embeddings_Benchmark.csv',
    provider: 'google_drive',
    category: 'docs',
    size: '34.6 MB',
    modifiedAt: '27 Nov 2026',
  },
  {
    id: 'wl-14',
    name: 'Kubernetes_Cluster_Topology.svg',
    provider: 'onedrive',
    category: 'images',
    size: '6.1 MB',
    modifiedAt: '25 Nov 2026',
  },
];
