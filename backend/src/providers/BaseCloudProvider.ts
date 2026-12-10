import type { CloudProviderKey } from '../models/ConnectedCloudAccount.model.js';
import { ApiError } from '../utils/ApiError.js';

export interface ProviderCapabilities {
  supportsQuotaReporting: boolean;
  supportsResumableUpload: boolean;
  supportsChecksums: boolean;
  supportsRename: boolean;
  supportsFolderCreation: boolean;
  supportsSearch: boolean;
}

export interface ProviderDescriptor {
  providerKey: CloudProviderKey;
  displayName: string;
  authProtocol: 'oauth2' | 'cloudkit';
  capabilities: ProviderCapabilities;
}

export interface ProviderContext {
  userId: string;
  connectionId: string;
  accessToken: string;
}

export interface CloudFileEntry {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  isFolder: boolean;
  modifiedAt: string;
  webViewUrl?: string;
  checksum?: string;
}

export interface CloudListResult {
  items: CloudFileEntry[];
  nextCursor?: string | null;
}

export interface UploadFilePayload {
  name: string;
  mimeType: string;
  buffer: Buffer;
  parentId?: string;
  parentPath?: string;
}

export interface DownloadFileResult {
  fileName: string;
  mimeType: string;
  size: number;
  buffer: Buffer;
}

export interface CloudAccountProfile {
  accountId: string;
  email: string;
  displayName?: string;
}

export interface CloudQuotaReport {
  providerKey: CloudProviderKey;
  displayName: string;
  usedBytes: number | null;
  totalBytes: number | null;
  availableBytes: number | null;
  isEstimated: boolean;
  reportingStatus: 'reported' | 'estimated' | 'unavailable';
  accountEmail?: string;
  accountId?: string;
  syncedAt: string;
  note?: string;
}

/**
 * Abstract base contract for all cloud storage provider adapters
 * (GoogleDriveProvider, OneDriveProvider, DropboxProvider, ICloudProvider).
 */
export abstract class BaseCloudProvider {
  public readonly providerKey: CloudProviderKey;
  public readonly displayName: string;
  public readonly authProtocol: 'oauth2' | 'cloudkit';
  public readonly capabilities: ProviderCapabilities;

  constructor({
    providerKey,
    displayName,
    authProtocol = 'oauth2',
    capabilities = {},
  }: {
    providerKey: CloudProviderKey;
    displayName: string;
    authProtocol?: 'oauth2' | 'cloudkit';
    capabilities?: Partial<ProviderCapabilities>;
  }) {
    if (new.target === BaseCloudProvider) {
      throw new TypeError('BaseCloudProvider is abstract and cannot be instantiated directly');
    }
    if (!providerKey || !displayName) {
      throw new TypeError('providerKey and displayName are required for a provider adapter');
    }

    this.providerKey = providerKey;
    this.displayName = displayName;
    this.authProtocol = authProtocol;
    this.capabilities = {
      supportsQuotaReporting: false,
      supportsResumableUpload: false,
      supportsChecksums: false,
      supportsRename: false,
      supportsFolderCreation: false,
      supportsSearch: false,
      ...capabilities,
    };
  }

  getProviderInfo(): ProviderDescriptor {
    return {
      providerKey: this.providerKey,
      displayName: this.displayName,
      authProtocol: this.authProtocol,
      capabilities: { ...this.capabilities },
    };
  }

  assertCapability(capabilityName: keyof ProviderCapabilities): void {
    if (!this.capabilities[capabilityName]) {
      throw ApiError.notImplemented(
        `${this.displayName} adapter does not support '${capabilityName}'`,
        'PROVIDER_CAPABILITY_UNSUPPORTED'
      );
    }
  }

  async getAccountProfile(_context: ProviderContext): Promise<CloudAccountProfile> {
    throw ApiError.notImplemented(`${this.displayName}.getAccountProfile() is not implemented`);
  }

  async listFiles(
    _context: ProviderContext,
    _options: Record<string, unknown> = {}
  ): Promise<CloudListResult> {
    throw ApiError.notImplemented(`${this.displayName}.listFiles() is not implemented`);
  }

  async uploadFile(_context: ProviderContext, _fileInput: UploadFilePayload): Promise<CloudFileEntry> {
    throw ApiError.notImplemented(`${this.displayName}.uploadFile() is not implemented`);
  }

  async downloadFile(_context: ProviderContext, _fileId: string): Promise<DownloadFileResult> {
    throw ApiError.notImplemented(`${this.displayName}.downloadFile() is not implemented`);
  }

  async deleteFile(_context: ProviderContext, _fileId: string): Promise<{ deleted: boolean; id: string }> {
    throw ApiError.notImplemented(`${this.displayName}.deleteFile() is not implemented`);
  }

  async renameFile(
    _context: ProviderContext,
    _fileId: string,
    _newName: string
  ): Promise<CloudFileEntry> {
    this.assertCapability('supportsRename');
    throw ApiError.notImplemented(`${this.displayName}.renameFile() is not implemented`);
  }

  async createFolder(
    _context: ProviderContext,
    _folderInput: { name: string; parentId?: string; parentPath?: string }
  ): Promise<CloudFileEntry> {
    this.assertCapability('supportsFolderCreation');
    throw ApiError.notImplemented(`${this.displayName}.createFolder() is not implemented`);
  }

  async getStorageQuota(_context: ProviderContext): Promise<CloudQuotaReport> {
    this.assertCapability('supportsQuotaReporting');
    throw ApiError.notImplemented(`${this.displayName}.getStorageQuota() is not implemented`);
  }

  async searchFiles(
    _context: ProviderContext,
    _queryOptions: { q?: string; pageSize?: number } = {}
  ): Promise<CloudListResult> {
    this.assertCapability('supportsSearch');
    throw ApiError.notImplemented(`${this.displayName}.searchFiles() is not implemented`);
  }
}
