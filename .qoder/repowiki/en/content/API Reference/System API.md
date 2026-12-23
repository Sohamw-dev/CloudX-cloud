# System API

<cite>
**Referenced Files in This Document**
- [system.routes.ts](file://backend/src/routes/system.routes.ts)
- [system.controller.ts](file://backend/src/controllers/system.controller.ts)
- [database.ts](file://backend/src/config/database.ts)
- [redis.ts](file://backend/src/config/redis.ts)
- [ProviderRegistry.ts](file://backend/src/providers/ProviderRegistry.ts)
- [ApiResponse.ts](file://backend/src/utils/ApiResponse.ts)
- [env.ts](file://backend/src/config/env.ts)
- [system.test.ts](file://backend/tests/integration/system.test.ts)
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
This document provides detailed API documentation for the CloudX system endpoints used for monitoring and health checks. It covers:
- GET /api/v1/health: process liveness check
- GET /api/v1/health/ready: dependency readiness check (MongoDB and Redis)
- GET /api/v1/system/info: platform metadata, security configuration status, and cloud provider adapter readiness

All endpoints are unauthenticated and return a consistent JSON envelope. The readiness endpoint returns 503 when configured dependencies are unavailable.

## Project Structure
The system endpoints are defined by Express routes that delegate to a controller. The controller uses configuration modules to report MongoDB and Redis statuses and a provider registry to list cloud provider descriptors.

```mermaid
graph TB
Routes["Express Routes<br/>system.routes.ts"] --> Controller["System Controller<br/>system.controller.ts"]
Controller --> DBStatus["MongoDB Status<br/>config/database.ts"]
Controller --> CacheStatus["Redis Status<br/>config/redis.ts"]
Controller --> Registry["Provider Registry<br/>providers/ProviderRegistry.ts"]
Controller --> Env["Environment Config<br/>config/env.ts"]
Controller --> Resp["Response Helper<br/>utils/ApiResponse.ts"]
```

**Diagram sources**
- [system.routes.ts:1-54](file://backend/src/routes/system.routes.ts#L1-L54)
- [system.controller.ts:1-113](file://backend/src/controllers/system.controller.ts#L1-L113)
- [database.ts:1-64](file://backend/src/config/database.ts#L1-L64)
- [redis.ts:1-60](file://backend/src/config/redis.ts#L1-L60)
- [ProviderRegistry.ts:1-95](file://backend/src/providers/ProviderRegistry.ts#L1-L95)
- [ApiResponse.ts:1-45](file://backend/src/utils/ApiResponse.ts#L1-L45)
- [env.ts:1-102](file://backend/src/config/env.ts#L1-L102)

**Section sources**
- [system.routes.ts:1-54](file://backend/src/routes/system.routes.ts#L1-L54)
- [system.controller.ts:1-113](file://backend/src/controllers/system.controller.ts#L1-L113)

## Core Components
- Route definitions: register three GET endpoints under /api/v1 prefix.
- Controller logic:
  - Health: returns service identity, version, environment, uptime, and timestamp.
  - Readiness: reports MongoDB and Redis connectivity; returns 503 if any configured dependency is not ready.
  - System info: returns platform metadata, security configuration flags, and provider descriptors.
- Dependency status modules:
  - MongoDB status via Mongoose connection state.
  - Redis status via ioredis client state.
- Provider registry: enumerates registered cloud providers and their integration status.
- Response helper: standardizes success responses with a consistent envelope.

**Section sources**
- [system.routes.ts:1-54](file://backend/src/routes/system.routes.ts#L1-L54)
- [system.controller.ts:1-113](file://backend/src/controllers/system.controller.ts#L1-L113)
- [database.ts:1-64](file://backend/src/config/database.ts#L1-L64)
- [redis.ts:1-60](file://backend/src/config/redis.ts#L1-L60)
- [ProviderRegistry.ts:1-95](file://backend/src/providers/ProviderRegistry.ts#L1-L95)
- [ApiResponse.ts:1-45](file://backend/src/utils/ApiResponse.ts#L1-L45)

## Architecture Overview
The system endpoints follow a simple request-to-controller flow with dependency checks.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Router as "Express Router<br/>system.routes.ts"
participant Ctrl as "System Controller<br/>system.controller.ts"
participant DB as "MongoDB Status<br/>config/database.ts"
participant Cache as "Redis Status<br/>config/redis.ts"
participant Reg as "Provider Registry<br/>providers/ProviderRegistry.ts"
participant Resp as "Response Helper<br/>utils/ApiResponse.ts"
Client->>Router : GET /api/v1/health
Router->>Ctrl : getHealth()
Ctrl->>Resp : sendSuccess(...)
Resp-->>Client : 200 {success,message,data}
Client->>Router : GET /api/v1/health/ready
Router->>Ctrl : getReadiness()
Ctrl->>DB : getDatabaseStatus()
Ctrl->>Cache : getRedisStatus()
alt Dependencies Ready
Ctrl->>Resp : sendSuccess(200)
Resp-->>Client : 200 {data.status, data.dependencies}
else Any Configured Dependency Not Ready
Ctrl-->>Client : 503 {error.code=SERVICE_UNAVAILABLE,...}
end
Client->>Router : GET /api/v1/system/info
Router->>Ctrl : getSystemInfo()
Ctrl->>DB : getDatabaseStatus()
Ctrl->>Cache : getRedisStatus()
Ctrl->>Reg : listDescriptors(config)
Ctrl->>Resp : sendSuccess(200)
Resp-->>Client : 200 {data.platform, data.securityConfig, data.providers}
```

**Diagram sources**
- [system.routes.ts:1-54](file://backend/src/routes/system.routes.ts#L1-L54)
- [system.controller.ts:1-113](file://backend/src/controllers/system.controller.ts#L1-L113)
- [database.ts:1-64](file://backend/src/config/database.ts#L1-L64)
- [redis.ts:1-60](file://backend/src/config/redis.ts#L1-L60)
- [ProviderRegistry.ts:1-95](file://backend/src/providers/ProviderRegistry.ts#L1-L95)
- [ApiResponse.ts:1-45](file://backend/src/utils/ApiResponse.ts#L1-L45)

## Detailed Component Analysis

### Endpoint: GET /api/v1/health
Purpose: Confirm the Express HTTP process is responsive.

- Authentication: None required
- Request:
  - Method: GET
  - Path: /api/v1/health
  - Headers: Optional X-Request-Id (echoed back by middleware)
- Response:
  - Success: 200
  - Body schema:
    - success: boolean
    - message: string
    - data: object
      - status: string ("ok")
      - service: string (from APP_NAME)
      - apiVersion: string (from API_VERSION)
      - environment: string (NODE_ENV)
      - uptimeSeconds: number
      - timestamp: string (ISO date)
- Error handling:
  - No specific error codes for this endpoint; general error handling applies.

Usage example:
- curl -s http://localhost:5001/api/v1/health | jq .

**Section sources**
- [system.routes.ts:8-20](file://backend/src/routes/system.routes.ts#L8-L20)
- [system.controller.ts:21-33](file://backend/src/controllers/system.controller.ts#L21-L33)
- [ApiResponse.ts:32-44](file://backend/src/utils/ApiResponse.ts#L32-L44)
- [system.test.ts:20-32](file://backend/tests/integration/system.test.ts#L20-L32)

### Endpoint: GET /api/v1/health/ready
Purpose: Report live MongoDB and Redis connectivity status. Returns 503 when a configured dependency is down.

- Authentication: None required
- Request:
  - Method: GET
  - Path: /api/v1/health/ready
- Response:
  - Success: 200
  - Body schema:
    - success: boolean
    - message: string
    - data: object
      - status: string ("ready", "degraded", or "ready_standalone")
      - dependencies: object
        - mongodb: object
          - configured: boolean
          - status: string ("connected", "disconnected", "connecting", "disconnecting", "not_configured", or "unknown")
          - readyState?: number
        - redis: object
          - configured: boolean
          - status: string ("connected", "disconnected", "not_configured", or client status)
      - timestamp: string (ISO date)
  - Failure: 503
  - Body schema:
    - success: false
    - error: object
      - code: "SERVICE_UNAVAILABLE"
      - message: string
      - details: object
        - status: string
        - dependencies: object (mongodb, redis)
- Decision logic:
  - If both configured dependencies are connected, status is "ready".
  - If either configured dependency is not connected, status is "degraded" and response is 503.
  - If neither MongoDB nor Redis is configured, status is "ready_standalone" and response is 200.

Usage example:
- curl -s http://localhost:5001/api/v1/health/ready | jq .

**Section sources**
- [system.routes.ts:22-36](file://backend/src/routes/system.routes.ts#L22-L36)
- [system.controller.ts:35-76](file://backend/src/controllers/system.controller.ts#L35-L76)
- [database.ts:52-63](file://backend/src/config/database.ts#L52-L63)
- [redis.ts:46-59](file://backend/src/config/redis.ts#L46-L59)
- [system.test.ts:34-57](file://backend/tests/integration/system.test.ts#L34-L57)

### Endpoint: GET /api/v1/system/info
Purpose: Return platform metadata, security configuration status, and cloud provider adapter readiness.

- Authentication: None required
- Request:
  - Method: GET
  - Path: /api/v1/system/info
- Response:
  - Success: 200
  - Body schema:
    - success: boolean
    - message: string
    - data: object
      - platform: string (APP_NAME)
      - brandName: string ("CloudX")
      - subtitle: string ("Multi-Cloud Platform")
      - tagline: string ("One Platform. All Your Clouds.")
      - assistantName: string ("CloudX Intelligence")
      - apiVersion: string (API_VERSION)
      - currentPhase: object
        - number: number
        - name: string
      - securityConfig: object
        - jwtConfigured: boolean
        - tokenEncryptionConfigured: boolean
        - databaseConfigured: boolean
        - redisConfigured: boolean
      - providers: array of objects
        - providerKey: string
        - displayName: string
        - authProtocol: "oauth2" | "cloudkit"
        - plannedPhase: number
        - credentialsConfigured: boolean
        - oauthImplemented: boolean
        - limitationsNote?: string
        - integrationStatus: "connected_ready" | "ready_to_connect" | "awaiting_oauth_implementation" | "missing_credentials"
        - status: "registered" | "planned"
        - capabilities?: object
      - documentationUrl: string ("/api/docs")

Usage example:
- curl -s http://localhost:5001/api/v1/system/info | jq .

**Section sources**
- [system.routes.ts:38-50](file://backend/src/routes/system.routes.ts#L38-L50)
- [system.controller.ts:78-105](file://backend/src/controllers/system.controller.ts#L78-L105)
- [ProviderRegistry.ts:14-29](file://backend/src/providers/ProviderRegistry.ts#L14-L29)
- [ProviderRegistry.ts:56-83](file://backend/src/providers/ProviderRegistry.ts#L56-L83)
- [system.test.ts:59-73](file://backend/tests/integration/system.test.ts#L59-L73)

## Dependency Analysis
The system endpoints depend on:
- Environment configuration for app identity, version, and security flags.
- MongoDB status module for database connectivity reporting.
- Redis status module for cache connectivity reporting.
- Provider registry for listing cloud provider descriptors and integration status.
- Response helper for standardized success envelopes.

```mermaid
graph LR
Env["config/env.ts"] --> Ctrl["controllers/system.controller.ts"]
DB["config/database.ts"] --> Ctrl
Cache["config/redis.ts"] --> Ctrl
Reg["providers/ProviderRegistry.ts"] --> Ctrl
Resp["utils/ApiResponse.ts"] --> Ctrl
Routes["routes/system.routes.ts"] --> Ctrl
```

**Diagram sources**
- [env.ts:1-102](file://backend/src/config/env.ts#L1-L102)
- [database.ts:1-64](file://backend/src/config/database.ts#L1-L64)
- [redis.ts:1-60](file://backend/src/config/redis.ts#L1-L60)
- [ProviderRegistry.ts:1-95](file://backend/src/providers/ProviderRegistry.ts#L1-L95)
- [ApiResponse.ts:1-45](file://backend/src/utils/ApiResponse.ts#L1-L45)
- [system.routes.ts:1-54](file://backend/src/routes/system.routes.ts#L1-L54)

**Section sources**
- [env.ts:1-102](file://backend/src/config/env.ts#L1-L102)
- [database.ts:1-64](file://backend/src/config/database.ts#L1-L64)
- [redis.ts:1-60](file://backend/src/config/redis.ts#L1-L60)
- [ProviderRegistry.ts:1-95](file://backend/src/providers/ProviderRegistry.ts#L1-L95)
- [ApiResponse.ts:1-45](file://backend/src/utils/ApiResponse.ts#L1-L45)
- [system.routes.ts:1-54](file://backend/src/routes/system.routes.ts#L1-L54)

## Performance Considerations
- Health endpoint is lightweight and does not touch external services.
- Readiness endpoint performs synchronous status checks against existing connections; avoid polling at very high frequencies.
- System info endpoint lists provider descriptors without performing network calls; it reads configuration and registry state.
- Use reasonable polling intervals (e.g., every 5–15 seconds) for readiness checks in orchestrators.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and how to interpret responses:
- 503 from /api/v1/health/ready:
  - Indicates one or more configured dependencies are not ready.
  - Inspect error.details.dependencies.mongodb and error.details.dependencies.redis for status values.
  - Ensure MONGO_URI and REDIS_URL are set correctly and reachable.
- Unexpected "not_configured" status:
  - For MongoDB, an empty MONGO_URI results in not_configured.
  - For Redis, an empty REDIS_URL results in not_configured.
- Security configuration flags:
  - jwtConfigured requires both JWT access and refresh secrets.
  - tokenEncryptionConfigured requires a valid TOKEN_ENCRYPTION_KEY.
- Provider descriptors:
  - integrationStatus reflects whether credentials are configured and OAuth implementation status.
  - status indicates whether the provider is registered or planned.

Operational tips:
- Verify CORS_ORIGIN and other environment variables using the environment parser.
- Use X-Request-Id header to correlate logs across requests.

**Section sources**
- [system.controller.ts:35-76](file://backend/src/controllers/system.controller.ts#L35-L76)
- [database.ts:22-63](file://backend/src/config/database.ts#L22-L63)
- [redis.ts:13-59](file://backend/src/config/redis.ts#L13-L59)
- [env.ts:26-71](file://backend/src/config/env.ts#L26-L71)
- [system.test.ts:34-73](file://backend/tests/integration/system.test.ts#L34-L73)

## Conclusion
The CloudX system API provides clear, unauthenticated endpoints for process liveness, dependency readiness, and platform metadata. Monitoring tools can rely on these endpoints to assess service health and configuration status. The readiness endpoint’s 503 behavior ensures orchestrators can detect degraded states caused by unavailable dependencies.

[No sources needed since this section summarizes without analyzing specific files]