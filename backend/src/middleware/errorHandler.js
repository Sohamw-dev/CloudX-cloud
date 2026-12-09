import { ZodError } from 'zod';
import { logger } from '../config/logger.js';
import { ApiError } from '../utils/ApiError.js';

export function notFoundHandler(req, _res, next) {
  next(ApiError.notFound(`Route ${req.method} ${req.originalUrl} not found`, 'ROUTE_NOT_FOUND'));
}

export function createErrorHandler({ isProduction = false } = {}) {
  // Express requires 4 parameters to recognize an error-handling middleware
  return (err, req, res, _next) => {
    let statusCode = 500;
    let code = 'INTERNAL_ERROR';
    let message = 'An unexpected error occurred';
    let details = null;

    if (err instanceof ApiError) {
      statusCode = err.statusCode;
      code = err.code;
      message = err.message;
      details = err.details;
    } else if (err instanceof ZodError) {
      statusCode = 400;
      code = 'VALIDATION_ERROR';
      message = 'Request validation failed';
      details = err.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }));
    } else if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
      statusCode = 400;
      code = 'INVALID_JSON';
      message = 'Malformed JSON request body';
    } else if (!isProduction && err?.message) {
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

    const body = {
      success: false,
      error: {
        code,
        message,
        ...(details ? { details } : {}),
      },
      ...(res.locals?.requestId ? { requestId: res.locals.requestId } : {}),
    };

    res.status(statusCode).json(body);
  };
}
