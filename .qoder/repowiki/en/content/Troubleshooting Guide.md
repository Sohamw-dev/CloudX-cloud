# Troubleshooting Guide

<cite>
**Referenced Files in This Document**
- [README.md](file://README.md)
- [backend/package.json](file://backend/package.json)
- [frontend/package.json](file://frontend/package.json)
- [backend/src/config/env.ts](file://backend/src/config/env.ts)
- [backend/src/config/logger.ts](file://backend/src/config/logger.ts)
- [backend/src/config/database.ts](file://backend/src/config/database.ts)
- [backend/src/config/redis.ts](file://backend/src/config/redis.ts)
- [backend/src/server.ts](file://backend/src/server.ts)
- [backend/src/middleware/errorHandler.ts](file://backend/src/middleware/errorHandler.ts)
- [backend/src/middleware/auth.ts](file://backend/src/middleware/auth.ts)
- [backend/src/services/auth.service.ts](file://backend/src/services/auth.service.ts)
- [backend/src/services/cloudOAuth.service.ts](file://backend/src/services/cloudOAuth.service.ts)
- [backend/src/utils/encryption.ts](file://backend/src/utils/encryption.ts)
- [backend/src/providers/BaseCloudProvider.ts](file://backend/src/providers/BaseCloudProvider.ts)
- [frontend/src/services/apiClient.ts](file://frontend/src/services/apiClient.ts)
- [frontend/src/services/authService.ts](file://frontend/src/services/authService.ts)
- [frontend/vite.config.ts](file://frontend/vite.config.ts)
- [docs/architecture/SYSTEM_ARCHITECTURE.md](file://docs/architecture/SYSTEM_ARCHITECTURE.md)
</cite>

## Table of Contents
1. [Introduction](#introduction)
2. [Project Structure](#project-structure)
3. [Core Components](#core-components)
4. [Architecture Overview](#architecture-overview)
5. [Detailed Component Analysis](#detailed-component-analysis)
6. [Dependency Analysis](#dependency-analysis)
7. [Performance Considerations](#performance-considerations)
8. [Troubleshooting Guide](#troubleshooting-guide)
9. [Conclusion](#conclusion)
10. [Appendices](#appendices)

## Introduction
This troubleshooting guide helps you diagnose and resolve common CloudX setup, backend, frontend, OAuth, and performance issues. It focuses on Node.js version conflicts, dependency installation problems, environment variable configuration errors, port conflicts, log analysis, error handling inspection, database connectivity, browser compatibility, CORS, authentication failures, API integration problems, OAuth provider connection issues, token refresh problems, permission problems, memory leaks, and slow query identification.

## Project Structure
CloudX is a two-part application:
- Backend: Express + TypeScript REST API with MongoDB and optional Redis.
- Frontend: React + Vite SPA served by the Vite dev server or a production static build.

```mermaid
graph TB
subgraph "Frontend"
FE["React + Vite<br/>Port 5173"]
end
subgraph "Backend"
BE["Express API<br/>Port 5001"]
DB[("MongoDB")]
RD[("Redis")]
end
FE --> |"Proxy /api to localhost:5001"| BE
BE --> DB
BE --> RD
```

**Diagram sources**
- [frontend/vite.config.ts:7-15](file://frontend/vite.config.ts#L7-L15)
- [backend/src/server.ts:12-22](file://backend/src/server.ts#L12-L22)
- [backend/src/config/database.ts:22-43](file://backend/src/config/database.ts#L22-L43)
- [backend/src/config/redis.ts:13-36](file://backend/src/config/redis.ts#L13-L36)

**Section sources**
- [README.md:41-74](file://README.md#L41-L74)
- [frontend/vite.config.ts:7-15](file://frontend/vite.config.ts#L7-L15)
- [backend/src/server.ts:12-22](file://backend/src/server.ts#L12-L22)

## Core Components
- Environment validation: Strict Zod schema for all backend environment variables, including secrets, ports, origins, and provider credentials.
- Logging: Pino logger with automatic redaction of sensitive headers and tokens.
- Database: Mongoose connection lifecycle with clear standalone mode behavior when `MONGO_URI` is empty.
- Redis: Optional Redis client with lazy connect and ping verification.
- Error handling: Centralized error handler that normalizes API errors, Zod validation errors, and JSON parse errors.
- Authentication: JWT access token middleware and optional auth middleware for public endpoints.
- OAuth: Provider authorization URL generation, PKCE state management, token exchange, encrypted token storage, auto-refresh, quota sync, and disconnect.
- Encryption: AES-256-GCM encryption for stored provider tokens.
- Frontend API client: Axios instance with request/response interceptors and normalized error mapping.

**Section sources**
- [backend/src/config/env.ts:26-101](file://backend/src/config/env.ts#L26-L101)
- [backend/src/config/logger.ts:1-25](file://backend/src/config/logger.ts#L1-L25)
- [backend/src/config/database.ts:22-63](file://backend/src/config/database.ts#L22-L63)
- [backend/src/config/redis.ts:13-59](file://backend/src/config/redis.ts#L13-L59)
- [backend/src/middleware/errorHandler.ts:10-62](file://backend/src/middleware/errorHandler.ts#L10-L62)
- [backend/src/middleware/auth.ts:14-68](file://backend/src/middleware/auth.ts#L14-L68)
- [backend/src/services/cloudOAuth.service.ts:319-392](file://backend/src/services/cloudOAuth.service.ts#L319-L392)
- [backend/src/services/cloudOAuth.service.ts:461-582](file://backend/src/services/cloudOAuth.service.ts#L461-L582)
- [backend/src/services/cloudOAuth.service.ts:584-664](file://backend/src/services/cloudOAuth.service.ts#L584-L664)
- [backend/src/services/cloudOAuth.service.ts:666-708](file://backend/src/services/cloudOAuth.service.ts#L666-L708)
- [backend/src/utils/encryption.ts:19-47](file://backend/src/utils/encryption.ts#L19-L47)
- [frontend/src/services/apiClient.ts:16-71](file://frontend/src/services/apiClient.ts#L16-L71)

## Architecture Overview
The system follows a layered architecture with strict separation between frontend, backend, data stores, and external cloud providers. The backend validates environment variables at startup, connects to MongoDB and Redis, and exposes a versioned API under `/api/v1`. The frontend proxies API calls to the backend during development.

```mermaid
sequenceDiagram
participant Browser as "Browser"
participant Vite as "Vite Dev Server"
participant Express as "Express API"
participant Mongo as "MongoDB"
participant Redis as "Redis"
participant Provider as "Cloud Provider OAuth"
Browser->>Vite : Load SPA (port 5173)
Vite->>Express : Proxy /api/* to localhost : 5001
Express->>Mongo : Connect if configured
Express->>Redis : Connect if configured
Browser->>Express : GET /api/v1/clouds/ : provider/connect
Express->>Provider : Redirect to authorize URL
Provider-->>Express : Callback with code & state
Express->>Provider : Exchange code for tokens
Express->>Express : Encrypt tokens (AES-256-GCM)
Express->>Mongo : Store connection record
Express-->>Browser : Connection status
```

**Diagram sources**
- [frontend/vite.config.ts:7-15](file://frontend/vite.config.ts#L7-L15)
- [backend/src/server.ts:7-22](file://backend/src/server.ts#L7-L22)
- [backend/src/config/database.ts:22-43](file://backend/src/config/database.ts#L22-L43)
- [backend/src/config/redis.ts:13-36](file://backend/src/config/redis.ts#L13-L36)
- [backend/src/services/cloudOAuth.service.ts:319-392](file://backend/src/services/cloudOAuth.service.ts#L319-L392)
- [backend/src/services/cloudOAuth.service.ts:461-582](file://backend/src/services/cloudOAuth.service.ts#L461-L582)
- [backend/src/utils/encryption.ts:19-47](file://backend/src/utils/encryption.ts#L19-L47)

## Detailed Component Analysis

### Environment Configuration Validation
Environment variables are validated using a strict Zod schema. Invalid values cause an immediate startup failure with descriptive messages. Common misconfigurations include missing or malformed secrets, invalid URI prefixes, and incorrect port ranges.

```mermaid
flowchart TD
Start(["Startup"]) --> LoadEnv["Load .env"]
LoadEnv --> Validate["Zod validate envSchema"]
Validate --> Valid{"Valid?"}
Valid --> |No| ThrowErr["Throw 'Invalid environment configuration'"]
Valid --> |Yes| ParseOrigins["Parse allowedOrigins from CORS_ORIGIN"]
ParseOrigins --> Ready(["App ready"])
```

**Diagram sources**
- [backend/src/config/env.ts:26-101](file://backend/src/config/env.ts#L26-L101)

**Section sources**
- [backend/src/config/env.ts:26-101](file://backend/src/config/env.ts#L26-L101)

### Logging and Redaction
Pino logs structured JSON with automatic redaction of sensitive fields such as authorization headers, cookies, passwords, and tokens. Log levels can be tuned via `LOG_LEVEL`, and tests default to silent logging unless overridden.

**Section sources**
- [backend/src/config/logger.ts:1-25](file://backend/src/config/logger.ts#L1-L25)

### Database Connectivity
MongoDB connection is optional in standalone mode. If `MONGO_URI` is empty, the backend logs standalone mode and continues without MongoDB. When configured, it sets timeouts and pool size, listens for runtime errors, and reports readiness.

**Section sources**
- [backend/src/config/database.ts:22-63](file://backend/src/config/database.ts#L22-L63)

### Redis Connectivity
Redis is optional. If `REDIS_URL` is empty, the backend logs standalone mode. When configured, it creates a client with lazy connect, timeout, retries, and verifies connectivity via ping.

**Section sources**
- [backend/src/config/redis.ts:13-59](file://backend/src/config/redis.ts#L13-L59)

### Graceful Shutdown and Process Signals
The bootstrap sequence connects dependencies, starts the HTTP server, and registers graceful shutdown handlers for SIGINT, SIGTERM, unhandled rejections, and uncaught exceptions. It closes the server and disconnects dependencies before exiting.

**Section sources**
- [backend/src/server.ts:7-74](file://backend/src/server.ts#L7-L74)

### Error Handling Middleware
The centralized error handler normalizes responses for not-found routes, API errors, Zod validation errors, and malformed JSON. In non-production environments, raw error messages are included; in production, generic messages are returned. Request IDs are attached when available.

**Section sources**
- [backend/src/middleware/errorHandler.ts:10-62](file://backend/src/middleware/errorHandler.ts#L10-L62)

### Authentication Middleware
JWT Bearer token verification is enforced on protected routes. An optional middleware allows anonymous access while still attaching user context when a valid token is present. Role-based guards enforce RBAC.

**Section sources**
- [backend/src/middleware/auth.ts:14-68](file://backend/src/middleware/auth.ts#L14-L68)

### Auth Service Flow
User registration, login, refresh, profile retrieval, preferences update, and activity retrieval all ensure the database is connected before proceeding. Failed login attempts are audited. Tokens are issued via the token service.

**Section sources**
- [backend/src/services/auth.service.ts:42-221](file://backend/src/services/auth.service.ts#L42-L221)

### OAuth Authorization and Token Lifecycle
Authorization URLs are generated per provider with PKCE S256 and cryptographic state. The callback exchanges the code for tokens, encrypts them, persists the connection, and records activity. Token refresh handles provider failures and updates connection status. Access token retrieval auto-refreshes near expiry when a refresh token exists.

```mermaid
sequenceDiagram
participant FE as "Frontend"
participant API as "Express API"
participant IdP as "Provider OAuth"
participant Vault as "Token Encryption"
participant DB as "MongoDB"
FE->>API : GET /clouds/ : provider/connect
API->>API : Generate state + PKCE
API-->>FE : { authorizationUrl }
FE->>IdP : Redirect to consent screen
IdP-->>API : Callback code + state
API->>IdP : POST token endpoint
IdP-->>API : access_token + refresh_token
API->>Vault : Encrypt tokens
API->>DB : Upsert connection record
API-->>FE : Connection metadata
```

**Diagram sources**
- [backend/src/services/cloudOAuth.service.ts:319-392](file://backend/src/services/cloudOAuth.service.ts#L319-L392)
- [backend/src/services/cloudOAuth.service.ts:461-582](file://backend/src/services/cloudOAuth.service.ts#L461-L582)
- [backend/src/utils/encryption.ts:19-47](file://backend/src/utils/encryption.ts#L19-L47)

**Section sources**
- [backend/src/services/cloudOAuth.service.ts:319-392](file://backend/src/services/cloudOAuth.service.ts#L319-L392)
- [backend/src/services/cloudOAuth.service.ts:461-582](file://backend/src/services/cloudOAuth.service.ts#L461-L582)
- [backend/src/services/cloudOAuth.service.ts:584-664](file://backend/src/services/cloudOAuth.service.ts#L584-L664)
- [backend/src/services/cloudOAuth.service.ts:666-708](file://backend/src/services/cloudOAuth.service.ts#L666-L708)

### Encryption Utilities
Sensitive provider tokens are encrypted using AES-256-GCM with a 64-character hex key. Decryption requires the same key and validates ciphertext structure.

**Section sources**
- [backend/src/utils/encryption.ts:1-53](file://backend/src/utils/encryption.ts#L1-L53)

### Provider Contract
All provider adapters implement a common abstract contract defining capabilities and operations. Missing capabilities throw explicit not-implemented errors.

**Section sources**
- [backend/src/providers/BaseCloudProvider.ts:1-190](file://backend/src/providers/BaseCloudProvider.ts#L1-L190)

### Frontend API Client
Axios is configured with a base URL, timeout, credentials, and interceptors. Requests attach the in-memory access token when present. Responses are normalized into a consistent error shape with codes like NETWORK_ERROR and CLIENT_ERROR.

**Section sources**
- [frontend/src/services/apiClient.ts:1-72](file://frontend/src/services/apiClient.ts#L1-L72)

### Frontend Auth Service
Auth methods call backend endpoints, set the access token in memory, and handle logout by clearing the token.

**Section sources**
- [frontend/src/services/authService.ts:1-50](file://frontend/src/services/authService.ts#L1-L50)

## Dependency Analysis
The backend depends on environment configuration, logging, database, Redis, and services. The frontend depends on the API client and auth service. Development proxying ensures seamless local debugging.

```mermaid
graph LR
Env["env.ts"] --> Logger["logger.ts"]
Env --> DB["database.ts"]
Env --> Redis["redis.ts"]
DB --> Server["server.ts"]
Redis --> Server
Server --> App["app factory"]
App --> AuthMW["auth.ts"]
App --> ErrHW["errorHandler.ts"]
App --> OAuthSvc["cloudOAuth.service.ts"]
OAuthSvc --> Enc["encryption.ts"]
FE["apiClient.ts"] --> BE["Express API"]
```

**Diagram sources**
- [backend/src/config/env.ts:26-101](file://backend/src/config/env.ts#L26-L101)
- [backend/src/config/logger.ts:1-25](file://backend/src/config/logger.ts#L1-L25)
- [backend/src/config/database.ts:22-63](file://backend/src/config/database.ts#L22-L63)
- [backend/src/config/redis.ts:13-59](file://backend/src/config/redis.ts#L13-L59)
- [backend/src/server.ts:7-22](file://backend/src/server.ts#L7-L22)
- [backend/src/middleware/auth.ts:14-68](file://backend/src/middleware/auth.ts#L14-L68)
- [backend/src/middleware/errorHandler.ts:10-62](file://backend/src/middleware/errorHandler.ts#L10-L62)
- [backend/src/services/cloudOAuth.service.ts:319-392](file://backend/src/services/cloudOAuth.service.ts#L319-L392)
- [backend/src/utils/encryption.ts:19-47](file://backend/src/utils/encryption.ts#L19-L47)
- [frontend/src/services/apiClient.ts:16-71](file://frontend/src/services/apiClient.ts#L16-L71)

**Section sources**
- [backend/package.json:1-60](file://backend/package.json#L1-L60)
- [frontend/package.json:1-45](file://frontend/package.json#L1-L45)

## Performance Considerations
- Use appropriate log levels: lower verbosity in production to reduce I/O overhead.
- Tune MongoDB pool size and timeouts based on workload.
- Monitor Redis connectivity and avoid unnecessary reconnect storms.
- Avoid large payloads in logs; rely on structured logging and redaction.
- For file uploads and analytics, consider background jobs and pagination to prevent blocking requests.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

### Setup Issues

#### Node.js Version Conflicts
- Symptom: Startup fails due to unsupported syntax or engine mismatch.
- Cause: Backend requires Node.js >= 20.
- Resolution:
  - Verify your Node version matches the requirement.
  - Reinstall dependencies after switching versions.
  - Ensure package managers use the correct Node binary.

**Section sources**
- [backend/package.json:7-9](file://backend/package.json#L7-L9)
- [README.md:44-46](file://README.md#L44-L46)

#### Dependency Installation Problems
- Symptom: Build or typecheck fails; modules not found.
- Cause: Stale lockfiles or incompatible toolchain.
- Resolution:
  - Delete lockfiles and reinstall dependencies.
  - Run typecheck and lint before starting the dev server.
  - Confirm scripts match the repository’s package definitions.

**Section sources**
- [backend/package.json:10-19](file://backend/package.json#L10-L19)
- [frontend/package.json:7-14](file://frontend/package.json#L7-L14)
- [README.md:67-74](file://README.md#L67-L74)

#### Environment Variable Configuration Errors
- Symptom: Backend refuses to start with “Invalid environment configuration”.
- Cause: Missing or malformed secrets, invalid URI prefixes, wrong port range, or incorrect origin list.
- Resolution:
  - Validate each required field against the schema.
  - Ensure `MONGO_URI` starts with allowed prefixes or remains empty for standalone mode.
  - Ensure `REDIS_URL` starts with allowed prefixes or remains empty for standalone mode.
  - Set `CORS_ORIGIN` to include the frontend origin used during development.
  - Provide a 64-character hex `TOKEN_ENCRYPTION_KEY` when storing provider tokens.

**Section sources**
- [backend/src/config/env.ts:26-101](file://backend/src/config/env.ts#L26-L101)

#### Port Conflicts
- Symptom: Backend or frontend fails to bind to its expected port.
- Cause: Another process occupies the port.
- Resolution:
  - Backend defaults to port 5001; frontend defaults to port 5173.
  - Change ports in environment or configuration files if needed.
  - Kill conflicting processes or adjust proxy target in Vite config.

**Section sources**
- [backend/src/config/env.ts:28](file://backend/src/config/env.ts#L28)
- [frontend/vite.config.ts:7-15](file://frontend/vite.config.ts#L7-L15)
- [README.md:55-65](file://README.md#L55-L65)

### Backend Debugging

#### Log Analysis
- Enable debug-level logs temporarily to capture detailed traces.
- Look for structured entries containing `requestId`, `method`, `path`, and `statusCode`.
- Sensitive fields are automatically redacted; do not expect raw tokens in logs.

**Section sources**
- [backend/src/config/logger.ts:1-25](file://backend/src/config/logger.ts#L1-L25)
- [backend/src/middleware/errorHandler.ts:38-50](file://backend/src/middleware/errorHandler.ts#L38-L50)

#### Error Handler Inspection
- Not-found routes return a standardized error with route details.
- Validation errors include path and message arrays.
- Malformed JSON bodies return a specific code and message.
- Non-production responses may include raw error messages; production hides internals.

**Section sources**
- [backend/src/middleware/errorHandler.ts:6-62](file://backend/src/middleware/errorHandler.ts#L6-L62)

#### Database Connectivity Problems
- Symptom: Authentication or cloud operations fail with service unavailable.
- Cause: MongoDB not running or `MONGO_URI` misconfigured.
- Resolution:
  - Confirm `MONGO_URI` is set correctly or leave empty for standalone mode.
  - Check connection logs for “connected” or “disconnected”.
  - Ensure network reachability and credentials.

**Section sources**
- [backend/src/config/database.ts:22-63](file://backend/src/config/database.ts#L22-L63)
- [backend/src/services/auth.service.ts:49-55](file://backend/src/services/auth.service.ts#L49-L55)

#### Redis Connectivity Problems
- Symptom: Features relying on Redis behave unexpectedly.
- Cause: `REDIS_URL` misconfigured or Redis unreachable.
- Resolution:
  - Confirm `REDIS_URL` prefix and network access.
  - Check logs for “Redis connected” or runtime errors.
  - Use standalone mode by leaving `REDIS_URL` empty if not needed.

**Section sources**
- [backend/src/config/redis.ts:13-59](file://backend/src/config/redis.ts#L13-L59)

#### Authentication Failures
- Symptom: Protected endpoints return unauthorized or forbidden.
- Cause: Missing or invalid Bearer token, expired token, or insufficient role.
- Resolution:
  - Ensure the frontend attaches the access token in the Authorization header.
  - Refresh tokens via the refresh endpoint when needed.
  - Verify roles for restricted endpoints.

**Section sources**
- [backend/src/middleware/auth.ts:14-68](file://backend/src/middleware/auth.ts#L14-L68)
- [backend/src/services/auth.service.ts:100-165](file://backend/src/services/auth.service.ts#L100-L165)

### Frontend Troubleshooting

#### Browser Compatibility Issues
- Symptom: UI features fail in older browsers.
- Cause: Modern JavaScript APIs or CSS features.
- Resolution:
  - Use a modern browser aligned with the project’s toolchain.
  - Review polyfills and transpilation settings if extending the build.

[No sources needed since this section provides general guidance]

#### CORS Errors
- Symptom: Network requests blocked by CORS policy.
- Cause: Frontend origin not allowed by backend CORS configuration.
- Resolution:
  - Add the frontend origin to `CORS_ORIGIN`.
  - During development, confirm Vite proxy targets the backend port.

**Section sources**
- [backend/src/config/env.ts:38](file://backend/src/config/env.ts#L38)
- [frontend/vite.config.ts:7-15](file://frontend/vite.config.ts#L7-L15)

#### Authentication Failures
- Symptom: API calls return unauthorized or network errors.
- Cause: Missing access token, expired session, or backend unreachable.
- Resolution:
  - Ensure the access token is set in memory before requests.
  - Call the refresh endpoint to obtain a new access token.
  - Verify the backend is running and reachable.

**Section sources**
- [frontend/src/services/apiClient.ts:25-30](file://frontend/src/services/apiClient.ts#L25-L30)
- [frontend/src/services/authService.ts:22-34](file://frontend/src/services/authService.ts#L22-L34)

#### API Integration Problems
- Symptom: Normalized errors show NETWORK_ERROR or CLIENT_ERROR.
- Cause: Backend down, proxy misconfiguration, or malformed response.
- Resolution:
  - Confirm the Vite proxy target points to the backend port.
  - Inspect normalized error codes and messages.
  - Validate request payloads against backend schemas.

**Section sources**
- [frontend/src/services/apiClient.ts:40-71](file://frontend/src/services/apiClient.ts#L40-L71)
- [frontend/vite.config.ts:7-15](file://frontend/vite.config.ts#L7-L15)

### OAuth Troubleshooting

#### Provider Connections
- Symptom: Cannot initiate OAuth flow or credentials missing.
- Cause: Provider client ID/secret/redirect URI not configured.
- Resolution:
  - Configure provider-specific environment variables.
  - Ensure redirect URIs match provider console settings.
  - Use the connections endpoint to inspect missing keys.

**Section sources**
- [backend/src/services/cloudOAuth.service.ts:145-223](file://backend/src/services/cloudOAuth.service.ts#L145-L223)
- [backend/src/services/cloudOAuth.service.ts:319-392](file://backend/src/services/cloudOAuth.service.ts#L319-L392)

#### Token Refresh Issues
- Symptom: Refresh fails or connection marked expired.
- Cause: Invalid refresh token or provider error.
- Resolution:
  - Re-authorize the provider to obtain a fresh refresh token.
  - Inspect last error code and connection status.
  - Retry refresh only after resolving provider-side issues.

**Section sources**
- [backend/src/services/cloudOAuth.service.ts:584-664](file://backend/src/services/cloudOAuth.service.ts#L584-L664)

#### Permission Problems
- Symptom: Operations fail due to missing scopes or unsupported capabilities.
- Cause: Provider does not grant required permissions or adapter lacks capability.
- Resolution:
  - Adjust provider app scopes to least privilege but sufficient for operations.
  - Check adapter capability flags and error messages.

**Section sources**
- [backend/src/providers/BaseCloudProvider.ts:128-189](file://backend/src/providers/BaseCloudProvider.ts#L128-L189)
- [backend/src/services/cloudOAuth.service.ts:319-392](file://backend/src/services/cloudOAuth.service.ts#L319-L392)

### Performance Troubleshooting

#### Memory Leaks
- Symptom: Increasing memory usage over time.
- Cause: Long-lived caches or unclosed resources.
- Resolution:
  - Review in-memory maps for OAuth states and active connections.
  - Ensure proper cleanup on disconnect and shutdown.
  - Monitor process metrics and restart gracefully on thresholds.

**Section sources**
- [backend/src/services/cloudOAuth.service.ts:70-72](file://backend/src/services/cloudOAuth.service.ts#L70-L72)
- [backend/src/server.ts:24-57](file://backend/src/server.ts#L24-L57)

#### Slow Query Identification
- Symptom: Endpoints respond slowly under load.
- Cause: Unindexed queries or heavy aggregation.
- Resolution:
  - Profile MongoDB queries and add indexes where appropriate.
  - Reduce payload sizes and paginate results.
  - Use structured logs to correlate slow requests with endpoints.

[No sources needed since this section provides general guidance]

### Diagnostic Commands and Step-by-Step Resolutions

#### Backend Diagnostics
- Verify environment:
  - Start the backend and observe startup logs for validation errors.
  - Check logs for “Invalid environment configuration” and fix reported fields.
- Check dependencies:
  - Confirm MongoDB and Redis logs indicate successful connection or standalone mode.
- Inspect errors:
  - Trigger failing endpoints and review normalized error responses.
- Graceful shutdown:
  - Send SIGTERM/SIGINT and verify dependency teardown logs.

**Section sources**
- [backend/src/config/env.ts:79-99](file://backend/src/config/env.ts#L79-L99)
- [backend/src/config/database.ts:22-63](file://backend/src/config/database.ts#L22-L63)
- [backend/src/config/redis.ts:13-59](file://backend/src/config/redis.ts#L13-L59)
- [backend/src/middleware/errorHandler.ts:10-62](file://backend/src/middleware/errorHandler.ts#L10-L62)
- [backend/src/server.ts:24-74](file://backend/src/server.ts#L24-L74)

#### Frontend Diagnostics
- Verify proxy:
  - Ensure Vite proxy targets the backend port.
- Test API reachability:
  - Open Swagger docs at the backend API base.
- Normalize errors:
  - Inspect normalized error codes in the browser console.

**Section sources**
- [frontend/vite.config.ts:7-15](file://frontend/vite.config.ts#L7-L15)
- [frontend/src/services/apiClient.ts:40-71](file://frontend/src/services/apiClient.ts#L40-L71)
- [README.md:55-57](file://README.md#L55-L57)

#### OAuth Diagnostics
- Validate provider setup:
  - Retrieve provider setup metadata and check missing environment keys.
- Test authorization URL:
  - Generate and open the authorization URL; ensure redirect URI matches provider console.
- Inspect token exchange:
  - On callback, check for token exchange success and encrypted storage.
- Refresh tokens:
  - Attempt manual refresh and review error codes and connection status.

**Section sources**
- [backend/src/services/cloudOAuth.service.ts:145-223](file://backend/src/services/cloudOAuth.service.ts#L145-L223)
- [backend/src/services/cloudOAuth.service.ts:319-392](file://backend/src/services/cloudOAuth.service.ts#L319-L392)
- [backend/src/services/cloudOAuth.service.ts:461-582](file://backend/src/services/cloudOAuth.service.ts#L461-L582)
- [backend/src/services/cloudOAuth.service.ts:584-664](file://backend/src/services/cloudOAuth.service.ts#L584-L664)

## Conclusion
Use this guide to systematically diagnose CloudX issues across environment configuration, backend services, frontend integration, OAuth flows, and performance. Leverage structured logs, normalized error responses, and health checks to pinpoint root causes quickly. For complex scenarios, consult the architecture documentation and community resources.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Community Support and Contribution Guidelines
- Repository README includes setup instructions and development roadmap.
- Architecture documentation outlines system boundaries and future phases.
- For bug reports, include environment details, logs, and steps to reproduce.

**Section sources**
- [README.md:41-86](file://README.md#L41-L86)
- [docs/architecture/SYSTEM_ARCHITECTURE.md:1-478](file://docs/architecture/SYSTEM_ARCHITECTURE.md#L1-L478)