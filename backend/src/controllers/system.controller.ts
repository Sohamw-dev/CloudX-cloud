import type { Request, Response } from 'express';
import { getDatabaseStatus, type DependencyStatus } from '../config/database.js';
import { env, type AppEnv } from '../config/env.js';
import { getRedisStatus } from '../config/redis.js';
import { providerRegistry, type ProviderRegistry } from '../providers/ProviderRegistry.js';
import { sendSuccess } from '../utils/ApiResponse.js';

export interface SystemControllerDeps {
  config?: AppEnv;
  getDbStatus?: () => DependencyStatus;
  getCacheStatus?: () => DependencyStatus;
  registry?: ProviderRegistry;
}

export function createSystemController({
  config = env,
  getDbStatus = () => getDatabaseStatus(config.MONGO_URI),
  getCacheStatus = () => getRedisStatus(config.REDIS_URL),
  registry = providerRegistry,
}: SystemControllerDeps = {}) {
  const getHealth = (_req: Request, res: Response) => {
    return sendSuccess(res, {
      message: 'Service is alive',
      data: {
        status: 'ok',
        service: config.APP_NAME,
        apiVersion: config.API_VERSION,
        environment: config.NODE_ENV,
        uptimeSeconds: Number(process.uptime().toFixed(2)),
        timestamp: new Date().toISOString(),
      },
    });
  };

  const getReadiness = (_req: Request, res: Response) => {
    const mongodb = getDbStatus();
    const redis = getCacheStatus();

    const dbReady = !mongodb.configured || mongodb.status === 'connected';
    const redisReady = !redis.configured || redis.status === 'connected';
    const isReady = dbReady && redisReady;

    let overallStatus = 'ready';
    if (!isReady) {
      overallStatus = 'degraded';
    } else if (!mongodb.configured && !redis.configured) {
      overallStatus = 'ready_standalone';
    }

    const statusCode = isReady ? 200 : 503;

    if (!isReady) {
      return res.status(statusCode).json({
        success: false,
        error: {
          code: 'SERVICE_UNAVAILABLE',
          message: 'One or more configured dependencies are not ready',
          details: { status: overallStatus, dependencies: { mongodb, redis } },
        },
        ...(res.locals?.requestId ? { requestId: res.locals.requestId } : {}),
      });
    }

    return sendSuccess(res, {
      statusCode,
      message: 'Service readiness check passed',
      data: {
        status: overallStatus,
        dependencies: {
          mongodb,
          redis,
        },
        timestamp: new Date().toISOString(),
      },
    });
  };

  const getSystemInfo = (_req: Request, res: Response) => {
    const mongodb = getDbStatus();
    const redis = getCacheStatus();

    return sendSuccess(res, {
      message: 'Platform metadata retrieved',
      data: {
        platform: config.APP_NAME,
        brandName: 'CloudX',
        subtitle: 'Multi-Cloud Platform',
        tagline: 'One Platform. All Your Clouds.',
        assistantName: 'CloudX Intelligence',
        apiVersion: config.API_VERSION,
        currentPhase: {
          number: 4,
          name: 'Unified Explorer, Storage Analytics & Duplicate Audit',
        },
        securityConfig: {
          jwtConfigured: Boolean(config.JWT_ACCESS_SECRET && config.JWT_REFRESH_SECRET),
          tokenEncryptionConfigured: Boolean(config.TOKEN_ENCRYPTION_KEY),
          databaseConfigured: mongodb.configured,
          redisConfigured: redis.configured,
        },
        providers: registry.listDescriptors(config),
        documentationUrl: '/api/docs',
      },
    });
  };

  return {
    getHealth,
    getReadiness,
    getSystemInfo,
  };
}
