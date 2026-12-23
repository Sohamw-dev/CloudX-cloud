# API Reference

<cite>
**Referenced Files in This Document**
- [routes/index.ts](file://backend/src/routes/index.ts)
- [routes/auth.routes.ts](file://backend/src/routes/auth.routes.ts)
- [routes/system.routes.ts](file://backend/src/routes/system.routes.ts)
- [routes/clouds.routes.ts](file://backend/src/routes/clouds.routes.ts)
- [routes/files.routes.ts](file://backend/src/routes/files.routes.ts)
- [routes/analytics.routes.ts](file://backend/src/routes/analytics.routes.ts)
- [controllers/auth.controller.ts](file://backend/src/controllers/auth.controller.ts)
- [controllers/system.controller.ts](file://backend/src/controllers/system.controller.ts)
- [services/auth.service.ts](file://backend/src/services/auth.service.ts)
- [services/analytics.service.ts](file://backend/src/services/analytics.service.ts)
- [middleware/auth.ts](file://backend/src/middleware/auth.ts)
- [utils/ApiResponse.ts](file://backend/src/utils/ApiResponse.ts)
- [utils/ApiError.ts](file://backend/src/utils/ApiError.ts)
- [config/swagger.ts](file://backend/src/config/swagger.ts)
- [config/env.ts](file://backend/src/config/env.ts)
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
This document provides a comprehensive REST API reference for CloudX, covering system, authentication, cloud provider integration, unified file operations, and analytics endpoints. It includes HTTP methods, URL patterns, request/response schemas, authentication requirements, error handling, versioning, rate limiting notes, and practical client guidance. The OpenAPI 3.0 specification is generated from route annotations and available at /api/docs and /api/docs.json.

## Project Structure
CloudX exposes a versioned API under the base path /api/{API_VERSION}. Routes are grouped by feature:
- System: health, readiness, platform info
- Auth: register, login, refresh, logout, profile, preferences, activity
- Clouds: OAuth flows, connection state, quotas, folder/file browsing per provider
- Files: unified listing, duplicate checks, upload/download/rename/delete
- Analytics: storage summary with quotas, type breakdown, duplicates, recent activity

```mermaid
graph TB
Client["Client"] --> Router["Express Router<br/>createApiRouter()"]
Router --> System["System Routes<br/>/health, /health/ready, /system/info"]
Router --> Auth["Auth Routes<br/>/auth/*"]
Router --> Clouds["Clouds Routes<br/>/clouds/*"]
Router --> Files["Files Routes<br/>/files/*"]
Router --> Analytics["Analytics Routes<br/>/analytics/*"]
Auth --> AuthCtrl["Auth Controller"]
AuthCtrl --> AuthService["Auth Service"]
Clouds --> CloudSvc["Cloud OAuth Service"]
Files --> UnifiedSvc["Unified Files Service"]
Analytics --> AnalyticsSvc["Analytics Service"]
```

**Diagram sources**
- [routes/index.ts:20-38](file://backend/src/routes/index.ts#L20-L38)
- [routes/system.routes.ts:4-52](file://backend/src/routes/system.routes.ts#L4-L52)
- [routes/auth.routes.ts:13-131](file://backend/src/routes/auth.routes.ts#L13-L131)
- [routes/clouds.routes.ts:39-295](file://backend/src/routes/clouds.routes.ts#L39-L295)
- [routes/files.routes.ts:78-405](file://backend/src/routes/files.routes.ts#L78-L405)
- [routes/analytics.routes.ts:15-46](file://backend/src/routes/analytics.routes.ts#L15-L46)

**Section sources**
- [routes/index.ts:1-39](file://backend/src/routes/index.ts#L1-L39)
- [config/swagger.ts:9-86](file://backend/src/config/swagger.ts#L9-L86)

## Core Components
- Versioning: All routes are mounted under /api/{API_VERSION} where API_VERSION defaults to v1.
- Authentication: Bearer JWT access tokens via Authorization header; optional auth middleware allows anonymous access on some endpoints while still attaching user context when present.
- Response envelope: All successful responses use a consistent JSON structure with success, message, data, and requestId fields.
- Error envelope: Errors include success=false, error.code, error.message, optional error.details, and requestId.

Key behaviors:
- Health and readiness endpoints return structured status information.
- Auth endpoints issue JWT access tokens and set HttpOnly refresh cookies.
- Clouds endpoints support PKCE OAuth flows and per-provider quota sync.
- Files endpoints provide unified cross-provider listing, search, pagination, and secure upload/download.
- Analytics endpoint aggregates quotas, type breakdown, largest files, duplicates, and recent activity.

**Section sources**
- [config/swagger.ts:10-23](file://backend/src/config/swagger.ts#L10-L23)
- [utils/ApiResponse.ts:13-44](file://backend/src/utils/ApiResponse.ts#L13-L44)
- [utils/ApiError.ts:10-61](file://backend/src/utils/ApiError.ts#L10-L61)
- [middleware/auth.ts:14-53](file://backend/src/middleware/auth.ts#L14-L53)

## Architecture Overview
The API follows an Express-based layered architecture:
- Routes define endpoints and validation schemas.
- Controllers orchestrate requests and map to services.
- Services implement business logic and interact with providers, databases, and caches.
- Middleware enforces authentication and optional auth contexts.
- Swagger JSDoc annotations generate OpenAPI 3.0 spec served at /api/docs and /api/docs.json.

```mermaid
sequenceDiagram
participant C as "Client"
participant R as "Express Router"
participant M as "Auth Middleware"
participant S as "Controller"
participant SV as "Service"
participant P as "Provider Registry"
C->>R : "HTTP Request"
R->>M : "Verify Bearer token (optional)"
M-->>R : "req.user or continue"
R->>S : "Route handler"
S->>SV : "Business operation"
SV->>P : "Adapter call (if needed)"
P-->>SV : "Result"
SV-->>S : "Data"
S-->>C : "sendSuccess envelope"
```

**Diagram sources**
- [routes/index.ts:20-38](file://backend/src/routes/index.ts#L20-L38)
- [middleware/auth.ts:14-53](file://backend/src/middleware/auth.ts#L14-L53)
- [controllers/auth.controller.ts:9-121](file://backend/src/controllers/auth.controller.ts#L9-L121)
- [services/auth.service.ts:42-221](file://backend/src/services/auth.service.ts#L42-L221)

## Detailed Component Analysis

### System Endpoints
Base path: /api/{API_VERSION}/system

Endpoints:
- GET /health
  - Purpose: Liveness check
  - Auth: None
  - Success response: { success, message, data: { status, service, apiVersion, environment, uptimeSeconds, timestamp } }
- GET /health/ready
  - Purpose: Dependency readiness (MongoDB, Redis)
  - Auth: None
  - Success response: { success, message, data: { status, dependencies: { mongodb, redis }, timestamp } }
  - Failure response: { success: false, error: { code: 'SERVICE_UNAVAILABLE', message, details: { status, dependencies } }, requestId }
- GET /system/info
  - Purpose: Platform metadata, security config status, provider descriptors
  - Auth: None
  - Success response: { success, message, data: { platform, brandName, subtitle, tagline, assistantName, apiVersion, currentPhase, securityConfig, providers, documentationUrl } }

Notes:
- Status codes: 200 for healthy, 503 when configured dependencies are not ready.
- Security flags indicate whether JWT secrets, token encryption key, database, and Redis are configured.

**Section sources**
- [routes/system.routes.ts:4-52](file://backend/src/routes/system.routes.ts#L4-L52)
- [controllers/system.controller.ts:15-113](file://backend/src/controllers/system.controller.ts#L15-L113)

### Authentication Endpoints
Base path: /api/{API_VERSION}/auth

Endpoints:
- POST /register
  - Body schema: name (string), email (string), password (string)
  - Validation: Registered via Zod schema
  - Auth: None
  - Success: 201, sets HttpOnly refresh cookie, returns { success, message, data: { user, accessToken } }
  - Errors: 409 if email exists; 503 if DB/JWT not configured
- POST /login
  - Body schema: email (string), password (string)
  - Validation: Registered via Zod schema
  - Auth: None
  - Success: Sets HttpOnly refresh cookie, returns { success, message, data: { user, accessToken } }
  - Errors: 401 invalid credentials
- POST /refresh
  - Auth: None (uses HttpOnly refresh cookie)
  - Success: Returns new access token and refresh cookie
  - Errors: 401 missing/invalid refresh cookie
- POST /logout
  - Auth: None
  - Success: Clears refresh cookie, returns { success, message, data: { signedOut: true } }
- GET /me
  - Auth: Bearer JWT required
  - Success: Returns { success, message, data: { user, preferences } }
  - Errors: 401 unauthorized
- PATCH /preferences
  - Auth: Bearer JWT required
  - Body schema: theme ('dark'|'light'), defaultViewMode ('grid'|'list'), aiProcessingConsent (boolean), duplicateAutoScan (boolean)
  - Success: Returns updated preferences
- GET /activity
  - Auth: Bearer JWT required
  - Query: limit (number, clamped between 1 and 50)
  - Success: Returns { success, message, data: { activities: [...] } }

Authentication flow:
- Login/register issues JWT access token and sets HttpOnly refresh cookie.
- Refresh reissues tokens using the refresh cookie.
- Protected endpoints require Authorization: Bearer <access_token>.

```mermaid
sequenceDiagram
participant Client as "Client"
participant AuthRoutes as "Auth Routes"
participant AuthCtrl as "Auth Controller"
participant AuthSvc as "Auth Service"
participant Token as "Token Service"
Client->>AuthRoutes : "POST /auth/login"
AuthRoutes->>AuthCtrl : "validate + asyncHandler"
AuthCtrl->>AuthSvc : "login({email,password})"
AuthSvc->>Token : "issueTokenPair(payload)"
Token-->>AuthSvc : "{accessToken, refreshToken}"
AuthSvc-->>AuthCtrl : "{user, accessToken, refreshToken}"
AuthCtrl->>AuthRoutes : "Set refresh cookie"
AuthRoutes-->>Client : "200 {success,message,data : {user,accessToken}}"
```

**Diagram sources**
- [routes/auth.routes.ts:13-131](file://backend/src/routes/auth.routes.ts#L13-L131)
- [controllers/auth.controller.ts:9-121](file://backend/src/controllers/auth.controller.ts#L9-L121)
- [services/auth.service.ts:42-221](file://backend/src/services/auth.service.ts#L42-L221)

**Section sources**
- [routes/auth.routes.ts:1-132](file://backend/src/routes/auth.routes.ts#L1-L132)
- [controllers/auth.controller.ts:1-121](file://backend/src/controllers/auth.controller.ts#L1-L121)
- [services/auth.service.ts:1-221](file://backend/src/services/auth.service.ts#L1-L221)
- [middleware/auth.ts:14-53](file://backend/src/middleware/auth.ts#L14-L53)

### Cloud Provider Endpoints
Base path: /api/{API_VERSION}/clouds

Common behavior:
- Optional authentication: If Authorization header is present, req.user is attached; otherwise requests proceed anonymously.
- Provider enum values: google_drive, onedrive, dropbox, icloud.

Endpoints:
- GET /connections
  - Purpose: List OAuth setup, connection state, reported quota
  - Success: { success, message, data: { providers: [...] } }
- GET /quotas
  - Purpose: Per-provider storage quotas (never pooled)
  - Success: { success, message, data: { quotas: [...], pooled: false } }
- GET /{provider}/quota
  - Purpose: Sync live storage quota for a connected provider
  - Params: provider (enum)
  - Success: { success, message, data: quota }
- GET /{provider}/oauth/url
  - Purpose: Generate PKCE OAuth 2.0 authorization URL
  - Params: provider (enum)
  - Success: { success, message, data: { url, state, ... } }
- GET /{provider}/callback
  - Purpose: OAuth callback handler
  - Query: code, state; error redirect if oauth_error present
  - Behavior: Redirects to frontend with connected=1 or oauth_error
- POST /{provider}/refresh
  - Purpose: Refresh OAuth access token
  - Params: provider (enum)
  - Success: { success, message, data: updated }
- DELETE /{provider}/connection
  - Purpose: Disconnect provider
  - Params: provider (enum)
  - Success: { success, message, data: { providerKey, connected: false } }
- GET /{provider}/files
  - Purpose: List provider folder contents
  - Params: provider (enum)
  - Query: folderId, folderPath, pageToken, q
  - Success: { success, message, data: result }
- GET /{provider}/search
  - Purpose: Search provider files
  - Params: provider (enum)
  - Query: q
  - Success: { success, message, data: result }
- POST /{provider}/folders
  - Purpose: Create folder in provider
  - Params: provider (enum)
  - Body: name (string, 1..120), parentId?, parentPath?
  - Success: 201 { success, message, data: created }

OAuth flow overview:
- Frontend obtains authorization URL, redirects user to provider, receives callback with code/state, completes OAuth, and redirects back to UI.

```mermaid
flowchart TD
Start(["Start"]) --> GetURL["GET /clouds/:provider/oauth/url"]
GetURL --> Redirect["Redirect to Provider OAuth"]
Redirect --> Callback["GET /clouds/:provider/callback?code&state"]
Callback --> Complete["completeOAuthCallback(provider, {code,state})"]
Complete --> Done(["Connected"])
```

**Diagram sources**
- [routes/clouds.routes.ts:117-171](file://backend/src/routes/clouds.routes.ts#L117-L171)

**Section sources**
- [routes/clouds.routes.ts:1-296](file://backend/src/routes/clouds.routes.ts#L1-L296)

### Unified File Endpoints
Base path: /api/{API_VERSION}/files

Common behavior:
- Optional authentication: Attaches req.user when valid Bearer token is present.
- Provider enum values: all, google_drive, onedrive, dropbox, icloud.

Endpoints:
- GET /
  - Purpose: Unified cross-provider file listing, search, filtering, sorting, pagination
  - Query:
    - provider: 'all' | 'google_drive' | 'onedrive' | 'dropbox' | 'icloud'
    - q: string (max 120)
    - type: 'all' | 'folders' | 'images' | 'video' | 'audio' | 'apps' | 'docs'
    - sortBy: 'name' | 'size' | 'modifiedAt'
    - sortOrder: 'asc' | 'desc'
    - page: number >= 1
    - pageSize: number 1..100
    - folderId?: string
    - folderPath?: string
  - Success: { success, message, data: result }
- GET /activity
  - Purpose: Recent file uploads and cloud operation audit logs
  - Query: limit (clamped 1..50)
  - Success: { success, message, data: { items: [...] } }
- POST /check-duplicate
  - Purpose: Check if file with same name exists in target folder
  - Body: provider (enum), fileName (string 1..255), size? (non-negative int), folderId?, folderPath?
  - Success: { success, message, data: result }
- POST /upload
  - Purpose: Stream raw file bytes to authorized provider
  - Headers:
    - Content-Type: application/octet-stream
    - x-file-name: UTF-8 encoded filename
    - x-provider: provider enum
    - x-mime-type: MIME type (default application/octet-stream)
    - x-folder-id?: string
    - x-folder-path?: string
  - Payload: Raw buffer up to 50MB
  - Success: 201 { success, message, data: uploaded }
  - Errors: 400 malformed headers or empty payload
- GET /:provider/:fileId/download
  - Purpose: Download file through provider API
  - Params: provider (enum), fileId (string)
  - Query: path (alternative to fileId)
  - Response: Binary stream with headers Cache-Control=no-store, X-File-Name, Content-Type, Content-Disposition
- PATCH /:provider/:fileId/rename
  - Purpose: Rename file in provider
  - Params: provider (enum), fileId (string)
  - Body: name (string 1..255)
  - Success: { success, message, data: updated }
- DELETE /:provider/:fileId
  - Purpose: Delete file in provider
  - Params: provider (enum), fileId (string)
  - Success: { success, message, data: deleted }

Upload algorithm overview:
- Validate headers and body schema
- Decode filename safely
- Ensure non-empty buffer
- Resolve ownerKey and provider access token
- Call adapter.uploadFile
- Record session and cloud activity
- Return success or record failure and propagate error

```mermaid
flowchart TD
Entry(["POST /files/upload"]) --> ParseHeaders["Parse x-file-name, x-provider, x-mime-type, x-folder-*"]
ParseHeaders --> Validate{"Schema valid?"}
Validate --> |No| Err400["400 VALIDATION_ERROR"]
Validate --> |Yes| CheckBuffer{"Buffer non-empty?"}
CheckBuffer --> |No| ErrEmpty["400 EMPTY_FILE_PAYLOAD"]
CheckBuffer --> |Yes| Resolve["Resolve ownerKey & access token"]
Resolve --> Upload["adapter.uploadFile(...)"]
Upload --> Record["Record session & cloud activity"]
Record --> Success["201 {success,message,data}"]
Upload --> |Error| Fail["Record failure & throw error"]
```

**Diagram sources**
- [routes/files.routes.ts:171-272](file://backend/src/routes/files.routes.ts#L171-L272)

**Section sources**
- [routes/files.routes.ts:1-406](file://backend/src/routes/files.routes.ts#L1-L406)

### Analytics Endpoints
Base path: /api/{API_VERSION}/analytics

Endpoints:
- GET /summary
  - Purpose: Live per-provider storage analytics, file-type distribution, largest files, cross-provider duplicate report
  - Auth: Optional (attaches user context if present)
  - Success: { success, message, data: { quotas, pooled: false, totals, typeBreakdown, largestFiles, duplicateGroups, recentActivity, providerErrors } }

Response fields:
- quotas: Array of per-provider quota reports
- totals: connectedCount, reportedQuotaCount, unavailableQuotaCount, reportedUsedBytes, reportedQuotaBytes, totalFilesScanned
- typeBreakdown: category counts and totalBytes for images, video, apps, audio, docs, folders
- largestFiles: Top 10 non-folder items by size
- duplicateGroups: Groups matched by checksum or name+size
- recentActivity: Last 15 file activity records
- providerErrors: Provider-specific errors encountered during aggregation

**Section sources**
- [routes/analytics.routes.ts:1-47](file://backend/src/routes/analytics.routes.ts#L1-L47)
- [services/analytics.service.ts:1-151](file://backend/src/services/analytics.service.ts#L1-L151)

## Dependency Analysis
- Route composition: createApiRouter mounts system, auth, clouds, files, analytics, and assistant routers under their respective prefixes.
- Shared dependencies:
  - Config: env object supplies API_VERSION, allowedOrigins, and provider credentials.
  - Provider registry: Used by clouds and files routes to resolve adapters.
  - Optional auth middleware: Used by clouds, files, and analytics to attach user context without blocking anonymous access.
- External integrations:
  - MongoDB and Redis statuses are checked by system readiness.
  - Provider OAuth flows depend on configured client IDs/secrets and redirect URIs.

```mermaid
graph LR
Env["env.ts"] --> Swagger["swagger.ts"]
Env --> Routes["routes/*.ts"]
Routes --> Controllers["controllers/*.ts"]
Controllers --> Services["services/*.ts"]
Services --> Providers["providers/*"]
Services --> DB["MongoDB"]
Services --> Cache["Redis"]
```

**Diagram sources**
- [config/env.ts:26-102](file://backend/src/config/env.ts#L26-L102)
- [config/swagger.ts:9-86](file://backend/src/config/swagger.ts#L9-L86)
- [routes/index.ts:20-38](file://backend/src/routes/index.ts#L20-L38)

**Section sources**
- [routes/index.ts:1-39](file://backend/src/routes/index.ts#L1-L39)
- [config/env.ts:1-102](file://backend/src/config/env.ts#L1-L102)

## Performance Considerations
- Pagination: Use page and pageSize on unified file listing; pageSize max is 100.
- Sorting: Prefer sortBy=size for analytics and large file discovery.
- Upload limits: Upload endpoint accepts up to 50MB raw payloads.
- Quota sync: Per-provider quota sync is explicit; avoid excessive calls to /clouds/:provider/quota.
- Activity logs: Limit recent activity queries to reduce load.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Missing or invalid Authorization header:
  - Ensure Authorization: Bearer <token> is set for protected endpoints.
  - For optional endpoints, token is ignored if invalid but does not block the request.
- Invalid credentials:
  - Verify email/password and ensure account exists.
  - Check for failed login attempts recorded in activity logs.
- Database not ready:
  - Health readiness returns 503 with dependency details; verify MONGO_URI and REDIS_URL.
- OAuth callback failures:
  - Ensure code and state are present; errors redirect to frontend with oauth_error query parameter.
- Upload errors:
  - Validate headers and content type; ensure non-empty buffer and correct provider.
  - Failed uploads are recorded with errorMessage for diagnostics.

Error envelope:
- { success: false, error: { code, message, details? }, requestId }

Status codes:
- 200 OK
- 201 Created
- 400 Bad Request (validation errors)
- 401 Unauthorized
- 403 Forbidden
- 404 Not Found
- 409 Conflict
- 429 Too Many Requests
- 501 Not Implemented
- 503 Service Unavailable

Rate limiting:
- Rate limit window and max are configurable via RATE_LIMIT_WINDOW_MS and RATE_LIMIT_MAX.
- Exceeding limits results in 429 with code RATE_LIMIT_EXCEEDED.

**Section sources**
- [utils/ApiError.ts:10-61](file://backend/src/utils/ApiError.ts#L10-L61)
- [config/env.ts:35-40](file://backend/src/config/env.ts#L35-L40)
- [controllers/system.controller.ts:35-76](file://backend/src/controllers/system.controller.ts#L35-L76)

## Conclusion
CloudX’s REST API provides a robust foundation for multi-cloud storage management with clear versioning, consistent response envelopes, strong validation, and comprehensive error handling. Use the provided OpenAPI specification at /api/docs and /api/docs.json for precise schema definitions and interactive exploration. Follow the authentication guidelines, respect rate limits, and leverage pagination and sorting to optimize performance.

[No sources needed since this section summarizes without analyzing specific files]