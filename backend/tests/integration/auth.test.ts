import mongoose from 'mongoose';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { parseEnv } from '../../src/config/env.js';

const authConfig = parseEnv({
  NODE_ENV: 'test',
  CORS_ORIGIN: 'http://localhost:5173',
  JWT_ACCESS_SECRET: 'test-access-secret-minimum-32-characters-long',
  JWT_REFRESH_SECRET: 'test-refresh-secret-minimum-32-characters-long',
});

function createInMemoryAuthModels() {
  const users: Array<Record<string, unknown>> = [];
  const preferences: Array<Record<string, unknown>> = [];
  const logs: Array<Record<string, unknown>> = [];

  const attachMethods = (doc: Record<string, unknown>) => ({
    ...doc,
    id: String(doc._id),
    save: async () => doc,
  });

  const userModel = {
    findOne: (query: { email?: string }) => {
      const found = users.find((u) => u.email === query.email);
      const result = found ? attachMethods(found) : null;
      return {
        select: async () => result,
        then: (resolve: (val: unknown) => void) => resolve(result),
      };
    },
    findById: async (id: string) => {
      const found = users.find((u) => String(u._id) === id);
      return found ? attachMethods(found) : null;
    },
    findByIdAndUpdate: async (id: string, update: { $inc?: { refreshTokenVersion?: number } }) => {
      const found = users.find((u) => String(u._id) === id);
      if (!found) return null;
      found.refreshTokenVersion =
        Number(found.refreshTokenVersion ?? 0) + (update.$inc?.refreshTokenVersion ?? 0);
      return attachMethods(found);
    },
    findOneAndUpdate: async (
      query: {
        _id?: unknown;
        refreshTokenVersion?: number;
        $or?: Array<Record<string, unknown>>;
      },
      update: { $inc?: { refreshTokenVersion?: number } }
    ) => {
      const found = users.find((u) => String(u._id) === String(query._id));
      if (!found) return null;

      const currentVersion = Number(found.refreshTokenVersion ?? 0);
      const matchesVersion = query.$or
        ? query.$or.some((clause) => {
            if ('refreshTokenVersion' in clause) {
              const expected = clause.refreshTokenVersion;
              return typeof expected === 'number' && expected === currentVersion;
            }
            return true;
          })
        : query.refreshTokenVersion === undefined ||
          query.refreshTokenVersion === currentVersion;

      if (!matchesVersion) return null;

      found.refreshTokenVersion = currentVersion + (update.$inc?.refreshTokenVersion ?? 0);
      return attachMethods(found);
    },
    create: async (payload: Record<string, unknown>) => {
      const doc = {
        _id: new mongoose.Types.ObjectId(),
        role: 'user',
        isEmailVerified: false,
        refreshTokenVersion: 0,
        createdAt: new Date(),
        ...payload,
      };
      users.push(doc);
      return attachMethods(doc);
    },
  };

  const preferenceModel = {
    create: async (payload: Record<string, unknown>) => {
      const doc = { _id: new mongoose.Types.ObjectId(), ...payload };
      preferences.push(doc);
      return doc;
    },
    findOne: async (query: { userId: unknown }) =>
      preferences.find((p) => String(p.userId) === String(query.userId)) || null,
    findOneAndUpdate: async (
      query: { userId: unknown },
      update: { $set?: Record<string, unknown> }
    ) => {
      const existing = preferences.find((p) => String(p.userId) === String(query.userId));
      if (existing) {
        Object.assign(existing, update.$set || {});
        return existing;
      }
      const doc = { _id: new mongoose.Types.ObjectId(), userId: query.userId, ...(update.$set || {}) };
      preferences.push(doc);
      return doc;
    },
  };

  const activityModel = {
    create: async (payload: Record<string, unknown>) => {
      const doc = {
        _id: new mongoose.Types.ObjectId(),
        timestamp: new Date(),
        ...payload,
      };
      logs.push(doc);
      return doc;
    },
    find: (query: { userId: unknown }) => ({
      sort: () => ({
        limit: async (max: number) =>
          logs
            .filter((item) => String(item.userId) === String(query.userId))
            .slice(-max)
            .reverse(),
      }),
    }),
  };

  return { userModel, preferenceModel, activityModel, logs };
}

describe('Authentication Foundation Integration Tests', () => {
  it('returns 503 honestly when MongoDB is disconnected', async () => {
    const app = createApp({
      config: authConfig,
      authDeps: { isDbConnected: () => false },
    });

    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Alice Dev',
      email: 'alice@cloudx.dev',
      password: 'Password123',
    });

    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('SERVICE_UNAVAILABLE');
  });

  it('registers, rejects duplicates, logs in, refreshes cookie, and serves /auth/me', async () => {
    const models = createInMemoryAuthModels();
    const app = createApp({
      config: authConfig,
      authDeps: {
        config: authConfig,
        userModel: models.userModel as never,
        preferenceModel: models.preferenceModel as never,
        activityModel: models.activityModel as never,
        isDbConnected: () => true,
      },
    });

    // Rejects weak password
    const weakRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Alice',
      email: 'alice@cloudx.dev',
      password: 'weak',
    });
    expect(weakRes.status).toBe(400);
    expect(weakRes.body.error.code).toBe('VALIDATION_ERROR');

    // Successful registration
    const regRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Alice Dev',
      email: 'alice@cloudx.dev',
      password: 'Password123',
    });
    expect(regRes.status).toBe(201);
    expect(regRes.body.data.user.email).toBe('alice@cloudx.dev');
    expect(regRes.body.data.user.passwordHash).toBeUndefined();
    expect(regRes.body.data.accessToken).toBeTruthy();
    expect(regRes.headers['set-cookie']?.[0]).toContain('HttpOnly');

    // Duplicate registration rejected with 409
    const dupRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Alice Dev',
      email: 'alice@cloudx.dev',
      password: 'Password123',
    });
    expect(dupRes.status).toBe(409);

    // Invalid password rejected with 401
    const badLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'alice@cloudx.dev',
      password: 'WrongPassword1',
    });
    expect(badLogin.status).toBe(401);

    // Valid login sets refresh cookie & returns JWT
    const agent = request.agent(app);
    const loginRes = await agent.post('/api/v1/auth/login').send({
      email: 'alice@cloudx.dev',
      password: 'Password123',
    });
    expect(loginRes.status).toBe(200);
    const accessToken = loginRes.body.data.accessToken as string;

    // Protected /auth/me fails without token and passes with Bearer JWT
    const unauthMe = await request(app).get('/api/v1/auth/me');
    expect(unauthMe.status).toBe(401);

    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe('alice@cloudx.dev');
    expect(meRes.body.data.preferences.theme).toBe('dark');

    // Update preferences and retrieve audit activity log
    const prefRes = await request(app)
      .patch('/api/v1/auth/preferences')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ aiProcessingConsent: true });
    expect(prefRes.status).toBe(200);
    expect(prefRes.body.data.preferences.aiProcessingConsent).toBe(true);

    const actRes = await request(app)
      .get('/api/v1/auth/activity')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(actRes.status).toBe(200);
    expect(actRes.body.data.activities.length).toBeGreaterThanOrEqual(2);

    // Refresh cookie endpoint rotates access token (double-submit CSRF required)
    const refreshRes = await agent
      .post('/api/v1/auth/refresh')
      .set('x-csrf-token', loginRes.body.data.csrfToken as string);
    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.data.accessToken).toBeTruthy();

    // Logout clears refresh cookie
    const logoutRes = await agent
      .post('/api/v1/auth/logout')
      .set('x-csrf-token', refreshRes.body.data.csrfToken as string);
    expect(logoutRes.status).toBe(200);
    expect(models.logs.length).toBeGreaterThanOrEqual(3);
  });

  it('blocks cookie-authenticated mutations without a matching CSRF token', async () => {
    const models = createInMemoryAuthModels();
    const app = createApp({
      config: authConfig,
      authDeps: {
        config: authConfig,
        userModel: models.userModel as never,
        preferenceModel: models.preferenceModel as never,
        activityModel: models.activityModel as never,
        isDbConnected: () => true,
      },
    });

    const agent = request.agent(app);
    const regRes = await agent.post('/api/v1/auth/register').send({
      name: 'Cara Dev',
      email: 'cara@cloudx.dev',
      password: 'Password123',
    });
    expect(regRes.status).toBe(201);
    expect(regRes.body.data.csrfToken).toBeTruthy();

    const blocked = await agent.post('/api/v1/auth/refresh');
    expect(blocked.status).toBe(403);
    expect(blocked.body.error.code).toBe('CSRF_TOKEN_INVALID');

    const wrongToken = await agent.post('/api/v1/auth/refresh').set('x-csrf-token', 'mismatched');
    expect(wrongToken.status).toBe(403);

    const freshToken = await agent.get('/api/v1/auth/csrf');
    const allowed = await agent
      .post('/api/v1/auth/refresh')
      .set('x-csrf-token', freshToken.body.data.csrfToken as string);
    expect(allowed.status).toBe(200);
  });

  it('rotates refresh tokens and blocks replay of an already-used token', async () => {
    const models = createInMemoryAuthModels();
    const app = createApp({
      config: authConfig,
      authDeps: {
        config: authConfig,
        userModel: models.userModel as never,
        preferenceModel: models.preferenceModel as never,
        activityModel: models.activityModel as never,
        isDbConnected: () => true,
      },
    });

    const agent = request.agent(app);
    const regRes = await agent.post('/api/v1/auth/register').send({
      name: 'Dana Dev',
      email: 'dana@cloudx.dev',
      password: 'Password123',
    });
    expect(regRes.status).toBe(201);

    // First refresh succeeds and rotates the generation counter.
    const first = await agent
      .post('/api/v1/auth/refresh')
      .set('x-csrf-token', regRes.body.data.csrfToken as string);
    expect(first.status).toBe(200);

    // Replaying the pre-rotation cookie must be rejected as a leak signal.
    const issuedCookies = (regRes.headers['set-cookie'] as unknown as string[]) ?? [];
    const cookiePairs = issuedCookies.map((entry) => entry.split(';')[0]);
    const staleRefresh = cookiePairs.find((entry) => entry.startsWith('cloudx_refresh_token='));
    const csrfCookie = cookiePairs.find((entry) => entry.startsWith('cloudx_csrf_token='));
    expect(staleRefresh).toBeTruthy();
    expect(csrfCookie).toBeTruthy();

    const replay = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', `${staleRefresh}; ${csrfCookie}`)
      .set('x-csrf-token', csrfCookie?.split('=')[1] as string);
    expect(replay.status).toBe(401);
    expect(replay.body.error.code).toBe('REFRESH_TOKEN_REUSED');
    expect(models.logs.some((entry) => entry.action === 'AUTH_REFRESH_REUSE_DETECTED')).toBe(true);
  });
});
