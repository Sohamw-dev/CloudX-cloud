import { BaseCloudProvider, type ProviderContext } from '../BaseCloudProvider.js';
import type { CloudFileEntry, UploadFilePayload } from '../googleDrive/GoogleDriveProvider.js';
import { ApiError } from '../../utils/ApiError.js';

function normalizeDropboxPath(rawPath?: string): string {
  if (!rawPath || rawPath === '/' || rawPath === 'root') return '';
  return rawPath.startsWith('/') ? rawPath.replace(/\/+$/, '') : `/${rawPath.replace(/\/+$/, '')}`;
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

  async listFiles(
    context: ProviderContext,
    options: { folderPath?: string } = {}
  ): Promise<{ items: CloudFileEntry[] }> {
    const path = normalizeDropboxPath(options.folderPath);

    const res = await fetch('https://api.dropboxapi.com/2/files/list_folder', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${context.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ path, include_deleted: false, limit: 100 }),
    });

    if (!res.ok) {
      const text = await res.text();
      throw ApiError.badRequest(
        `Dropbox listFiles failed (${res.status}): ${text.slice(0, 200)}`,
        null,
        'DROPBOX_API_ERROR'
      );
    }

    const data = (await res.json()) as {
      entries?: Array<{
        '.tag': string;
        id: string;
        name: string;
        path_display?: string;
        size?: number;
        server_modified?: string;
      }>;
    };

    return {
      items: (data.entries || []).map((entry) => ({
        id: entry.path_display || entry.id,
        name: entry.name,
        mimeType: entry['.tag'] === 'folder' ? 'application/vnd.cloudx.folder' : 'application/octet-stream',
        size: Number(entry.size || 0),
        isFolder: entry['.tag'] === 'folder',
        modifiedAt: entry.server_modified || new Date().toISOString(),
      })),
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
      const text = await res.text();
      throw ApiError.badRequest(
        `Dropbox createFolder failed (${res.status}): ${text.slice(0, 200)}`,
        null,
        'DROPBOX_API_ERROR'
      );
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
      const text = await res.text();
      throw ApiError.badRequest(
        `Dropbox upload failed (${res.status}): ${text.slice(0, 200)}`,
        null,
        'DROPBOX_UPLOAD_FAILED'
      );
    }

    const uploaded = (await res.json()) as {
      id: string;
      name: string;
      path_display?: string;
      size?: number;
      server_modified?: string;
    };

    return {
      id: uploaded.path_display || uploaded.id,
      name: uploaded.name,
      mimeType: fileInput.mimeType || 'application/octet-stream',
      size: Number(uploaded.size || fileInput.buffer.length),
      isFolder: false,
      modifiedAt: uploaded.server_modified || new Date().toISOString(),
    };
  }
}
