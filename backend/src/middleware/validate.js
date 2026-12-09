import { ApiError } from '../utils/ApiError.js';

/**
 * Validates req.body, req.query, and req.params against Zod schemas.
 * Parsed results are stored on req.validated and applied cleanly to request inputs.
 */
export function validate(schemas = {}) {
  return (req, _res, next) => {
    const targets = ['params', 'query', 'body'];
    const issues = [];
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
