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

function normalizeDropboxPath(rawPath?: string): string {
  if (!rawPath || rawPath === '/' || rawPath === 'root') return '';
  return rawPath.startsWith('/') ? rawPath.replace(/\/+$/, '') : `/${rawPath.replace(/\/+$/, '')}`;
}

interface DropboxEntryRaw {
  '.tag': string;
  id: string;
  name: string;
  path_display?: string;
  size?: number;
  server_modified?: string;
  content_hash?: string;
}

function mapDropboxEntry(entry: DropboxEntryRaw): CloudFileEntry {
  const isFolder = entry['.tag'] === 'folder';
  return {
    id: entry.path_display || entry.id,
    name: entry.name,
    mimeType: isFolder ? 'application/vnd.cloudx.folder' : 'application/octet-stream',
    size: Number(entry.size || 0),
    isFolder,
    modifiedAt: entry.server_modified || new Date().toISOString(),
    checksum: entry.content_hash,
  };
}

export class DropboxProvider extends BaseCloudProvider {
  constructor() {
    super({
      providerKey: 'dropbox',
      displayName: 'Dropbox',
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
        `Dropbox authorization expired during ${operation}. Reconnect or refresh token.`,
        'PROVIDER_TOKEN_EXPIRED'
      );
    }
    throw ApiError.badRequest(
      `Dropbox ${operation} failed (${res.status}): ${text.slice(0, 200)}`,
      null,
      code
    );
  }

  async getAccountProfile(context: ProviderContext): Promise<CloudAccountProfile> {
    const res = await fetch('https://api.dropboxapi.com/2/users/get_current_account', {
      method: 'POST',
      headers: { Authorization: `Bearer ${context.accessToken}` },
    });
    if (!res.ok) {
      await this.throwProviderError(res, 'getAccountProfile', 'DROPBOX_API_ERROR');
    }
    const data = (await res.json()) as {
      account_id?: string;
      email?: string;
      name?: { display_name?: string };
    };
    return {
      accountId: data.account_id || data.email || 'dropbox-user',
      email: data.email || 'connected@dropbox',
      displayName: data.name?.display_name,
    };
  }

  async getStorageQuota(context: ProviderContext): Promise<CloudQuotaReport> {
    const res = await fetch('https://api.dropboxapi.com/2/users/get_space_usage', {
      method: 'POST',
      headers: { Authorization: `Bearer ${context.accessToken}` },
    });
    if (!res.ok) {
      await this.throwProviderError(res, 'getStorageQuota', 'DROPBOX_API_ERROR');
    }
    const data = (await res.json()) as {
      used?: number;
      allocation?: { '.tag'?: string; allocated?: number };
    };

    const usedBytes = typeof data.used === 'number' ? data.used : null;
    const totalBytes =
      typeof data.allocation?.allocated === 'number' ? data.allocation.allocated : null;
    const availableBytes =
      usedBytes !== null && totalBytes !== null ? Math.max(0, totalBytes - usedBytes) : null;

    return {
      providerKey: 'dropbox',
      displayName: this.displayName,
      usedBytes,
      totalBytes,
      availableBytes,
      isEstimated: false,
      reportingStatus: usedBytes !== null ? 'reported' : 'unavailable',
      syncedAt: new Date().toISOString(),
    };
  }

  async listFiles(
    context: ProviderContext,
    options: { folderPath?: string; pageToken?: string } = {}
  ): Promise<CloudListResult> {
    const isContinue = Boolean(options.pageToken);
    const url = isContinue
      ? 'https://api.dropboxapi.com/2/files/list_folder/continue'
      : 'https://api.dropboxapi.com/2/files/list_folder';

    const payload = isContinue
      ? { cursor: options.pageToken }
      : { path: normalizeDropboxPath(options.folderPath), include_deleted: false, limit: 100 };

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${context.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      await this.throwProviderError(res, 'listFiles', 'DROPBOX_API_ERROR');
    }

    const data = (await res.json()) as {
      entries?: DropboxEntryRaw[];
      cursor?: string;
      has_more?: boolean;
    };

    return {
      items: (data.entries || []).map(mapDropboxEntry),
      nextCursor: data.has_more ? data.cursor || null : null,
    };
  }

  async searchFiles(
    context: ProviderContext,
    queryOptions: { q?: string; pageSize?: number } = {}
  ): Promise<CloudListResult> {
    const q = queryOptions.q?.trim();
    if (!q) return this.listFiles(context);

    const res = await fetch('https://api.dropboxapi.com/2/files/search_v2', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${context.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query: q,
        options: { max_results: Math.min(100, queryOptions.pageSize || 50) },
      }),
    });
    if (!res.ok) {
      await this.throwProviderError(res, 'searchFiles', 'DROPBOX_API_ERROR');
    }

    const data = (await res.json()) as {
      matches?: Array<{ metadata?: { metadata?: DropboxEntryRaw } }>;
      cursor?: string;
      has_more?: boolean;
    };

    const items = (data.matches || [])
      .map((m) => m.metadata?.metadata)
      .filter((entry): entry is DropboxEntryRaw => Boolean(entry))
      .map(mapDropboxEntry);

    return {
      items,
      nextCursor: data.has_more ? data.cursor || null : null,
    };
  }

  async createFolder(
    context: ProviderContext,
    folderInput: { name: string; parentPath?: string }
  ): Promise<CloudFileEntry> {
    const parent = normalizeDropboxPath(folderInput.parentPath);
    const fullPath = `${parent}/${folderInput.name.replace(/^\/+/, '')}`;

    const res = await fetch('https://api.dropboxapi.com/2/files/create_folder_v2', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${context.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ path: fullPath, autorename: true }),
    });
    if (!res.ok) {
      await this.throwProviderError(res, 'createFolder', 'DROPBOX_API_ERROR');
    }

    const created = (await res.json()) as {
      metadata?: { id: string; name: string; path_display?: string };
    };

    return {
      id: created.metadata?.path_display || created.metadata?.id || fullPath,
      name: created.metadata?.name || folderInput.name,
      mimeType: 'application/vnd.cloudx.folder',
      size: 0,
      isFolder: true,
      modifiedAt: new Date().toISOString(),
    };
  }

  async uploadFile(context: ProviderContext, fileInput: UploadFilePayload): Promise<CloudFileEntry> {
    const parent = normalizeDropboxPath(fileInput.parentPath);
    const targetPath = `${parent}/${fileInput.name.replace(/^\/+/, '')}`;

    const res = await fetch('https://content.dropboxapi.com/2/files/upload', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${context.accessToken}`,
        'Content-Type': 'application/octet-stream',
        'Dropbox-API-Arg': JSON.stringify({
          path: targetPath,
          mode: 'add',
          autorename: true,
          mute: false,
        }),
      },
      body: new Uint8Array(fileInput.buffer),
    });
    if (!res.ok) {
      await this.throwProviderError(res, 'uploadFile', 'DROPBOX_UPLOAD_FAILED');
    }

    const uploaded = (await res.json()) as DropboxEntryRaw;
    return {
      ...mapDropboxEntry({ ...uploaded, '.tag': 'file' }),
      mimeType: fileInput.mimeType || 'application/octet-stream',
      size: Number(uploaded.size || fileInput.buffer.length),
    };
  }

  async downloadFile(context: ProviderContext, fileIdOrPath: string): Promise<DownloadFileResult> {
    const argPath = fileIdOrPath.startsWith('/') || fileIdOrPath.startsWith('id:')
      ? fileIdOrPath
      : `/${fileIdOrPath}`;

    const res = await fetch('https://content.dropboxapi.com/2/files/download', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${context.accessToken}`,
        'Dropbox-API-Arg': JSON.stringify({ path: argPath }),
      },
    });
    if (!res.ok) {
      await this.throwProviderError(res, 'downloadFile', 'DROPBOX_DOWNLOAD_FAILED');
    }

    const resultHeader = res.headers.get('dropbox-api-result');
    let fileName = argPath.split('/').pop() || 'download.bin';
    if (resultHeader) {
      try {
        const meta = JSON.parse(resultHeader) as { name?: string };
        if (meta.name) fileName = meta.name;
      } catch {
        // Keep parsed filename fallback
      }
    }

    const buffer = Buffer.from(await res.arrayBuffer());
    return {
      fileName,
      mimeType: res.headers.get('content-type') || 'application/octet-stream',
      size: buffer.length,
      buffer,
    };
  }

  async renameFile(
    context: ProviderContext,
    fileIdOrPath: string,
    newName: string
  ): Promise<CloudFileEntry> {
    const fromPath = fileIdOrPath.startsWith('/') ? fileIdOrPath : `/${fileIdOrPath}`;
    const lastSlash = fromPath.lastIndexOf('/');
    const parent = lastSlash > 0 ? fromPath.slice(0, lastSlash) : '';
    const toPath = `${parent}/${newName.replace(/^\/+/, '')}`;

    const res = await fetch('https://api.dropboxapi.com/2/files/move_v2', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${context.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from_path: fromPath, to_path: toPath, autorename: false }),
    });
    if (!res.ok) {
      await this.throwProviderError(res, 'renameFile', 'DROPBOX_API_ERROR');
    }

    const data = (await res.json()) as { metadata?: DropboxEntryRaw };
    return mapDropboxEntry(
      data.metadata || { '.tag': 'file', id: toPath, name: newName, path_display: toPath }
    );
  }

  async deleteFile(
    context: ProviderContext,
    fileIdOrPath: string
  ): Promise<{ deleted: boolean; id: string }> {
    const target = fileIdOrPath.startsWith('/') || fileIdOrPath.startsWith('id:')
      ? fileIdOrPath
      : `/${fileIdOrPath}`;

    const res = await fetch('https://api.dropboxapi.com/2/files/delete_v2', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${context.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ path: target }),
    });
    if (!res.ok) {
      await this.throwProviderError(res, 'deleteFile', 'DROPBOX_API_ERROR');
    }
    return { deleted: true, id: target };
  }
}
