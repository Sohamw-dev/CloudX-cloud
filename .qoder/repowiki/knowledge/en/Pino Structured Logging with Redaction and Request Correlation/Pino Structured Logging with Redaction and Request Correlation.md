---
kind: logging_system
name: Pino Structured Logging with Redaction and Request Correlation
category: logging_system
scope:
    - '**'
source_files:
    - backend/src/config/logger.ts
    - backend/src/config/env.ts
    - backend/src/middleware/errorHandler.ts
    - backend/src/server.ts
    - backend/src/config/database.ts
    - backend/src/config/redis.ts
---

## What system/approach is used

The backend uses **Pino** (`pino`) as the structured logging framework. A single shared logger instance is created in `backend/src/config/logger.ts` and imported throughout the application. The frontend has no equivalent logging subsystem — it relies on browser console output.

## Key files and packages

- `backend/src/config/logger.ts` — Pino factory: sets name, level, redaction rules, and ISO timestamp function.
- `backend/src/config/env.ts` — Zod schema that validates `LOG_LEVEL` against the enum `['fatal','error','warn','info','debug','trace','silent']` (default `'info'`) and exposes `env.isTest` / `env.isProduction` flags.
- `backend/src/middleware/errorHandler.ts` — Central error handler that logs errors/warnings using the shared logger and attaches a `requestId` to log payloads.
- `backend/src/server.ts` — Graceful shutdown hooks that log startup, signal handling, dependency teardown, and unhandled rejections/exceptions via `logger.info`, `logger.warn`, `logger.error`, `logger.fatal`.
- `backend/src/config/database.ts`, `backend/src/config/redis.ts` — Service-level connection lifecycle logging.

## Architecture and conventions

### Logger initialization

The logger is configured once at module load:

- `name: 'cloudx-api'` — every log line carries this source identifier.
- `level` is derived from `env.LOG_LEVEL`, except when `env.isTest && process.env.LOG_LEVEL === undefined`, in which case the level is forced to `'silent'` so tests do not pollute output.
- `timestamp: pino.stdTimeFunctions.isoTime` — all entries are ISO-8601 timestamps.
- `redact.paths` strips sensitive fields from any logged object: `req.headers.authorization`, `req.headers.cookie`, `res.headers["set-cookie"]`, plus any field matching `*.password`, `*.passwordHash`, `*.accessToken`, `*.refreshToken`, `*.encryptedAccessToken`, `*.encryptedRefreshToken`. The censor value is `'[REDACTED]'`.

### Usage pattern

Callers import `{ logger } from './config/logger.js'` and use structured child-style calls of the form `logger.<level>(objectOrMessage, ...args)`. Observed levels across the codebase:

- `logger.info(...)` — startup, connection established, graceful shutdown steps.
- `logger.warn(logPayload, message)` — non-fatal issues (e.g., client-side 4xx errors, missing optional services).
- `logger.error({ err }, message)` — server-side failures, connection errors, shutdown failures.
- `logger.fatal({ err }, message)` — uncaught exceptions and fatal startup failures.

### Log payload shape

Structured log objects consistently include request context where available:

- `requestId` — pulled from `res.locals.requestId` (populated by `backend/src/middleware/requestId.ts`).
- `method`, `path` — HTTP request metadata.
- `statusCode`, `code` — error classification.
- `err` — the thrown Error object attached for `error`/`fatal` lines.

### Level strategy

Log verbosity is controlled entirely through the `LOG_LEVEL` environment variable, validated by Zod. In test mode without an explicit override, logging is silenced. There is no per-module or per-route level configuration — the global level applies everywhere.

### Sinks

No custom transports or file sinks are configured; Pino writes to stdout/stderr by default. No Winston, Bunyan, Morgan, or other logging libraries are present.

## Conventions and constraints

- **Single logger instance**: All modules import the exported `logger` from `./config/logger.js`; no ad-hoc `pino()` calls exist elsewhere.
- **Sensitive data redaction**: Any object passed to the logger is automatically scrubbed for authorization headers, cookies, access tokens, refresh tokens, password fields, and encrypted token fields before being serialized.
- **ISO timestamps**: Every log entry includes an ISO-8601 timestamp via `pino.stdTimeFunctions.isoTime`.
- **Level enforcement**: `LOG_LEVEL` must be one of `fatal|error|warn|info|debug|trace|silent`; invalid values cause startup to throw via the Zod validation in `parseEnv`.
- **Test silence**: When `NODE_ENV=test` and `LOG_LEVEL` is unset, the logger is forced to `silent`.
- **Error routing**: Only `backend/src/middleware/errorHandler.ts` centralizes error logging; business logic delegates to it rather than logging directly.
- **Request correlation**: `requestId` is propagated into log payloads via `res.locals.requestId`, enabling tracing across middleware and handlers.