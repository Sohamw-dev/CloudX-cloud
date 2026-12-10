import { BaseCloudProvider, type ProviderContext } from '../BaseCloudProvider.js';
import { ApiError } from '../../utils/ApiError.js';

export interface CloudFileEntry {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  isFolder: boolean;
  modifiedAt: string;
  webViewUrl?: string;
}

export interface UploadFilePayload {
  name: string;
  mimeType: string;
  buffer: Buffer;
  parentId?: string;
  parentPath?: string;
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

  async listFiles(
    context: ProviderContext,
    options: { folderId?: string; pageSize?: number; q?: string } = {}
  ): Promise<{ items: CloudFileEntry[] }> {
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
    url.searchParams.set('orderBy', 'folder,modifiedTime desc');
    url.searchParams.set('fields', 'files(id,name,mimeType,size,modifiedTime,webViewLink)');

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${context.accessToken}` },
    });

    if (!res.ok) {
      const text = await res.text();
      throw ApiError.badRequest(
        `Google Drive listFiles failed (${res.status}): ${text.slice(0, 200)}`,
        null,
        'GOOGLE_DRIVE_API_ERROR'
      );
    }

    const data = (await res.json()) as {
      files?: Array<{
        id: string;
        name: string;
        mimeType: string;
        size?: string;
        modifiedTime?: string;
        webViewLink?: string;
      }>;
    };

    return {
      items: (data.files || []).map((file) => ({
        id: file.id,
        name: file.name,
        mimeType: file.mimeType,
        size: Number(file.size || 0),
        isFolder: file.mimeType === 'application/vnd.google-apps.folder',
        modifiedAt: file.modifiedTime || new Date().toISOString(),
        webViewUrl: file.webViewLink,
      })),
    };
  }

  async createFolder(
    context: ProviderContext,
    folderInput: { name: string; parentId?: string }
  ): Promise<CloudFileEntry> {
    const res = await fetch('https://www.googleapis.com/drive/v3/files?fields=id,name,mimeType,modifiedTime,webViewLink', {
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
    });

    if (!res.ok) {
      const text = await res.text();
      throw ApiError.badRequest(
        `Google Drive folder creation failed (${res.status}): ${text.slice(0, 200)}`,
        null,
        'GOOGLE_DRIVE_API_ERROR'
      );
    }

    const created = (await res.json()) as {
      id: string;
      name: string;
      mimeType: string;
      modifiedTime?: string;
      webViewLink?: string;
    };

    return {
      id: created.id,
      name: created.name,
      mimeType: created.mimeType,
      size: 0,
      isFolder: true,
      modifiedAt: created.modifiedTime || new Date().toISOString(),
      webViewUrl: created.webViewLink,
    };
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
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,size,modifiedTime,webViewLink',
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
      const text = await res.text();
      throw ApiError.badRequest(
        `Google Drive upload failed (${res.status}): ${text.slice(0, 200)}`,
        null,
        'GOOGLE_DRIVE_UPLOAD_FAILED'
      );
    }

    const uploaded = (await res.json()) as {
      id: string;
      name: string;
      mimeType: string;
      size?: string;
      modifiedTime?: string;
      webViewLink?: string;
    };

    return {
      id: uploaded.id,
      name: uploaded.name,
      mimeType: uploaded.mimeType,
      size: Number(uploaded.size || fileInput.buffer.length),
      isFolder: false,
      modifiedAt: uploaded.modifiedTime || new Date().toISOString(),
      webViewUrl: uploaded.webViewLink,
    };
  }
}
