import compression from 'compression';
import cors from 'cors';
import type { Express } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import type { AppEnv } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * Configures security headers, CORS allowlist, payload compression, and API rate limiting.
 */
export function applySecurityMiddleware(app: Express, config: AppEnv): void {
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(
    helmet({
      // Swagger UI uses inline initialization scripts on /api/docs
      contentSecurityPolicy: false,
    })
  );

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || config.allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(ApiError.forbidden(`Origin '${origin}' is not allowed by CORS policy`));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: [
        'Content-Type',
        'Authorization',
        'X-Request-Id',
        'X-CSRF-Token',
        'X-Provider',
        'X-File-Name',
        'X-Mime-Type',
        'X-Folder-Id',
        'X-Folder-Path',
      ],
      exposedHeaders: ['X-Request-Id', 'X-File-Name'],
    })
  );

  app.use(compression());

  const apiLimiter = rateLimit({
    windowMs: config.RATE_LIMIT_WINDOW_MS,
    limit:
      config.NODE_ENV === 'development'
        ? Math.max(config.RATE_LIMIT_MAX, 1000)
        : config.RATE_LIMIT_MAX,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, _res, next) => {
      next(ApiError.tooManyRequests('Too many requests, please try again later'));
    },
  });

  app.use('/api', apiLimiter);
}
