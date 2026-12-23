# Middleware Chain & Security

<cite>
**Referenced Files in This Document**
- [app.ts](file://backend/src/app.ts)
- [security.ts](file://backend/src/middleware/security.ts)
- [requestId.ts](file://backend/src/middleware/requestId.ts)
- [validate.ts](file://backend/src/middleware/validate.ts)
- [auth.ts](file://backend/src/middleware/auth.ts)
- [errorHandler.ts](file://backend/src/middleware/errorHandler.ts)
- [env.ts](file://backend/src/config/env.ts)
- [ApiError.ts](file://backend/src/utils/ApiError.ts)
- [token.service.ts](file://backend/src/services/token.service.ts)
- [validateMiddleware.test.ts](file://backend/tests/unit/validateMiddleware.test.ts)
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
This document explains the Express middleware chain and security stack used by CloudX. It covers Helmet headers, CORS configuration, compression, rate limiting, request ID tracking, Zod-based validation, JWT authentication, and centralized error handling. It also documents registration order, execution flow, how middleware access and modify request/response objects, and provides guidance for creating and testing custom middleware.

## Project Structure
The application is bootstrapped in a single app factory that wires middleware in a specific order before mounting API routes and error handlers. The key files are:
- Application bootstrap and middleware wiring: [app.ts](file://backend/src/app.ts)
- Security stack (Helmet, CORS, compression, rate limit): [security.ts](file://backend/src/middleware/security.ts)
- Request ID correlation: [requestId.ts](file://backend/src/middleware/requestId.ts)
- Validation with Zod: [validate.ts](file://backend/src/middleware/validate.ts)
- Authentication and authorization: [auth.ts](file://backend/src/middleware/auth.ts)
- Error normalization: [errorHandler.ts](file://backend/src/middleware/errorHandler.ts)
- Environment configuration consumed by middleware: [env.ts](file://backend/src/config/env.ts)
- Shared error type used across middleware: [ApiError.ts](file://backend/src/utils/ApiError.ts)
- Token verification used by auth middleware: [token.service.ts](file://backend/src/services/token.service.ts)
- Unit test for validation middleware: [validateMiddleware.test.ts](file://backend/tests/unit/validateMiddleware.test.ts)

```mermaid
graph TB
A["Express App<br/>createApp()"] --> B["Request ID Middleware"]
B --> C["Security Stack<br/>Helmet + CORS + Compression + Rate Limit"]
C --> D["Logging Middleware<br/>pino-http"]
D --> E["Body Parsers<br/>cookie-parser, json, urlencoded"]
E --> F["API Routes<br/>/api/v1/*"]
F --> G["Not Found Handler"]
G --> H["Global Error Handler"]
```

**Diagram sources**
- [app.ts:25-64](file://backend/src/app.ts#L25-L64)
- [security.ts:12-64](file://backend/src/middleware/security.ts#L12-L64)
- [requestId.ts:9-18](file://backend/src/middleware/requestId.ts#L9-L18)
- [errorHandler.ts:6-62](file://backend/src/middleware/errorHandler.ts#L6-L62)

**Section sources**
- [app.ts:25-64](file://backend/src/app.ts#L25-L64)

## Core Components
- Request ID tracking: Generates or validates an X-Request-Id and attaches it to req.id and res.locals.requestId, and sets response header X-Request-Id.
- Security stack: Disables server signature, enables trust proxy, applies Helmet (with CSP disabled for Swagger), configures CORS allowlist and headers, compresses responses, and enforces per-IP rate limits on /api.
- Validation: Validates params, query, and body using Zod schemas; stores parsed data on req.validated and replaces req.body when validated.
- Authentication: Verifies Bearer tokens, injects user context into req.user, supports optional auth, and enforces role-based access.
- Error handler: Normalizes ApiError, ZodError, malformed JSON, and generic errors into consistent JSON responses and logs with requestId.

**Section sources**
- [requestId.ts:9-18](file://backend/src/middleware/requestId.ts#L9-L18)
- [security.ts:12-64](file://backend/src/middleware/security.ts#L12-L64)
- [validate.ts:23-56](file://backend/src/middleware/validate.ts#L23-L56)
- [auth.ts:14-68](file://backend/src/middleware/auth.ts#L14-L68)
- [errorHandler.ts:10-62](file://backend/src/middleware/errorHandler.ts#L10-L62)

## Architecture Overview
The middleware chain is registered in this order:
1. Request ID middleware
2. Security middleware (Helmet, CORS, compression, rate limiter)
3. Pino HTTP logging
4. Cookie parser and body parsers
5. API routes under /api/{version}
6. Not found handler
7. Global error handler

```mermaid
sequenceDiagram
participant Client as "Client"
participant App as "Express App"
participant ReqId as "requestIdMiddleware"
participant Sec as "applySecurityMiddleware"
participant Log as "pinoHttp"
participant Body as "Body Parsers"
participant Route as "API Router"
participant Auth as "Auth Middleware"
participant Val as "Validate Middleware"
participant Err as "ErrorHandler"
Client->>App : HTTP Request
App->>ReqId : next()
ReqId-->>App : req.id, res.locals.requestId, X-Request-Id
App->>Sec : next()
Sec-->>App : Helmet headers, CORS check, compression, rate limit
App->>Log : next()
Log-->>App : structured logs with requestId
App->>Body : parse cookies/json/urlencoded
Body-->>App : req.cookies, req.body
App->>Route : dispatch route
Route->>Auth : verify token (optional or required)
Auth-->>Route : req.user
Route->>Val : validate params/query/body
Val-->>Route : req.validated, normalized req.body
Route-->>Client : Response
Note over Err : If any step throws, control goes to ErrorHandler
```

**Diagram sources**
- [app.ts:25-64](file://backend/src/app.ts#L25-L64)
- [security.ts:12-64](file://backend/src/middleware/security.ts#L12-L64)
- [requestId.ts:9-18](file://backend/src/middleware/requestId.ts#L9-L18)
- [auth.ts:14-68](file://backend/src/middleware/auth.ts#L14-L68)
- [validate.ts:23-56](file://backend/src/middleware/validate.ts#L23-L56)
- [errorHandler.ts:10-62](file://backend/src/middleware/errorHandler.ts#L10-L62)

## Detailed Component Analysis

### Request ID Tracking Middleware
- Purpose: Ensure every request has a stable correlation ID.
- Behavior:
  - Accepts incoming X-Request-Id if present and matches a safe regex; otherwise generates a UUID.
  - Attaches id to req and requestId to res.locals.
  - Sets X-Request-Id response header.
- Integration:
  - Used first in the chain so all subsequent middleware and logs can include the ID.
  - Consumed by pino-http via genReqId and by the error handler for logging.

```mermaid
flowchart TD
Start(["Enter requestIdMiddleware"]) --> GetHeader["Read X-Request-Id from request"]
GetHeader --> Validate{"Valid format?"}
Validate --> |Yes| UseIncoming["Use incoming ID"]
Validate --> |No| Generate["Generate random UUID"]
UseIncoming --> Attach["Attach to req.id and res.locals.requestId"]
Generate --> Attach
Attach --> SetHeader["Set response header X-Request-Id"]
SetHeader --> Next(["Call next()"])
```

**Diagram sources**
- [requestId.ts:9-18](file://backend/src/middleware/requestId.ts#L9-L18)

**Section sources**
- [requestId.ts:9-18](file://backend/src/middleware/requestId.ts#L9-L18)
- [app.ts:32-41](file://backend/src/app.ts#L32-L41)
- [errorHandler.ts:38-60](file://backend/src/middleware/errorHandler.ts#L38-L60)

### Security Middleware Stack
- Helmet: Applies secure headers; content security policy is disabled to support Swagger UI initialization scripts.
- CORS:
  - Allows origins from allowedOrigins derived from environment.
  - Rejects disallowed origins with a forbidden error.
  - Enables credentials and defines allowed methods and headers.
  - Exposes X-Request-Id and X-File-Name to clients.
- Compression: Compresses responses automatically.
- Rate Limiting:
  - Applied to /api prefix.
  - Uses windowMs and max requests from environment.
  - In development, ensures a minimum limit for convenience.
  - Returns a standardized too-many-requests error.

```mermaid
flowchart TD
SStart(["Apply security middleware"]) --> DisableSig["Disable x-powered-by"]
DisableSig --> TrustProxy["Enable trust proxy"]
TrustProxy --> Helmet["Apply Helmet (CSP disabled)"]
Helmet --> CORS["Configure CORS with origin allowlist"]
CORS --> Compression["Enable compression"]
Compression --> Limiter["Register rate limiter on /api"]
Limiter --> SEnd(["Ready"])
```

**Diagram sources**
- [security.ts:12-64](file://backend/src/middleware/security.ts#L12-L64)

**Section sources**
- [security.ts:12-64](file://backend/src/middleware/security.ts#L12-L64)
- [env.ts:26-46](file://backend/src/config/env.ts#L26-L46)
- [env.ts:89-98](file://backend/src/config/env.ts#L89-L98)

### Validation Middleware (Zod)
- Purpose: Validate params, query, and body against Zod schemas.
- Behavior:
  - Iterates targets in order: params, query, body.
  - For each schema, performs safeParse and collects issues.
  - On success, stores parsed data in req.validated and replaces req.body when validating body.
  - On failure, calls next with a structured ApiError containing details array.

```mermaid
flowchart TD
VStart(["validate(schemas)"]) --> Init["Initialize req.validated and issues"]
Init --> Loop{"For each target"}
Loop --> Parse["schema.safeParse(req[target])"]
Parse --> Success{"Success?"}
Success --> |Yes| Store["Store in req.validated[target]<br/>Replace req.body if target=body"]
Success --> |No| Collect["Collect issue into issues[]"]
Store --> NextTarget{"More targets?"}
Collect --> NextTarget
NextTarget --> |Yes| Loop
NextTarget --> |No| HasIssues{"Any issues?"}
HasIssues --> |Yes| Fail["next(ApiError.badRequest(...))"]
HasIssues --> |No| Pass["next()"]
```

**Diagram sources**
- [validate.ts:23-56](file://backend/src/middleware/validate.ts#L23-L56)

**Section sources**
- [validate.ts:23-56](file://backend/src/middleware/validate.ts#L23-L56)
- [ApiError.ts:30-32](file://backend/src/utils/ApiError.ts#L30-L32)

### Authentication Middleware
- createAuthMiddleware:
  - Requires Authorization: Bearer <token>.
  - Verifies access token using token service and config.
  - Injects decoded payload into req.user.
  - Propagates errors via next(err).
- createOptionalAuthMiddleware:
  - Attempts to attach req.user if a valid token is present.
  - Ignores invalid tokens on public endpoints.
- authorizeRoles:
  - Ensures req.user exists and has one of the allowed roles.

```mermaid
flowchart TD
AStart(["createAuthMiddleware"]) --> CheckHeader{"Has 'Authorization: Bearer'?"}
CheckHeader --> |No| Unauthorized["next(ApiError.unauthorized)"]
CheckHeader --> |Yes| Extract["Extract token"]
Extract --> Verify["verifyAccessToken(token, config)"]
Verify --> Ok{"Verified?"}
Ok --> |Yes| Attach["req.user = payload"]
Attach --> Pass["next()"]
Ok --> |No| Throw["next(err)"]
```

**Diagram sources**
- [auth.ts:14-33](file://backend/src/middleware/auth.ts#L14-L33)
- [token.service.ts:55-76](file://backend/src/services/token.service.ts#L55-L76)

**Section sources**
- [auth.ts:14-68](file://backend/src/middleware/auth.ts#L14-L68)
- [token.service.ts:55-76](file://backend/src/services/token.service.ts#L55-L76)

### Error Handler Middleware
- notFoundHandler: Converts unmatched routes into a structured 404 error.
- createErrorHandler:
  - Normalizes ApiError, ZodError, malformed JSON, and generic errors.
  - Determines statusCode, code, message, and optional details.
  - Logs with requestId and returns a consistent JSON envelope.
  - In production, hides internal messages unless explicitly set.

```mermaid
flowchart TD
EStart(["createErrorHandler"]) --> Classify{"Error type?"}
Classify --> |ApiError| UseApi["Use statusCode, code, message, details"]
Classify --> |ZodError| UseZod["400, VALIDATION_ERROR, map issues"]
Classify --> |SyntaxError 400| UseJson["400, INVALID_JSON"]
Classify --> |Other Error| DevOnly{"isProduction?"}
DevOnly --> |No| UseMsg["Use err.message"]
DevOnly --> |Yes| Default["Use default message"]
UseApi --> Log["Log with requestId"]
UseZod --> Log
UseJson --> Log
UseMsg --> Log
Default --> Log
Log --> Respond["Respond with {success:false,error:{code,message,details?},requestId?}"]
```

**Diagram sources**
- [errorHandler.ts:10-62](file://backend/src/middleware/errorHandler.ts#L10-L62)

**Section sources**
- [errorHandler.ts:6-62](file://backend/src/middleware/errorHandler.ts#L6-L62)
- [ApiError.ts:10-61](file://backend/src/utils/ApiError.ts#L10-L61)

## Dependency Analysis
- app.ts depends on:
  - requestIdMiddleware
  - applySecurityMiddleware
  - pinoHttp
  - cookieParser, express.json, express.urlencoded
  - createApiRouter
  - notFoundHandler and createErrorHandler
- security.ts depends on:
  - helmet, cors, compression, express-rate-limit
  - AppEnv for allowedOrigins and rate limit settings
- validate.ts depends on:
  - Zod schemas and ApiError
- auth.ts depends on:
  - token.service.verifyAccessToken and AppEnv
- errorHandler.ts depends on:
  - ApiError, ZodError, logger, and res.locals.requestId

```mermaid
graph LR
App["app.ts"] --> ReqId["requestId.ts"]
App --> Sec["security.ts"]
App --> Log["pino-http"]
App --> Body["express.json/urlencoded/cookie-parser"]
App --> Routes["routes/index.ts"]
App --> ErrH["errorHandler.ts"]
Sec --> Env["config/env.ts"]
Sec --> ApiErr["utils/ApiError.ts"]
Validate["middleware/validate.ts"] --> ApiErr
Auth["middleware/auth.ts"] --> Token["services/token.service.ts"]
Auth --> Env
ErrH --> ApiErr
ErrH --> Logger["config/logger.ts"]
```

**Diagram sources**
- [app.ts:1-64](file://backend/src/app.ts#L1-L64)
- [security.ts:1-64](file://backend/src/middleware/security.ts#L1-L64)
- [validate.ts:1-56](file://backend/src/middleware/validate.ts#L1-L56)
- [auth.ts:1-68](file://backend/src/middleware/auth.ts#L1-L68)
- [errorHandler.ts:1-62](file://backend/src/middleware/errorHandler.ts#L1-L62)
- [env.ts:1-102](file://backend/src/config/env.ts#L1-L102)
- [ApiError.ts:1-62](file://backend/src/utils/ApiError.ts#L1-L62)
- [token.service.ts:1-92](file://backend/src/services/token.service.ts#L1-L92)

**Section sources**
- [app.ts:1-64](file://backend/src/app.ts#L1-L64)
- [security.ts:1-64](file://backend/src/middleware/security.ts#L1-L64)
- [validate.ts:1-56](file://backend/src/middleware/validate.ts#L1-L56)
- [auth.ts:1-68](file://backend/src/middleware/auth.ts#L1-L68)
- [errorHandler.ts:1-62](file://backend/src/middleware/errorHandler.ts#L1-L62)
- [env.ts:1-102](file://backend/src/config/env.ts#L1-L102)
- [ApiError.ts:1-62](file://backend/src/utils/ApiError.ts#L1-L62)
- [token.service.ts:1-92](file://backend/src/services/token.service.ts#L1-L92)

## Performance Considerations
- Request ID generation uses crypto.randomUUID which is efficient and avoids string parsing overhead when no incoming ID is provided.
- Helmet adds minimal overhead while improving security posture.
- Compression reduces bandwidth for larger payloads; ensure it is enabled only where beneficial.
- Rate limiting uses standardHeaders draft-7 and legacyHeaders disabled to reduce header overhead and improve compatibility.
- Body parsers have size limits to prevent large payloads from consuming memory.
- Logging is disabled in tests to avoid I/O overhead during automated runs.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Missing or invalid Authorization header:
  - createAuthMiddleware returns unauthorized with a clear message.
  - Ensure clients send Authorization: Bearer <token>.
- Invalid or expired token:
  - verifyAccessToken throws unauthorized; propagate through next(err).
  - Confirm JWT secrets are configured and tokens are signed correctly.
- CORS rejection:
  - Allowed origins come from environment; ensure client origin is included.
  - Disallowed origins receive a forbidden error.
- Validation failures:
  - validate middleware returns a structured 400 with details array.
  - Inspect req.validated after successful validation to confirm coerced types.
- Malformed JSON:
  - SyntaxError with status 400 is normalized to INVALID_JSON.
- Rate limiting:
  - Requests exceeding limits receive 429 with RATE_LIMIT_EXCEEDED.
  - Adjust windowMs and RATE_LIMIT_MAX in environment.
- Unhandled errors:
  - createErrorHandler normalizes unknown errors and logs them with requestId.
  - In production, internal messages are hidden unless explicitly set.

**Section sources**
- [auth.ts:14-33](file://backend/src/middleware/auth.ts#L14-L33)
- [token.service.ts:55-76](file://backend/src/services/token.service.ts#L55-L76)
- [security.ts:23-46](file://backend/src/middleware/security.ts#L23-L46)
- [validate.ts:23-56](file://backend/src/middleware/validate.ts#L23-L56)
- [errorHandler.ts:10-62](file://backend/src/middleware/errorHandler.ts#L10-L62)

## Conclusion
CloudX’s middleware chain is designed for security, observability, and consistency. Request IDs enable end-to-end tracing, the security stack hardens the server, Zod validation centralizes input checks, JWT authentication enforces identity and roles, and the error handler guarantees uniform API responses. Following the registration order and patterns described here will help you add new middleware safely and predictably.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Middleware Registration Order and Execution Flow
- Order:
  1. Request ID
  2. Security (Helmet, CORS, compression, rate limit)
  3. Logging (pino-http)
  4. Body parsers (cookies, JSON, URL-encoded)
  5. API routes
  6. Not found handler
  7. Global error handler
- Execution:
  - Each middleware receives req, res, next.
  - Middleware may read/modify req and res, set headers, or call next with an error to short-circuit.

**Section sources**
- [app.ts:25-64](file://backend/src/app.ts#L25-L64)

### Creating Custom Middleware
- Pattern:
  - Define a function with signature (req, res, next).
  - Read inputs from req (headers, params, query, body).
  - Validate or transform data.
  - Attach results to req or res.locals.
  - Call next() or next(error).
- Examples:
  - Add a custom header based on req.id.
  - Enforce feature flags from environment.
  - Normalize tenant context from a subdomain header.

[No sources needed since this section provides general guidance]

### Testing Strategies
- Unit test validation middleware:
  - Provide mock req with query/body/params.
  - Assert next is called with or without ApiError.
  - Verify req.validated and normalized req.body.
- Example reference:
  - See unit test for validation middleware behavior.

**Section sources**
- [validateMiddleware.test.ts:1-44](file://backend/tests/unit/validateMiddleware.test.ts#L1-L44)