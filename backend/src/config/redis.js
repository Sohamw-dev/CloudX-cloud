import Redis from 'ioredis';
import { env } from './env.js';
import { logger } from './logger.js';

let redisClient = null;
let configuredRedisUrl = env.REDIS_URL;

/**
 * Initializes and connects a Redis client when REDIS_URL is configured.
 * During Phase 1 standalone mode, an empty REDIS_URL is permitted.
 */
export async function connectRedis(redisUrl = env.REDIS_URL) {
  configuredRedisUrl = redisUrl;

  if (!redisUrl) {
    logger.info('REDIS_URL not set; running in Phase 1 standalone mode without Redis');
    return { configured: false, status: 'not_configured' };
  }

  redisClient = new Redis(redisUrl, {
    lazyConnect: true,
    connectTimeout: 5000,
    maxRetriesPerRequest: 2,
  });

  redisClient.on('error', (err) => {
    logger.error({ err }, 'Redis runtime connection error');
  });

  await redisClient.connect();
  await redisClient.ping();
  logger.info('Redis connected');

  return getRedisStatus();
}

export async function disconnectRedis() {
  if (redisClient) {
    await redisClient.quit();
    redisClient = null;
    logger.info('Redis connection closed');
  }
}

export function getRedisStatus(redisUrl = configuredRedisUrl) {
  if (!redisUrl) {
    return { configured: false, status: 'not_configured' };
  }

  if (!redisClient) {
    return { configured: true, status: 'disconnected' };
  }

  return {
    configured: true,
    status: redisClient.status === 'ready' ? 'connected' : redisClient.status,
  };
}
