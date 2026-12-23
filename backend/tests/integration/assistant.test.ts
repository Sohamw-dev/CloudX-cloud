import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app.js';
import { parseEnv } from '../../src/config/env.js';
import { __clearCloudOAuthStoresForTest } from '../../src/services/cloudOAuth.service.js';
import { __clearFileActivityForTest } from '../../src/services/unifiedFiles.service.js';

describe('CloudX Intelligence Assistant Integration Tests', () => {
  afterEach(() => {
    __clearCloudOAuthStoresForTest();
    __clearFileActivityForTest();
    vi.unstubAllGlobals();
  });

  const configuredEnv = parseEnv({
    NODE_ENV: 'test',
    CORS_ORIGIN: 'http://localhost:5173',
    TOKEN_ENCRYPTION_KEY: 'b'.repeat(64),
    GOOGLE_CLIENT_ID: 'gid',
    GOOGLE_CLIENT_SECRET: 'gsec',
    GOOGLE_REDIRECT_URI: 'http://localhost:5001/api/v1/clouds/google_drive/callback',
    DROPBOX_CLIENT_ID: 'did',
    DROPBOX_CLIENT_SECRET: 'dsec',
    DROPBOX_REDIRECT_URI: 'http://localhost:5001/api/v1/clouds/dropbox/callback',
  });

  function stubProviderFetch() {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL) => {
        const url = typeof input === 'string' ? input : input.toString();

        if (url === 'https://oauth2.googleapis.com/token') {
          return new Response(
            JSON.stringify({ access_token: 'g-tok', refresh_token: 'g-ref', expires_in: 3600 }),
            { status: 200 }
          );
        }
        if (url === 'https://api.dropboxapi.com/oauth2/token') {
          return new Response(
            JSON.stringify({ access_token: 'd-tok', refresh_token: 'd-ref', expires_in: 3600 }),
            { status: 200 }
          );
        }
        if (url.startsWith('https://www.googleapis.com/drive/v3/about')) {
          return new Response(
            JSON.stringify({
              user: { emailAddress: 'g@example.com', permissionId: 'gp-1' },
              storageQuota: { usage: '100', limit: '15000000000' },
            }),
            { status: 200 }
          );
        }
        if (url === 'https://api.dropboxapi.com/2/users/get_current_account') {
          return new Response(
            JSON.stringify({ account_id: 'db-1', email: 'd@example.com' }),
            { status: 200 }
          );
        }
        if (url === 'https://api.dropboxapi.com/2/users/get_space_usage') {
          return new Response(
            JSON.stringify({ used: 200, allocation: { allocated: 2000000000 } }),
            { status: 200 }
          );
        }
        if (url.startsWith('https://www.googleapis.com/drive/v3/files')) {
          return new Response(
            JSON.stringify({
              files: [
                {
                  id: 'g-img-1',
                  name: 'mockup.png',
                  mimeType: 'image/png',
                  size: '5000',
                  modifiedTime: '2026-12-09T10:00:00.000Z',
                },
                {
                  id: 'g-doc-1',
                  name: 'architecture.pdf',
                  mimeType: 'application/pdf',
                  size: '12000',
                  modifiedTime: '2026-12-10T10:00:00.000Z',
                },
              ],
            }),
            { status: 200 }
          );
        }
        if (
          url === 'https://api.dropboxapi.com/2/files/list_folder' ||
          url === 'https://api.dropboxapi.com/2/files/search_v2'
        ) {
          return new Response(
            JSON.stringify({
              entries: [
                {
                  '.tag': 'file',
                  id: 'db-f1',
                  name: 'budget.xlsx',
                  path_display: '/budget.xlsx',
                  size: 1500,
                  server_modified: '2026-12-08T10:00:00.000Z',
                },
              ],
              matches: [
                {
                  metadata: {
                    metadata: {
                      '.tag': 'file',
                      id: 'db-f1',
                      name: 'budget.xlsx',
                      path_display: '/budget.xlsx',
                      size: 1500,
                      server_modified: '2026-12-08T10:00:00.000Z',
                    },
                  },
                },
              ],
              has_more: false,
            }),
            { status: 200 }
          );
        }

        return new Response('Not mocked: ' + url, { status: 404 });
      })
    );
  }

  async function connectBothProviders(app: ReturnType<typeof createApp>) {
    stubProviderFetch();

    const gAuth = await request(app).get('/api/v1/clouds/google_drive/oauth/url');
    await request(app).get(
      `/api/v1/clouds/google_drive/callback?code=c1&state=${encodeURIComponent(gAuth.body.data.state)}`
    );

    const dAuth = await request(app).get('/api/v1/clouds/dropbox/oauth/url');
    await request(app).get(
      `/api/v1/clouds/dropbox/callback?code=c2&state=${encodeURIComponent(dAuth.body.data.state)}`
    );
  }

  it('exposes engine capabilities and the no-content-read policy', async () => {
    const app = createApp({ config: configuredEnv });
    const res = await request(app).get('/api/v1/assistant/capabilities');

    expect(res.status).toBe(200);
    expect(res.body.data.engine).toBe('local-metadata');
    expect(res.body.data.readsFileContents).toBe(false);
    expect(res.body.data.supportsIntents).toContain('search');
  });

  it('answers safely before any provider is connected', async () => {
    const app = createApp({ config: configuredEnv });
    const res = await request(app)
      .post('/api/v1/assistant/query')
      .send({ query: 'budget' });

    expect(res.status).toBe(200);
    expect(res.body.data.citations).toEqual([]);
    expect(res.body.data.groundedIn).toBe('none');
    expect(res.body.data.answer).toMatch(/connect/i);
  });

  it('returns cited keyword matches across connected providers', async () => {
    const app = createApp({ config: configuredEnv });
    await connectBothProviders(app);

    const res = await request(app)
      .post('/api/v1/assistant/query')
      .send({ query: 'budget' });

    expect(res.status).toBe(200);
    const { data } = res.body;
    expect(data.intent).toBe('search');
    expect(data.groundedIn).toBe('filename_metadata');
    expect(data.matchedFileCount).toBe(1);
    expect(data.citations).toHaveLength(1);
    expect(data.citations[0].fileName).toBe('budget.xlsx');
    expect(data.citations[0].provider).toBe('dropbox');
    expect(data.citations[0].excerpt).toContain('Dropbox');
    expect(data.scannedProviders).toEqual(expect.arrayContaining(['google_drive', 'dropbox']));
  });

  it('ranks the largest file first for size questions', async () => {
    const app = createApp({ config: configuredEnv });
    await connectBothProviders(app);

    const res = await request(app)
      .post('/api/v1/assistant/query')
      .send({ query: 'show my largest files' });

    expect(res.status).toBe(200);
    expect(res.body.data.intent).toBe('largest');
    expect(res.body.data.citations[0].fileName).toBe('architecture.pdf');
    expect(res.body.data.citations[0].size).toBe(12000);
  });

  it('summarizes connection inventory without touching provider files', async () => {
    const app = createApp({ config: configuredEnv });
    await connectBothProviders(app);

    const res = await request(app)
      .post('/api/v1/assistant/query')
      .send({ query: 'which providers are connected?' });

    expect(res.status).toBe(200);
    expect(res.body.data.intent).toBe('connections');
    expect(res.body.data.groundedIn).toBe('connection_state');
    expect(res.body.data.answer).toContain('Google Drive');
    expect(res.body.data.answer).toContain('Dropbox');
    expect(res.body.data.citations).toEqual([]);
  });

  it('rejects queries shorter than two characters', async () => {
    const app = createApp({ config: configuredEnv });
    const res = await request(app).post('/api/v1/assistant/query').send({ query: 'a' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});
