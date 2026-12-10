import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { parseEnv } from '../../src/config/env.js';

describe('Cloud OAuth & Upload API Integration Tests', () => {
  const unconfiguredEnv = parseEnv({
    NODE_ENV: 'test',
    CORS_ORIGIN: 'http://localhost:5173',
  });

  const configuredEnv = parseEnv({
    NODE_ENV: 'test',
    CORS_ORIGIN: 'http://localhost:5173',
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
});
