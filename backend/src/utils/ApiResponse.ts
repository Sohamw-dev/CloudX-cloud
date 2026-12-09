import type { Response } from 'express';

export interface ApiResponseOptions<T> {
  message?: string;
  data?: T;
  meta?: Record<string, unknown>;
  requestId?: string;
}

/**
 * Builds a consistent JSON API response envelope across all endpoints.
 */
export class ApiResponse<T = unknown> {
  public readonly success = true;
  public readonly message: string;
  public readonly data: T;
  public readonly meta?: Record<string, unknown>;
  public readonly requestId?: string;

  constructor({ message = 'OK', data = null as T, meta, requestId }: ApiResponseOptions<T>) {
    this.message = message;
    this.data = data;
    if (meta !== undefined) {
      this.meta = meta;
    }
    if (requestId !== undefined) {
      this.requestId = requestId;
    }
  }
}

export function sendSuccess<T>(
  res: Response,
  { statusCode = 200, message = 'OK', data = null as T, meta }: ApiResponseOptions<T> & { statusCode?: number } = {}
) {
  const payload = new ApiResponse<T>({
    message,
    data,
    meta,
    requestId: res.locals?.requestId as string | undefined,
  });

  return res.status(statusCode).json(payload);
}
