import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app.js';
import { parseEnv } from '../../src/config/env.js';
import { __clearCloudOAuthStoresForTest } from '../../src/services/cloudOAuth.service.js';

describe('Cloud OAuth & Upload API Integration Tests', () => {
  afterEach(() => {
    __clearCloudOAuthStoresForTest();
    vi.unstubAllGlobals();
  });

  const unconfiguredEnv = parseEnv({
    NODE_ENV: 'test',
    CORS_ORIGIN: 'http://localhost:5173',
  });

  const configuredEnv = parseEnv({
    NODE_ENV: 'test',
    CORS_ORIGIN: 'http://localhost:5173',
    TOKEN_ENCRYPTION_KEY: 'a'.repeat(64),
    GOOGLE_CLIENT_ID: 'test-google-client-id',
    GOOGLE_CLIENT_SECRET: 'test-google-secret',
    GOOGLE_REDIRECT_URI: 'http://localhost:5001/api/v1/clouds/google_drive/callback',
    DROPBOX_CLIENT_ID: 'test-dropbox-id',
    DROPBOX_CLIENT_SECRET: 'test-dropbox-secret',
    DROPBOX_REDIRECT_URI: 'http://localhost:5001/api/v1/clouds/dropbox/callback',
  });

  it('GET /api/v1/clouds/connections reports honest credential and connection states', async () => {
    const app = createApp({ config: unconfiguredEnv });
    const res = await request(app).get('/api/v1/clouds/connections');

    expect(res.status).toBe(200);
    expect(res.body.data.providers).toHaveLength(4);
    const gdrive = res.body.data.providers.find(
      (p: { providerKey: string }) => p.providerKey === 'google_drive'
    );
    expect(gdrive.credentialsConfigured).toBe(false);
    expect(gdrive.connected).toBe(false);
    expect(gdrive.missingEnvKeys).toEqual([
      'GOOGLE_CLIENT_ID',
      'GOOGLE_CLIENT_SECRET',
      'GOOGLE_REDIRECT_URI',
    ]);
  });

  it('GET /api/v1/clouds/:provider/oauth/url builds real PKCE S256 URL when configured', async () => {
    const app = createApp({ config: configuredEnv });
    const res = await request(app).get('/api/v1/clouds/google_drive/oauth/url');

    expect(res.status).toBe(200);
    expect(res.body.data.authUrl).toContain('https://accounts.google.com/o/oauth2/v2/auth');
    expect(res.body.data.authUrl).toContain('code_challenge_method=S256');
    expect(res.body.data.state).toBeTruthy();
  });

  it('completes OAuth callback, refreshes tokens, fetches independent quotas, uploads, renames, downloads, searches, and disconnects', async () => {
    const app = createApp({ config: configuredEnv });

    const fetchMock = vi.fn(async (input: string | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString();

      if (url === 'https://oauth2.googleapis.com/token') {
        const bodyStr = String(init?.body || '');
        if (bodyStr.includes('grant_type=refresh_token')) {
          return new Response(
            JSON.stringify({ access_token: 'refreshed-google-access', expires_in: 3600 }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        return new Response(
          JSON.stringify({
            access_token: 'initial-google-access',
            refresh_token: 'google-refresh-tok',
            expires_in: 3600,
            scope: 'https://www.googleapis.com/auth/drive.file',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (url.startsWith('https://www.googleapis.com/drive/v3/about')) {
        return new Response(
          JSON.stringify({
            user: { emailAddress: 'cloudx.tester@gmail.com', permissionId: 'perm-123' },
            storageQuota: { usage: '536870912', limit: '16106127360' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (url.startsWith('https://www.googleapis.com/upload/drive/v3/files')) {
        return new Response(
          JSON.stringify({
            id: 'gd-file-99',
            name: 'notes.txt',
            mimeType: 'text/plain',
            size: '11',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (url.startsWith('https://www.googleapis.com/drive/v3/files?') && init?.method !== 'POST') {
        return new Response(
          JSON.stringify({
            files: [{ id: 'gd-file-99', name: 'notes.txt', mimeType: 'text/plain', size: '11' }],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (url.includes('/files/gd-file-99?alt=media')) {
        return new Response('hello world', { status: 200 });
      }

      if (url.includes('/files/gd-file-99?fields=') && init?.method === 'PATCH') {
        return new Response(
          JSON.stringify({
            id: 'gd-file-99',
            name: 'notes-updated.txt',
            mimeType: 'text/plain',
            size: '11',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (url.includes('/files/gd-file-99?') && (!init?.method || init.method === 'GET')) {
        return new Response(
          JSON.stringify({ id: 'gd-file-99', name: 'notes.txt', mimeType: 'text/plain' }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (url.endsWith('/files/gd-file-99') && init?.method === 'DELETE') {
        return new Response(null, { status: 204 });
      }

      return new Response('Unexpected URL', { status: 500 });
    });

    vi.stubGlobal('fetch', fetchMock);

    // 1. Start OAuth flow
    const authRes = await request(app).get('/api/v1/clouds/google_drive/oauth/url');
    expect(authRes.status).toBe(200);
    const { state } = authRes.body.data;

    // 2. Callback exchange
    const cbRes = await request(app).get(
      `/api/v1/clouds/google_drive/callback?code=sample-code&state=${encodeURIComponent(state)}`
    );
    expect(cbRes.status).toBe(302);
    expect(cbRes.headers.location).toContain('/files?provider=google_drive&connected=1');

    // 3. Connections list reflects connected state without exposing secrets
    const connRes = await request(app).get('/api/v1/clouds/connections');
    const gdrive = connRes.body.data.providers.find(
      (p: { providerKey: string }) => p.providerKey === 'google_drive'
    );
    expect(gdrive.connected).toBe(true);
    expect(gdrive.accountEmail).toBe('cloudx.tester@gmail.com');
    expect(gdrive.hasRefreshToken).toBe(true);
    expect(JSON.stringify(gdrive)).not.toContain('initial-google-access');

    // 4. Token refresh endpoint works
    const refreshRes = await request(app).post('/api/v1/clouds/google_drive/refresh');
    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.data.connected).toBe(true);

    // 5. Per-provider quotas endpoint (never pooled)
    const quotasRes = await request(app).get('/api/v1/clouds/quotas');
    expect(quotasRes.status).toBe(200);
    expect(quotasRes.body.data.pooled).toBe(false);
    const gQuota = quotasRes.body.data.quotas.find(
      (q: { providerKey: string }) => q.providerKey === 'google_drive'
    );
    expect(gQuota.usedBytes).toBe(536870912);
    expect(gQuota.totalBytes).toBe(16106127360);

    // 6. Upload, search, rename, download, delete
    const upRes = await request(app)
      .post('/api/v1/files/upload')
      .set('Content-Type', 'application/octet-stream')
      .set('X-Provider', 'google_drive')
      .set('X-File-Name', 'notes.txt')
      .send(Buffer.from('hello world'));
    expect(upRes.status).toBe(201);
    expect(upRes.body.data.id).toBe('gd-file-99');

    const searchRes = await request(app).get('/api/v1/clouds/google_drive/search?q=notes');
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data.items).toHaveLength(1);

    const renameRes = await request(app)
      .patch('/api/v1/files/google_drive/gd-file-99/rename')
      .send({ name: 'notes-updated.txt' });
    expect(renameRes.status).toBe(200);
    expect(renameRes.body.data.name).toBe('notes-updated.txt');

    const dlRes = await request(app).get('/api/v1/files/google_drive/gd-file-99/download');
    expect(dlRes.status).toBe(200);
    expect(dlRes.text).toBe('hello world');

    const delRes = await request(app).delete('/api/v1/files/google_drive/gd-file-99');
    expect(delRes.status).toBe(200);
    expect(delRes.body.data.deleted).toBe(true);

    // 7. Disconnect clears session
    const discRes = await request(app).delete('/api/v1/clouds/google_drive/connection');
    expect(discRes.status).toBe(200);
    expect(discRes.body.data.connected).toBe(false);
  });

  it('GET /api/v1/clouds/icloud/oauth/url honestly explains iCloud CloudKit restriction', async () => {
    const app = createApp({ config: configuredEnv });
    const res = await request(app).get('/api/v1/clouds/icloud/oauth/url');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('ICLOUD_OAUTH_UNSUPPORTED');
  });

  it('POST /api/v1/files/upload refuses upload when provider is not OAuth-connected', async () => {
    const app = createApp({ config: unconfiguredEnv });
    const res = await request(app)
      .post('/api/v1/files/upload')
      .set('Content-Type', 'application/octet-stream')
      .set('X-Provider', 'google_drive')
      .set('X-File-Name', 'notes.txt')
      .send(Buffer.from('hello world'));

    expect(res.status).toBe(412);
    expect(res.body.error.code).toBe('PROVIDER_CREDENTIALS_MISSING');
  });

  it('POST /api/v1/files/upload rejects empty payload with 400 EMPTY_FILE_PAYLOAD', async () => {
    const app = createApp({ config: unconfiguredEnv });
    const res = await request(app)
      .post('/api/v1/files/upload')
      .set('Content-Type', 'application/octet-stream')
      .set('X-Provider', 'dropbox')
      .set('X-File-Name', 'empty.txt')
      .send(Buffer.alloc(0));

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('EMPTY_FILE_PAYLOAD');
  });

  it('POST /api/v1/files/upload maps an oversized payload to 413, not 500', async () => {
    const app = createApp({ config: configuredEnv });
    const res = await request(app)
      .post('/api/v1/files/upload')
      .set('Content-Type', 'application/octet-stream')
      .set('X-Provider', 'dropbox')
      .set('X-File-Name', 'huge.bin')
      .send(Buffer.alloc(51 * 1024 * 1024));

    expect(res.status).toBe(413);
    expect(res.body.error.code).toBe('PAYLOAD_TOO_LARGE');
  });
});
