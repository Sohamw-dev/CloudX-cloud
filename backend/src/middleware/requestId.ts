import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

const SAFE_REQUEST_ID_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;

/**
 * Ensures every HTTP request has a correlation ID attached to req/res and response headers.
 */
export function requestIdMiddleware(req: Request, res: Response, next: NextFunction): void {
  const incomingId = req.get('x-request-id');
  const requestId =
    incomingId && SAFE_REQUEST_ID_REGEX.test(incomingId) ? incomingId : randomUUID();

  (req as Request & { id: string }).id = requestId;
  res.locals.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);
  next();
}
