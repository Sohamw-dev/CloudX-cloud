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

interface GoogleDriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  webViewLink?: string;
  md5Checksum?: string;
}

function mapDriveFile(file: GoogleDriveFileItem): CloudFileEntry {
  return {
    id: file.id,
    name: file.name,
    mimeType: file.mimeType,
    size: Number(file.size || 0),
    isFolder: file.mimeType === 'application/vnd.google-apps.folder',
    modifiedAt: file.modifiedTime || new Date().toISOString(),
    webViewUrl: file.webViewLink,
    checksum: file.md5Checksum,
  };
}

export class GoogleDriveProvider extends BaseCloudProvider {
  constructor() {
    super({
      providerKey: 'google_drive',
      displayName: 'Google Drive',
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
        `Google Drive authorization expired during ${operation}. Reconnect or refresh token.`,
        'PROVIDER_TOKEN_EXPIRED'
      );
    }
    throw ApiError.badRequest(
      `Google Drive ${operation} failed (${res.status}): ${text.slice(0, 200)}`,
      null,
      code
    );
  }

  async getAccountProfile(context: ProviderContext): Promise<CloudAccountProfile> {
    const res = await fetch(
      'https://www.googleapis.com/drive/v3/about?fields=user(emailAddress,displayName,permissionId)',
      { headers: { Authorization: `Bearer ${context.accessToken}` } }
    );
    if (!res.ok) {
      await this.throwProviderError(res, 'getAccountProfile', 'GOOGLE_DRIVE_API_ERROR');
    }
    const data = (await res.json()) as {
      user?: { permissionId?: string; emailAddress?: string; displayName?: string };
    };
    return {
      accountId: data.user?.permissionId || data.user?.emailAddress || 'google-user',
      email: data.user?.emailAddress || 'connected@google-drive',
      displayName: data.user?.displayName,
    };
  }

  async getStorageQuota(context: ProviderContext): Promise<CloudQuotaReport> {
    const res = await fetch(
      'https://www.googleapis.com/drive/v3/about?fields=storageQuota(limit,usage,usageInDrive),user(emailAddress,permissionId)',
      { headers: { Authorization: `Bearer ${context.accessToken}` } }
    );
    if (!res.ok) {
      await this.throwProviderError(res, 'getStorageQuota', 'GOOGLE_DRIVE_API_ERROR');
    }
    const data = (await res.json()) as {
      storageQuota?: { limit?: string; usage?: string };
      user?: { emailAddress?: string; permissionId?: string };
    };

    const used = data.storageQuota?.usage !== undefined ? Number(data.storageQuota.usage) : null;
    const total = data.storageQuota?.limit !== undefined ? Number(data.storageQuota.limit) : null;
    const available = used !== null && total !== null ? Math.max(0, total - used) : null;

    return {
      providerKey: 'google_drive',
      displayName: this.displayName,
      usedBytes: used,
      totalBytes: total,
      availableBytes: available,
      isEstimated: false,
      reportingStatus: used !== null ? 'reported' : 'unavailable',
      accountEmail: data.user?.emailAddress,
      accountId: data.user?.permissionId,
      syncedAt: new Date().toISOString(),
      note:
        total === null && used !== null
          ? 'Workspace account without a fixed total quota limit.'
          : undefined,
    };
  }

  async listFiles(
    context: ProviderContext,
    options: { folderId?: string; pageSize?: number; pageToken?: string; q?: string } = {}
  ): Promise<CloudListResult> {
    const folderId = options.folderId || 'root';
    const pageSize = Math.min(100, Math.max(1, options.pageSize || 50));
    const safeFolderId = folderId.replace(/'/g, "\\'");
    const queryParts = [`'${safeFolderId}' in parents`, 'trashed = false'];
    if (options.q?.trim()) {
      const safeQ = options.q.trim().replace(/'/g, "\\'");
      queryParts.push(`name contains '${safeQ}'`);
    }

    const url = new URL('https://www.googleapis.com/drive/v3/files');
    url.searchParams.set('q', queryParts.join(' and '));
    url.searchParams.set('pageSize', String(pageSize));
    if (options.pageToken) url.searchParams.set('pageToken', options.pageToken);
    url.searchParams.set('orderBy', 'folder,modifiedTime desc');
    url.searchParams.set(
      'fields',
      'nextPageToken,files(id,name,mimeType,size,modifiedTime,webViewLink,md5Checksum)'
    );

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${context.accessToken}` },
    });
    if (!res.ok) {
      await this.throwProviderError(res, 'listFiles', 'GOOGLE_DRIVE_API_ERROR');
    }

    const data = (await res.json()) as {
      nextPageToken?: string;
      files?: GoogleDriveFileItem[];
    };

    return {
      items: (data.files || []).map(mapDriveFile),
      nextCursor: data.nextPageToken || null,
    };
  }

  async searchFiles(
    context: ProviderContext,
    queryOptions: { q?: string; pageSize?: number } = {}
  ): Promise<CloudListResult> {
    const q = queryOptions.q?.trim();
    if (!q) {
      return this.listFiles(context, { pageSize: queryOptions.pageSize });
    }
    const safeQ = q.replace(/'/g, "\\'");
    const url = new URL('https://www.googleapis.com/drive/v3/files');
    url.searchParams.set('q', `name contains '${safeQ}' and trashed = false`);
    url.searchParams.set('pageSize', String(Math.min(100, queryOptions.pageSize || 50)));
    url.searchParams.set(
      'fields',
      'nextPageToken,files(id,name,mimeType,size,modifiedTime,webViewLink,md5Checksum)'
    );

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${context.accessToken}` },
    });
    if (!res.ok) {
      await this.throwProviderError(res, 'searchFiles', 'GOOGLE_DRIVE_API_ERROR');
    }
    const data = (await res.json()) as {
      nextPageToken?: string;
      files?: GoogleDriveFileItem[];
    };
    return {
      items: (data.files || []).map(mapDriveFile),
      nextCursor: data.nextPageToken || null,
    };
  }

  async createFolder(
    context: ProviderContext,
    folderInput: { name: string; parentId?: string }
  ): Promise<CloudFileEntry> {
    const res = await fetch(
      'https://www.googleapis.com/drive/v3/files?fields=id,name,mimeType,modifiedTime,webViewLink',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${context.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: folderInput.name,
          mimeType: 'application/vnd.google-apps.folder',
          parents: folderInput.parentId ? [folderInput.parentId] : ['root'],
        }),
      }
    );
    if (!res.ok) {
      await this.throwProviderError(res, 'createFolder', 'GOOGLE_DRIVE_API_ERROR');
    }
    const created = (await res.json()) as GoogleDriveFileItem;
    return mapDriveFile(created);
  }

  async uploadFile(context: ProviderContext, fileInput: UploadFilePayload): Promise<CloudFileEntry> {
    const boundary = `cloudx_drive_${Date.now().toString(16)}`;
    const metadata = {
      name: fileInput.name,
      parents: fileInput.parentId ? [fileInput.parentId] : ['root'],
    };

    const preamble = Buffer.from(
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(
        metadata
      )}\r\n--${boundary}\r\nContent-Type: ${
        fileInput.mimeType || 'application/octet-stream'
      }\r\n\r\n`,
      'utf8'
    );
    const epilogue = Buffer.from(`\r\n--${boundary}--\r\n`, 'utf8');
    const body = Buffer.concat([preamble, fileInput.buffer, epilogue]);

    const res = await fetch(
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,size,modifiedTime,webViewLink,md5Checksum',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${context.accessToken}`,
          'Content-Type': `multipart/related; boundary=${boundary}`,
        },
        body,
      }
    );
    if (!res.ok) {
      await this.throwProviderError(res, 'uploadFile', 'GOOGLE_DRIVE_UPLOAD_FAILED');
    }
    const uploaded = (await res.json()) as GoogleDriveFileItem;
    return {
      ...mapDriveFile(uploaded),
      size: Number(uploaded.size || fileInput.buffer.length),
    };
  }

  async downloadFile(context: ProviderContext, fileId: string): Promise<DownloadFileResult> {
    const metaRes = await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?fields=id,name,mimeType,size`,
      { headers: { Authorization: `Bearer ${context.accessToken}` } }
    );
    if (!metaRes.ok) {
      await this.throwProviderError(metaRes, 'downloadFile metadata', 'GOOGLE_DRIVE_API_ERROR');
    }
    const meta = (await metaRes.json()) as GoogleDriveFileItem;

    const mediaRes = await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
      { headers: { Authorization: `Bearer ${context.accessToken}` } }
    );
    if (!mediaRes.ok) {
      await this.throwProviderError(mediaRes, 'downloadFile media', 'GOOGLE_DRIVE_DOWNLOAD_FAILED');
    }
    const buffer = Buffer.from(await mediaRes.arrayBuffer());
    return {
      fileName: meta.name,
      mimeType: meta.mimeType || 'application/octet-stream',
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
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
        fileId
      )}?fields=id,name,mimeType,size,modifiedTime,webViewLink`,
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
      await this.throwProviderError(res, 'renameFile', 'GOOGLE_DRIVE_API_ERROR');
    }
    const updated = (await res.json()) as GoogleDriveFileItem;
    return mapDriveFile(updated);
  }

  async deleteFile(
    context: ProviderContext,
    fileId: string
  ): Promise<{ deleted: boolean; id: string }> {
    const res = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${context.accessToken}` },
    });
    if (!res.ok) {
      await this.throwProviderError(res, 'deleteFile', 'GOOGLE_DRIVE_API_ERROR');
    }
    return { deleted: true, id: fileId };
  }
}
