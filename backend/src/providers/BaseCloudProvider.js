import { ApiError } from '../utils/ApiError.js';

/**
 * Abstract base contract for all cloud storage provider adapters
 * (GoogleDriveProvider, OneDriveProvider, DropboxProvider).
 *
 * Ensures unified operations across providers while preserving explicit
 * capability differences rather than masking unsupported features.
 */
export class BaseCloudProvider {
  constructor({ providerKey, displayName, authProtocol = 'oauth2', capabilities = {} }) {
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

  getProviderInfo() {
    return {
      providerKey: this.providerKey,
      displayName: this.displayName,
      authProtocol: this.authProtocol,
      capabilities: { ...this.capabilities },
    };
  }

  assertCapability(capabilityName) {
    if (!this.capabilities[capabilityName]) {
      throw ApiError.notImplemented(
        `${this.displayName} adapter does not support '${capabilityName}'`,
        'PROVIDER_CAPABILITY_UNSUPPORTED'
      );
    }
  }

  async listFiles(_context, _options = {}) {
    throw ApiError.notImplemented(`${this.displayName}.listFiles() is not implemented`);
  }

  async uploadFile(_context, _fileInput) {
    throw ApiError.notImplemented(`${this.displayName}.uploadFile() is not implemented`);
  }

  async downloadFile(_context, _fileId) {
    throw ApiError.notImplemented(`${this.displayName}.downloadFile() is not implemented`);
  }

  async deleteFile(_context, _fileId) {
    throw ApiError.notImplemented(`${this.displayName}.deleteFile() is not implemented`);
  }

  async renameFile(_context, _fileId, _newName) {
    this.assertCapability('supportsRename');
    throw ApiError.notImplemented(`${this.displayName}.renameFile() is not implemented`);
  }

  async createFolder(_context, _folderInput) {
    this.assertCapability('supportsFolderCreation');
    throw ApiError.notImplemented(`${this.displayName}.createFolder() is not implemented`);
  }

  async getStorageQuota(_context) {
    this.assertCapability('supportsQuotaReporting');
    throw ApiError.notImplemented(`${this.displayName}.getStorageQuota() is not implemented`);
  }

  async searchFiles(_context, _queryOptions = {}) {
    this.assertCapability('supportsSearch');
    throw ApiError.notImplemented(`${this.displayName}.searchFiles() is not implemented`);
  }
}
