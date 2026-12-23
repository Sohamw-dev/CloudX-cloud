import type { CloudProviderKey } from '../types/cloudx';

/**
 * Published free-tier capacity per provider. These are vendor product facts
 * displayed as reference labels — never used as fake usage figures.
 */
export const PROVIDER_FREE_TIERS: Record<CloudProviderKey, { limitLabel: string; limitGb: number }> = {
  google_drive: { limitLabel: '15 GB', limitGb: 15 },
  onedrive: { limitLabel: '5 GB', limitGb: 5 },
  icloud: { limitLabel: '5 GB', limitGb: 5 },
  dropbox: { limitLabel: '2 GB', limitGb: 2 },
};
