import {
  BaseCloudProvider,
  type CloudAccountProfile,
  type CloudFileEntry,
  type CloudListResult,
  type CloudQuotaReport,
  type DownloadFileResult,
  type ProviderContext,
  type UploadFilePayload,
} from '../BaseCloudProvider.js';
import { ApiError } from '../../utils/ApiError.js';

interface GraphDriveItem {
  id: string;
  name: string;
  size?: number;
  lastModifiedDateTime?: string;
  webUrl?: string;
  folder?: Record<string, unknown>;
  file?: { mimeType?: string; hashes?: { quickXorHash?: string; sha256Hash?: string } };
}

function mapOneDriveItem(item: GraphDriveItem): CloudFileEntry {
  return {
    id: item.id,
    name: item.name,
    mimeType: item.folder
      ? 'application/vnd.cloudx.folder'
      : item.file?.mimeType || 'application/octet-stream',
    size: Number(item.size || 0),
    isFolder: Boolean(item.folder),
    modifiedAt: item.lastModifiedDateTime || new Date().toISOString(),
    webViewUrl: item.webUrl,
    checksum: item.file?.hashes?.sha256Hash || item.file?.hashes?.quickXorHash,
  };
}

export class OneDriveProvider extends BaseCloudProvider {
  constructor() {
    super({
      providerKey: 'onedrive',
      displayName: 'Microsoft OneDrive',
      authProtocol: 'oauth2',
      capabilities: {
        supportsQuotaReporting: true,
        supportsResumableUpload: true,
        supportsChecksums: true,
        supportsRename: true,
        supportsFolderCreation: true,
        supportsSearch: true,
      },
    });
  }

  private async throwProviderError(res: Response, operation: string, code: string): Promise<never> {
    const text = await res.text();
    if (res.status === 401) {
      throw ApiError.unauthorized(
        `OneDrive authorization expired during ${operation}. Reconnect or refresh token.`,
        'PROVIDER_TOKEN_EXPIRED'
      );
    }
    throw ApiError.badRequest(
      `OneDrive ${operation} failed (${res.status}): ${text.slice(0, 200)}`,
      null,
      code
    );
  }

  async getAccountProfile(context: ProviderContext): Promise<CloudAccountProfile> {
    const res = await fetch('https://graph.microsoft.com/v1.0/me', {
      headers: { Authorization: `Bearer ${context.accessToken}` },
    });
    if (!res.ok) {
      await this.throwProviderError(res, 'getAccountProfile', 'ONEDRIVE_API_ERROR');
    }
    const data = (await res.json()) as {
      id?: string;
      mail?: string;
      userPrincipalName?: string;
      displayName?: string;
    };
    const email = data.mail || data.userPrincipalName || 'connected@onedrive';
    return {
      accountId: data.id || email,
      email,
      displayName: data.displayName,
    };
  }

  async getStorageQuota(context: ProviderContext): Promise<CloudQuotaReport> {
    const res = await fetch(
      'https://graph.microsoft.com/v1.0/me/drive?$select=id,owner,quota',
      { headers: { Authorization: `Bearer ${context.accessToken}` } }
    );
    if (!res.ok) {
      await this.throwProviderError(res, 'getStorageQuota', 'ONEDRIVE_API_ERROR');
    }
    const data = (await res.json()) as {
      id?: string;
      owner?: { user?: { email?: string; id?: string } };
      quota?: { used?: number; total?: number; remaining?: number };
    };

    const usedBytes = typeof data.quota?.used === 'number' ? data.quota.used : null;
    const totalBytes = typeof data.quota?.total === 'number' ? data.quota.total : null;
    const availableBytes =
      typeof data.quota?.remaining === 'number'
        ? data.quota.remaining
        : usedBytes !== null && totalBytes !== null
          ? Math.max(0, totalBytes - usedBytes)
          : null;

    return {
      providerKey: 'onedrive',
      displayName: this.displayName,
      usedBytes,
      totalBytes,
      availableBytes,
      isEstimated: false,
      reportingStatus: usedBytes !== null ? 'reported' : 'unavailable',
      accountEmail: data.owner?.user?.email,
      accountId: data.owner?.user?.id || data.id,
      syncedAt: new Date().toISOString(),
    };
  }

  async listFiles(
    context: ProviderContext,
    options: { folderId?: string; pageToken?: string } = {}
  ): Promise<CloudListResult> {
    const endpoint = options.pageToken
      ? options.pageToken
      : options.folderId && options.folderId !== 'root'
        ? `https://graph.microsoft.com/v1.0/me/drive/items/${encodeURIComponent(
            options.folderId
          )}/children`
        : 'https://graph.microsoft.com/v1.0/me/drive/root/children';

    const res = await fetch(endpoint, {
      headers: { Authorization: `Bearer ${context.accessToken}` },
    });
    if (!res.ok) {
      await this.throwProviderError(res, 'listFiles', 'ONEDRIVE_API_ERROR');
    }

    const data = (await res.json()) as {
      value?: GraphDriveItem[];
      '@odata.nextLink'?: string;
    };

    return {
      items: (data.value || []).map(mapOneDriveItem),
      nextCursor: data['@odata.nextLink'] || null,
    };
  }

  async searchFiles(
    context: ProviderContext,
    queryOptions: { q?: string } = {}
  ): Promise<CloudListResult> {
    const q = queryOptions.q?.trim();
    if (!q) return this.listFiles(context);

    const safeQ = encodeURIComponent(q.replace(/'/g, "''"));
    const res = await fetch(`https://graph.microsoft.com/v1.0/me/drive/root/search(q='${safeQ}')`, {
      headers: { Authorization: `Bearer ${context.accessToken}` },
    });
    if (!res.ok) {
      await this.throwProviderError(res, 'searchFiles', 'ONEDRIVE_API_ERROR');
    }
    const data = (await res.json()) as {
      value?: GraphDriveItem[];
      '@odata.nextLink'?: string;
    };

    return {
      items: (data.value || []).map(mapOneDriveItem),
      nextCursor: data['@odata.nextLink'] || null,
    };
  }

  async createFolder(
    context: ProviderContext,
    folderInput: { name: string; parentId?: string }
  ): Promise<CloudFileEntry> {
    const endpoint =
      folderInput.parentId && folderInput.parentId !== 'root'
        ? `https://graph.microsoft.com/v1.0/me/drive/items/${encodeURIComponent(
            folderInput.parentId
          )}/children`
        : 'https://graph.microsoft.com/v1.0/me/drive/root/children';

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${context.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: folderInput.name,
        folder: {},
        '@microsoft.graph.conflictBehavior': 'rename',
      }),
    });
    if (!res.ok) {
      await this.throwProviderError(res, 'createFolder', 'ONEDRIVE_API_ERROR');
    }
    const created = (await res.json()) as GraphDriveItem;
    return mapOneDriveItem({ ...created, folder: {} });
  }

  async uploadFile(context: ProviderContext, fileInput: UploadFilePayload): Promise<CloudFileEntry> {
    const safeName = encodeURIComponent(fileInput.name);
    const endpoint =
      fileInput.parentId && fileInput.parentId !== 'root'
        ? `https://graph.microsoft.com/v1.0/me/drive/items/${encodeURIComponent(
            fileInput.parentId
          )}:/${safeName}:/content`
        : `https://graph.microsoft.com/v1.0/me/drive/root:/${safeName}:/content`;

    const res = await fetch(endpoint, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${context.accessToken}`,
        'Content-Type': fileInput.mimeType || 'application/octet-stream',
      },
      body: new Uint8Array(fileInput.buffer),
    });
    if (!res.ok) {
      await this.throwProviderError(res, 'uploadFile', 'ONEDRIVE_UPLOAD_FAILED');
    }
    const uploaded = (await res.json()) as GraphDriveItem;
    return {
      ...mapOneDriveItem(uploaded),
      mimeType: fileInput.mimeType || 'application/octet-stream',
      size: Number(uploaded.size || fileInput.buffer.length),
    };
  }

  async downloadFile(context: ProviderContext, fileId: string): Promise<DownloadFileResult> {
    const metaRes = await fetch(
      `https://graph.microsoft.com/v1.0/me/drive/items/${encodeURIComponent(fileId)}`,
      { headers: { Authorization: `Bearer ${context.accessToken}` } }
    );
    if (!metaRes.ok) {
      await this.throwProviderError(metaRes, 'downloadFile metadata', 'ONEDRIVE_API_ERROR');
    }
    const meta = (await metaRes.json()) as GraphDriveItem;

    const mediaRes = await fetch(
      `https://graph.microsoft.com/v1.0/me/drive/items/${encodeURIComponent(fileId)}/content`,
      { headers: { Authorization: `Bearer ${context.accessToken}` } }
    );
    if (!mediaRes.ok) {
      await this.throwProviderError(mediaRes, 'downloadFile content', 'ONEDRIVE_DOWNLOAD_FAILED');
    }
    const buffer = Buffer.from(await mediaRes.arrayBuffer());
    return {
      fileName: meta.name,
      mimeType: meta.file?.mimeType || 'application/octet-stream',
      size: buffer.length,
      buffer,
    };
  }

  async renameFile(
    context: ProviderContext,
    fileId: string,
    newName: string
  ): Promise<CloudFileEntry> {
    const res = await fetch(
      `https://graph.microsoft.com/v1.0/me/drive/items/${encodeURIComponent(fileId)}`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${context.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name: newName }),
      }
    );
    if (!res.ok) {
      await this.throwProviderError(res, 'renameFile', 'ONEDRIVE_API_ERROR');
    }
    const updated = (await res.json()) as GraphDriveItem;
    return mapOneDriveItem(updated);
  }

  async deleteFile(
    context: ProviderContext,
    fileId: string
  ): Promise<{ deleted: boolean; id: string }> {
    const res = await fetch(
      `https://graph.microsoft.com/v1.0/me/drive/items/${encodeURIComponent(fileId)}`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${context.accessToken}` },
      }
    );
    if (!res.ok) {
      await this.throwProviderError(res, 'deleteFile', 'ONEDRIVE_API_ERROR');
    }
    return { deleted: true, id: fileId };
  }
}
