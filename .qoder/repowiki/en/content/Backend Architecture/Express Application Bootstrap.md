# Express Application Bootstrap

<cite>
**Referenced Files in This Document**
- [server.ts](file://backend/src/server.ts)
- [app.ts](file://backend/src/app.ts)
- [database.ts](file://backend/src/config/database.ts)
- [redis.ts](file://backend/src/config/redis.ts)
- [env.ts](file://backend/src/config/env.ts)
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
This document explains how the CloudX backend bootstraps its Express application, initializes MongoDB and Redis, configures dependency injection for environment settings, starts the HTTP server, and implements a robust graceful shutdown with comprehensive error handling. It also covers startup logging details such as port, environment, API base URL, and documentation URL.

## Project Structure
The bootstrap process is centered around a small set of files:
- Entry point that wires dependencies and starts the server
- App factory that builds the Express instance without binding a port
- Configuration modules for environment validation, database, and Redis

```mermaid
graph TB
A["server.ts<br/>Bootstrap entry"] --> B["config/env.ts<br/>Environment validation"]
A --> C["config/database.ts<br/>MongoDB connect/disconnect"]
A --> D["config/redis.ts<br/>Redis connect/disconnect"]
A --> E["app.ts<br/>createApp() factory"]
E --> F["routes/index.ts<br/>API router"]
E --> G["middleware/*<br/>Security, requestId, error handlers"]
E --> H["config/swagger.ts<br/>OpenAPI spec"]
```

**Diagram sources**
- [server.ts:1-75](file://backend/src/server.ts#L1-L75)
- [app.ts:1-66](file://backend/src/app.ts#L1-L66)
- [database.ts:1-64](file://backend/src/config/database.ts#L1-L64)
- [redis.ts:1-60](file://backend/src/config/redis.ts#L1-L60)
- [env.ts:1-102](file://backend/src/config/env.ts#L1-L102)

**Section sources**
- [server.ts:1-75](file://backend/src/server.ts#L1-L75)
- [app.ts:1-66](file://backend/src/app.ts#L1-L66)
- [database.ts:1-64](file://backend/src/config/database.ts#L1-L64)
- [redis.ts:1-60](file://backend/src/config/redis.ts#L1-L60)
- [env.ts:1-102](file://backend/src/config/env.ts#L1-L102)

## Core Components
- Bootstrap entrypoint: Initializes MongoDB and Redis, creates the Express app via createApp(), starts the HTTP server, and registers signal and exception handlers for graceful shutdown.
- App factory: Builds an Express application instance with middleware, OpenAPI docs, and API routes. Accepts configuration through dependency injection.
- Environment configuration: Validates all environment variables using a schema and exposes typed values to the rest of the application.
- Database module: Connects to MongoDB if configured, handles connection events, and provides disconnect and status helpers.
- Redis module: Creates and connects a Redis client when configured, handles errors, and provides disconnect and status helpers.

Key responsibilities:
- Dependency injection pattern passes env into createApp() so the app can use validated configuration without importing it directly.
- Graceful shutdown uses Promise.allSettled to tear down both database and Redis concurrently, logs errors, and exits with appropriate codes.
- Startup logging includes port, environment, API base URL, and documentation URL.

**Section sources**
- [server.ts:1-75](file://backend/src/server.ts#L1-L75)
- [app.ts:1-66](file://backend/src/app.ts#L1-L66)
- [env.ts:1-102](file://backend/src/config/env.ts#L1-L102)
- [database.ts:1-64](file://backend/src/config/database.ts#L1-L64)
- [redis.ts:1-60](file://backend/src/config/redis.ts#L1-L60)

## Architecture Overview
The bootstrap sequence ensures external dependencies are ready before accepting traffic, then sets up lifecycle hooks for safe termination.

```mermaid
sequenceDiagram
participant Proc as "Process"
participant Boot as "server.ts"
participant DB as "config/database.ts"
participant RD as "config/redis.ts"
participant App as "app.ts"
participant Srv as "HTTP Server"
Proc->>Boot : Start process
Boot->>DB : connectDatabase(env.MONGO_URI)
DB-->>Boot : DependencyStatus
Boot->>RD : connectRedis(env.REDIS_URL)
RD-->>Boot : DependencyStatus
Boot->>App : createApp({ config : env })
App-->>Boot : Express app instance
Boot->>Srv : app.listen(PORT, callback)
Srv-->>Boot : Listening
Boot->>Proc : Log port, env, apiBase, docsUrl
Proc->>Boot : SIGINT/SIGTERM/unhandledRejection/uncaughtException
Boot->>Srv : server.close()
Boot->>DB : disconnectDatabase()
Boot->>RD : disconnectRedis()
Boot->>Proc : process.exit(code)
```

**Diagram sources**
- [server.ts:7-74](file://backend/src/server.ts#L7-L74)
- [app.ts:25-65](file://backend/src/app.ts#L25-L65)
- [database.ts:22-50](file://backend/src/config/database.ts#L22-L50)
- [redis.ts:13-44](file://backend/src/config/redis.ts#L13-L44)

## Detailed Component Analysis

### Bootstrap Entry (server.ts)
Responsibilities:
- Initialize MongoDB and Redis connections using environment-provided URIs.
- Create the Express app via createApp() with dependency injection of env.
- Start the HTTP server and log startup information including port, environment, API base URL, and documentation URL.
- Implement graceful shutdown on SIGINT and SIGTERM.
- Use Promise.allSettled to concurrently teardown database and Redis connections.
- Handle unhandled promise rejections and uncaught exceptions by logging and initiating shutdown.
- Ensure timeout-based forced exit using setTimeout().unref() to avoid blocking process exit.

Startup logging:
- Logs include port, NODE_ENV, API base URL (/api/{API_VERSION}), and docs URL (/api/docs).

Graceful shutdown flow:
- Prevents duplicate shutdowns with a flag.
- If server is not listening, immediately tears down dependencies and exits.
- Otherwise, closes the HTTP server, then disconnects database and Redis concurrently.
- On any teardown error, logs and exits with code 1; otherwise exits with code 0.
- Uses setTimeout(...).unref() to force exit after a timeout even if teardown hangs.

Unhandled errors:
- unhandledRejection: logs and triggers shutdown.
- uncaughtException: logs fatal and triggers shutdown.

```mermaid
flowchart TD
Start(["Process start"]) --> InitDeps["Connect MongoDB and Redis"]
InitDeps --> CreateApp["Create Express app via createApp(config=env)"]
CreateApp --> Listen["Start HTTP server on PORT"]
Listen --> LogStart["Log port, env, apiBase, docsUrl"]
LogStart --> WaitSignals{"Signal or Error?"}
WaitSignals --> |SIGINT/SIGTERM| Shutdown["Initiate graceful shutdown"]
WaitSignals --> |unhandledRejection| Shutdown
WaitSignals --> |uncaughtException| Shutdown
Shutdown --> CloseServer{"Server listening?"}
CloseServer --> |No| Teardown["Disconnect DB and Redis"]
CloseServer --> |Yes| CloseHttp["Close HTTP server"]
CloseHttp --> Teardown
Teardown --> TimeoutCheck{"Timeout reached?"}
TimeoutCheck --> |Yes| ForceExit["process.exit(1)"]
TimeoutCheck --> |No| ExitCode["process.exit(0)"]
```

**Diagram sources**
- [server.ts:7-74](file://backend/src/server.ts#L7-L74)

**Section sources**
- [server.ts:7-74](file://backend/src/server.ts#L7-L74)

### App Factory (app.ts)
Responsibilities:
- Build an Express application instance without binding a network port.
- Apply request ID, security, logging, cookie parsing, JSON and URL-encoded parsers.
- Serve OpenAPI documentation at /api/docs and expose /api/docs.json.
- Mount API routes under /api/{API_VERSION}.
- Inject configuration via CreateAppOptions.config and pass it to routers and services.

Dependency injection pattern:
- createApp accepts optional config, systemDeps, and authDeps.
- Defaults to the global env if no config is provided.
- Routers receive { config, ...systemDeps } and { config, ...authDeps }, enabling tests to override behavior without touching global state.

```mermaid
classDiagram
class CreateAppOptions {
+config AppEnv
+systemDeps SystemControllerDeps
+authDeps AuthServiceDeps
}
class ExpressApp {
+use(middleware)
+get(path, handler)
+listen(port, cb)
}
class EnvConfig {
+NODE_ENV string
+PORT number
+API_VERSION string
+isProduction boolean
+isTest boolean
}
CreateAppOptions --> EnvConfig : "uses"
ExpressApp --> EnvConfig : "reads via config"
```

**Diagram sources**
- [app.ts:15-65](file://backend/src/app.ts#L15-L65)
- [env.ts:26-99](file://backend/src/config/env.ts#L26-L99)

**Section sources**
- [app.ts:1-66](file://backend/src/app.ts#L1-L66)
- [env.ts:1-102](file://backend/src/config/env.ts#L1-L102)

### Environment Configuration (env.ts)
Responsibilities:
- Load .env and validate all environment variables against a strict schema.
- Provide typed accessors and derived flags like isProduction and isTest.
- Enforce constraints for connection strings, secrets, and API versioning.

Key behaviors:
- Throws descriptive errors on invalid configuration during parseEnv.
- Normalizes CORS_ORIGIN into allowedOrigins array.
- Exposes env object used by server.ts and app.ts.

**Section sources**
- [env.ts:1-102](file://backend/src/config/env.ts#L1-L102)

### Database Module (database.ts)
Responsibilities:
- Connect to MongoDB if MONGO_URI is set; otherwise run in standalone mode without MongoDB.
- Attach event listeners for connection errors and disconnections.
- Provide disconnect and status helpers.

Behavior highlights:
- Uses serverSelectionTimeoutMS and maxPoolSize for connection tuning.
- Returns DependencyStatus indicating configured state and readiness.

**Section sources**
- [database.ts:1-64](file://backend/src/config/database.ts#L1-L64)

### Redis Module (redis.ts)
Responsibilities:
- Create and connect a Redis client when REDIS_URL is set; otherwise run in standalone mode without Redis.
- Attach error listener and ping to verify connectivity.
- Provide disconnect and status helpers.

Behavior highlights:
- Uses lazyConnect, connectTimeout, and maxRetriesPerRequest for resilience.
- Returns DependencyStatus reflecting configured state and current status.

**Section sources**
- [redis.ts:1-60](file://backend/src/config/redis.ts#L1-L60)

## Dependency Analysis
The bootstrap depends on environment validation first, then external services, then the Express app. The app factory consumes injected configuration rather than importing env directly, improving testability and separation of concerns.

```mermaid
graph LR
Env["config/env.ts"] --> Server["server.ts"]
Env --> App["app.ts"]
Server --> DB["config/database.ts"]
Server --> RD["config/redis.ts"]
Server --> App
App --> Routes["routes/index.ts"]
App --> Middleware["middleware/*"]
App --> Swagger["config/swagger.ts"]
```

**Diagram sources**
- [server.ts:1-75](file://backend/src/server.ts#L1-L75)
- [app.ts:1-66](file://backend/src/app.ts#L1-L66)
- [database.ts:1-64](file://backend/src/config/database.ts#L1-L64)
- [redis.ts:1-60](file://backend/src/config/redis.ts#L1-L60)
- [env.ts:1-102](file://backend/src/config/env.ts#L1-L102)

**Section sources**
- [server.ts:1-75](file://backend/src/server.ts#L1-L75)
- [app.ts:1-66](file://backend/src/app.ts#L1-L66)
- [database.ts:1-64](file://backend/src/config/database.ts#L1-L64)
- [redis.ts:1-60](file://backend/src/config/redis.ts#L1-L60)
- [env.ts:1-102](file://backend/src/config/env.ts#L1-L102)

## Performance Considerations
- Connection timeouts: MongoDB server selection timeout and Redis connect timeout prevent long hangs during startup.
- Pool sizing: MongoDB maxPoolSize controls concurrent operations.
- Concurrency: Promise.allSettled allows simultaneous teardown of database and Redis, reducing shutdown latency.
- Non-blocking timeout: setTimeout(...).unref() ensures the shutdown timer does not block process exit.
- Request limits: JSON and URL-encoded body size limits protect against oversized payloads.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and where to look:
- Invalid environment configuration: Check parseEnv errors thrown during startup.
- MongoDB connection failures: Review runtime error and disconnected events from the database module.
- Redis connection failures: Review runtime error events and ping results from the Redis module.
- Graceful shutdown hangs: Verify server.close callback and ensure disconnect functions complete; check the forced exit timeout.
- Unhandled promise rejections and uncaught exceptions: These trigger shutdown; inspect logs for the reported reason or error.

Operational tips:
- Confirm PORT, NODE_ENV, API_VERSION, and CORS_ORIGIN are valid.
- Ensure MONGO_URI and REDIS_URL follow expected prefixes when provided.
- Validate JWT secrets meet minimum length requirements when set.

**Section sources**
- [env.ts:79-99](file://backend/src/config/env.ts#L79-L99)
- [database.ts:22-50](file://backend/src/config/database.ts#L22-L50)
- [redis.ts:13-44](file://backend/src/config/redis.ts#L13-L44)
- [server.ts:24-74](file://backend/src/server.ts#L24-L74)

## Conclusion
CloudX’s Express bootstrap follows a clear, testable pattern: validate environment, initialize external dependencies, construct the app via dependency injection, start the server, and handle lifecycle events gracefully. The design emphasizes resilience with timeouts, concurrent teardown, and comprehensive error logging, while providing clear startup diagnostics for operators.

[No sources needed since this section summarizes without analyzing specific files]