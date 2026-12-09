import type { CloudProviderKey } from '../types/cloudx';

export function formatBytes(bytes: number | null | undefined): string {
  if (bytes === null || bytes === undefined || Number.isNaN(bytes)) return 'Unavailable';
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** idx;
  return `${value >= 10 || idx === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[idx]}`;
}

export function getProviderLabel(provider: CloudProviderKey | 'cloudx_core'): string {
  switch (provider) {
    case 'google_drive':
      return 'Google Drive';
    case 'onedrive':
      return 'Microsoft OneDrive';
    case 'dropbox':
      return 'Dropbox';
    default:
      return 'CloudX Core';
  }
}
