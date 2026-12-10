import { BaseCloudProvider, type ProviderContext } from '../BaseCloudProvider.js';
import type { CloudFileEntry, UploadFilePayload } from '../googleDrive/GoogleDriveProvider.js';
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

  async listFiles(_context: ProviderContext): Promise<{ items: CloudFileEntry[] }> {
    throw ApiError.notImplemented(
      'Apple does not expose personal iCloud Drive files over a third-party web OAuth API. Use Authorized Destination Folder mode in CloudX or iCloud.com.',
      'ICLOUD_API_RESTRICTED'
    );
  }

  async uploadFile(_context: ProviderContext, _fileInput: UploadFilePayload): Promise<CloudFileEntry> {
    throw ApiError.notImplemented(
      'Direct remote upload to personal iCloud Drive requires Apple CloudKit app container signing; use Authorized Destination Folder mode in Files to save directly into your synced iCloud Drive folder on macOS.',
      'ICLOUD_API_RESTRICTED'
    );
  }
}
