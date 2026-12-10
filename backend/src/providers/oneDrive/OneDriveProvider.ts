import { BaseCloudProvider, type ProviderContext } from '../BaseCloudProvider.js';
import type { CloudFileEntry, UploadFilePayload } from '../googleDrive/GoogleDriveProvider.js';
import { ApiError } from '../../utils/ApiError.js';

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

  async listFiles(
    context: ProviderContext,
    options: { folderId?: string } = {}
  ): Promise<{ items: CloudFileEntry[] }> {
    const endpoint =
      options.folderId && options.folderId !== 'root'
        ? `https://graph.microsoft.com/v1.0/me/drive/items/${encodeURIComponent(
            options.folderId
          )}/children`
        : 'https://graph.microsoft.com/v1.0/me/drive/root/children';

    const res = await fetch(endpoint, {
      headers: { Authorization: `Bearer ${context.accessToken}` },
    });

    if (!res.ok) {
      const text = await res.text();
      throw ApiError.badRequest(
        `OneDrive listFiles failed (${res.status}): ${text.slice(0, 200)}`,
        null,
        'ONEDRIVE_API_ERROR'
      );
    }

    const data = (await res.json()) as {
      value?: Array<{
        id: string;
        name: string;
        size?: number;
        lastModifiedDateTime?: string;
        webUrl?: string;
        folder?: Record<string, unknown>;
        file?: { mimeType?: string };
      }>;
    };

    return {
      items: (data.value || []).map((item) => ({
        id: item.id,
        name: item.name,
        mimeType: item.folder
          ? 'application/vnd.cloudx.folder'
          : item.file?.mimeType || 'application/octet-stream',
        size: Number(item.size || 0),
        isFolder: Boolean(item.folder),
        modifiedAt: item.lastModifiedDateTime || new Date().toISOString(),
        webViewUrl: item.webUrl,
      })),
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
      const text = await res.text();
      throw ApiError.badRequest(
        `OneDrive createFolder failed (${res.status}): ${text.slice(0, 200)}`,
        null,
        'ONEDRIVE_API_ERROR'
      );
    }

    const created = (await res.json()) as {
      id: string;
      name: string;
      lastModifiedDateTime?: string;
      webUrl?: string;
    };

    return {
      id: created.id,
      name: created.name,
      mimeType: 'application/vnd.cloudx.folder',
      size: 0,
      isFolder: true,
      modifiedAt: created.lastModifiedDateTime || new Date().toISOString(),
      webViewUrl: created.webUrl,
    };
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
      const text = await res.text();
      throw ApiError.badRequest(
        `OneDrive upload failed (${res.status}): ${text.slice(0, 200)}`,
        null,
        'ONEDRIVE_UPLOAD_FAILED'
      );
    }

    const uploaded = (await res.json()) as {
      id: string;
      name: string;
      size?: number;
      lastModifiedDateTime?: string;
      webUrl?: string;
    };

    return {
      id: uploaded.id,
      name: uploaded.name,
      mimeType: fileInput.mimeType || 'application/octet-stream',
      size: Number(uploaded.size || fileInput.buffer.length),
      isFolder: false,
      modifiedAt: uploaded.lastModifiedDateTime || new Date().toISOString(),
      webViewUrl: uploaded.webUrl,
    };
  }
}
