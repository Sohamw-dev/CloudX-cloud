import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app.js';
import { parseEnv } from '../../src/config/env.js';
import { __clearCloudOAuthStoresForTest } from '../../src/services/cloudOAuth.service.js';
import { __clearFileActivityForTest } from '../../src/services/unifiedFiles.service.js';

describe('Phase 3 Unified Files, Search, Duplicate Check & Activity Integration Tests', () => {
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

  async function connectBothProviders(app: ReturnType<typeof createApp>) {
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
        if (url === 'https://api.dropboxapi.com/2/files/list_folder') {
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
              has_more: false,
            }),
            { status: 200 }
          );
        }
        if (url === 'https://api.dropboxapi.com/2/files/search_v2') {
          return new Response(
            JSON.stringify({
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

    const gAuth = await request(app).get('/api/v1/clouds/google_drive/oauth/url');
    await request(app).get(
      `/api/v1/clouds/google_drive/callback?code=c1&state=${encodeURIComponent(gAuth.body.data.state)}`
    );

    const dAuth = await request(app).get('/api/v1/clouds/dropbox/oauth/url');
    await request(app).get(
      `/api/v1/clouds/dropbox/callback?code=c2&state=${encodeURIComponent(dAuth.body.data.state)}`
    );
  }

  it('returns empty connected list cleanly when no providers are OAuth-authorized', async () => {
    const app = createApp({ config: configuredEnv });
    const res = await request(app).get('/api/v1/files');

    expect(res.status).toBe(200);
    expect(res.body.data.items).toEqual([]);
    expect(res.body.data.connectedProviders).toEqual([]);
  });

  it('aggregates, filters by type/search, sorts by size, and paginates across Google Drive and Dropbox', async () => {
    const app = createApp({ config: configuredEnv });
    await connectBothProviders(app);

    const sortedPage1 = await request(app).get(
      '/api/v1/files?provider=all&sortBy=size&sortOrder=asc&page=1&pageSize=2'
    );
    expect(sortedPage1.status).toBe(200);
    expect(sortedPage1.body.data.totalItems).toBe(3);
    expect(sortedPage1.body.data.totalPages).toBe(2);
    expect(sortedPage1.body.data.items.map((i: { name: string }) => i.name)).toEqual([
      'budget.xlsx',
      'mockup.png',
    ]);

    const sortedPage2 = await request(app).get(
      '/api/v1/files?provider=all&sortBy=size&sortOrder=asc&page=2&pageSize=2'
    );
    expect(sortedPage2.body.data.items[0].name).toBe('architecture.pdf');

    const imgFilter = await request(app).get('/api/v1/files?type=images');
    expect(imgFilter.body.data.items).toHaveLength(1);
    expect(imgFilter.body.data.items[0].providerKey).toBe('google_drive');

    const crossSearch = await request(app).get('/api/v1/files?q=budget');
    expect(crossSearch.body.data.items).toHaveLength(1);
    expect(crossSearch.body.data.items[0].providerKey).toBe('dropbox');
  });

  it('detects filename duplicates via /files/check-duplicate and logs failed/successful activity', async () => {
    const app = createApp({ config: configuredEnv });
    await connectBothProviders(app);

    const dupRes = await request(app)
      .post('/api/v1/files/check-duplicate')
      .send({ provider: 'dropbox', fileName: 'budget.xlsx', size: 1500 });
    expect(dupRes.status).toBe(200);
    expect(dupRes.body.data.checked).toBe(true);
    expect(dupRes.body.data.isDuplicate).toBe(true);

    const cleanRes = await request(app)
      .post('/api/v1/files/check-duplicate')
      .send({ provider: 'dropbox', fileName: 'unique-notes.md' });
    expect(cleanRes.body.data.isDuplicate).toBe(false);

    // Failed upload to unconnected OneDrive records honest failure activity
    const failUp = await request(app)
      .post('/api/v1/files/upload')
      .set('Content-Type', 'application/octet-stream')
      .set('X-Provider', 'onedrive')
      .set('X-File-Name', 'blocked.txt')
      .send(Buffer.from('test'));
    expect(failUp.status).toBe(412);

    const actRes = await request(app).get('/api/v1/files/activity');
    expect(actRes.status).toBe(200);
    expect(actRes.body.data.items[0].action).toBe('cloud.file.upload_failed');
    expect(actRes.body.data.items[0].fileName).toBe('blocked.txt');
    expect(actRes.body.data.items[0].status).toBe('failure');
  });
});
