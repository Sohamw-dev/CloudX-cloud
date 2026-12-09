import { getDatabaseStatus } from '../config/database.js';
import { env } from '../config/env.js';
import { getRedisStatus } from '../config/redis.js';
import { providerRegistry } from '../providers/ProviderRegistry.js';
import { sendSuccess } from '../utils/ApiResponse.js';

export function createSystemController({
  config = env,
  getDbStatus = getDatabaseStatus,
  getCacheStatus = getRedisStatus,
  registry = providerRegistry,
} = {}) {
  const getHealth = (_req, res) => {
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

  const getReadiness = (_req, res) => {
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

  const getSystemInfo = (_req, res) => {
    return sendSuccess(res, {
      message: 'Platform metadata retrieved',
      data: {
        platform: config.APP_NAME,
        assistantName: 'CloudFusion Intelligence',
        apiVersion: config.API_VERSION,
        currentPhase: {
          number: 1,
          name: 'Project Initialization & Architecture',
        },
        architecture: {
          frontend: 'React + Vite + Tailwind CSS + Redux Toolkit',
          backend: 'Node.js + Express (MVC + Provider Adapter Pattern)',
          aiMicroservice: 'Python + FastAPI (Scheduled Phase 8)',
        },
        providers: registry.listDescriptors(),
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
