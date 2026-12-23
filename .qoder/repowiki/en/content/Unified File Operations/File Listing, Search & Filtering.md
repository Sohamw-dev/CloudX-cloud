# File Listing, Search & Filtering

<cite>
**Referenced Files in This Document**
- [files.routes.ts](file://backend/src/routes/files.routes.ts)
- [unifiedFiles.service.ts](file://backend/src/services/unifiedFiles.service.ts)
- [BaseCloudProvider.ts](file://backend/src/providers/BaseCloudProvider.ts)
- [GoogleDriveProvider.ts](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts)
- [DropboxProvider.ts](file://backend/src/providers/dropbox/DropboxProvider.ts)
- [OneDriveProvider.ts](file://backend/src/providers/oneDrive/OneDriveProvider.ts)
- [ICloudProvider.ts](file://backend/src/providers/icloud/ICloudProvider.ts)
- [cloudOAuth.service.ts](file://backend/src/services/cloudOAuth.service.ts)
- [FileMetadata.model.ts](file://backend/src/models/FileMetadata.model.ts)
- [auth.ts](file://backend/src/middleware/auth.ts)
- [cloudx.ts](file://frontend/src/types/cloudx.ts)
- [unifiedFiles.test.ts](file://backend/tests/integration/unifiedFiles.test.ts)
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
This document explains CloudX’s unified file listing, search, and filtering capabilities exposed by the `GET /api/v1/files` endpoint. It describes how multiple connected cloud providers are aggregated, how heterogeneous provider responses are normalized into a consistent structure, how client-side filtering and sorting are applied, and how pagination is returned with total counts and provider error reporting. It also documents authentication behavior, error handling for disconnected or restricted providers, performance characteristics for large result sets, and example cross-provider browsing workflows.

## Project Structure
The feature spans backend routes, services, provider adapters, OAuth token management, optional authentication middleware, and frontend type definitions. The request path is registered under `/api/v1/files`, validated, routed to a service that coordinates provider calls, normalizes results, applies filters and sorting, and returns paginated output.

```mermaid
graph TB
Client["Frontend Client"] --> API["Express Router<br/>GET /api/v1/files"]
API --> Service["Unified Files Service<br/>listUnifiedCloudFiles"]
Service --> OAuth["Cloud OAuth Service<br/>getProviderAccessToken<br/>listAllCloudConnections"]
Service --> Registry["Provider Registry"]
Registry --> GDrive["GoogleDriveProvider"]
Registry --> OneDrive["OneDriveProvider"]
Registry --> Dropbox["DropboxProvider"]
Registry --> iCloud["ICloudProvider"]
Service --> DB["File Metadata Model<br/>optional sync"]
Service --> Response["UnifiedFilesResult"]
```

**Diagram sources**
- [files.routes.ts:95-118](file://backend/src/routes/files.routes.ts#L95-L118)
- [unifiedFiles.service.ts:182-290](file://backend/src/services/unifiedFiles.service.ts#L182-L290)
- [cloudOAuth.service.ts:306-317](file://backend/src/services/cloudOAuth.service.ts#L306-L317)
- [BaseCloudProvider.ts:141-188](file://backend/src/providers/BaseCloudProvider.ts#L141-L188)

**Section sources**
- [files.routes.ts:1-406](file://backend/src/routes/files.routes.ts#L1-L406)
- [unifiedFiles.service.ts:1-351](file://backend/src/services/unifiedFiles.service.ts#L1-L351)

## Core Components
- Route layer validates query parameters and delegates to the unified files service.
- Unified files service aggregates connected providers, fetches files or search results, normalizes entries, classifies categories, sorts, filters, and paginates.
- Provider adapters implement list and search operations against Google Drive, OneDrive, Dropbox, and iCloud.
- OAuth service resolves owner keys, lists connections, and provides access tokens.
- Optional JWT middleware attaches user context without blocking standalone usage.
- Frontend types define the expected response shape.

Key responsibilities:
- Query validation: provider selection, search text, type filter, sort fields, order, page, pageSize, folderId, folderPath.
- Aggregation: parallel provider calls with per-provider error capture.
- Normalization: mapping provider-specific entries to a shared structure.
- Classification: categorizing items as folders, images, video, audio, apps, or docs.
- Sorting: name, size, modifiedAt with ascending or descending order.
- Pagination: totalItems, totalPages, safePage clamping, pageSize limits.
- Error reporting: providerErrors array for failed providers.

**Section sources**
- [files.routes.ts:26-38](file://backend/src/routes/files.routes.ts#L26-L38)
- [files.routes.ts:95-118](file://backend/src/routes/files.routes.ts#L95-L118)
- [unifiedFiles.service.ts:13-43](file://backend/src/services/unifiedFiles.service.ts#L13-L43)
- [unifiedFiles.service.ts:66-88](file://backend/src/services/unifiedFiles.service.ts#L66-L88)
- [unifiedFiles.service.ts:182-290](file://backend/src/services/unifiedFiles.service.ts#L182-L290)
- [BaseCloudProvider.ts:26-40](file://backend/src/providers/BaseCloudProvider.ts#L26-L40)
- [auth.ts:38-53](file://backend/src/middleware/auth.ts#L38-L53)
- [cloudx.ts:83-112](file://frontend/src/types/cloudx.ts#L83-L112)

## Architecture Overview
The endpoint uses an optional authentication middleware so requests can run in standalone mode or with a valid JWT. The route validates query parameters using a schema, then calls the unified files service. The service enumerates connected accounts, retrieves access tokens, and invokes provider adapters. Results are merged, classified, filtered, sorted, and paginated before being wrapped in a success envelope.

```mermaid
sequenceDiagram
participant C as "Client"
participant R as "Express Router"
participant S as "Unified Files Service"
participant O as "Cloud OAuth Service"
participant P as "Provider Adapter"
participant M as "File Metadata Model"
C->>R : GET /api/v1/files?provider=all&q=&type=&sortBy=&sortOrder=&page=&pageSize=&folderId=&folderPath=
R->>R : validate(query)
R->>S : listUnifiedCloudFiles(config, ownerKey, query)
S->>O : listAllCloudConnections(ownerKey)
O-->>S : connectedProviders[]
loop For each connected provider
S->>O : getProviderAccessToken(provider, config, ownerKey)
O-->>S : accessToken
S->>P : listFiles(ctx, options) OR searchFiles(ctx, {q, pageSize})
P-->>S : CloudListResult
S->>M : syncMetadataIfConnected(ownerKey, provider, items)
end
S->>S : classify + filter + sort + paginate
S-->>R : UnifiedFilesResult
R-->>C : sendSuccess({message, data})
```

**Diagram sources**
- [files.routes.ts:95-118](file://backend/src/routes/files.routes.ts#L95-L118)
- [unifiedFiles.service.ts:182-290](file://backend/src/services/unifiedFiles.service.ts#L182-L290)
- [cloudOAuth.service.ts:666-708](file://backend/src/services/cloudOAuth.service.ts#L666-L708)
- [BaseCloudProvider.ts:141-188](file://backend/src/providers/BaseCloudProvider.ts#L141-L188)

## Detailed Component Analysis

### Endpoint Definition and Validation
- Path: `GET /api/v1/files`
- Authentication: optional JWT via `createOptionalAuthMiddleware`. If present, `req.user` is attached; otherwise, requests run in standalone mode.
- Query parameters:
  - `provider`: `'all' | 'google_drive' | 'onedrive' | 'dropbox' | 'icloud'`
  - `q`: string, trimmed, max length 120
  - `type`: `'all' | 'folders' | 'images' | 'video' | 'audio' | 'apps' | 'docs'`
  - `sortBy`: `'name' | 'size' | 'modifiedAt'`
  - `sortOrder`: `'asc' | 'desc'`
  - `page`: integer >= 1
  - `pageSize`: integer between 1 and 100
  - `folderId`: string (used by most providers)
  - `folderPath`: string (used by Dropbox)

Validation ensures safe defaults and bounds. Invalid values return validation errors from the middleware.

**Section sources**
- [files.routes.ts:26-38](file://backend/src/routes/files.routes.ts#L26-L38)
- [files.routes.ts:95-118](file://backend/src/routes/files.routes.ts#L95-L118)
- [auth.ts:38-53](file://backend/src/middleware/auth.ts#L38-L53)

### Request Schema
Query parameters:
- `provider`: optional enum including `'all'`
- `q`: optional string, trimmed, max 120 characters
- `type`: optional enum including `'all'`
- `sortBy`: optional enum `'name' | 'size' | 'modifiedAt'`
- `sortOrder`: optional enum `'asc' | 'desc'`
- `page`: optional integer >= 1
- `pageSize`: optional integer between 1 and 100
- `folderId`: optional string
- `folderPath`: optional string

Response envelope:
- `message`: string
- `data`: `UnifiedFilesResult`

**Section sources**
- [files.routes.ts:26-38](file://backend/src/routes/files.routes.ts#L26-L38)
- [files.routes.ts:113-117](file://backend/src/routes/files.routes.ts#L113-L117)

### Response Schema
`UnifiedFilesResult` includes:
- `items`: array of `UnifiedFileItem`
- `totalItems`: number
- `page`: number
- `pageSize`: number
- `totalPages`: number
- `connectedProviders`: array of provider keys
- `providerErrors`: array of `{ providerKey, message }`

`UnifiedFileItem` extends the normalized cloud entry with:
- `providerKey`: provider identifier
- `providerLabel`: human-readable label
- `category`: one of `'folders' | 'images' | 'video' | 'audio' | 'apps' | 'docs'`

Frontend types mirror this structure.

**Section sources**
- [unifiedFiles.service.ts:17-43](file://backend/src/services/unifiedFiles.service.ts#L17-L43)
- [cloudx.ts:83-112](file://frontend/src/types/cloudx.ts#L83-L112)

### Aggregation and Normalization
- Connected providers are resolved via the OAuth service.
- For each connected provider:
  - Access token is retrieved.
  - If a search query exists, `searchFiles` is called; otherwise `listFiles` is called.
  - Dropbox uses `folderPath`; other providers use `folderId`.
  - Results are normalized to `CloudFileEntry`.
  - Entries are enriched with `providerKey`, `providerLabel`, and `category`.
  - Metadata is optionally synced to the database when connected and MongoDB is available.

Normalization contract:
- `id`, `name`, `mimeType`, `size`, `isFolder`, `modifiedAt`, optional `webViewUrl`, optional `checksum`.

Classification rules:
- Folders are always categorized as `'folders'`.
- Images match image MIME prefixes or common image extensions.
- Video matches video MIME prefixes or common video extensions.
- Audio matches audio MIME prefixes or common audio extensions.
- Apps match executable/archive extensions like `.exe`, `.apk`, `.dmg`, `.zip`, etc.
- Everything else becomes `'docs'`.

**Section sources**
- [unifiedFiles.service.ts:137-180](file://backend/src/services/unifiedFiles.service.ts#L137-L180)
- [unifiedFiles.service.ts:182-250](file://backend/src/services/unifiedFiles.service.ts#L182-L250)
- [unifiedFiles.service.ts:66-88](file://backend/src/services/unifiedFiles.service.ts#L66-L88)
- [BaseCloudProvider.ts:26-40](file://backend/src/providers/BaseCloudProvider.ts#L26-L40)

### Filtering and Sorting
- Type filter: keeps items whose category equals the requested type or all.
- Search filter: case-insensitive substring match on item name when `q` is provided.
- Sorting:
  - When sorting by `name`, folders appear first regardless of order direction.
  - Name comparison uses locale-aware string comparison.
  - Size comparison uses numeric difference.
  - Modified date comparison uses parsed timestamps.
  - Ascending or descending order is applied after base comparison.

**Section sources**
- [unifiedFiles.service.ts:252-274](file://backend/src/services/unifiedFiles.service.ts#L252-L274)

### Pagination
- Default page is 1; default pageSize is 25, capped at 100.
- Total items are computed after filtering.
- Total pages are calculated from total items and pageSize.
- Page is clamped to the maximum total page to avoid out-of-range slices.
- Items slice is computed from safe page and pageSize.

**Section sources**
- [unifiedFiles.service.ts:195-196](file://backend/src/services/unifiedFiles.service.ts#L195-L196)
- [unifiedFiles.service.ts:276-289](file://backend/src/services/unifiedFiles.service.ts#L276-L289)

### Folder Navigation
- Most providers accept `folderId` to scope listing to a specific folder.
- Dropbox accepts `folderPath` instead of `folderId`.
- When searching, folder scoping is not applied; search queries target provider-native search endpoints.

**Section sources**
- [unifiedFiles.service.ts:225-231](file://backend/src/services/unifiedFiles.service.ts#L225-L231)
- [DropboxProvider.ts:124-159](file://backend/src/providers/dropbox/DropboxProvider.ts#L124-L159)

### Authentication Requirements
- Optional JWT middleware attaches `req.user` if a valid Bearer token is present.
- Standalone mode is supported when no token is provided.
- Owner key resolution falls back to `'standalone'` when no user is present.

**Section sources**
- [auth.ts:38-53](file://backend/src/middleware/auth.ts#L38-L53)
- [cloudOAuth.service.ts:78-80](file://backend/src/services/cloudOAuth.service.ts#L78-L80)

### Error Handling for Disconnected Providers
- Per-provider errors are captured and included in `providerErrors`.
- Missing credentials or unauthenticated providers throw explicit errors during token retrieval.
- Restricted providers like iCloud throw capability-not-supported errors for file operations.
- Upload failures record activity logs even when the operation fails.

**Section sources**
- [unifiedFiles.service.ts:243-249](file://backend/src/services/unifiedFiles.service.ts#L243-L249)
- [cloudOAuth.service.ts:666-708](file://backend/src/services/cloudOAuth.service.ts#L666-L708)
- [ICloudProvider.ts:29-34](file://backend/src/providers/icloud/ICloudProvider.ts#L29-L34)
- [files.routes.ts:252-270](file://backend/src/routes/files.routes.ts#L252-L270)

### Performance Considerations
- Provider calls are executed concurrently using parallel iteration.
- Each provider call uses a fixed page size of 50 for listing/search.
- Client-side filtering and sorting occur after aggregation; keep `pageSize` small to reduce memory pressure.
- Database metadata sync is limited to the first 100 entries per provider and runs asynchronously relative to listing.
- Large result sets should be navigated using pagination rather than requesting many pages at once.

**Section sources**
- [unifiedFiles.service.ts:218-250](file://backend/src/services/unifiedFiles.service.ts#L218-L250)
- [unifiedFiles.service.ts:137-180](file://backend/src/services/unifiedFiles.service.ts#L137-L180)

### Cross-Provider Browsing Workflows
Example flows:
- Browse all connected providers:
  - `GET /api/v1/files?provider=all&page=1&pageSize=25`
- Filter images only:
  - `GET /api/v1/files?type=images`
- Search across providers:
  - `GET /api/v1/files?q=budget`
- Sort by size ascending:
  - `GET /api/v1/files?sortBy=size&sortOrder=asc&page=1&pageSize=2`
- Navigate Dropbox folder by path:
  - `GET /api/v1/files?provider=dropbox&folderPath=/shared&page=1&pageSize=50`
- Navigate Google Drive folder by ID:
  - `GET /api/v1/files?provider=google_drive&folderId=root&page=1&pageSize=50`

Integration tests demonstrate aggregation, type filtering, search, sorting, and pagination across Google Drive and Dropbox.

**Section sources**
- [unifiedFiles.test.ts:154-181](file://backend/tests/integration/unifiedFiles.test.ts#L154-L181)

### Class Diagram: Provider Contract and Implementations
```mermaid
classDiagram
class BaseCloudProvider {
+providerKey
+displayName
+authProtocol
+capabilities
+getAccountProfile(context)
+listFiles(context, options)
+uploadFile(context, fileInput)
+downloadFile(context, fileId)
+deleteFile(context, fileId)
+renameFile(context, fileId, newName)
+createFolder(context, folderInput)
+getStorageQuota(context)
+searchFiles(context, queryOptions)
}
class GoogleDriveProvider {
+listFiles(context, options)
+searchFiles(context, queryOptions)
+uploadFile(context, fileInput)
+downloadFile(context, fileId)
+deleteFile(context, fileId)
+renameFile(context, fileId, newName)
+createFolder(context, folderInput)
+getStorageQuota(context)
}
class OneDriveProvider {
+listFiles(context, options)
+searchFiles(context, queryOptions)
+uploadFile(context, fileInput)
+downloadFile(context, fileId)
+deleteFile(context, fileId)
+renameFile(context, fileId, newName)
+createFolder(context, folderInput)
+getStorageQuota(context)
}
class DropboxProvider {
+listFiles(context, options)
+searchFiles(context, queryOptions)
+uploadFile(context, fileInput)
+downloadFile(context, fileId)
+deleteFile(context, fileId)
+renameFile(context, fileId, newName)
+createFolder(context, folderInput)
+getStorageQuota(context)
}
class ICloudProvider {
+listFiles(context, options)
+uploadFile(context, fileInput)
+downloadFile(context, fileId)
+deleteFile(context, fileId)
+getStorageQuota(context)
}
BaseCloudProvider <|-- GoogleDriveProvider
BaseCloudProvider <|-- OneDriveProvider
BaseCloudProvider <|-- DropboxProvider
BaseCloudProvider <|-- ICloudProvider
```

**Diagram sources**
- [BaseCloudProvider.ts:81-188](file://backend/src/providers/BaseCloudProvider.ts#L81-L188)
- [GoogleDriveProvider.ts:36-325](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L36-L325)
- [OneDriveProvider.ts:38-307](file://backend/src/providers/oneDrive/OneDriveProvider.ts#L38-L307)
- [DropboxProvider.ts:41-349](file://backend/src/providers/dropbox/DropboxProvider.ts#L41-L349)
- [ICloudProvider.ts:12-66](file://backend/src/providers/icloud/ICloudProvider.ts#L12-L66)

### Flowchart: Unified Listing Pipeline
```mermaid
flowchart TD
Start(["Request Received"]) --> Validate["Validate Query Parameters"]
Validate --> ResolveOwner["Resolve Owner Key"]
ResolveOwner --> ListConnections["List Connected Providers"]
ListConnections --> HasConnections{"Any Connected?"}
HasConnections --> |No| EmptyResult["Return empty items and totals"]
HasConnections --> |Yes| ParallelFetch["Fetch from Each Provider"]
ParallelFetch --> Normalize["Normalize Entries"]
Normalize --> Classify["Classify Category"]
Classify --> ApplyFilter["Apply Type and Search Filters"]
ApplyFilter --> ApplySort["Apply Sorting Rules"]
ApplySort --> Paginate["Compute Total Pages and Slice Items"]
Paginate --> ReturnResult["Return UnifiedFilesResult"]
EmptyResult --> End(["Response Sent"])
ReturnResult --> End
```

**Diagram sources**
- [unifiedFiles.service.ts:182-290](file://backend/src/services/unifiedFiles.service.ts#L182-L290)

## Dependency Analysis
- Route depends on:
  - Zod schema for query validation
  - Optional auth middleware
  - Unified files service
  - Provider registry
  - OAuth service for owner key and access tokens
- Unified files service depends on:
  - OAuth service for connection enumeration and token retrieval
  - Provider registry for adapter lookup
  - File metadata model for optional indexing
- Provider adapters depend on:
  - Base provider contract
  - HTTP clients for provider APIs
- Frontend types depend on:
  - Backend response shapes

```mermaid
graph LR
Routes["files.routes.ts"] --> Service["unifiedFiles.service.ts"]
Routes --> Auth["middleware/auth.ts"]
Service --> OAuth["cloudOAuth.service.ts"]
Service --> Registry["ProviderRegistry"]
Registry --> GDrive["GoogleDriveProvider.ts"]
Registry --> OneDrive["OneDriveProvider.ts"]
Registry --> Dropbox["DropboxProvider.ts"]
Registry --> iCloud["ICloudProvider.ts"]
Service --> Meta["FileMetadata.model.ts"]
Types["frontend types/cloudx.ts"] --> Service
```

**Diagram sources**
- [files.routes.ts:1-24](file://backend/src/routes/files.routes.ts#L1-L24)
- [unifiedFiles.service.ts:1-11](file://backend/src/services/unifiedFiles.service.ts#L1-L11)
- [cloudOAuth.service.ts:1-13](file://backend/src/services/cloudOAuth.service.ts#L1-L13)
- [BaseCloudProvider.ts:1-11](file://backend/src/providers/BaseCloudProvider.ts#L1-L11)
- [cloudx.ts:1-112](file://frontend/src/types/cloudx.ts#L1-L112)

**Section sources**
- [files.routes.ts:1-24](file://backend/src/routes/files.routes.ts#L1-L24)
- [unifiedFiles.service.ts:1-11](file://backend/src/services/unifiedFiles.service.ts#L1-L11)
- [cloudOAuth.service.ts:1-13](file://backend/src/services/cloudOAuth.service.ts#L1-L13)
- [BaseCloudProvider.ts:1-11](file://backend/src/providers/BaseCloudProvider.ts#L1-L11)
- [cloudx.ts:1-112](file://frontend/src/types/cloudx.ts#L1-L112)

## Performance Considerations
- Use small `pageSize` values (default 25, max 100) to limit memory usage.
- Prefer server-side provider search when possible; however, current implementation performs client-side filtering after fetching up to 50 items per provider.
- Avoid requesting many pages simultaneously; implement incremental loading in the frontend.
- Metadata sync is bounded to 100 entries per provider and does not block listing.
- For large catalogs, consider narrowing results with `folderId` or `folderPath` before applying broad searches.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- No providers connected:
  - Ensure OAuth flow completes and tokens are stored.
  - Check `connectedProviders` in the response.
- Provider errors:
  - Inspect `providerErrors` for messages indicating missing credentials, expired tokens, or unsupported operations.
- iCloud restrictions:
  - iCloud personal accounts do not expose file listing via third-party web OAuth; expect capability-not-implemented errors for file operations.
- Validation errors:
  - Ensure `page` and `pageSize` are within allowed ranges and `sortBy`/`sortOrder`/`type`/`provider` values are valid enums.
- Activity logging:
  - Failed uploads still record activity; check `/api/v1/files/activity` for failure details.

**Section sources**
- [unifiedFiles.service.ts:243-249](file://backend/src/services/unifiedFiles.service.ts#L243-L249)
- [ICloudProvider.ts:29-34](file://backend/src/providers/icloud/ICloudProvider.ts#L29-L34)
- [files.routes.ts:128-139](file://backend/src/routes/files.routes.ts#L128-L139)
- [unifiedFiles.test.ts:199-213](file://backend/tests/integration/unifiedFiles.test.ts#L199-L213)

## Conclusion
The `GET /api/v1/files` endpoint provides a robust, unified interface for browsing, searching, filtering, sorting, and paginating files across multiple connected cloud providers. It normalizes heterogeneous provider responses into a consistent structure, classifies items by category, applies client-side filters and sorting, and returns comprehensive pagination metadata along with per-provider error reporting. Optional authentication supports both authenticated users and standalone usage, while provider-specific constraints and error handling ensure clear feedback for disconnected or restricted accounts.

[No sources needed since this section summarizes without analyzing specific files]