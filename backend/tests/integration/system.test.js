import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { parseEnv } from '../../src/config/env.js';

const testConfig = parseEnv({
  NODE_ENV: 'test',
  CORS_ORIGIN: 'http://localhost:5173',
});

describe('System & Security Integration Tests', () => {
  const app = createApp({
    config: testConfig,
    systemDeps: {
      getDbStatus: () => ({ configured: false, status: 'not_configured', readyState: 0 }),
      getCacheStatus: () => ({ configured: false, status: 'not_configured' }),
    },
  });

  it('GET /api/v1/health returns liveness metadata and security headers', async () => {
    const res = await request(app)
      .get('/api/v1/health')
      .set('X-Request-Id', 'test-req-001');

    expect(res.status).toBe(200);
    expect(res.headers['x-request-id']).toBe('test-req-001');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
    expect(res.body.data.service).toBe('CloudFusion AI (CloudX)');
  });

  it('GET /api/v1/health/ready returns ready_standalone when DB/Redis are unconfigured', async () => {
    const res = await request(app).get('/api/v1/health/ready');

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('ready_standalone');
    expect(res.body.data.dependencies.mongodb.status).toBe('not_configured');
    expect(res.body.data.dependencies.redis.status).toBe('not_configured');
  });

  it('GET /api/v1/health/ready returns 503 when a configured dependency is down', async () => {
    const degradedApp = createApp({
      config: testConfig,
      systemDeps: {
        getDbStatus: () => ({ configured: true, status: 'disconnected', readyState: 0 }),
        getCacheStatus: () => ({ configured: true, status: 'connected' }),
      },
    });

    const res = await request(degradedApp).get('/api/v1/health/ready');

    expect(res.status).toBe(503);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('SERVICE_UNAVAILABLE');
    expect(res.body.error.details.dependencies.mongodb.status).toBe('disconnected');
  });

  it('GET /api/v1/system/info returns platform metadata and planned provider descriptors', async () => {
    const res = await request(app).get('/api/v1/system/info');

    expect(res.status).toBe(200);
    expect(res.body.data.assistantName).toBe('CloudFusion Intelligence');
    expect(res.body.data.currentPhase.number).toBe(1);
    expect(res.body.data.providers.map((p) => p.providerKey)).toEqual([
      'google_drive',
      'onedrive',
      'dropbox',
    ]);
  });

  it('GET /api/docs.json exposes valid OpenAPI 3.0 specification', async () => {
    const res = await request(app).get('/api/docs.json');

    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe('3.0.3');
    expect(res.body.paths['/health']).toBeDefined();
    expect(res.body.paths['/health/ready']).toBeDefined();
    expect(res.body.paths['/system/info']).toBeDefined();
  });

  it('returns 404 JSON envelope for unknown routes', async () => {
    const res = await request(app).get('/api/v1/nonexistent');

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('ROUTE_NOT_FOUND');
  });

  it('returns 400 INVALID_JSON when request body contains malformed JSON', async () => {
    const appWithEcho = express();
    appWithEcho.use(app);

    const res = await request(app)
      .post('/api/v1/health')
      .set('Content-Type', 'application/json')
      .send('{"broken":');

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });

  it('blocks disallowed CORS origins with 403', async () => {
    const res = await request(app)
      .get('/api/v1/health')
      .set('Origin', 'https://evil.example.com');

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });
});
