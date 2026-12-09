import { describe, expect, it } from 'vitest';
import { parseEnv } from '../../src/config/env.js';

describe('Environment Configuration Validation', () => {
  it('parses defaults and splits comma-separated CORS origins', () => {
    const parsed = parseEnv({
      NODE_ENV: 'development',
      PORT: '5050',
      CORS_ORIGIN: 'http://localhost:5173, https://app.cloudx.example',
    });

    expect(parsed.PORT).toBe(5050);
    expect(parsed.allowedOrigins).toEqual([
      'http://localhost:5173',
      'https://app.cloudx.example',
    ]);
    expect(parsed.MONGO_URI).toBe('');
    expect(parsed.REDIS_URL).toBe('');
  });

  it('rejects invalid MONGO_URI schemes', () => {
    expect(() =>
      parseEnv({
        MONGO_URI: 'postgres://localhost:5432/cloudx',
      })
    ).toThrow(/MONGO_URI/);
  });

  it('rejects invalid REDIS_URL schemes', () => {
    expect(() =>
      parseEnv({
        REDIS_URL: 'http://localhost:6379',
      })
    ).toThrow(/REDIS_URL/);
  });

  it('rejects short JWT secrets and invalid TOKEN_ENCRYPTION_KEY lengths', () => {
    expect(() => parseEnv({ JWT_ACCESS_SECRET: 'too-short' })).toThrow(/JWT_ACCESS_SECRET/);
    expect(() => parseEnv({ TOKEN_ENCRYPTION_KEY: 'abcd' })).toThrow(/TOKEN_ENCRYPTION_KEY/);
  });

  it('rejects out-of-range ports', () => {
    expect(() =>
      parseEnv({
        PORT: '99999',
      })
    ).toThrow(/PORT/);
  });
});
