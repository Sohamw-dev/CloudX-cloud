import { describe, expect, it } from 'vitest';
import { parseEnv } from '../../src/config/env.js';
import { BaseCloudProvider, type ProviderContext } from '../../src/providers/BaseCloudProvider.js';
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
  const ctx: ProviderContext = {
    userId: 'u-1',
    connectionId: 'c-1',
    accessToken: 'tok-1',
  };

  it('prevents direct instantiation of BaseCloudProvider', () => {
    expect(
      () => new (BaseCloudProvider as unknown as new (arg: unknown) => BaseCloudProvider)({
        providerKey: 'google_drive',
        displayName: 'Test',
      })
    ).toThrow(TypeError);
  });

  it('enforces declared capabilities and unimplemented interface errors', async () => {
    const provider = new TestCloudProvider();

    expect(provider.getProviderInfo().capabilities.supportsQuotaReporting).toBe(true);
    await expect(provider.getStorageQuota(ctx)).rejects.toMatchObject({
      statusCode: 501,
      code: 'NOT_IMPLEMENTED',
    });

    await expect(provider.renameFile(ctx, 'file-1', 'new.txt')).rejects.toMatchObject({
      statusCode: 501,
      code: 'PROVIDER_CAPABILITY_UNSUPPORTED',
    });
  });

  it('reports honest provider env configuration status', () => {
    const registry = new ProviderRegistry();
    const partialEnv = parseEnv({
      GOOGLE_CLIENT_ID: 'gid',
      GOOGLE_CLIENT_SECRET: 'gsecret',
      GOOGLE_REDIRECT_URI: 'http://localhost:5001/api/v1/clouds/google_drive/callback',
    });

    const descriptors = registry.listDescriptors(partialEnv);
    const gdrive = descriptors.find((p) => p.providerKey === 'google_drive');
    const onedrive = descriptors.find((p) => p.providerKey === 'onedrive');

    expect(gdrive?.credentialsConfigured).toBe(true);
    expect(gdrive?.oauthImplemented).toBe(false);
    expect(gdrive?.integrationStatus).toBe('awaiting_oauth_implementation');

    expect(onedrive?.credentialsConfigured).toBe(false);
    expect(onedrive?.integrationStatus).toBe('missing_credentials');
  });

  it('registers adapters and resolves them by provider key', () => {
    const registry = new ProviderRegistry();
    const adapter = new TestCloudProvider();
    registry.register(adapter);

    expect(registry.has('google_drive')).toBe(true);
    expect(registry.get('google_drive')).toBe(adapter);
    expect(() => registry.get('dropbox')).toThrow(/not registered/);
  });
});
