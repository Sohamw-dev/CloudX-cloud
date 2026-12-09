export interface ApiErrorOptions {
  code?: string;
  details?: unknown;
  isOperational?: boolean;
}

/**
 * Operational application error with HTTP status code and machine-readable error code.
 */
export class ApiError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details: unknown;
  public readonly isOperational: boolean;

  constructor(
    statusCode: number,
    message: string,
    { code = 'INTERNAL_ERROR', details = null, isOperational = true }: ApiErrorOptions = {}
  ) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = isOperational;
    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(message = 'Bad request', details: unknown = null, code = 'BAD_REQUEST') {
    return new ApiError(400, message, { code, details });
  }

  static unauthorized(message = 'Authentication required', code = 'UNAUTHORIZED') {
    return new ApiError(401, message, { code });
  }

  static forbidden(message = 'Access denied', code = 'FORBIDDEN') {
    return new ApiError(403, message, { code });
  }

  static notFound(message = 'Resource not found', code = 'NOT_FOUND') {
    return new ApiError(404, message, { code });
  }

  static conflict(message = 'Resource conflict', code = 'CONFLICT') {
    return new ApiError(409, message, { code });
  }

  static tooManyRequests(message = 'Too many requests', code = 'RATE_LIMIT_EXCEEDED') {
    return new ApiError(429, message, { code });
  }

  static notImplemented(message = 'Capability not implemented', code = 'NOT_IMPLEMENTED') {
    return new ApiError(501, message, { code });
  }

  static serviceUnavailable(message = 'Service temporarily unavailable', details: unknown = null) {
    return new ApiError(503, message, { code: 'SERVICE_UNAVAILABLE', details });
  }
}
