# Analytics Endpoints

<cite>
**Referenced Files in This Document**
- [analytics.routes.ts](file://backend/src/routes/analytics.routes.ts)
- [analytics.service.ts](file://backend/src/services/analytics.service.ts)
- [auth.ts](file://backend/src/middleware/auth.ts)
- [ApiResponse.ts](file://backend/src/utils/ApiResponse.ts)
- [asyncHandler.ts](file://backend/src/utils/asyncHandler.ts)
- [ApiError.ts](file://backend/src/utils/ApiError.ts)
- [cloudOAuth.service.ts](file://backend/src/services/cloudOAuth.service.ts)
- [User.model.ts](file://backend/src/models/User.model.ts)
- [analytics.test.ts](file://backend/tests/integration/analytics.test.ts)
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
This document provides detailed API documentation for the analytics endpoints, focusing on GET /api/v1/analytics/summary. It explains authentication behavior, ownerKey resolution for authenticated and anonymous requests, request parameters, response schema, error handling, and integration with ApiResponse and asyncHandler utilities.

## Project Structure
The analytics endpoint is implemented as an Express route that uses optional authentication middleware, resolves the effective ownerKey, calls the analytics service to aggregate storage data across providers, and returns a consistent JSON envelope via ApiResponse. The service composes quota reports, unified file listings, recent activity, type breakdowns, largest files, duplicate groups, and provider errors.

```mermaid
graph TB
Client["Client"] --> Router["Express Router<br/>GET /api/v1/analytics/summary"]
Router --> OptionalAuth["createOptionalAuthMiddleware"]
Router --> Handler["asyncHandler + Route Handler"]
Handler --> OwnerKey["resolveOwnerKey(user.sub)"]
Handler --> Service["getStorageAnalyticsSummary(ownerKey)"]
Service --> Quotas["listAllCloudQuotas"]
Service --> Unified["listUnifiedCloudFiles"]
Service --> Activity["listRecentFileActivity"]
Handler --> Response["sendSuccess ApiResponse"]
```

**Diagram sources**
- [analytics.routes.ts:15-46](file://backend/src/routes/analytics.routes.ts#L15-L46)
- [analytics.service.ts:55-150](file://backend/src/services/analytics.service.ts#L55-L150)
- [auth.ts:38-53](file://backend/src/middleware/auth.ts#L38-L53)
- [ApiResponse.ts:32-44](file://backend/src/utils/ApiResponse.ts#L32-L44)

**Section sources**
- [analytics.routes.ts:1-47](file://backend/src/routes/analytics.routes.ts#L1-L47)
- [analytics.service.ts:1-151](file://backend/src/services/analytics.service.ts#L1-L151)

## Core Components
- Route handler: Registers GET /summary under /api/v1/analytics, applies optional auth middleware, wraps handler with asyncHandler, resolves ownerKey, calls analytics service, and responds with sendSuccess.
- Optional authentication middleware: Attaches req.user when a valid Bearer token is present; otherwise allows anonymous access without failing.
- OwnerKey resolution: Converts user.sub from JWT into a stable ownerKey; falls back to standalone when no user is present or sub is empty.
- Analytics service: Aggregates quotas, unified files, recent activity, type breakdown, largest files, duplicate groups, and provider errors.
- ApiResponse utility: Provides a consistent JSON envelope with success flag, message, data, meta, and requestId.
- asyncHandler: Wraps async handlers so rejected promises are forwarded to the global error middleware.

**Section sources**
- [analytics.routes.ts:15-46](file://backend/src/routes/analytics.routes.ts#L15-L46)
- [auth.ts:38-53](file://backend/src/middleware/auth.ts#L38-L53)
- [cloudOAuth.service.ts:78-80](file://backend/src/services/cloudOAuth.service.ts#L78-L80)
- [analytics.service.ts:55-150](file://backend/src/services/analytics.service.ts#L55-L150)
- [ApiResponse.ts:13-44](file://backend/src/utils/ApiResponse.ts#L13-L44)
- [asyncHandler.ts:6-12](file://backend/src/utils/asyncHandler.ts#L6-L12)

## Architecture Overview
The endpoint supports both authenticated and anonymous usage:
- Authenticated: A valid Authorization: Bearer <JWT> header sets req.user. The JWT payload includes sub, which becomes the ownerKey.
- Anonymous: Without a valid token, ownerKey defaults to standalone, enabling local or standalone mode where provider connections are scoped to a non-user identity.

```mermaid
sequenceDiagram
participant C as "Client"
participant R as "Router /summary"
participant M as "Optional Auth Middleware"
participant H as "Route Handler"
participant S as "Analytics Service"
participant Q as "Quota Service"
participant U as "Unified Files Service"
participant A as "Activity Service"
participant E as "Error Middleware"
C->>R : GET /api/v1/analytics/summary
R->>M : Apply createOptionalAuthMiddleware
M-->>R : req.user set if valid Bearer token
R->>H : asyncHandler wrapper
H->>H : resolveOwnerKey(req.user?.sub)
H->>S : getStorageAnalyticsSummary(config, registry, ownerKey)
S->>Q : listAllCloudQuotas(config, ownerKey)
S->>U : listUnifiedCloudFiles(config, registry, ownerKey, options)
S->>A : listRecentFileActivity(ownerKey, limit)
Q-->>S : CloudQuotaReport[]
U-->>S : UnifiedFileList
A-->>S : FileActivityRecord[]
S-->>H : StorageAnalyticsSummary
H->>C : sendSuccess ApiResponse {success,message,data}
Note over H,E : If handler throws, asyncHandler forwards to error middleware
```

**Diagram sources**
- [analytics.routes.ts:15-46](file://backend/src/routes/analytics.routes.ts#L15-L46)
- [analytics.service.ts:55-150](file://backend/src/services/analytics.service.ts#L55-L150)
- [auth.ts:38-53](file://backend/src/middleware/auth.ts#L38-L53)
- [asyncHandler.ts:6-12](file://backend/src/utils/asyncHandler.ts#L6-L12)

## Detailed Component Analysis

### Endpoint Specification: GET /api/v1/analytics/summary
- Path: /api/v1/analytics/summary
- Method: GET
- Authentication: Optional. A valid Authorization: Bearer <JWT> header enables per-user scoping via ownerKey. Without it, the endpoint runs in standalone mode.
- Request Parameters: None. All scoping is derived from the optional JWT.
- Success Response: HTTP 200 with a consistent JSON envelope containing data.
- Error Handling: Errors thrown by the handler propagate through asyncHandler to the global error middleware. Invalid or missing tokens are ignored by optional auth middleware; other errors surface via ApiError.

Request examples:
- Anonymous request:
  - Headers: none
  - Body: none
- Authenticated request:
  - Headers: Authorization: Bearer <JWT>
  - Body: none

Response schema (envelope):
- success: boolean
- message: string
- data: object
- meta: object (optional)
- requestId: string (optional)

Data fields:
- quotas: array of quota reports per provider
- pooled: boolean (always false for this endpoint)
- totals: object
  - connectedCount: number
  - reportedQuotaCount: number
  - unavailableQuotaCount: number
  - reportedUsedBytes: number
  - reportedQuotaBytes: number
  - totalFilesScanned: number
- typeBreakdown: array of category metrics
  - category: string
  - count: number
  - totalBytes: number
- largestFiles: array of file items sorted by size descending
- duplicateGroups: array of duplicate groups
  - groupKey: string
  - matchType: checksum | name_and_size
  - size: number
  - checksum: string (optional)
  - files: array of file items
- recentActivity: array of recent activity records
- providerErrors: array of provider error entries

Status codes:
- 200: Success
- 401: Missing or invalid Authorization header when required by other routes; not enforced here due to optional auth
- 403: Forbidden if role-based authorization were applied; not enforced here
- 4xx/5xx: Propagated from services or downstream providers via ApiError

Error responses:
- When an operational error occurs, the global error middleware formats ApiError instances with statusCode, code, message, and details.

**Section sources**
- [analytics.routes.ts:15-46](file://backend/src/routes/analytics.routes.ts#L15-L46)
- [analytics.service.ts:28-44](file://backend/src/services/analytics.service.ts#L28-L44)
- [analytics.service.ts:129-150](file://backend/src/services/analytics.service.ts#L129-L150)
- [ApiResponse.ts:13-44](file://backend/src/utils/ApiResponse.ts#L13-L44)
- [ApiError.ts:10-61](file://backend/src/utils/ApiError.ts#L10-L61)

### Authentication Behavior and OwnerKey Resolution
- Optional authentication middleware:
  - Reads Authorization header.
  - If present and starts with Bearer, attempts to verify the token.
  - On success, attaches decoded payload to req.user.
  - On failure or absence, continues without blocking the request.
- OwnerKey resolution:
  - Uses user.sub from the JWT payload.
  - Falls back to standalone when user is absent or sub is empty.

```mermaid
flowchart TD
Start(["Request Received"]) --> CheckHeader{"Authorization header present?"}
CheckHeader --> |No| UseStandalone["ownerKey = 'standalone'"]
CheckHeader --> |Yes| ParseBearer{"Starts with 'Bearer '?"}
ParseBearer --> |No| UseStandalone
ParseBearer --> |Yes| VerifyToken["verifyAccessToken(token)"]
VerifyToken --> TokenValid{"Valid?"}
TokenValid --> |Yes| SetUser["req.user = payload"]
SetUser --> ResolveSub["ownerKey = payload.sub"]
TokenValid --> |No| IgnoreInvalid["Ignore invalid token"]
IgnoreInvalid --> UseStandalone
ResolveSub --> Proceed["Proceed to handler"]
UseStandalone --> Proceed
```

**Diagram sources**
- [auth.ts:38-53](file://backend/src/middleware/auth.ts#L38-L53)
- [cloudOAuth.service.ts:78-80](file://backend/src/services/cloudOAuth.service.ts#L78-L80)

**Section sources**
- [auth.ts:38-53](file://backend/src/middleware/auth.ts#L38-L53)
- [cloudOAuth.service.ts:78-80](file://backend/src/services/cloudOAuth.service.ts#L78-L80)

### Integration with ApiResponse and asyncHandler
- ApiResponse:
  - sendSuccess builds a consistent envelope with success, message, data, optional meta, and requestId from res.locals.requestId.
- asyncHandler:
  - Wraps async handlers to catch rejections and forward them to the next error-handling middleware.

```mermaid
classDiagram
class ApiResponse {
+boolean success
+string message
+T data
+object meta
+string requestId
}
class sendSuccess {
+sendSuccess(res, options)
}
class asyncHandler {
+asyncHandler(fn)
}
ApiResponse <.. sendSuccess : "used by"
asyncHandler <.. RouteHandler : "wraps"
```

**Diagram sources**
- [ApiResponse.ts:13-44](file://backend/src/utils/ApiResponse.ts#L13-L44)
- [asyncHandler.ts:6-12](file://backend/src/utils/asyncHandler.ts#L6-L12)

**Section sources**
- [ApiResponse.ts:13-44](file://backend/src/utils/ApiResponse.ts#L13-L44)
- [asyncHandler.ts:6-12](file://backend/src/utils/asyncHandler.ts#L6-L12)

### Analytics Service Data Aggregation
The analytics service performs parallel aggregation:
- Quotas: Retrieves per-provider quota reports.
- Unified files: Lists files across providers with sorting and pagination.
- Recent activity: Fetches recent file activity.
- Type breakdown: Counts files and bytes per category.
- Largest files: Top N files by size.
- Duplicate groups: Groups files by checksum or name+size.
- Totals: Aggregates connected providers, reported quotas, used/quota bytes, and scanned files.
- Provider errors: Carries provider-level errors from unified listing.

```mermaid
flowchart TD
Entry(["getStorageAnalyticsSummary"]) --> Parallel["Promise.all([quotas, unified, recentActivity])"]
Parallel --> ComputeTotals["Compute totals from quotas"]
Parallel --> BuildCategories["Build category map"]
Parallel --> BucketDupes["Bucket duplicates by key"]
ComputeTotals --> Assemble["Assemble summary object"]
BuildCategories --> Assemble
BucketDupes --> Assemble
Assemble --> Return(["Return StorageAnalyticsSummary"])
```

**Diagram sources**
- [analytics.service.ts:55-150](file://backend/src/services/analytics.service.ts#L55-L150)

**Section sources**
- [analytics.service.ts:55-150](file://backend/src/services/analytics.service.ts#L55-L150)

### Request and Response Examples
- Anonymous request:
  - Request:
    - GET /api/v1/analytics/summary
    - Headers: none
  - Response:
    - Status: 200
    - Body:
      - success: true
      - message: "Storage analytics summary retrieved"
      - data:
        - quotas: []
        - pooled: false
        - totals:
          - connectedCount: 0
          - reportedQuotaCount: 0
          - unavailableQuotaCount: 4
          - reportedUsedBytes: 0
          - reportedQuotaBytes: 0
          - totalFilesScanned: 0
        - typeBreakdown: []
        - largestFiles: []
        - duplicateGroups: []
        - recentActivity: []
        - providerErrors: []

- Authenticated request:
  - Request:
    - GET /api/v1/analytics/summary
    - Headers: Authorization: Bearer <JWT>
  - Response:
    - Status: 200
    - Body:
      - success: true
      - message: "Storage analytics summary retrieved"
      - data:
        - quotas: [...]
        - pooled: false
        - totals:
          - connectedCount: number
          - reportedQuotaCount: number
          - unavailableQuotaCount: number
          - reportedUsedBytes: number
          - reportedQuotaBytes: number
          - totalFilesScanned: number
        - typeBreakdown: [...]
        - largestFiles: [...]
        - duplicateGroups: [...]
        - recentActivity: [...]
        - providerErrors: [...]

- Error response example:
  - Status: 4xx or 5xx depending on ApiError
  - Body:
    - success: false
    - message: string
    - code: string
    - details: object (optional)

**Section sources**
- [analytics.routes.ts:33-43](file://backend/src/routes/analytics.routes.ts#L33-L43)
- [analytics.service.ts:129-150](file://backend/src/services/analytics.service.ts#L129-L150)
- [ApiResponse.ts:32-44](file://backend/src/utils/ApiResponse.ts#L32-L44)
- [ApiError.ts:10-61](file://backend/src/utils/ApiError.ts#L10-L61)

## Dependency Analysis
The endpoint depends on:
- Optional authentication middleware for attaching user context.
- OwnerKey resolver for scoping.
- Analytics service for aggregation.
- Quota and unified file services for data retrieval.
- ApiResponse and asyncHandler for response formatting and error propagation.

```mermaid
graph LR
Routes["analytics.routes.ts"] --> Middleware["auth.ts"]
Routes --> Service["analytics.service.ts"]
Service --> OAuth["cloudOAuth.service.ts"]
Routes --> UtilsResp["ApiResponse.ts"]
Routes --> UtilsAsync["asyncHandler.ts"]
UtilsResp --> Types["express.Response"]
UtilsAsync --> Types
```

**Diagram sources**
- [analytics.routes.ts:1-47](file://backend/src/routes/analytics.routes.ts#L1-L47)
- [auth.ts:1-69](file://backend/src/middleware/auth.ts#L1-L69)
- [analytics.service.ts:1-151](file://backend/src/services/analytics.service.ts#L1-L151)
- [cloudOAuth.service.ts:1-795](file://backend/src/services/cloudOAuth.service.ts#L1-L795)
- [ApiResponse.ts:1-45](file://backend/src/utils/ApiResponse.ts#L1-L45)
- [asyncHandler.ts:1-13](file://backend/src/utils/asyncHandler.ts#L1-L13)

**Section sources**
- [analytics.routes.ts:1-47](file://backend/src/routes/analytics.routes.ts#L1-L47)
- [auth.ts:1-69](file://backend/src/middleware/auth.ts#L1-L69)
- [analytics.service.ts:1-151](file://backend/src/services/analytics.service.ts#L1-L151)
- [cloudOAuth.service.ts:1-795](file://backend/src/services/cloudOAuth.service.ts#L1-L795)
- [ApiResponse.ts:1-45](file://backend/src/utils/ApiResponse.ts#L1-L45)
- [asyncHandler.ts:1-13](file://backend/src/utils/asyncHandler.ts#L1-L13)

## Performance Considerations
- Parallel aggregation: The analytics service uses Promise.all to fetch quotas, unified files, and recent activity concurrently, reducing overall latency.
- Pagination and limits: Unified file listing uses page and pageSize parameters to bound memory and network usage.
- Category mapping: Uses Map structures for O(1) lookups while computing type breakdowns and duplicate buckets.
- Duplicate detection: Buckets files by checksum or name+size; only groups with more than one file are included in results.
- Provider errors: Errors from providers are aggregated rather than failing the entire request, improving resilience.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Missing or invalid Authorization header:
  - For this endpoint, optional auth ignores invalid tokens; ensure you pass a valid JWT if you need per-user scoping.
- No connected providers:
  - Expect all quotas to be unavailable; totals reflect zero connected providers and maximum unavailable quota count.
- Provider quota unavailable:
  - Quota reporting status may be unavailable; check provider connection and credentials configuration.
- Duplicate groups empty:
  - Ensure multiple files share checksum or normalized name+size across providers.
- Large response payloads:
  - Adjust pageSize in unified file listing within service logic if customizing behavior.

Validation references:
- Tests confirm anonymous behavior and aggregation with mocked provider responses.

**Section sources**
- [analytics.test.ts:27-36](file://backend/tests/integration/analytics.test.ts#L27-L36)
- [analytics.test.ts:38-139](file://backend/tests/integration/analytics.test.ts#L38-L139)

## Conclusion
The GET /api/v1/analytics/summary endpoint provides a flexible, optionally authenticated analytics summary across cloud providers. It supports both per-user scoping via JWT and standalone mode, aggregates quotas, file metadata, recent activity, and duplicate detection, and returns a consistent JSON envelope. Errors are handled uniformly through ApiError and asyncHandler, ensuring predictable client behavior.

[No sources needed since this section summarizes without analyzing specific files]