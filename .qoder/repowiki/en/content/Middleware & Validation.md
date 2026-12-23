# Middleware & Validation

<cite>
**Referenced Files in This Document**
- [app.ts](file://backend/src/app.ts)
- [validate.ts](file://backend/src/middleware/validate.ts)
- [errorHandler.ts](file://backend/src/middleware/errorHandler.ts)
- [security.ts](file://backend/src/middleware/security.ts)
- [requestId.ts](file://backend/src/middleware/requestId.ts)
- [auth.ts](file://backend/src/middleware/auth.ts)
- [auth.validator.ts](file://backend/src/validators/auth.validator.ts)
- [common.validator.ts](file://backend/src/validators/common.validator.ts)
- [env.ts](file://backend/src/config/env.ts)
- [ApiError.ts](file://backend/src/utils/ApiError.ts)
- [routes/index.ts](file://backend/src/routes/index.ts)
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
This document explains CloudX’s middleware and validation system. It covers request validation with Zod schemas, structured error handling, security headers and CORS configuration, request ID tracking, authentication middleware, and reusable validator modules. It also documents the middleware composition order, custom error strategies, validation error formatting, rate limiting, and guidance for extending the pipeline safely.

## Project Structure
CloudX uses an Express application where middleware is composed in a specific order to ensure consistent behavior across all API routes:

- Request ID generation runs first so every subsequent layer can attach correlation IDs.
- Security middleware applies helmet, CORS allowlist, compression, and rate limiting.
- Logging, cookie parsing, JSON parsing, and URL-encoded parsing follow.
- API routes are mounted under a versioned prefix.
- Not-found and global error handlers run last.

```mermaid
graph TB
A["Express App"] --> B["Request ID Middleware"]
B --> C["Security Middleware<br/>Helmet + CORS + Compression + Rate Limit"]
C --> D["Logging (pino-http)"]
D --> E["Cookie Parser"]
E --> F["JSON / URL Parser"]
F --> G["API Routes (/api/v1)"]
G --> H["Not Found Handler"]
H --> I["Global Error Handler"]
```

**Diagram sources**
- [app.ts:32-62](file://backend/src/app.ts#L32-L62)
- [security.ts:12-64](file://backend/src/middleware/security.ts#L12-L64)
- [requestId.ts:9-18](file://backend/src/middleware/requestId.ts#L9-L18)

**Section sources**
- [app.ts:1-66](file://backend/src/app.ts#L1-L66)
- [routes/index.ts:20-38](file://backend/src/routes/index.ts#L20-L38)

## Core Components
- Validation middleware validates body, query, and params using Zod and returns structured errors.
- Global error handler normalizes ApiError, ZodError, and malformed JSON into consistent responses.
- Security middleware configures helmet, CORS allowlist, compression, and per-route rate limiting.
- Request ID middleware ensures every request has a stable correlation ID.
- Auth middleware verifies JWT access tokens and supports optional auth and role-based authorization.
- Validator modules provide reusable Zod schemas for auth flows and common patterns like pagination and provider parameters.

**Section sources**
- [validate.ts:1-57](file://backend/src/middleware/validate.ts#L1-L57)
- [errorHandler.ts:1-63](file://backend/src/middleware/errorHandler.ts#L1-L63)
- [security.ts:1-65](file://backend/src/middleware/security.ts#L1-L65)
- [requestId.ts:1-19](file://backend/src/middleware/requestId.ts#L1-L19)
- [auth.ts:1-69](file://backend/src/middleware/auth.ts#L1-L69)
- [auth.validator.ts:1-30](file://backend/src/validators/auth.validator.ts#L1-L30)
- [common.validator.ts:1-17](file://backend/src/validators/common.validator.ts#L1-L17)

## Architecture Overview
The request lifecycle flows through middleware layers that validate, secure, log, and route requests. Errors bubble up to a single error handler that formats responses consistently.

```mermaid
sequenceDiagram
participant Client as "Client"
participant App as "Express App"
participant ReqID as "Request ID Middleware"
participant Sec as "Security Middleware"
participant Log as "Logger"
participant Router as "API Router"
participant Err as "Error Handler"
Client->>App : HTTP Request
App->>ReqID : Attach X-Request-Id
ReqID-->>App : req.id, res.locals.requestId
App->>Sec : Helmet, CORS, Compression, Rate Limit
Sec-->>App : Allowed or 403/429
App->>Log : pinoHttp logging
App->>Router : Route to controllers
Router-->>App : Controller response or throw
alt Error thrown
App->>Err : next(error)
Err-->>Client : Structured error response
else Success
App-->>Client : JSON response
end
```

**Diagram sources**
- [app.ts:32-62](file://backend/src/app.ts#L32-L62)
- [security.ts:12-64](file://backend/src/middleware/security.ts#L12-L64)
- [errorHandler.ts:10-62](file://backend/src/middleware/errorHandler.ts#L10-L62)

## Detailed Component Analysis

### Request Validation Middleware (Zod)
The validation middleware accepts a schema map for body, query, and params. It performs safeParse on each target, stores parsed data on req.validated, and replaces req.body with validated data when present. On failure, it aggregates issues and forwards a structured ApiError with code VALIDATION_ERROR.

Key behaviors:
- Validates params, then query, then body.
- Stores validated results on req.validated for downstream use.
- Replaces req.body with validated data to avoid raw input usage.
- Returns a 400 ApiError with details array containing location, path, and message.

```mermaid
flowchart TD
Start(["validate()"]) --> Init["Initialize targets and issues"]
Init --> Loop{"For each target"}
Loop --> |params| ParseP["safeParse(req.params)"]
ParseP --> PResult{"Success?"}
PResult --> |Yes| StoreP["req.validated.params = data"]
PResult --> |No| AddPIssue["Add issue to issues[]"]
Loop --> |query| ParseQ["safeParse(req.query)"]
ParseQ --> QResult{"Success?"}
QResult --> |Yes| StoreQ["req.validated.query = data"]
QResult --> |No| AddQIssue["Add issue to issues[]"]
Loop --> |body| ParseB["safeParse(req.body)"]
ParseB --> BResult{"Success?"}
BResult --> |Yes| StoreB["req.validated.body = data<br/>req.body = data"]
BResult --> |No| AddBIssue["Add issue to issues[]"]
Loop --> Done{"All targets processed"}
Done --> HasIssues{"issues.length > 0?"}
HasIssues --> |Yes| Fail["next(ApiError.badRequest(...))"]
HasIssues --> |No| Next["next()"]
```

**Diagram sources**
- [validate.ts:23-55](file://backend/src/middleware/validate.ts#L23-L55)

Usage pattern:
- Define Zod schemas in validator modules.
- Compose validate({ body, query, params }) before controller logic.
- Access validated inputs via req.validated and/or req.body.

Validation error format:
- Status: 400
- Code: VALIDATION_ERROR
- Details: Array of { location, path, message }

**Section sources**
- [validate.ts:1-57](file://backend/src/middleware/validate.ts#L1-L57)

### Global Error Handling
The error handler normalizes different error types into a consistent JSON structure. It recognizes ApiError, ZodError, and malformed JSON SyntaxError, and optionally includes raw messages in non-production environments.

Behavior highlights:
- ApiError sets statusCode, code, message, and details.
- ZodError maps to 400 with VALIDATION_ERROR and formatted details.
- Malformed JSON maps to INVALID_JSON with 400.
- Non-production mode exposes raw error.message for debugging.
- Logs server errors at error level and other errors at warn level.
- Includes requestId from res.locals when available.

```mermaid
flowchart TD
EHStart(["createErrorHandler()"]) --> CheckType{"Error type?"}
CheckType --> |ApiError| UseApi["Use statusCode, code, message, details"]
CheckType --> |ZodError| UseZod["Set 400, VALIDATION_ERROR,<br/>map issues to details"]
CheckType --> |SyntaxError 400| UseJson["Set 400, INVALID_JSON,<br/>Malformed JSON"]
CheckType --> |Other Error| DevMsg{"isProduction?"}
DevMsg --> |No| UseRaw["Expose err.message"]
DevMsg --> |Yes| Default["Use default message"]
UseApi --> Log["Log error/warn with requestId"]
UseZod --> Log
UseJson --> Log
UseRaw --> Log
Default --> Log
Log --> Respond["res.status(code).json({ success:false, error:{...}, requestId? })"]
```

**Diagram sources**
- [errorHandler.ts:10-62](file://backend/src/middleware/errorHandler.ts#L10-L62)

Structured response shape:
- success: false
- error: { code, message, details? }
- requestId: included when available

**Section sources**
- [errorHandler.ts:1-63](file://backend/src/middleware/errorHandler.ts#L1-L63)
- [ApiError.ts:1-62](file://backend/src/utils/ApiError.ts#L1-L62)

### Security Middleware (Headers, CORS, Compression, Rate Limiting)
Security middleware centralizes security posture:
- Disables x-powered-by and trusts proxy.
- Applies helmet with content security policy disabled for Swagger UI.
- Configures CORS with an allowlist derived from environment variables, credentials support, allowed methods, allowed headers, and exposed headers.
- Enables compression.
- Adds rate limiting to /api with configurable window and max, with a stricter limit in development.

CORS allowlist management:
- Allowed origins come from CORS_ORIGIN, split by comma and trimmed.
- If origin is missing or not in allowlist, CORS rejects with a forbidden error.

Rate limiting:
- Uses standard draft-7 headers.
- Development mode increases limit threshold for easier testing.
- Exceeding limits triggers a 429 Too Many Requests via ApiError.

```mermaid
flowchart TD
SMStart(["applySecurityMiddleware(app, config)"]) --> Disable["Disable x-powered-by<br/>Trust proxy"]
Disable --> Helmet["Apply helmet (CSP disabled for docs)"]
Helmet --> CORS["Configure CORS allowlist, headers, credentials"]
CORS --> Compression["Enable compression"]
Compression --> Limiter["Create rate limiter for /api"]
Limiter --> Apply["app.use('/api', apiLimiter)"]
```

**Diagram sources**
- [security.ts:12-64](file://backend/src/middleware/security.ts#L12-L64)
- [env.ts:89-98](file://backend/src/config/env.ts#L89-L98)

Configuration keys:
- RATE_LIMIT_WINDOW_MS: Window size in milliseconds.
- RATE_LIMIT_MAX: Max requests per window.
- CORS_ORIGIN: Comma-separated list of allowed origins.

**Section sources**
- [security.ts:1-65](file://backend/src/middleware/security.ts#L1-L65)
- [env.ts:26-102](file://backend/src/config/env.ts#L26-L102)

### Request ID Tracking
Request ID middleware ensures every request has a correlation ID:
- Accepts X-Request-Id if present and matches a safe regex; otherwise generates a UUID.
- Attaches id to req and requestId to res.locals.
- Sets X-Request-Id header on responses.

This enables consistent tracing across logs and error responses.

**Section sources**
- [requestId.ts:1-19](file://backend/src/middleware/requestId.ts#L1-L19)

### Authentication Middleware
Auth middleware provides three utilities:
- createAuthMiddleware: Requires valid Bearer token; attaches req.user.
- createOptionalAuthMiddleware: Optionally validates token without blocking anonymous access.
- authorizeRoles: Enforces role-based access control after authentication.

Token verification delegates to the token service and propagates errors to the global handler.

```mermaid
flowchart TD
AMStart(["createAuthMiddleware()"]) --> HeaderCheck{"Authorization header present?"}
HeaderCheck --> |No| Unauthorized["next(ApiError.unauthorized())"]
HeaderCheck --> |Yes| TokenExtract["Extract Bearer token"]
TokenExtract --> Verify["verifyAccessToken(token, config)"]
Verify --> Ok{"Valid?"}
Ok --> |Yes| Attach["req.user = payload<br/>next()"]
Ok --> |No| Propagate["next(err)"]
```

**Diagram sources**
- [auth.ts:14-33](file://backend/src/middleware/auth.ts#L14-L33)

**Section sources**
- [auth.ts:1-69](file://backend/src/middleware/auth.ts#L1-L69)

### Validator Modules
Reusable Zod schemas:
- Auth validators define register, login, and update preferences with strict rules and refinement checks.
- Common validators define pagination query parameters and parameter constraints for object IDs and providers.

Patterns:
- Coercion and defaults for numeric and enum fields.
- Email normalization and password complexity rules.
- Refinement to enforce business-level constraints.

**Section sources**
- [auth.validator.ts:1-30](file://backend/src/validators/auth.validator.ts#L1-L30)
- [common.validator.ts:1-17](file://backend/src/validators/common.validator.ts#L1-L17)

### Middleware Composition Order
Recommended order in app creation:
1. Request ID middleware
2. Security middleware (helmet, CORS, compression, rate limit)
3. Logging (pino-http)
4. Cookie parser
5. JSON and URL parsers
6. API routes
7. Not found handler
8. Global error handler

This order ensures:
- Correlation IDs are available early.
- Security policies apply before any business logic.
- Parsing occurs before validation and controllers.
- Errors are caught uniformly at the end.

**Section sources**
- [app.ts:32-62](file://backend/src/app.ts#L32-L62)

## Dependency Analysis
The following diagram shows how core middleware and validators depend on shared utilities and configuration.

```mermaid
graph TB
Validate["validate.ts"] --> ApiError["ApiError.ts"]
ErrorHandler["errorHandler.ts"] --> ApiError
ErrorHandler --> Logger["logger.js"]
Security["security.ts"] --> Env["env.ts"]
Security --> ApiError
RequestId["requestId.ts"] --> NodeCrypto["node:crypto"]
Auth["auth.ts"] --> Env
Auth --> TokenService["token.service.js"]
Auth --> ApiError
Validators["auth.validator.ts / common.validator.ts"] --> Zod["zod"]
App["app.ts"] --> RequestId
App --> Security
App --> ErrorHandler
App --> Routes["routes/index.ts"]
```

**Diagram sources**
- [validate.ts:1-57](file://backend/src/middleware/validate.ts#L1-L57)
- [errorHandler.ts:1-63](file://backend/src/middleware/errorHandler.ts#L1-L63)
- [security.ts:1-65](file://backend/src/middleware/security.ts#L1-L65)
- [requestId.ts:1-19](file://backend/src/middleware/requestId.ts#L1-L19)
- [auth.ts:1-69](file://backend/src/middleware/auth.ts#L1-L69)
- [auth.validator.ts:1-30](file://backend/src/validators/auth.validator.ts#L1-L30)
- [common.validator.ts:1-17](file://backend/src/validators/common.validator.ts#L1-L17)
- [env.ts:1-102](file://backend/src/config/env.ts#L1-L102)
- [app.ts:1-66](file://backend/src/app.ts#L1-L66)
- [routes/index.ts:1-39](file://backend/src/routes/index.ts#L1-L39)

**Section sources**
- [app.ts:1-66](file://backend/src/app.ts#L1-L66)
- [routes/index.ts:1-39](file://backend/src/routes/index.ts#L1-L39)

## Performance Considerations
- Keep validation schemas minimal and focused to reduce parse overhead.
- Prefer coercion and defaults in schemas to avoid extra transformations later.
- Enable compression only for endpoints that benefit from payload reduction.
- Tune rate limiting windows and limits based on expected traffic patterns.
- Avoid heavy synchronous operations inside middleware; delegate to services.
- Use req.validated instead of re-parsing req.body in controllers.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Validation failures return 400 with VALIDATION_ERROR and details array. Inspect details for path and message.
- Malformed JSON returns 400 with INVALID_JSON. Ensure Content-Type is application/json and body is valid.
- CORS rejection returns 403 with forbidden message. Update CORS_ORIGIN to include the client origin.
- Rate limiting returns 429 with RATE_LIMIT_EXCEEDED. Adjust RATE_LIMIT_WINDOW_MS and RATE_LIMIT_MAX.
- Missing or invalid Authorization header returns 401 UNAUTHORIZED. Ensure Bearer token is present and valid.
- Not found routes return 404 ROUTE_NOT_FOUND. Verify route mounting and API version prefix.

Debugging techniques:
- Check X-Request-Id in request and response headers to correlate logs.
- In non-production, error messages include raw stack traces for faster diagnosis.
- Use pino-http logs to trace request flow and identify failing middleware.

Extending error handling:
- Throw ApiError instances with appropriate codes and details from controllers and services.
- Extend createErrorHandler to handle additional error types while preserving standardized response shape.

Adding new middleware:
- Insert new middleware between security and logging or before route mounting depending on scope.
- Ensure it respects existing request ID and error handling conventions.

**Section sources**
- [errorHandler.ts:1-63](file://backend/src/middleware/errorHandler.ts#L1-L63)
- [security.ts:1-65](file://backend/src/middleware/security.ts#L1-L65)
- [requestId.ts:1-19](file://backend/src/middleware/requestId.ts#L1-L19)
- [auth.ts:1-69](file://backend/src/middleware/auth.ts#L1-L69)

## Conclusion
CloudX’s middleware and validation system provides a robust foundation for secure, predictable, and observable API behavior. By composing middleware in a clear order, validating inputs with Zod, normalizing errors, and enforcing security policies, teams can build reliable features with consistent developer experience. Use the provided patterns to extend validators, add middleware, and customize error handling while maintaining performance and clarity.

[No sources needed since this section summarizes without analyzing specific files]