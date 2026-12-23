import cookieParser from 'cookie-parser';
import express from 'express';
import { pinoHttp } from 'pino-http';
import swaggerUi from 'swagger-ui-express';
import { env, type AppEnv } from './config/env.js';
import { logger } from './config/logger.js';
import { swaggerSpec } from './config/swagger.js';
import type { SystemControllerDeps } from './controllers/system.controller.js';
import { createErrorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { csrfProtection } from './middleware/csrf.js';
import { requestIdMiddleware } from './middleware/requestId.js';
import { applySecurityMiddleware } from './middleware/security.js';
import { createApiRouter } from './routes/index.js';
import type { AuthServiceDeps } from './services/auth.service.js';

export interface CreateAppOptions {
  config?: AppEnv;
  systemDeps?: SystemControllerDeps;
  authDeps?: AuthServiceDeps;
}

/**
 * Constructs and configures the Express application without binding a network port,
 * allowing both server runtime and Supertest integration tests to share identical middleware.
 */
export function createApp({
  config = env,
  systemDeps = {},
  authDeps = {},
}: CreateAppOptions = {}) {
  const app = express();

  app.use(requestIdMiddleware);
  applySecurityMiddleware(app, config);

  app.use(
    pinoHttp({
      logger,
      genReqId: (req) => (req as express.Request & { id: string }).id,
      autoLogging: !config.isTest,
    })
  );

  app.use(cookieParser());
  app.use(csrfProtection(config));
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  app.get('/api/docs.json', (_req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(swaggerSpec);
  });
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, { explorer: true }));

  app.use(
    `/api/${config.API_VERSION}`,
    createApiRouter({
      systemDeps: { config, ...systemDeps },
      authDeps: { config, ...authDeps },
    })
  );

  app.use(notFoundHandler);
  app.use(createErrorHandler({ isProduction: config.isProduction }));

  return app;
}
