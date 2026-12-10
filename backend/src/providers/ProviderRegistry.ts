import { env, type AppEnv } from '../config/env.js';
import type { CloudProviderKey } from '../models/ConnectedCloudAccount.model.js';
import { ApiError } from '../utils/ApiError.js';
import { BaseCloudProvider, type ProviderCapabilities } from './BaseCloudProvider.js';
import { DropboxProvider } from './dropbox/DropboxProvider.js';
import { getDropboxConfigStatus } from './dropbox/index.js';
import { GoogleDriveProvider } from './googleDrive/GoogleDriveProvider.js';
import { getGoogleDriveConfigStatus } from './googleDrive/index.js';
import { ICloudProvider } from './icloud/ICloudProvider.js';
import { getICloudConfigStatus } from './icloud/index.js';
import { OneDriveProvider } from './oneDrive/OneDriveProvider.js';
import { getOneDriveConfigStatus } from './oneDrive/index.js';

export interface ProviderConfigDescriptor {
  providerKey: CloudProviderKey;
  displayName: string;
  authProtocol: 'oauth2' | 'cloudkit';
  plannedPhase: number;
  credentialsConfigured: boolean;
  oauthImplemented: boolean;
  limitationsNote?: string;
  integrationStatus:
    | 'connected_ready'
    | 'ready_to_connect'
    | 'awaiting_oauth_implementation'
    | 'missing_credentials';
  status: 'registered' | 'planned';
  capabilities?: ProviderCapabilities;
}

export class ProviderRegistry {
  private readonly adapters = new Map<CloudProviderKey, BaseCloudProvider>();

  register(adapter: BaseCloudProvider): void {
    if (!(adapter instanceof BaseCloudProvider)) {
      throw new TypeError('Registered adapter must extend BaseCloudProvider');
    }
    this.adapters.set(adapter.providerKey, adapter);
  }

  get(providerKey: CloudProviderKey): BaseCloudProvider {
    const adapter = this.adapters.get(providerKey);
    if (!adapter) {
      throw ApiError.notImplemented(
        `Provider adapter '${providerKey}' is not registered in the current phase`,
        'PROVIDER_NOT_REGISTERED'
      );
    }
    return adapter;
  }

  has(providerKey: CloudProviderKey): boolean {
    return this.adapters.has(providerKey);
  }

  listDescriptors(config: AppEnv = env): ProviderConfigDescriptor[] {
    const configs = [
      getGoogleDriveConfigStatus(config),
      getOneDriveConfigStatus(config),
      getDropboxConfigStatus(config),
      getICloudConfigStatus(config),
    ];

    return configs.map((item) => {
      const adapter = this.adapters.get(item.providerKey);
      if (adapter) {
        return {
          ...item,
          ...adapter.getProviderInfo(),
          status: 'registered',
          integrationStatus: item.credentialsConfigured
            ? item.oauthImplemented
              ? 'ready_to_connect'
              : 'connected_ready'
            : 'missing_credentials',
        };
      }
      return {
        ...item,
        status: 'planned',
      };
    });
  }

  clear(): void {
    this.adapters.clear();
  }
}

export const providerRegistry = new ProviderRegistry();
providerRegistry.register(new GoogleDriveProvider());
providerRegistry.register(new OneDriveProvider());
providerRegistry.register(new DropboxProvider());
providerRegistry.register(new ICloudProvider());
