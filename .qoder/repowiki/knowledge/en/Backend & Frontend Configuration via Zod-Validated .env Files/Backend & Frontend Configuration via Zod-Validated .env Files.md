---
kind: configuration_system
name: Backend & Frontend Configuration via Zod-Validated .env Files
category: configuration_system
scope:
    - '**'
source_files:
    - backend/src/config/env.ts
    - backend/src/server.ts
    - backend/src/app.ts
    - backend/src/config/database.ts
    - backend/src/config/redis.ts
    - backend/src/config/logger.ts
    - backend/src/config/swagger.ts
    - backend/.env.example
    - frontend/.env.example
    - frontend/vite.config.ts
---

## Overview

CloudX uses a two-tier configuration approach:

1. **Backend (Node/Express)** — environment variables loaded from `.env` via `dotenv`, then validated and normalized through a single Zod schema (`backend/src/config/env.ts`).
2. **Frontend (Vite/React)** — build-time env vars prefixed with `VITE_` consumed at runtime; the Vite dev server proxies `/api` to the backend.

There is no YAML/TOML/JSON config file system, no feature-flag library, and no secrets manager integration in this repository — configuration is purely `.env` + code defaults.

## Backend Configuration System

### Core loader: `backend/src/config/env.ts`

- Calls `dotenv.config()` at module load time to populate `process.env`.
- Defines `envSchema` as a `z.object(...)` describing every accepted environment variable, including types, ranges, regexes, and defaults.
- Exposes `parseEnv(rawEnv?)` which runs `safeParse` and throws a descriptive `Error` listing all validation failures — this is the hard enforcement point for configuration correctness.
- Returns an augmented object with derived fields: `allowedOrigins` (split/comma-trimmed from `CORS_ORIGIN`), `isProduction`, and `isTest`.
- The module-level export `const env = parseEnv(process.env)` executes validation eagerly at import time, so any misconfiguration fails fast during startup.

### Schema highlights (selected fields)

| Field | Validation | Default |
|---|---|---|
| `NODE_ENV` | enum `development` / `test` / `production` | `'development'` |
| `PORT` | coerced int, 1–65535 | `5001` |
| `API_VERSION` | regex `/^v\d+$/` | `'v1'` |
| `LOG_LEVEL` | enum of pino levels | `'info'` |
| `CORS_ORIGIN` | non-empty string | `'http://localhost:5173'` |
| `MONGO_URI` | optional, must start with `mongodb://` or `mongodb+srv://` | `''` |
| `REDIS_URL` | optional, must start with `redis://` or `rediss://` | `''` |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | optional, min 32 chars when set | `''` |
| `TOKEN_ENCRYPTION_KEY` | optional, must be 64 hex chars | `''` |
| `GOOGLE_*`, `ONEDRIVE_*`, `DROPBOX_*`, `ICLOUD_*` | optional strings | `''` |

### Dependency-specific config modules

- `backend/src/config/database.ts` — `connectDatabase(mongoUri?)` logs and returns `{ configured: false, status: 'not_configured' }` when `MONGO_URI` is empty (Phase 1 standalone mode). When set, connects Mongoose with `serverSelectionTimeoutMS: 5000`, `maxPoolSize: 20`.
- `backend/src/config/redis.ts` — `connectRedis(redisUrl?)` mirrors the same pattern for Redis using `ioredis` with `lazyConnect`, `connectTimeout: 5000`, `maxRetriesPerRequest: 2`.
- `backend/src/config/logger.ts` — exposes a `logger` instance used by all config and dependency modules.
- `backend/src/config/swagger.ts` — generates the OpenAPI spec served under `/api/docs`.

### Bootstrap wiring

`backend/src/server.ts` is the entrypoint that:
1. Imports `env` (triggering validation).
2. Calls `connectDatabase(env.MONGO_URI)` and `connectRedis(env.REDIS_URL)`.
3. Creates the app via `createApp({ config: env })` and listens on `env.PORT`.
4. Registers graceful shutdown handlers (`SIGINT`, `SIGTERM`, `unhandledRejection`, `uncaughtException`) that disconnect DB/Redis before exiting.

`backend/src/app.ts` accepts `config?: AppEnv` (defaulting to the module-level `env`) and wires middleware (`requestIdMiddleware`, `applySecurityMiddleware`, `pinoHttp`, `cookieParser`, JSON/body parsers) and routes under `/api/${config.API_VERSION}`.

### Example files

- `backend/.env.example` documents every supported variable with comments explaining purpose and Phase 1 vs Phase 2 requirements.
- `backend/.env` is the local working copy (gitignored).

## Frontend Configuration System

- `frontend/.env.example` declares three Vite-injected variables: `VITE_API_BASE_URL`, `VITE_API_DOCS_URL`, `VITE_APP_NAME`.
- `frontend/vite.config.ts` sets the dev server port to `5173` and proxies `/api` requests to `http://localhost:5001` with `changeOrigin: true`. Test config uses `jsdom` environment and a `setupFiles` hook.
- Runtime consumption happens through `import.meta.env.VITE_*` in frontend source (e.g., `src/services/apiClient.ts`).

## Conventions and Constraints Observed

- **Single source of truth**: All backend env var names and types live in `envSchema` in `backend/src/config/env.ts`; nothing reads `process.env` directly elsewhere.
- **Fail-fast validation**: `parseEnv` throws on any invalid value; there is no fallback path for malformed config.
- **Optional-by-default for external dependencies**: `MONGO_URI` and `REDIS_URL` are optional with explicit prefix checks, enabling "standalone mode" without those services.
- **Secrets require minimum length**: JWT secrets must be ≥ 32 characters when provided; `TOKEN_ENCRYPTION_KEY` must be exactly 64 hex characters.
- **Derived fields are computed once**: `allowedOrigins`, `isProduction`, `isTest` are produced by `parseEnv` and passed down into `app.ts` and controllers.
- **Config is injected, not imported globally in business logic**: `createApp` takes `config` as an option, allowing tests to supply a mock `AppEnv` without touching `process.env`.
- **Frontend env vars are Vite-prefixed**: Only `VITE_*` variables are exposed to the browser bundle.
- **No layered config files**: There is no mechanism to merge multiple `.env` files, override per-environment, or load JSON/YAML overrides beyond what `dotenv` provides.