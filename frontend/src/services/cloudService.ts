import { apiClient } from './apiClient';
import type {
  CloudConnectionStatus,
  CloudFileEntry,
  CloudProviderKey,
  CloudQuotaReport,
  DuplicateCheckResult,
  FileActivityRecord,
  StorageAnalyticsSummary,
  UnifiedFileCategory,
  UnifiedFilesResponse,
  UnifiedSortBy,
  UnifiedSortOrder,
} from '../types/cloudx';

interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}

export const cloudService = {
  async getConnections(): Promise<CloudConnectionStatus[]> {
    const res = await apiClient.get<ApiEnvelope<{ providers: CloudConnectionStatus[] }>>(
      '/clouds/connections'
    );
    return res.data.data.providers;
  },

  async getQuotas(): Promise<CloudQuotaReport[]> {
    const res = await apiClient.get<ApiEnvelope<{ quotas: CloudQuotaReport[] }>>('/clouds/quotas');
    return res.data.data.quotas;
  },

  async getAnalyticsSummary(): Promise<StorageAnalyticsSummary> {
    const res = await apiClient.get<ApiEnvelope<StorageAnalyticsSummary>>('/analytics/summary');
    return res.data.data;
  },

  async syncProviderQuota(provider: CloudProviderKey): Promise<CloudQuotaReport> {
    const res = await apiClient.get<ApiEnvelope<CloudQuotaReport>>(`/clouds/${provider}/quota`);
    return res.data.data;
  },

  async getOAuthUrl(provider: CloudProviderKey): Promise<{ authUrl: string; state: string }> {
    const res = await apiClient.get<ApiEnvelope<{ authUrl: string; state: string }>>(
      `/clouds/${provider}/oauth/url`
    );
    return res.data.data;
  },

  async refreshConnection(provider: CloudProviderKey): Promise<CloudConnectionStatus> {
    const res = await apiClient.post<ApiEnvelope<CloudConnectionStatus>>(
      `/clouds/${provider}/refresh`
    );
    return res.data.data;
  },

  async disconnect(provider: CloudProviderKey): Promise<void> {
    await apiClient.delete(`/clouds/${provider}/connection`);
  },

  async listUnifiedFiles(params: {
    provider?: CloudProviderKey | 'all';
    q?: string;
    type?: UnifiedFileCategory | 'all';
    sortBy?: UnifiedSortBy;
    sortOrder?: UnifiedSortOrder;
    page?: number;
    pageSize?: number;
    folderId?: string;
    folderPath?: string;
  } = {}): Promise<UnifiedFilesResponse> {
    const res = await apiClient.get<ApiEnvelope<UnifiedFilesResponse>>('/files', { params });
    return res.data.data;
  },

  async getFileActivity(limit = 20): Promise<FileActivityRecord[]> {
    const res = await apiClient.get<ApiEnvelope<{ items: FileActivityRecord[] }>>(
      '/files/activity',
      { params: { limit } }
    );
    return res.data.data.items;
  },

  async checkDuplicate(payload: {
    provider: CloudProviderKey;
    fileName: string;
    size?: number;
    folderId?: string;
    folderPath?: string;
  }): Promise<DuplicateCheckResult> {
    const res = await apiClient.post<ApiEnvelope<DuplicateCheckResult>>(
      '/files/check-duplicate',
      payload
    );
    return res.data.data;
  },

  async listCloudFiles(
    provider: CloudProviderKey,
    options: { folderId?: string; folderPath?: string; pageToken?: string; q?: string } = {}
  ): Promise<CloudFileEntry[]> {
    const res = await apiClient.get<ApiEnvelope<{ items: CloudFileEntry[] }>>(
      `/clouds/${provider}/files`,
      { params: options }
    );
    return res.data.data.items;
  },

  async searchCloudFiles(provider: CloudProviderKey, q: string): Promise<CloudFileEntry[]> {
    const res = await apiClient.get<ApiEnvelope<{ items: CloudFileEntry[] }>>(
      `/clouds/${provider}/search`,
      { params: { q } }
    );
    return res.data.data.items;
  },

  async createCloudFolder(
    provider: CloudProviderKey,
    payload: { name: string; parentId?: string; parentPath?: string }
  ): Promise<CloudFileEntry> {
    const res = await apiClient.post<ApiEnvelope<CloudFileEntry>>(
      `/clouds/${provider}/folders`,
      payload
    );
    return res.data.data;
  },

  async uploadFileToCloud({
    provider,
    file,
    folderId,
    folderPath,
    onProgress,
  }: {
    provider: CloudProviderKey;
    file: File;
    folderId?: string;
    folderPath?: string;
    onProgress?: (percent: number) => void;
  }): Promise<CloudFileEntry> {
    const res = await apiClient.post<ApiEnvelope<CloudFileEntry>>('/files/upload', file, {
      timeout: 60000,
      headers: {
        'Content-Type': 'application/octet-stream',
        'X-Provider': provider,
        'X-File-Name': encodeURIComponent(file.name),
        'X-Mime-Type': file.type || 'application/octet-stream',
        ...(folderId ? { 'X-Folder-Id': folderId } : {}),
        ...(folderPath ? { 'X-Folder-Path': folderPath } : {}),
      },
      onUploadProgress: (event) => {
        if (onProgress && event.total && event.total > 0) {
          onProgress(Math.round((event.loaded * 100) / event.total));
        }
      },
    });
    return res.data.data;
  },

  async renameCloudFile(
    provider: CloudProviderKey,
    fileId: string,
    name: string
  ): Promise<CloudFileEntry> {
    const encodedId = encodeURIComponent(fileId);
    const res = await apiClient.patch<ApiEnvelope<CloudFileEntry>>(
      `/files/${provider}/${encodedId}/rename`,
      { name },
      { params: { path: fileId } }
    );
    return res.data.data;
  },

  async deleteCloudFile(
    provider: CloudProviderKey,
    fileId: string
  ): Promise<{ deleted: boolean; id: string }> {
    const encodedId = encodeURIComponent(fileId);
    const res = await apiClient.delete<ApiEnvelope<{ deleted: boolean; id: string }>>(
      `/files/${provider}/${encodedId}`,
      { params: { path: fileId } }
    );
    return res.data.data;
  },

  async downloadCloudFileBlob(
    provider: CloudProviderKey,
    fileId: string,
    fallbackName: string
  ): Promise<{ blob: Blob; fileName: string; mimeType: string }> {
    const encodedId = encodeURIComponent(fileId);
    const res = await apiClient.get<Blob>(`/files/${provider}/${encodedId}/download`, {
      params: { path: fileId },
      responseType: 'blob',
      timeout: 60000,
    });
    const headerName = res.headers['x-file-name'];
    const resolvedName =
      typeof headerName === 'string' && headerName ? decodeURIComponent(headerName) : fallbackName;
    const mimeType =
      (typeof res.headers['content-type'] === 'string' && res.headers['content-type']) ||
      res.data.type ||
      'application/octet-stream';
    return { blob: res.data, fileName: resolvedName, mimeType };
  },

  getDownloadUrl(provider: CloudProviderKey, fileId: string): string {
    const encodedId = encodeURIComponent(fileId);
    const base = import.meta.env.VITE_API_BASE_URL || '/api/v1';
    return `${base}/files/${provider}/${encodedId}/download?path=${encodedId}`;
  },
};
