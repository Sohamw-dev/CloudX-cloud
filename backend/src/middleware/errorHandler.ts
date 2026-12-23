import type { ErrorRequestHandler, NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { logger } from '../config/logger.js';
import { ApiError } from '../utils/ApiError.js';

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(ApiError.notFound(`Route ${req.method} ${req.originalUrl} not found`, 'ROUTE_NOT_FOUND'));
}

export function createErrorHandler({ isProduction = false } = {}): ErrorRequestHandler {
  return (err, req, res, _next) => {
    let statusCode = 500;
    let code = 'INTERNAL_ERROR';
    let message = 'An unexpected error occurred';
    let details: unknown = null;

    const bodyParserType = (err as { type?: string } | null)?.type;

    if (err instanceof ApiError) {
      statusCode = err.statusCode;
      code = err.code;
      message = err.message;
      details = err.details;
    } else if (bodyParserType === 'entity.too.large') {
      // express.raw/express.json reject oversized bodies; surface that as 413, not 500.
      statusCode = 413;
      code = 'PAYLOAD_TOO_LARGE';
      message = 'Uploaded payload exceeds the server upload limit.';
      const limit = (err as { limit?: number }).limit;
      details = typeof limit === 'number' ? { limitBytes: limit } : null;
    } else if (bodyParserType === 'encoding.unsupported') {
      statusCode = 415;
      code = 'UNSUPPORTED_MEDIA_TYPE';
      message = 'Request body uses an unsupported content encoding.';
    } else if (err instanceof ZodError) {
      statusCode = 400;
      code = 'VALIDATION_ERROR';
      message = 'Request validation failed';
      details = err.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }));
    } else if (err instanceof SyntaxError && 'status' in err && err.status === 400 && 'body' in err) {
      statusCode = 400;
      code = 'INVALID_JSON';
      message = 'Malformed JSON request body';
    } else if (!isProduction && err instanceof Error && err.message) {
      message = err.message;
    }

    const logPayload = {
      requestId: res.locals?.requestId,
      method: req.method,
      path: req.originalUrl,
      statusCode,
      code,
    };

    if (statusCode >= 500) {
      logger.error({ ...logPayload, err }, 'Unhandled server error');
    } else {
      logger.warn(logPayload, message);
    }

    res.status(statusCode).json({
      success: false,
      error: {
        code,
        message,
        ...(details ? { details } : {}),
      },
      ...(res.locals?.requestId ? { requestId: res.locals.requestId } : {}),
    });
  };
}
