# Backend Architecture Patterns

<cite>
**Referenced Files in This Document**
- [server.ts](file://backend/src/server.ts)
- [app.ts](file://backend/src/app.ts)
- [logger.ts](file://backend/src/config/logger.ts)
- [env.ts](file://backend/src/config/env.ts)
- [errorHandler.ts](file://backend/src/middleware/errorHandler.ts)
- [requestId.ts](file://backend/src/middleware/requestId.ts)
- [security.ts](file://backend/src/middleware/security.ts)
- [index.ts](file://backend/src/routes/index.ts)
- [system.controller.ts](file://backend/src/controllers/system.controller.ts)
- [auth.service.ts](file://backend/src/services/auth.service.ts)
- [User.model.ts](file://backend/src/models/User.model.ts)
- [BaseCloudProvider.ts](file://backend/src/providers/BaseCloudProvider.ts)
- [ProviderRegistry.ts](file://backend/src/providers/ProviderRegistry.ts)
- [ApiError.ts](file://backend/src/utils/ApiError.ts)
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
This document explains CloudX’s backend architecture patterns with a focus on the Express bootstrap process, middleware composition, and a layered MVC-like structure from middleware to routes, controllers, services, models, and provider adapters. It also documents error handling, request ID tracking for distributed tracing, security headers via Helmet, CORS configuration, Pino logging setup, route delegation, dependency injection for testing, graceful shutdown, and performance considerations such as compression, rate limiting, and connection pooling.

## Project Structure
The backend is organized by feature and layer:
- Entry point and server lifecycle live in server.ts.
- Application wiring and middleware stack are defined in app.ts.
- Configuration is centralized under config (environment validation, logger, database, Redis, Swagger).
- Middleware includes authentication, validation, error handling, request ID, and security.
- Routes are grouped by domain and mounted under versioned paths.
- Controllers handle HTTP concerns and delegate to services.
- Services encapsulate business logic and call models or provider adapters.
- Models define Mongoose schemas and types.
- Providers implement cloud storage adapters behind a common interface.
- Utilities include standardized API errors and response helpers.

```mermaid
graph TB
A["server.ts<br/>Bootstrap"] --> B["app.ts<br/>Express App"]
B --> C["middleware/requestId.ts"]
B --> D["middleware/security.ts"]
B --> E["pino-http + logger.ts"]
B --> F["routes/index.ts"]
F --> G["controllers/*"]
G --> H["services/*"]
H --> I["models/*"]
H --> J["providers/*"]
B --> K["middleware/errorHandler.ts"]
```

**Diagram sources**
- [server.ts:1-75](file://backend/src/server.ts#L1-L75)
- [app.ts:1-66](file://backend/src/app.ts#L1-L66)
- [logger.ts:1-25](file://backend/src/config/logger.ts#L1-L25)
- [errorHandler.ts:1-63](file://backend/src/middleware/errorHandler.ts#L1-L63)
- [requestId.ts:1-19](file://backend/src/middleware/requestId.ts#L1-L19)
- [security.ts:1-65](file://backend/src/middleware/security.ts#L1-L65)
- [index.ts:1-39](file://backend/src/routes/index.ts#L1-L39)

**Section sources**
- [server.ts:1-75](file://backend/src/server.ts#L1-L75)
- [app.ts:1-66](file://backend/src/app.ts#L1-L66)

## Core Components
- Express bootstrap: server.ts connects to MongoDB and Redis, creates the app, listens on the configured port, and registers graceful shutdown handlers.
- App factory: app.ts composes middleware, sets up logging, security, JSON parsing, Swagger docs, versioned API router, and global error handlers.
- Logging: logger.ts configures Pino with redaction and ISO timestamps; pino-http integrates with request ID for trace correlation.
- Security: security.ts applies Helmet, CORS allowlist, compression, and rate limiting.
- Request ID: requestId.ts ensures every request has a stable correlation ID propagated across logs and responses.
- Error handling: errorHandler.ts normalizes ApiError, ZodError, and malformed JSON into consistent JSON responses and structured logs.
- Routing: routes/index.ts mounts domain routers under /api/{version} and injects dependencies.
- Controllers: system.controller.ts exposes health, readiness, and system info endpoints using injected dependencies.
- Services: auth.service.ts implements registration, login, refresh, profile, preferences, and activity queries while calling models and token utilities.
- Models: User.model.ts defines schema, indexes, and default values for user data.
- Providers: BaseCloudProvider.ts defines the adapter contract; ProviderRegistry.ts manages registered adapters and capability descriptors.

**Section sources**
- [server.ts:1-75](file://backend/src/server.ts#L1-L75)
- [app.ts:1-66](file://backend/src/app.ts#L1-L66)
- [logger.ts:1-25](file://backend/src/config/logger.ts#L1-L25)
- [security.ts:1-65](file://backend/src/middleware/security.ts#L1-L65)
- [requestId.ts:1-19](file://backend/src/middleware/requestId.ts#L1-L19)
- [errorHandler.ts:1-63](file://backend/src/middleware/errorHandler.ts#L1-L63)
- [index.ts:1-39](file://backend/src/routes/index.ts#L1-L39)
- [system.controller.ts:1-113](file://backend/src/controllers/system.controller.ts#L1-L113)
- [auth.service.ts:1-221](file://backend/src/services/auth.service.ts#L1-L221)
- [User.model.ts:1-60](file://backend/src/models/User.model.ts#L1-L60)
- [BaseCloudProvider.ts:1-190](file://backend/src/providers/BaseCloudProvider.ts#L1-L190)
- [ProviderRegistry.ts:1-95](file://backend/src/providers/ProviderRegistry.ts#L1-L95)

## Architecture Overview
The application follows a layered pattern:
- HTTP layer: Express app with middleware for request ID, security, logging, and parsing.
- Routing layer: Versioned API router delegates to domain-specific route modules.
- Controller layer: Controllers translate HTTP requests/responses and call services.
- Service layer: Business logic orchestrates calls to models and provider adapters.
- Data layer: Mongoose models interact with MongoDB.
- Integration layer: Provider adapters abstract external cloud storage APIs through a shared contract.

```mermaid
sequenceDiagram
participant Client as "HTTP Client"
participant Server as "Express server.ts"
participant App as "Express app.ts"
participant MW as "Middleware Stack"
participant Router as "routes/index.ts"
participant Ctrl as "Controllers"
participant Svc as "Services"
participant Model as "Models"
participant Prov as "Providers"
Client->>Server : "HTTP Request"
Server->>App : "createApp(config)"
App->>MW : "Apply requestId, security, pinoHttp"
MW-->>App : "req.id, res.locals.requestId"
App->>Router : "Mount /api/{version}"
Router->>Ctrl : "Route handler"
Ctrl->>Svc : "Business operation"
Svc->>Model : "Mongoose query/update"
Svc->>Prov : "Adapter call (optional)"
Svc-->>Ctrl : "Result"
Ctrl-->>Client : "JSON Response"
Note over MW,Client : "Request ID included in logs and response"
```

**Diagram sources**
- [server.ts:1-75](file://backend/src/server.ts#L1-L75)
- [app.ts:1-66](file://backend/src/app.ts#L1-L66)
- [index.ts:1-39](file://backend/src/routes/index.ts#L1-L39)
- [system.controller.ts:1-113](file://backend/src/controllers/system.controller.ts#L1-L113)
- [auth.service.ts:1-221](file://backend/src/services/auth.service.ts#L1-L221)
- [User.model.ts:1-60](file://backend/src/models/User.model.ts#L1-L60)
- [BaseCloudProvider.ts:1-190](file://backend/src/providers/BaseCloudProvider.ts#L1-L190)

## Detailed Component Analysis

### Express Bootstrap Process in server.ts
- Connects to MongoDB and Redis before starting the HTTP server.
- Creates the Express app via createApp with environment configuration.
- Logs startup details including port, environment, API base path, and docs URL.
- Registers graceful shutdown handlers for SIGINT, SIGTERM, unhandled rejections, and uncaught exceptions.
- Ensures all dependencies are closed concurrently and exits with appropriate codes.

```mermaid
flowchart TD
Start(["Process Start"]) --> InitDeps["Connect Database + Redis"]
InitDeps --> CreateApp["Create Express App"]
CreateApp --> Listen["Listen on PORT"]
Listen --> LogStart["Log Startup Info"]
LogStart --> WaitSignals{"Signal Received?"}
WaitSignals --> |SIGINT/SIGTERM| Shutdown["Graceful Shutdown"]
WaitSignals --> |Unhandled| HandleUnhandled["Log and Shutdown"]
Shutdown --> CloseDeps["Close DB + Redis"]
CloseDeps --> Exit["Exit Process"]
```

**Diagram sources**
- [server.ts:1-75](file://backend/src/server.ts#L1-L75)

**Section sources**
- [server.ts:1-75](file://backend/src/server.ts#L1-L75)

### Middleware Composition in app.ts
- Applies request ID middleware first to ensure correlation IDs exist early.
- Applies security middleware for Helmet, CORS, compression, and rate limiting.
- Integrates pino-http with custom generator that reads req.id and disables auto-logging in tests.
- Parses cookies, JSON, and URL-encoded bodies with size limits.
- Mounts Swagger UI and JSON spec at /api/docs and /api/docs.json.
- Mounts versioned API router under /api/{API_VERSION}.
- Attaches notFoundHandler and createErrorHandler as final catch-all handlers.

```mermaid
flowchart TD
A["Express App"] --> B["requestIdMiddleware"]
B --> C["applySecurityMiddleware"]
C --> D["pinoHttp(logger, genReqId)"]
D --> E["cookieParser + json/url parser"]
E --> F["Swagger Docs"]
F --> G["/api/{version} Router"]
G --> H["notFoundHandler"]
H --> I["createErrorHandler"]
```

**Diagram sources**
- [app.ts:1-66](file://backend/src/app.ts#L1-L66)
- [requestId.ts:1-19](file://backend/src/middleware/requestId.ts#L1-L19)
- [security.ts:1-65](file://backend/src/middleware/security.ts#L1-L65)
- [logger.ts:1-25](file://backend/src/config/logger.ts#L1-L25)
- [errorHandler.ts:1-63](file://backend/src/middleware/errorHandler.ts#L1-L63)

**Section sources**
- [app.ts:1-66](file://backend/src/app.ts#L1-L66)

### Layered MVC-like Structure
- Middleware: request ID, security, validation, and error handling.
- Routes: domain routers mount under /api/{version} and forward to controllers.
- Controllers: system.controller.ts returns health/readiness/system info using injected dependencies.
- Services: auth.service.ts implements auth flows, preference management, and activity queries, calling models and token utilities.
- Models: User.model.ts defines schema, indexes, and defaults.
- Providers: BaseCloudProvider.ts defines the adapter contract; ProviderRegistry.ts manages adapters and capability descriptors.

```mermaid
classDiagram
class SystemController {
+getHealth()
+getReadiness()
+getSystemInfo()
}
class AuthService {
+register()
+login()
+refresh()
+getCurrentProfile()
+updatePreferences()
+getRecentActivity()
}
class UserModel {
+find()
+findOne()
+findById()
+create()
}
class BaseCloudProvider {
+providerKey
+displayName
+authProtocol
+capabilities
+getAccountProfile()
+listFiles()
+uploadFile()
+downloadFile()
+deleteFile()
+renameFile()
+createFolder()
+getStorageQuota()
+searchFiles()
}
class ProviderRegistry {
+register()
+get()
+has()
+listDescriptors()
+clear()
}
SystemController --> ProviderRegistry : "uses"
AuthService --> UserModel : "queries"
ProviderRegistry --> BaseCloudProvider : "manages"
```

**Diagram sources**
- [system.controller.ts:1-113](file://backend/src/controllers/system.controller.ts#L1-L113)
- [auth.service.ts:1-221](file://backend/src/services/auth.service.ts#L1-L221)
- [User.model.ts:1-60](file://backend/src/models/User.model.ts#L1-L60)
- [BaseCloudProvider.ts:1-190](file://backend/src/providers/BaseCloudProvider.ts#L1-L190)
- [ProviderRegistry.ts:1-95](file://backend/src/providers/ProviderRegistry.ts#L1-L95)

**Section sources**
- [system.controller.ts:1-113](file://backend/src/controllers/system.controller.ts#L1-L113)
- [auth.service.ts:1-221](file://backend/src/services/auth.service.ts#L1-L221)
- [User.model.ts:1-60](file://backend/src/models/User.model.ts#L1-L60)
- [BaseCloudProvider.ts:1-190](file://backend/src/providers/BaseCloudProvider.ts#L1-L190)
- [ProviderRegistry.ts:1-95](file://backend/src/providers/ProviderRegistry.ts#L1-L95)

### Error Handling Strategy
- Centralized error handler distinguishes between ApiError, ZodError, and malformed JSON.
- For ApiError, it extracts statusCode, code, message, and optional details.
- For ZodError, it maps issues to a normalized details array.
- For malformed JSON, it returns a specific INVALID_JSON code.
- In non-production environments, raw error messages are exposed for debugging.
- Errors are logged with requestId, method, path, and statusCode; 5xx errors are logged as errors, others as warnings.
- Responses include success flag, error object, and optional requestId.

```mermaid
flowchart TD
Start(["Error Occurs"]) --> TypeCheck{"Error Type?"}
TypeCheck --> |ApiError| UseApi["Use statusCode, code, message, details"]
TypeCheck --> |ZodError| MapIssues["Map issues to details"]
TypeCheck --> |SyntaxError 400 body| InvalidJson["Set INVALID_JSON"]
TypeCheck --> |Other Error| ProdCheck{"Production?"}
ProdCheck --> |No| ExposeMsg["Expose message"]
ProdCheck --> |Yes| DefaultMsg["Use generic message"]
UseApi --> Log["Log with requestId, method, path, statusCode"]
MapIssues --> Log
InvalidJson --> Log
ExposeMsg --> Log
DefaultMsg --> Log
Log --> Respond["Send JSON with success=false and error"]
```

**Diagram sources**
- [errorHandler.ts:1-63](file://backend/src/middleware/errorHandler.ts#L1-L63)
- [ApiError.ts:1-62](file://backend/src/utils/ApiError.ts#L1-L62)

**Section sources**
- [errorHandler.ts:1-63](file://backend/src/middleware/errorHandler.ts#L1-L63)
- [ApiError.ts:1-62](file://backend/src/utils/ApiError.ts#L1-L62)

### Request ID Tracking for Distributed Tracing
- Accepts x-request-id header if present and matches a safe regex; otherwise generates a UUID.
- Stores id on req and requestId on res.locals.
- Sets X-Request-Id response header.
- pino-http uses genReqId to attach requestId to log entries.
- Error handler includes requestId in logs and responses when available.

```mermaid
sequenceDiagram
participant Client as "Client"
participant ReqID as "requestIdMiddleware"
participant Logger as "pinoHttp"
participant Handler as "errorHandler"
Client->>ReqID : "HTTP Request with optional x-request-id"
ReqID-->>Client : "Set X-Request-Id"
ReqID->>Logger : "Attach req.id to context"
Logger-->>Client : "Logs include requestId"
Handler-->>Client : "Responses include requestId when available"
```

**Diagram sources**
- [requestId.ts:1-19](file://backend/src/middleware/requestId.ts#L1-L19)
- [app.ts:1-66](file://backend/src/app.ts#L1-L66)
- [errorHandler.ts:1-63](file://backend/src/middleware/errorHandler.ts#L1-L63)

**Section sources**
- [requestId.ts:1-19](file://backend/src/middleware/requestId.ts#L1-L19)
- [app.ts:1-66](file://backend/src/app.ts#L1-L66)
- [errorHandler.ts:1-63](file://backend/src/middleware/errorHandler.ts#L1-L63)

### Security Headers via Helmet and CORS Configuration
- Disables x-powered-by and trusts proxy for accurate client IP.
- Enables Helmet but disables content security policy to support Swagger UI inline scripts.
- Configures CORS with an allowlist derived from allowedOrigins, credentials enabled, explicit methods and headers, and exposed headers including X-Request-Id.
- Rejects disallowed origins with a forbidden ApiError.

```mermaid
flowchart TD
A["applySecurityMiddleware"] --> B["Disable x-powered-by + trust proxy"]
B --> C["Helmet (CSP disabled)"]
C --> D["CORS with allowlist + headers"]
D --> E["Compression"]
E --> F["Rate Limiter on /api"]
```

**Diagram sources**
- [security.ts:1-65](file://backend/src/middleware/security.ts#L1-L65)

**Section sources**
- [security.ts:1-65](file://backend/src/middleware/security.ts#L1-L65)

### Pino Logging Setup
- Logger name set to cloudx-api with level from env or silent in test mode.
- Redacts sensitive fields like authorization headers, cookies, tokens, and passwords.
- Uses ISO timestamp function for consistent log formatting.
- pino-http integrates with this logger and attaches request ID via genReqId.

```mermaid
flowchart TD
A["Pino Logger"] --> B["Level from env/test"]
B --> C["Redact sensitive paths"]
C --> D["ISO Timestamps"]
D --> E["pinoHttp integration"]
```

**Diagram sources**
- [logger.ts:1-25](file://backend/src/config/logger.ts#L1-L25)
- [app.ts:1-66](file://backend/src/app.ts#L1-L66)

**Section sources**
- [logger.ts:1-25](file://backend/src/config/logger.ts#L1-L25)
- [app.ts:1-66](file://backend/src/app.ts#L1-L66)

### Route Delegation to Controllers and Services
- createApiRouter mounts domain routers under /api/{version}:
  - / -> system routes
  - /auth -> auth routes
  - /clouds -> cloud routes
  - /files -> file routes
  - /analytics -> analytics routes
  - /assistant -> assistant routes
- Dependencies are injected per router, enabling modular composition and testability.
- Controllers use injected dependencies (config, status checkers, registry) to respond without tight coupling.

```mermaid
flowchart TD
A["createApiRouter"] --> B["/ -> createSystemRoutes"]
A --> C["/auth -> createAuthRoutes"]
A --> D["/clouds -> createCloudRoutes"]
A --> E["/files -> createFileRoutes"]
A --> F["/analytics -> createAnalyticsRoutes"]
A --> G["/assistant -> createAssistantRoutes"]
```

**Diagram sources**
- [index.ts:1-39](file://backend/src/routes/index.ts#L1-L39)

**Section sources**
- [index.ts:1-39](file://backend/src/routes/index.ts#L1-L39)
- [system.controller.ts:1-113](file://backend/src/controllers/system.controller.ts#L1-L113)

### Services Calling Models and Provider Adapters
- Auth service validates database connectivity, performs bcrypt hashing/comparison, persists user and preferences, logs activity, and issues tokens.
- Models provide Mongoose operations for users, preferences, and activity logs.
- Provider adapters implement a common contract for listing, uploading, downloading, deleting, renaming, creating folders, quota reporting, and searching files.
- ProviderRegistry manages adapters, enforces capability assertions, and lists descriptors with integration status.

```mermaid
sequenceDiagram
participant Ctrl as "Controller"
participant Svc as "AuthService"
participant Model as "UserModel"
participant Prov as "BaseCloudProvider"
Ctrl->>Svc : "register/login/refresh/profile/preferences/activity"
Svc->>Model : "Query/create/update"
Svc->>Prov : "Optional adapter calls"
Svc-->>Ctrl : "DTOs and tokens"
```

**Diagram sources**
- [auth.service.ts:1-221](file://backend/src/services/auth.service.ts#L1-L221)
- [User.model.ts:1-60](file://backend/src/models/User.model.ts#L1-L60)
- [BaseCloudProvider.ts:1-190](file://backend/src/providers/BaseCloudProvider.ts#L1-L190)

**Section sources**
- [auth.service.ts:1-221](file://backend/src/services/auth.service.ts#L1-L221)
- [User.model.ts:1-60](file://backend/src/models/User.model.ts#L1-L60)
- [BaseCloudProvider.ts:1-190](file://backend/src/providers/BaseCloudProvider.ts#L1-L190)
- [ProviderRegistry.ts:1-95](file://backend/src/providers/ProviderRegistry.ts#L1-L95)

### Dependency Injection for Testing and Modular Composition
- createApp accepts optional systemDeps and authDeps, merging them with config.
- createApiRouter accepts per-domain deps (systemDeps, authDeps, cloudDeps, fileDeps, analyticsDeps, assistantDeps).
- Controllers and services accept optional factories or instances (e.g., getDbStatus, getCacheStatus, registry, userModel, preferenceModel, activityModel, isDbConnected).
- This design enables swapping implementations in tests and isolating components.

```mermaid
flowchart TD
A["createApp(options)"] --> B["Merge config + systemDeps + authDeps"]
B --> C["createApiRouter({ ...deps })"]
C --> D["createSystemRoutes(systemDeps)"]
C --> E["createAuthRoutes(authDeps)"]
D --> F["createSystemController({...})"]
E --> G["createAuthService({...})"]
```

**Diagram sources**
- [app.ts:1-66](file://backend/src/app.ts#L1-L66)
- [index.ts:1-39](file://backend/src/routes/index.ts#L1-L39)
- [system.controller.ts:1-113](file://backend/src/controllers/system.controller.ts#L1-L113)
- [auth.service.ts:1-221](file://backend/src/services/auth.service.ts#L1-L221)

**Section sources**
- [app.ts:1-66](file://backend/src/app.ts#L1-L66)
- [index.ts:1-39](file://backend/src/routes/index.ts#L1-L39)
- [system.controller.ts:1-113](file://backend/src/controllers/system.controller.ts#L1-L113)
- [auth.service.ts:1-221](file://backend/src/services/auth.service.ts#L1-L221)

### Practical Examples

#### Middleware Registration
- Request ID middleware is applied first to ensure correlation IDs.
- Security middleware applies Helmet, CORS, compression, and rate limiting.
- pino-http integrates with the logger and request ID.
- JSON and URL parsers have size limits.
- Not found and error handlers are attached last.

**Section sources**
- [app.ts:1-66](file://backend/src/app.ts#L1-L66)
- [security.ts:1-65](file://backend/src/middleware/security.ts#L1-L65)
- [requestId.ts:1-19](file://backend/src/middleware/requestId.ts#L1-L19)
- [logger.ts:1-25](file://backend/src/config/logger.ts#L1-L25)
- [errorHandler.ts:1-63](file://backend/src/middleware/errorHandler.ts#L1-L63)

#### Route Mounting Under Versioned Paths
- The API router is mounted under /api/{API_VERSION}.
- Domain routers are mounted under subpaths: /, /auth, /clouds, /files, /analytics, /assistant.

**Section sources**
- [app.ts:1-66](file://backend/src/app.ts#L1-L66)
- [index.ts:1-39](file://backend/src/routes/index.ts#L1-L39)

#### Graceful Shutdown Handling
- SIGINT and SIGTERM trigger shutdown that closes the HTTP server and disconnects database and Redis.
- Unhandled promise rejections and uncaught exceptions are logged and trigger shutdown.
- A timeout forces exit if teardown exceeds the configured duration.

**Section sources**
- [server.ts:1-75](file://backend/src/server.ts#L1-L75)

## Dependency Analysis
- server.ts depends on app.ts, database config, Redis config, env, and logger.
- app.ts depends on middleware, logger, env, swagger config, and routes.
- routes depend on controllers and services via dependency injection.
- controllers depend on services and providers registry.
- services depend on models and token utilities.
- providers depend on BaseCloudProvider contract and individual implementations.

```mermaid
graph LR
Server["server.ts"] --> App["app.ts"]
App --> MW["middleware/*"]
App --> Routes["routes/index.ts"]
Routes --> Controllers["controllers/*"]
Controllers --> Services["services/*"]
Services --> Models["models/*"]
Services --> Providers["providers/*"]
```

**Diagram sources**
- [server.ts:1-75](file://backend/src/server.ts#L1-L75)
- [app.ts:1-66](file://backend/src/app.ts#L1-L66)
- [index.ts:1-39](file://backend/src/routes/index.ts#L1-L39)
- [system.controller.ts:1-113](file://backend/src/controllers/system.controller.ts#L1-L113)
- [auth.service.ts:1-221](file://backend/src/services/auth.service.ts#L1-L221)
- [User.model.ts:1-60](file://backend/src/models/User.model.ts#L1-L60)
- [BaseCloudProvider.ts:1-190](file://backend/src/providers/BaseCloudProvider.ts#L1-L190)

**Section sources**
- [server.ts:1-75](file://backend/src/server.ts#L1-L75)
- [app.ts:1-66](file://backend/src/app.ts#L1-L66)
- [index.ts:1-39](file://backend/src/routes/index.ts#L1-L39)

## Performance Considerations
- Compression: Enabled globally via compression middleware to reduce payload sizes.
- Rate Limiting: Applied to /api with configurable window and max; development mode increases limits for convenience.
- Connection Pooling: MongoDB and Redis connections are established once during bootstrap; reuse pooled connections throughout the process lifecycle.
- Body Parsing Limits: JSON and URL-encoded bodies limited to 1mb to prevent oversized payloads.
- Logging Overhead: Auto-logging disabled in test mode; Pino redaction minimizes sensitive data exposure and overhead.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Validation Errors: ZodError is mapped to a 400 VALIDATION_ERROR with normalized details.
- Malformed JSON: SyntaxError with status 400 and body results in INVALID_JSON.
- Not Found: notFoundHandler throws ROUTE_NOT_FOUND which is handled centrally.
- Production vs Development: Non-production exposes raw error messages; production uses generic messages.
- Request Correlation: Ensure x-request-id is passed to correlate logs and responses.
- Environment Validation: Invalid environment variables throw descriptive errors at startup.

**Section sources**
- [errorHandler.ts:1-63](file://backend/src/middleware/errorHandler.ts#L1-L63)
- [ApiError.ts:1-62](file://backend/src/utils/ApiError.ts#L1-L62)
- [env.ts:1-102](file://backend/src/config/env.ts#L1-L102)

## Conclusion
CloudX’s backend follows a clear, layered architecture with strong separation of concerns. The Express bootstrap establishes dependencies and lifecycle management, while app.ts composes middleware for security, logging, and error handling. Routes delegate to controllers, which call services that orchestrate models and provider adapters. Dependency injection supports modularity and testability. Robust error handling, request ID tracking, Helmet, CORS, and Pino logging contribute to reliability and observability. Performance is addressed through compression, rate limiting, and connection reuse.