import {
  BaseCloudProvider,
  type CloudFileEntry,
  type CloudListResult,
  type CloudQuotaReport,
  type DownloadFileResult,
  type ProviderContext,
  type UploadFilePayload,
} from '../BaseCloudProvider.js';
import { ApiError } from '../../utils/ApiError.js';

export class ICloudProvider extends BaseCloudProvider {
  constructor() {
    super({
      providerKey: 'icloud',
      displayName: 'iCloud',
      authProtocol: 'cloudkit',
      capabilities: {
        supportsQuotaReporting: false,
        supportsResumableUpload: false,
        supportsChecksums: false,
        supportsRename: false,
        supportsFolderCreation: false,
        supportsSearch: false,
      },
    });
  }

  private restrictedError(): never {
    throw ApiError.notImplemented(
      'Apple does not expose personal iCloud Drive files over a third-party web OAuth API. Use Authorized Destination Folder mode in CloudX or iCloud.com.',
      'ICLOUD_API_RESTRICTED'
    );
  }

  async listFiles(_context: ProviderContext): Promise<CloudListResult> {
    this.restrictedError();
  }

  async uploadFile(_context: ProviderContext, _fileInput: UploadFilePayload): Promise<CloudFileEntry> {
    this.restrictedError();
  }

  async downloadFile(_context: ProviderContext, _fileId: string): Promise<DownloadFileResult> {
    this.restrictedError();
  }

  async deleteFile(_context: ProviderContext, _fileId: string): Promise<{ deleted: boolean; id: string }> {
    this.restrictedError();
  }

  async getStorageQuota(_context: ProviderContext): Promise<CloudQuotaReport> {
    return {
      providerKey: 'icloud',
      displayName: this.displayName,
      usedBytes: null,
      totalBytes: null,
      availableBytes: null,
      isEstimated: false,
      reportingStatus: 'unavailable',
      syncedAt: new Date().toISOString(),
      note: 'Apple CloudKit does not report personal iCloud Drive storage quotas via web OAuth APIs.',
    };
  }
}
