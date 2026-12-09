import pino from 'pino';
import { env } from './env.js';

const level = env.isTest && process.env.LOG_LEVEL === undefined ? 'silent' : env.LOG_LEVEL;

export const logger = pino({
  name: 'cloudx-api',
  level,
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'res.headers["set-cookie"]',
      '*.password',
      '*.passwordHash',
      '*.accessToken',
      '*.refreshToken',
      '*.encryptedAccessToken',
      '*.encryptedRefreshToken',
    ],
    censor: '[REDACTED]',
  },
  timestamp: pino.stdTimeFunctions.isoTime,
});
