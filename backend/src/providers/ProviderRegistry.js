import { ApiError } from '../utils/ApiError.js';
import { BaseCloudProvider } from './BaseCloudProvider.js';

export const PLANNED_CLOUD_PROVIDERS = Object.freeze([
  {
    providerKey: 'google_drive',
    displayName: 'Google Drive',
    authProtocol: 'oauth2',
    plannedPhase: 3,
  },
  {
    providerKey: 'onedrive',
    displayName: 'Microsoft OneDrive',
    authProtocol: 'oauth2',
    plannedPhase: 5,
  },
  {
    providerKey: 'dropbox',
    displayName: 'Dropbox',
    authProtocol: 'oauth2',
    plannedPhase: 6,
  },
]);

/**
 * Central registry for active cloud storage provider adapters.
 */
export class ProviderRegistry {
  #adapters = new Map();

  register(adapter) {
    if (!(adapter instanceof BaseCloudProvider)) {
      throw new TypeError('Registered adapter must extend BaseCloudProvider');
    }
    this.#adapters.set(adapter.providerKey, adapter);
  }

  get(providerKey) {
    const adapter = this.#adapters.get(providerKey);
    if (!adapter) {
      throw ApiError.notImplemented(
        `Provider adapter '${providerKey}' is not registered in the current phase`,
        'PROVIDER_NOT_REGISTERED'
      );
    }
    return adapter;
  }

  has(providerKey) {
    return this.#adapters.has(providerKey);
  }

  listDescriptors() {
    return PLANNED_CLOUD_PROVIDERS.map((planned) => {
      const adapter = this.#adapters.get(planned.providerKey);
      if (adapter) {
        return {
          ...adapter.getProviderInfo(),
          plannedPhase: planned.plannedPhase,
          status: 'registered',
        };
      }
      return {
        ...planned,
        status: 'planned',
      };
    });
  }

  clear() {
    this.#adapters.clear();
  }
}

export const providerRegistry = new ProviderRegistry();
