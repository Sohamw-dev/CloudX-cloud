import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { ZodSchema } from 'zod';
import { ApiError } from '../utils/ApiError.js';

export interface ValidationSchemas {
  body?: ZodSchema;
  query?: ZodSchema;
  params?: ZodSchema;
}

export interface ValidatedRequest extends Request {
  validated?: {
    body?: unknown;
    query?: unknown;
    params?: unknown;
  };
}

/**
 * Validates req.body, req.query, and req.params against Zod schemas.
 * Parsed results are stored on req.validated and applied cleanly to request inputs.
 */
export function validate(schemas: ValidationSchemas = {}): RequestHandler {
  return (req: ValidatedRequest, _res: Response, next: NextFunction) => {
    const targets: Array<keyof ValidationSchemas> = ['params', 'query', 'body'];
    const issues: Array<{ location: string; path: string; message: string }> = [];
    req.validated = req.validated || {};

    for (const target of targets) {
      const schema = schemas[target];
      if (!schema) continue;

      const result = schema.safeParse(req[target]);
      if (!result.success) {
        for (const issue of result.error.issues) {
          issues.push({
            location: target,
            path: issue.path.join('.') || target,
            message: issue.message,
          });
        }
      } else {
        req.validated[target] = result.data;
        if (target === 'body') {
          req.body = result.data;
        }
      }
    }

    if (issues.length > 0) {
      return next(ApiError.badRequest('Request validation failed', issues, 'VALIDATION_ERROR'));
    }

    return next();
  };
}
