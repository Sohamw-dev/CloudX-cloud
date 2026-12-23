# Backend Architecture

<cite>
**Referenced Files in This Document**
- [server.ts](file://backend/src/server.ts)
- [app.ts](file://backend/src/app.ts)
- [logger.ts](file://backend/src/config/logger.ts)
- [env.ts](file://backend/src/config/env.ts)
- [security.ts](file://backend/src/middleware/security.ts)
- [requestId.ts](file://backend/src/middleware/requestId.ts)
- [errorHandler.ts](file://backend/src/middleware/errorHandler.ts)
- [index.ts](file://backend/src/routes/index.ts)
- [auth.routes.ts](file://backend/src/routes/auth.routes.ts)
- [system.routes.ts](file://backend/src/routes/system.routes.ts)
- [auth.controller.ts](file://backend/src/controllers/auth.controller.ts)
- [auth.service.ts](file://backend/src/services/auth.service.ts)
- [ApiError.ts](file://backend/src/utils/ApiError.ts)
- [validate.ts](file://backend/src/middleware/validate.ts)
- [ProviderRegistry.ts](file://backend/src/providers/ProviderRegistry.ts)
- [package.json](file://backend/package.json)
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

## Introduction
This document explains the CloudX backend architecture with a focus on the Express.js bootstrap, middleware composition, layered MVC-like structure, security chain, structured logging, lifecycle management, and dependency injection patterns. It is designed to be accessible to both developers and technical stakeholders.

## Project Structure
The backend follows a feature-oriented layout under backend/src:
- Entry point and application bootstrap: server.ts, app.ts
- Configuration: config/env.ts, config/logger.ts
- Middleware: middleware/security.ts, middleware/requestId.ts, middleware/errorHandler.ts, middleware/validate.ts
- Routes: routes/index.ts, routes/auth.routes.ts, routes/system.routes.ts
- Controllers: controllers/auth.controller.ts
- Services: services/auth.service.ts
- Utilities: utils/ApiError.ts
- Provider adapters: providers/ProviderRegistry.ts and provider implementations

```mermaid
graph TB
A["server.ts"] --> B["app.ts"]
B --> C["middleware/requestId.ts"]
B --> D["middleware/security.ts"]
B --> E["routes/index.ts"]
E --> F["routes/auth.routes.ts"]
E --> G["routes/system.routes.ts"]
F --> H["controllers/auth.controller.ts"]
H --> I["services/auth.service.ts"]
B --> J["config/logger.ts"]
B --> K["config/env.ts"]
I --> L["utils/ApiError.ts"]
M["providers/ProviderRegistry.ts"] -. "used by system info" .-> G
```

**Diagram sources**
- [server.ts:1-75](file://backend/src/server.ts#L1-L75)
- [app.ts:1-66](file://backend/src/app.ts#L1-L66)
- [index.ts:1-39](file://backend/src/routes/index.ts#L1-L39)
- [auth.routes.ts:1-132](file://backend/src/routes/auth.routes.ts#L1-L132)
- [system.routes.ts:1-54](file://backend/src/routes/system.routes.ts#L1-L54)
- [auth.controller.ts:1-121](file://backend/src/controllers/auth.controller.ts#L1-L121)
- [auth.service.ts:1-221](file://backend/src/services/auth.service.ts#L1-L221)
- [logger.ts:1-25](file://backend/src/config/logger.ts#L1-L25)
- [env.ts:1-102](file://backend/src/config/env.ts#L1-L102)
- [ApiError.ts:1-62](file://backend/src/utils/ApiError.ts#L1-L62)
- [ProviderRegistry.ts:1-95](file://backend/src/providers/ProviderRegistry.ts#L1-L95)

**Section sources**
- [server.ts:1-75](file://backend/src/server.ts#L1-L75)
- [app.ts:1-66](file://backend/src/app.ts#L1-L66)
- [index.ts:1-39](file://backend/src/routes/index.ts#L1-L39)

## Core Components
- Application bootstrap: server.ts initializes dependencies (database, Redis), creates the Express app via app.ts, starts listening, and registers graceful shutdown handlers.
- App factory: app.ts composes middleware (request ID, security, Pino HTTP logging, cookies, JSON parsing), mounts Swagger docs, and wires API routes under /api/{version}.
- Security middleware: security.ts applies Helmet headers, CORS allowlist, compression, and rate limiting for /api.
- Request ID tracking: requestId.ts ensures every request has a stable correlation ID propagated to logs and responses.
- Error handling: errorHandler.ts normalizes ApiError and ZodError into consistent JSON responses and logs errors with request context.
- Validation: validate.ts parses and validates request inputs using Zod schemas and enriches req.validated.
- Dependency injection: createApp accepts optional deps; route factories accept controller/service dependencies; services accept model and config dependencies.

Key configuration:
- env.ts validates environment variables, derives allowedOrigins, and exposes flags like isProduction and isTest.
- logger.ts configures Pino with redaction rules for sensitive fields and ISO timestamps.

**Section sources**
- [server.ts:1-75](file://backend/src/server.ts#L1-L75)
- [app.ts:1-66](file://backend/src/app.ts#L1-L66)
- [security.ts:1-65](file://backend/src/middleware/security.ts#L1-L65)
- [requestId.ts:1-19](file://backend/src/middleware/requestId.ts#L1-L19)
- [errorHandler.ts:1-63](file://backend/src/middleware/errorHandler.ts#L1-L63)
- [validate.ts:1-57](file://backend/src/middleware/validate.ts#L1-L57)
- [env.ts:1-102](file://backend/src/config/env.ts#L1-L102)
- [logger.ts:1-25](file://backend/src/config/logger.ts#L1-L25)

## Architecture Overview
The backend uses an Express-based MVC-like layering:
- Bootstrap: server.ts bootstraps runtime and lifecycle.
- App composition: app.ts wires global middleware and routes.
- Routing: routes/index.ts aggregates domain routers under /api/v1.
- Controllers: thin layers that translate HTTP to service calls.
- Services: business logic, data access, and token operations.
- Providers: adapter registry for cloud integrations.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Server as "Express Server"
participant App as "createApp()"
participant Sec as "Security Middleware"
participant ReqID as "Request ID"
participant Logger as "Pino HTTP"
participant Router as "API Router"
participant Ctrl as "Controller"
participant Svc as "Service"
participant DB as "MongoDB"
Client->>Server : HTTP Request
Server->>App : createApp()
App->>ReqID : attach X-Request-Id
App->>Sec : helmet + cors + compression + rateLimit
App->>Logger : pino-http with req.id
App->>Router : mount /api/v1
Router->>Ctrl : route handler
Ctrl->>Svc : business call
Svc->>DB : query/update
DB-->>Svc : result
Svc-->>Ctrl : DTO
Ctrl-->>Client : JSON response
```

**Diagram sources**
- [server.ts:1-75](file://backend/src/server.ts#L1-L75)
- [app.ts:1-66](file://backend/src/app.ts#L1-L66)
- [security.ts:1-65](file://backend/src/middleware/security.ts#L1-L65)
- [requestId.ts:1-19](file://backend/src/middleware/requestId.ts#L1-L19)
- [index.ts:1-39](file://backend/src/routes/index.ts#L1-L39)
- [auth.controller.ts:1-121](file://backend/src/controllers/auth.controller.ts#L1-L121)
- [auth.service.ts:1-221](file://backend/src/services/auth.service.ts#L1-L221)

## Detailed Component Analysis

### Bootstrap and Lifecycle
- server.ts connects MongoDB and Redis, creates the app, listens on PORT, and handles SIGINT/SIGTERM/unhandledRejection/uncaughtException for graceful shutdown.
- Graceful shutdown closes the HTTP server, disconnects database and Redis, and exits with appropriate codes.

```mermaid
flowchart TD
Start(["Process start"]) --> InitDeps["Connect DB and Redis"]
InitDeps --> CreateApp["createApp({ config })"]
CreateApp --> Listen["Listen on PORT"]
Listen --> Ready(["Server ready"])
Ready --> Signals{"SIGINT/SIGTERM?"}
Signals --> |Yes| CloseServer["Close HTTP server"]
CloseServer --> Teardown["Disconnect DB and Redis"]
Teardown --> Exit(["Exit process"])
Signals --> |No| Ready
```

**Diagram sources**
- [server.ts:1-75](file://backend/src/server.ts#L1-L75)

**Section sources**
- [server.ts:1-75](file://backend/src/server.ts#L1-L75)

### App Composition and Middleware Chain
- app.ts constructs the Express app without binding a port, enabling testability.
- Middleware order:
  - Request ID enrichment
  - Security (Helmet, CORS, compression, rate limit)
  - Pino HTTP logging with correlation ID
  - Cookie parser and JSON/urlencoded parsers
  - Swagger docs endpoints
  - API routes under /api/{API_VERSION}
  - Not found and error handlers

```mermaid
flowchart LR
A["Request"] --> B["requestIdMiddleware"]
B --> C["applySecurityMiddleware"]
C --> D["pinoHttp(logger, genReqId)"]
D --> E["cookieParser + json + urlencoded"]
E --> F["/api/docs + swagger-ui"]
F --> G["/api/{version} router"]
G --> H["notFoundHandler"]
H --> I["createErrorHandler"]
```

**Diagram sources**
- [app.ts:1-66](file://backend/src/app.ts#L1-L66)
- [requestId.ts:1-19](file://backend/src/middleware/requestId.ts#L1-L19)
- [security.ts:1-65](file://backend/src/middleware/security.ts#L1-L65)
- [errorHandler.ts:1-63](file://backend/src/middleware/errorHandler.ts#L1-L63)

**Section sources**
- [app.ts:1-66](file://backend/src/app.ts#L1-L66)

### Security Middleware Chain
- Helmet headers enabled with CSP disabled for Swagger UI compatibility.
- CORS configured with explicit origin allowlist from env.allowedOrigins, credentials support, methods, and custom headers including X-Request-Id.
- Compression enabled.
- Rate limiter applied to /api with configurable window and max; returns ApiError.tooManyRequests when exceeded.

```mermaid
flowchart TD
R["Incoming Request"] --> H["Helmet (CSP disabled)"]
H --> C["CORS (origin check, headers, credentials)"]
C --> Z["Compression"]
Z --> L["Rate Limit (/api)"]
L --> Next["Next middleware/router"]
```

**Diagram sources**
- [security.ts:1-65](file://backend/src/middleware/security.ts#L1-L65)

**Section sources**
- [security.ts:1-65](file://backend/src/middleware/security.ts#L1-L65)

### Request ID Tracking
- Accepts X-Request-Id if present and valid; otherwise generates UUID.
- Attaches id to req, stores in res.locals, and sets response header X-Request-Id.
- Used by Pino HTTP to correlate logs per request.

**Section sources**
- [requestId.ts:1-19](file://backend/src/middleware/requestId.ts#L1-L19)
- [app.ts:1-66](file://backend/src/app.ts#L1-L66)

### Logging Configuration and Structured Practices
- Pino configured with name, level, ISO timestamp, and redaction paths for authorization headers, cookies, tokens, and password fields.
- Pino HTTP integrates with the logger and injects request ID into log lines.
- Redaction censor value set to [REDACTED].

**Section sources**
- [logger.ts:1-25](file://backend/src/config/logger.ts#L1-L25)
- [app.ts:1-66](file://backend/src/app.ts#L1-L66)

### Error Handling and Validation
- errorHandler.ts:
  - Normalizes ApiError, ZodError, and malformed JSON syntax errors.
  - Logs with requestId, method, path, statusCode, code.
  - Returns standardized JSON with success=false and error details.
- validate.ts:
  - Validates params/query/body against Zod schemas.
  - Stores parsed values in req.validated and replaces req.body when validated.
  - Aggregates validation issues and throws ApiError.badRequest.

```mermaid
flowchart TD
V["validate(schemas)"] --> P["Parse params/query/body"]
P --> OK{"All valid?"}
OK --> |Yes| Next["next()"]
OK --> |No| Err["ApiError.badRequest with issues"]
Err --> EH["errorHandler"]
EH --> Resp["JSON {success:false,error{code,message,details}}"]
```

**Diagram sources**
- [validate.ts:1-57](file://backend/src/middleware/validate.ts#L1-L57)
- [errorHandler.ts:1-63](file://backend/src/middleware/errorHandler.ts#L1-L63)

**Section sources**
- [errorHandler.ts:1-63](file://backend/src/middleware/errorHandler.ts#L1-L63)
- [validate.ts:1-57](file://backend/src/middleware/validate.ts#L1-L57)

### Route Organization under /api/v1
- routes/index.ts aggregates domain routers:
  - / (system)
  - /auth
  - /clouds
  - /files
  - /analytics
  - /assistant
- Mounted at /api/{API_VERSION} by app.ts.

Example registration pattern:
- createApiRouter receives dependency objects per domain and returns an Express Router.
- Each domain router factory creates its controller and applies auth/validation where needed.

**Section sources**
- [index.ts:1-39](file://backend/src/routes/index.ts#L1-L39)
- [app.ts:1-66](file://backend/src/app.ts#L1-L66)

### Authentication Flow Example
- routes/auth.routes.ts defines register, login, refresh, logout, me, preferences, activity.
- Controllers delegate to services; services handle hashing, JWT issuance, user/profile queries, and audit logging.

```mermaid
sequenceDiagram
participant Client as "Client"
participant AuthRoutes as "Auth Routes"
participant AuthCtrl as "Auth Controller"
participant AuthService as "Auth Service"
participant TokenSvc as "Token Service"
participant DB as "MongoDB"
Client->>AuthRoutes : POST /auth/login
AuthRoutes->>AuthCtrl : login(req,res)
AuthCtrl->>AuthService : login(body, meta)
AuthService->>DB : find user by email
DB-->>AuthService : user
AuthService->>TokenSvc : issueTokenPair(payload, config)
TokenSvc-->>AuthService : accessToken, refreshToken
AuthService-->>AuthCtrl : {user, accessToken, refreshToken}
AuthCtrl-->>Client : Set HttpOnly cookie + JSON response
```

**Diagram sources**
- [auth.routes.ts:1-132](file://backend/src/routes/auth.routes.ts#L1-L132)
- [auth.controller.ts:1-121](file://backend/src/controllers/auth.controller.ts#L1-L121)
- [auth.service.ts:1-221](file://backend/src/services/auth.service.ts#L1-L221)

**Section sources**
- [auth.routes.ts:1-132](file://backend/src/routes/auth.routes.ts#L1-L132)
- [auth.controller.ts:1-121](file://backend/src/controllers/auth.controller.ts#L1-L121)
- [auth.service.ts:1-221](file://backend/src/services/auth.service.ts#L1-L221)

### Dependency Injection Patterns
- createApp accepts optional config, systemDeps, and authDeps to decouple tests and runtime wiring.
- Route factories accept domain-specific deps (e.g., SystemControllerDeps, AuthServiceDeps).
- Services accept model overrides and helper functions (e.g., isDbConnected) for testability.

Examples:
- app.ts passes config and merged deps to createApiRouter.
- routes/index.ts forwards deps to each domain router.
- services/auth.service.ts accepts userModel, preferenceModel, activityModel, and isDbConnected.

**Section sources**
- [app.ts:1-66](file://backend/src/app.ts#L1-L66)
- [index.ts:1-39](file://backend/src/routes/index.ts#L1-L39)
- [auth.service.ts:1-221](file://backend/src/services/auth.service.ts#L1-L221)

### Provider Adapters and Registry
- ProviderRegistry manages cloud provider adapters, provides descriptors, and exposes get/list capabilities.
- Descriptors include integration status based on credentials and OAuth implementation.

```mermaid
classDiagram
class BaseCloudProvider {
+providerKey
+getProviderInfo()
}
class GoogleDriveProvider
class OneDriveProvider
class DropboxProvider
class ICloudProvider
class ProviderRegistry {
-adapters Map
+register(adapter)
+get(key)
+has(key)
+listDescriptors(config)
+clear()
}
ProviderRegistry --> BaseCloudProvider : "stores"
GoogleDriveProvider --|> BaseCloudProvider
OneDriveProvider --|> BaseCloudProvider
DropboxProvider --|> BaseCloudProvider
ICloudProvider --|> BaseCloudProvider
```

**Diagram sources**
- [ProviderRegistry.ts:1-95](file://backend/src/providers/ProviderRegistry.ts#L1-L95)

**Section sources**
- [ProviderRegistry.ts:1-95](file://backend/src/providers/ProviderRegistry.ts#L1-L95)

## Dependency Analysis
- Runtime dependencies are declared in package.json and include express, helmet, cors, compression, express-rate-limit, pino, pino-http, mongoose, ioredis, jwt, zod, and swagger tooling.
- The app depends on:
  - Environment configuration (env.ts)
  - Structured logging (logger.ts)
  - Security middleware (security.ts)
  - Request ID (requestId.ts)
  - Error handling (errorHandler.ts)
  - Validation (validate.ts)
  - Route aggregation (routes/index.ts)
  - Domain routes (auth, system, etc.)
  - Controllers and services (auth.controller.ts, auth.service.ts)
  - Provider registry (ProviderRegistry.ts)

```mermaid
graph TB
PKG["package.json"] --> EXP["express"]
PKG --> HEL["helmet"]
PKG --> CRS["cors"]
PKG --> CMP["compression"]
PKG --> RL["express-rate-limit"]
PKG --> PINO["pino + pino-http"]
PKG --> MONGO["mongoose"]
PKG --> REDIS["ioredis"]
PKG --> JWT["jsonwebtoken"]
PKG --> ZOD["zod"]
APP["app.ts"] --> SEC["security.ts"]
APP --> REQ["requestId.ts"]
APP --> LOG["logger.ts"]
APP --> ENV["env.ts"]
ROUTES["routes/index.ts"] --> AUTHR["auth.routes.ts"]
ROUTES --> SYSR["system.routes.ts"]
CTRL["auth.controller.ts"] --> SVC["auth.service.ts"]
SVC --> MONGO
SVC --> JWT
```

**Diagram sources**
- [package.json:1-60](file://backend/package.json#L1-L60)
- [app.ts:1-66](file://backend/src/app.ts#L1-L66)
- [security.ts:1-65](file://backend/src/middleware/security.ts#L1-L65)
- [requestId.ts:1-19](file://backend/src/middleware/requestId.ts#L1-L19)
- [logger.ts:1-25](file://backend/src/config/logger.ts#L1-L25)
- [env.ts:1-102](file://backend/src/config/env.ts#L1-L102)
- [index.ts:1-39](file://backend/src/routes/index.ts#L1-L39)
- [auth.routes.ts:1-132](file://backend/src/routes/auth.routes.ts#L1-L132)
- [system.routes.ts:1-54](file://backend/src/routes/system.routes.ts#L1-L54)
- [auth.controller.ts:1-121](file://backend/src/controllers/auth.controller.ts#L1-L121)
- [auth.service.ts:1-221](file://backend/src/services/auth.service.ts#L1-L221)

**Section sources**
- [package.json:1-60](file://backend/package.json#L1-L60)

## Performance Considerations
- Use compression to reduce payload sizes.
- Apply rate limiting to protect APIs from abuse.
- Keep middleware minimal and ordered to avoid unnecessary work.
- Validate early with Zod to fail fast on invalid input.
- Avoid heavy operations in middleware; delegate to services.
- Ensure database and Redis connections are healthy before serving traffic.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- If requests return 401/403/404/429/500:
  - Check error responses for code and message from errorHandler.ts.
  - Verify CORS origins and headers in security.ts.
  - Confirm rate limit settings and thresholds.
  - Inspect structured logs for requestId and stack traces.
- For validation failures:
  - Review Zod schemas and ensure body/query/params match expected types.
- For startup failures:
  - Validate environment variables via env.ts schema.
  - Ensure MongoDB and Redis URLs are correct and reachable.

**Section sources**
- [errorHandler.ts:1-63](file://backend/src/middleware/errorHandler.ts#L1-L63)
- [security.ts:1-65](file://backend/src/middleware/security.ts#L1-L65)
- [env.ts:1-102](file://backend/src/config/env.ts#L1-L102)

## Conclusion
CloudX’s backend is built around a clean Express bootstrap, a well-ordered middleware chain, and a layered MVC-like structure that separates concerns across routes, controllers, services, and models. Security, logging, validation, and error handling are consistently applied, while dependency injection enables testable and modular components. The provider registry abstracts cloud integrations behind a uniform interface.