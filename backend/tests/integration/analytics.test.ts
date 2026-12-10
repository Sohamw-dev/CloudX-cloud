import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app.js';
import { parseEnv } from '../../src/config/env.js';
import { __clearCloudOAuthStoresForTest } from '../../src/services/cloudOAuth.service.js';
import { __clearFileActivityForTest } from '../../src/services/unifiedFiles.service.js';

describe('Phase 4 Storage Analytics & Cross-Provider Duplicate Audit Tests', () => {
  afterEach(() => {
    __clearCloudOAuthStoresForTest();
    __clearFileActivityForTest();
    vi.unstubAllGlobals();
  });

  const configuredEnv = parseEnv({
    NODE_ENV: 'test',
    CORS_ORIGIN: 'http://localhost:5173',
    TOKEN_ENCRYPTION_KEY: 'c'.repeat(64),
    GOOGLE_CLIENT_ID: 'gid',
    GOOGLE_CLIENT_SECRET: 'gsec',
    GOOGLE_REDIRECT_URI: 'http://localhost:5001/api/v1/clouds/google_drive/callback',
    DROPBOX_CLIENT_ID: 'did',
    DROPBOX_CLIENT_SECRET: 'dsec',
    DROPBOX_REDIRECT_URI: 'http://localhost:5001/api/v1/clouds/dropbox/callback',
  });

  it('reports honest unavailable quotas when no accounts are connected', async () => {
    const app = createApp({ config: configuredEnv });
    const res = await request(app).get('/api/v1/analytics/summary');

    expect(res.status).toBe(200);
    expect(res.body.data.pooled).toBe(false);
    expect(res.body.data.totals.connectedCount).toBe(0);
    expect(res.body.data.totals.unavailableQuotaCount).toBe(4);
    expect(res.body.data.duplicateGroups).toEqual([]);
  });

  it('aggregates live quotas, type distribution, largest files, and cross-provider duplicate groups without pooling', async () => {
    const app = createApp({ config: configuredEnv });

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL) => {
        const url = typeof input === 'string' ? input : input.toString();

        if (url === 'https://oauth2.googleapis.com/token') {
          return new Response(JSON.stringify({ access_token: 'gt', expires_in: 3600 }), { status: 200 });
        }
        if (url === 'https://api.dropboxapi.com/oauth2/token') {
          return new Response(JSON.stringify({ access_token: 'dt', expires_in: 3600 }), { status: 200 });
        }
        if (url.startsWith('https://www.googleapis.com/drive/v3/about')) {
          return new Response(
            JSON.stringify({
              user: { emailAddress: 'a@gmail.com', permissionId: 'p1' },
              storageQuota: { usage: '1000', limit: '15000' },
            }),
            { status: 200 }
          );
        }
        if (url === 'https://api.dropboxapi.com/2/users/get_current_account') {
          return new Response(JSON.stringify({ account_id: 'd1', email: 'a@dropbox.com' }), { status: 200 });
        }
        if (url === 'https://api.dropboxapi.com/2/users/get_space_usage') {
          return new Response(
            JSON.stringify({ used: 2000, allocation: { allocated: 5000 } }),
            { status: 200 }
          );
        }
        if (url.startsWith('https://www.googleapis.com/drive/v3/files')) {
          return new Response(
            JSON.stringify({
              files: [
                {
                  id: 'gf-dup',
                  name: 'contract.pdf',
                  mimeType: 'application/pdf',
                  size: '50000',
                  modifiedTime: '2026-12-10T10:00:00.000Z',
                },
                {
                  id: 'gf-img',
                  name: 'banner.png',
                  mimeType: 'image/png',
                  size: '80000',
                  modifiedTime: '2026-12-10T09:00:00.000Z',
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
                  id: 'df-dup',
                  name: 'contract.pdf',
                  path_display: '/contract.pdf',
                  size: 50000,
                  server_modified: '2026-12-09T10:00:00.000Z',
                },
              ],
              has_more: false,
            }),
            { status: 200 }
          );
        }
        return new Response('Not mocked', { status: 404 });
      })
    );

    const gUrl = await request(app).get('/api/v1/clouds/google_drive/oauth/url');
    await request(app).get(
      `/api/v1/clouds/google_drive/callback?code=c1&state=${encodeURIComponent(gUrl.body.data.state)}`
    );

    const dUrl = await request(app).get('/api/v1/clouds/dropbox/oauth/url');
    await request(app).get(
      `/api/v1/clouds/dropbox/callback?code=c2&state=${encodeURIComponent(dUrl.body.data.state)}`
    );

    const res = await request(app).get('/api/v1/analytics/summary');
    expect(res.status).toBe(200);
    expect(res.body.data.pooled).toBe(false);
    expect(res.body.data.totals.connectedCount).toBe(2);
    expect(res.body.data.totals.reportedQuotaCount).toBe(2);
    expect(res.body.data.totals.reportedUsedBytes).toBe(3000);
    expect(res.body.data.totals.totalFilesScanned).toBe(3);

    expect(res.body.data.largestFiles[0].name).toBe('banner.png');
    expect(res.body.data.duplicateGroups).toHaveLength(1);
    expect(res.body.data.duplicateGroups[0].files.map((f: { providerKey: string }) => f.providerKey).sort()).toEqual([
      'dropbox',
      'google_drive',
    ]);
  });
});
