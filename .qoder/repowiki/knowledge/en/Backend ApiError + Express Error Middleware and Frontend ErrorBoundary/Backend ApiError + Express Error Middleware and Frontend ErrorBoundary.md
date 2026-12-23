---
kind: error_handling
name: Backend ApiError + Express Error Middleware and Frontend ErrorBoundary
category: error_handling
scope:
    - '**'
source_files:
    - backend/src/utils/ApiError.ts
    - backend/src/middleware/errorHandler.ts
    - backend/src/utils/asyncHandler.ts
    - backend/src/utils/ApiResponse.ts
    - backend/src/middleware/validate.ts
    - backend/src/app.ts
    - backend/src/middleware/auth.ts
    - backend/src/middleware/security.ts
    - frontend/src/components/common/ErrorBoundary.tsx
---

## Approach

The CloudX platform uses a two-tier error-handling strategy:

- **Backend (Express/TypeScript)**: A custom `ApiError` class with static factory methods, an `asyncHandler` wrapper for async route handlers, a centralized `createErrorHandler` middleware that maps errors to HTTP status codes and structured JSON responses, and a Zod-based validation middleware. Successful responses use a parallel `ApiResponse` / `sendSuccess` helper.
- **Frontend (React)**: A single `ErrorBoundary` component that catches synchronous React rendering errors via `getDerivedStateFromError` and offers a reload action; there is no global Axios interceptor or retry layer observed in the services.

## Key Files

- `backend/src/utils/ApiError.ts` — defines `ApiError` with `statusCode`, `code`, `details`, `isOperational`, plus static factories `badRequest`, `unauthorized`, `forbidden`, `notFound`, `conflict`, `tooManyRequests`, `notImplemented`, `serviceUnavailable`.
- `backend/src/middleware/errorHandler.ts` — exports `notFoundHandler` and `createErrorHandler({ isProduction })`; dispatches on `instanceof ApiError`, `ZodError`, malformed JSON `SyntaxError`, and falls back to a generic 500.
- `backend/src/utils/asyncHandler.ts` — wraps async Express handlers so rejected promises are forwarded via `next(err)`.
- `backend/src/utils/ApiResponse.ts` — `ApiResponse<T>` envelope and `sendSuccess(res, options)` used by controllers for successful responses.
- `backend/src/middleware/validate.ts` — Zod-based `validate(schemas)` middleware that collects issues into `req.validated` and throws `ApiError.badRequest(..., 'VALIDATION_ERROR')`.
- `backend/src/app.ts` — wires `requestIdMiddleware`, security, pino logging, routes, then `notFoundHandler` and `createErrorHandler({ isProduction })` at the end of the stack.
- `backend/src/middleware/auth.ts` — throws `ApiError.unauthorized` / `ApiError.forbidden` when tokens are missing/invalid or permissions are insufficient.
- `backend/src/middleware/security.ts` — throws `ApiError.forbidden` for disallowed CORS origins and `ApiError.tooManyRequests` for rate limiting.
- `frontend/src/components/common/ErrorBoundary.tsx` — React class component catching render-time errors and showing a "Reload Application" UI.

## Architecture and Conventions

1. **Centralized error type**: All application-level errors are instances of `ApiError`. Controllers, services, and middleware throw `ApiError` rather than raw `Error` objects, giving the error handler a stable `instanceof` target.
2. **Machine-readable error codes**: Every `ApiError` carries a `code` string (e.g. `BAD_REQUEST`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `RATE_LIMIT_EXCEEDED`, `NOT_IMPLEMENTED`, `SERVICE_UNAVAILABLE`, `ROUTE_NOT_FOUND`, `VALIDATION_ERROR`, `INVALID_JSON`, `INTERNAL_ERROR`). The handler echoes this code in the response payload.
3. **Structured response envelope**: Success paths go through `sendSuccess(res, { statusCode, message, data, meta })` which builds an object with `success: true`, `message`, optional `data`, optional `meta`, and an injected `requestId` from `res.locals.requestId`. Error paths go through `createErrorHandler`, which always returns `{ success: false, error: { code, message, details? }, requestId? }`.
4. **Async promise bridging**: Route handlers are wrapped with `asyncHandler(fn)`, which calls `.catch(next)` so rejected promises flow into the same error middleware instead of being swallowed.
5. **Validation pipeline**: The `validate` middleware runs Zod `safeParse` against `params`, `query`, and `body`, stores parsed values on `req.validated`, and converts any issues into a single `ApiError.badRequest` with a `details` array of `{ location, path, message }`.
6. **Not-found handling**: `notFoundHandler` is registered after all routes and forwards `ApiError.notFound(..., 'ROUTE_NOT_FOUND')` to the error handler.
7. **Production vs. development detail leakage**: `createErrorHandler` only includes the raw `err.message` in the client response when `isProduction === false` and the error is a plain `Error`; in production it keeps the default `'An unexpected error occurred'` message. Server-side logs (`logger.error` for status ≥ 500, `logger.warn` otherwise) still receive the full error object regardless.
8. **Request correlation**: `requestId` from `res.locals.requestId` is appended to both success and error responses and included in log payloads.
9. **Frontend crash isolation**: `ErrorBoundary` uses `getDerivedStateFromError` to set `hasError` and display a friendly page with a reload button; `componentDidCatch` currently does nothing (the caught error/info are discarded).

## Conventions Observed

- Throw `ApiError.<factory>(message?, details?, code?)` from controllers, services, and middleware instead of `throw new Error(...)` for user-facing failures.
- Wrap every async route handler with `asyncHandler(...)` so promise rejections reach the error middleware.
- Return successful responses via `sendSuccess(res, ...)` rather than calling `res.json(...)` directly, ensuring a uniform `{ success, message, data, meta, requestId }` shape.
- Use `validate({ body, query, params })` with Zod schemas to reject invalid input as `VALIDATION_ERROR` with per-field `details`.
- Register `notFoundHandler` before `createErrorHandler` in `app.ts` so unmatched routes produce `ROUTE_NOT_FOUND`.
- Do not leak internal stack traces or messages to clients in production; only `logger.error`/`logger.warn` receives the raw error.
- Frontend rendering errors are surfaced by `ErrorBoundary` with a reload action; network-layer errors are handled per-service in the frontend `services/` modules (no shared interceptor was found in the inspected files).