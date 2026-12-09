/**
 * Builds a consistent JSON API response envelope across all endpoints.
 */
export class ApiResponse {
  constructor({ message = 'OK', data = null, meta = undefined, requestId = undefined }) {
    this.success = true;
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

export function sendSuccess(res, { statusCode = 200, message = 'OK', data = null, meta = undefined } = {}) {
  const payload = new ApiResponse({
    message,
    data,
    meta,
    requestId: res.locals?.requestId,
  });

  return res.status(statusCode).json(payload);
}
