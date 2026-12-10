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

/**
 * Abstract base contract for all cloud storage provider adapters
 * (GoogleDriveProvider, OneDriveProvider, DropboxProvider).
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

  async listFiles(_context: ProviderContext, _options: Record<string, unknown> = {}): Promise<unknown> {
    throw ApiError.notImplemented(`${this.displayName}.listFiles() is not implemented`);
  }

  async uploadFile(_context: ProviderContext, _fileInput: unknown): Promise<unknown> {
    throw ApiError.notImplemented(`${this.displayName}.uploadFile() is not implemented`);
  }

  async downloadFile(_context: ProviderContext, _fileId: string): Promise<unknown> {
    throw ApiError.notImplemented(`${this.displayName}.downloadFile() is not implemented`);
  }

  async deleteFile(_context: ProviderContext, _fileId: string): Promise<unknown> {
    throw ApiError.notImplemented(`${this.displayName}.deleteFile() is not implemented`);
  }

  async renameFile(_context: ProviderContext, _fileId: string, _newName: string): Promise<unknown> {
    this.assertCapability('supportsRename');
    throw ApiError.notImplemented(`${this.displayName}.renameFile() is not implemented`);
  }

  async createFolder(_context: ProviderContext, _folderInput: unknown): Promise<unknown> {
    this.assertCapability('supportsFolderCreation');
    throw ApiError.notImplemented(`${this.displayName}.createFolder() is not implemented`);
  }

  async getStorageQuota(_context: ProviderContext): Promise<unknown> {
    this.assertCapability('supportsQuotaReporting');
    throw ApiError.notImplemented(`${this.displayName}.getStorageQuota() is not implemented`);
  }

  async searchFiles(_context: ProviderContext, _queryOptions: Record<string, unknown> = {}): Promise<unknown> {
    this.assertCapability('supportsSearch');
    throw ApiError.notImplemented(`${this.displayName}.searchFiles() is not implemented`);
  }
}
