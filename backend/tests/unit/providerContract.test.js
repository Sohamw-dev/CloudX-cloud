import { describe, expect, it } from 'vitest';
import { BaseCloudProvider } from '../../src/providers/BaseCloudProvider.js';
import { ProviderRegistry } from '../../src/providers/ProviderRegistry.js';

class TestCloudProvider extends BaseCloudProvider {
  constructor() {
    super({
      providerKey: 'google_drive',
      displayName: 'Google Drive',
      capabilities: {
        supportsQuotaReporting: true,
        supportsRename: false,
      },
    });
  }
}

describe('BaseCloudProvider & ProviderRegistry', () => {
  it('prevents direct instantiation of BaseCloudProvider', () => {
    expect(
      () => new BaseCloudProvider({ providerKey: 'test', displayName: 'Test' })
    ).toThrow(TypeError);
  });

  it('enforces declared capabilities and unimplemented interface errors', async () => {
    const provider = new TestCloudProvider();

    expect(provider.getProviderInfo().capabilities.supportsQuotaReporting).toBe(true);
    await expect(provider.getStorageQuota({})).rejects.toMatchObject({
      statusCode: 501,
      code: 'NOT_IMPLEMENTED',
    });

    await expect(provider.renameFile({}, 'file-1', 'new.txt')).rejects.toMatchObject({
      statusCode: 501,
      code: 'PROVIDER_CAPABILITY_UNSUPPORTED',
    });
  });

  it('registers adapters and reports planned vs registered descriptors', () => {
    const registry = new ProviderRegistry();
    expect(registry.listDescriptors().every((p) => p.status === 'planned')).toBe(true);

    const adapter = new TestCloudProvider();
    registry.register(adapter);

    expect(registry.has('google_drive')).toBe(true);
    expect(registry.get('google_drive')).toBe(adapter);

    const descriptors = registry.listDescriptors();
    const gdrive = descriptors.find((p) => p.providerKey === 'google_drive');
    const onedrive = descriptors.find((p) => p.providerKey === 'onedrive');
    expect(gdrive.status).toBe('registered');
    expect(onedrive.status).toBe('planned');

    expect(() => registry.get('dropbox')).toThrow(/not registered/);
  });
});
