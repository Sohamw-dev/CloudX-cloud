# Unified File Operations

<cite>
**Referenced Files in This Document**
- [unifiedFiles.service.ts](file://backend/src/services/unifiedFiles.service.ts)
- [files.routes.ts](file://backend/src/routes/files.routes.ts)
- [BaseCloudProvider.ts](file://backend/src/providers/BaseCloudProvider.ts)
- [GoogleDriveProvider.ts](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts)
- [DropboxProvider.ts](file://backend/src/providers/dropbox/DropboxProvider.ts)
- [OneDriveProvider.ts](file://backend/src/providers/oneDrive/OneDriveProvider.ts)
- [FileMetadata.model.ts](file://backend/src/models/FileMetadata.model.ts)
- [ActivityLog.model.ts](file://backend/src/models/ActivityLog.model.ts)
- [cloudService.ts](file://frontend/src/services/cloudService.ts)
- [folderAccess.ts](file://frontend/src/utils/folderAccess.ts)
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
This document explains CloudX’s unified file operations: a backend API that abstracts heterogeneous cloud storage providers into consistent file listing, search, upload, download, rename, and delete endpoints. It documents the unified service implementation, request/response schemas, authentication requirements, error handling patterns, activity tracking, metadata management, cross-provider behavior, and the frontend workflow including local folder access and queue-friendly upload patterns.

## Project Structure
The unified file system spans backend routes, services, provider adapters, models, and frontend services. The key integration points are:
- Backend routes expose REST endpoints for unified file operations.
- A unified service aggregates provider results, applies filtering/sorting/pagination, and records activity.
- Provider adapters implement per-cloud APIs with a shared contract.
- Models persist metadata and audit logs.
- Frontend services call the API and integrate with browser directory APIs for local folder scanning and uploads.

```mermaid
graph TB
FE["Frontend<br/>cloudService.ts"] --> API["Backend Routes<br/>files.routes.ts"]
API --> SVC["Unified Service<br/>unifiedFiles.service.ts"]
SVC --> REG["Provider Registry"]
REG --> GD["GoogleDriveProvider.ts"]
REG --> DB["DropboxProvider.ts"]
REG --> OD["OneDriveProvider.ts"]
SVC --> META["FileMetadata.model.ts"]
SVC --> ACT["ActivityLog.model.ts"]
```

**Diagram sources**
- [files.routes.ts:78-405](file://backend/src/routes/files.routes.ts#L78-L405)
- [unifiedFiles.service.ts:182-346](file://backend/src/services/unifiedFiles.service.ts#L182-L346)
- [BaseCloudProvider.ts:81-189](file://backend/src/providers/BaseCloudProvider.ts#L81-L189)
- [GoogleDriveProvider.ts:36-324](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L36-L324)
- [DropboxProvider.ts:41-348](file://backend/src/providers/dropbox/DropboxProvider.ts#L41-L348)
- [OneDriveProvider.ts:38-306](file://backend/src/providers/oneDrive/OneDriveProvider.ts#L38-L306)
- [FileMetadata.model.ts:36-122](file://backend/src/models/FileMetadata.model.ts#L36-L122)
- [ActivityLog.model.ts:18-72](file://backend/src/models/ActivityLog.model.ts#L18-L72)

**Section sources**
- [files.routes.ts:1-406](file://backend/src/routes/files.routes.ts#L1-L406)
- [unifiedFiles.service.ts:1-351](file://backend/src/services/unifiedFiles.service.ts#L1-L351)

## Core Components
- Unified file listing, search, sorting, and pagination across connected providers.
- Duplicate detection before upload.
- Upload, download, rename, and delete operations routed to the correct provider adapter.
- Activity recording for both session memory and persistent audit log.
- Metadata synchronization for connected accounts.

Key types and contracts:
- Unified query and result shapes define filtering, sorting, and pagination.
- Base provider contract defines list, search, upload, download, rename, delete, quota, and profile methods.
- Frontend types mirror backend responses for type-safe UI calls.

**Section sources**
- [unifiedFiles.service.ts:13-54](file://backend/src/services/unifiedFiles.service.ts#L13-L54)
- [BaseCloudProvider.ts:4-75](file://backend/src/providers/BaseCloudProvider.ts#L4-L75)
- [cloudx.ts:83-162](file://frontend/src/types/cloudx.ts#L83-L162)

## Architecture Overview
The unified flow starts at the frontend, which sends requests to the backend routes. Routes validate inputs, resolve the owner context, and delegate to the unified service. The service queries connected providers via the registry, aggregates results, applies filters/sort/page, syncs metadata, and returns a normalized response. Upload/download/rename/delete route directly to the selected provider adapter. Activity is recorded in-memory and persisted when available.

```mermaid
sequenceDiagram
participant FE as "Frontend"
participant RT as "Files Routes"
participant US as "Unified Service"
participant PR as "Provider Adapter"
participant MD as "FileMetadata Model"
participant AL as "ActivityLog Model"
FE->>RT : GET /files (query params)
RT->>US : listUnifiedCloudFiles(ownerKey, query)
US->>PR : listFiles or searchFiles per provider
PR-->>US : CloudListResult
US->>MD : bulk upsert metadata (if connected)
US-->>RT : UnifiedFilesResult
RT-->>FE : { items, totalItems, page, totalPages }
FE->>RT : POST /files/upload (raw bytes + headers)
RT->>PR : uploadFile(context, payload)
PR-->>RT : CloudFileEntry
RT->>AL : recordCloudActivity(...)
RT-->>FE : 201 Created + uploaded metadata
FE->>RT : GET /files/ : provider/ : fileId/download
RT->>PR : downloadFile(context, fileId)
PR-->>RT : DownloadFileResult
RT-->>FE : Blob stream with headers
FE->>RT : PATCH /files/ : provider/ : fileId/rename
RT->>PR : renameFile(context, fileId, name)
PR-->>RT : CloudFileEntry
RT-->>FE : Updated entry
FE->>RT : DELETE /files/ : provider/ : fileId
RT->>PR : deleteFile(context, fileId)
PR-->>RT : { deleted, id }
RT-->>FE : Deletion confirmation
```

**Diagram sources**
- [files.routes.ts:95-402](file://backend/src/routes/files.routes.ts#L95-L402)
- [unifiedFiles.service.ts:182-346](file://backend/src/services/unifiedFiles.service.ts#L182-L346)
- [GoogleDriveProvider.ts:121-324](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L121-L324)
- [DropboxProvider.ts:124-348](file://backend/src/providers/dropbox/DropboxProvider.ts#L124-L348)
- [OneDriveProvider.ts:128-306](file://backend/src/providers/oneDrive/OneDriveProvider.ts#L128-L306)
- [FileMetadata.model.ts:36-122](file://backend/src/models/FileMetadata.model.ts#L36-L122)
- [ActivityLog.model.ts:18-72](file://backend/src/models/ActivityLog.model.ts#L18-L72)

## Detailed Component Analysis

### Unified File Listing, Search, Filtering, Sorting, Pagination
- Query parameters include provider selection, text search, type filter, sort field/order, page, pageSize, and folder targeting.
- The service resolves connected providers, fetches files or performs provider-native search, merges results, classifies categories, sorts, and slices pages.
- Provider errors are collected without failing the whole aggregation.

```mermaid
flowchart TD
Start(["listUnifiedCloudFiles"]) --> Resolve["Resolve ownerKey and query defaults"]
Resolve --> Connections["Fetch connected providers"]
Connections --> HasConn{"Any connected?"}
HasConn -- No --> Empty["Return empty result with connectedProviders"]
HasConn -- Yes --> Parallel["For each provider:<br/>getAccessToken, getAdapter,<br/>listFiles or searchFiles"]
Parallel --> SyncMeta["syncMetadataIfConnected(owner, provider, items)"]
SyncMeta --> Merge["Merge items with providerLabel and category"]
Merge --> Filter["Filter by type and q"]
Filter --> Sort["Sort by name/size/modifiedAt"]
Sort --> Page["Compute totalItems, totalPages, safePage, slice"]
Page --> Return(["Return UnifiedFilesResult"])
```

**Diagram sources**
- [unifiedFiles.service.ts:182-290](file://backend/src/services/unifiedFiles.service.ts#L182-L290)

**Section sources**
- [unifiedFiles.service.ts:182-290](file://backend/src/services/unifiedFiles.service.ts#L182-L290)
- [files.routes.ts:26-38](file://backend/src/routes/files.routes.ts#L26-L38)

### Duplicate Check Before Upload
- Validates provider and filename; skips remote duplicate check for iCloud consumer accounts.
- Lists target folder entries and compares normalized filenames.
- Returns matches and reason if unavailable.

```mermaid
flowchart TD
Start(["checkUploadDuplicate"]) --> ICloudCheck{"Provider is iCloud?"}
ICloudCheck -- Yes --> Skip["Return checked=false, reason provided"]
ICloudCheck -- No --> FetchToken["Get provider access token"]
FetchToken --> ListFolder["List files in target folder"]
ListFolder --> Normalize["Normalize target filename"]
Normalize --> Match["Filter exact matches"]
Match --> Result["Return checked=true, isDuplicate, matches"]
```

**Diagram sources**
- [unifiedFiles.service.ts:292-346](file://backend/src/services/unifiedFiles.service.ts#L292-L346)

**Section sources**
- [unifiedFiles.service.ts:292-346](file://backend/src/services/unifiedFiles.service.ts#L292-L346)
- [files.routes.ts:40-46](file://backend/src/routes/files.routes.ts#L40-L46)

### Upload Flow with Duplicate Checking
- Accepts raw bytes with required headers for provider, filename, mime-type, and optional folder targeting.
- Validates metadata, checks payload presence, obtains access token, delegates upload to provider adapter, records session and persistent activity, and returns created metadata.

```mermaid
sequenceDiagram
participant FE as "Frontend"
participant RT as "Files Routes"
participant SVC as "Unified Service"
participant PR as "Provider Adapter"
participant ACT as "Activity Log"
FE->>RT : POST /files/upload (raw bytes + headers)
RT->>RT : Validate headers and body
RT->>SVC : resolveOwnerKey()
RT->>PR : uploadFile(context, {name, mimeType, buffer, parentId, parentPath})
PR-->>RT : CloudFileEntry
RT->>ACT : recordSessionFileActivity(...)
RT->>ACT : recordCloudActivity(...)
RT-->>FE : 201 Created + uploaded metadata
```

**Diagram sources**
- [files.routes.ts:171-271](file://backend/src/routes/files.routes.ts#L171-L271)
- [unifiedFiles.service.ts:90-104](file://backend/src/services/unifiedFiles.service.ts#L90-L104)

**Section sources**
- [files.routes.ts:171-271](file://backend/src/routes/files.routes.ts#L171-L271)

### Download, Rename, Delete
- Download streams provider content with appropriate headers and filename encoding.
- Rename updates provider metadata and records activity.
- Delete removes the file on the provider and records activity.

```mermaid
sequenceDiagram
participant FE as "Frontend"
participant RT as "Files Routes"
participant PR as "Provider Adapter"
participant ACT as "Activity Log"
FE->>RT : GET /files/ : provider/ : fileId/download
RT->>PR : downloadFile(context, fileId)
PR-->>RT : DownloadFileResult
RT-->>FE : Blob stream + headers
FE->>RT : PATCH /files/ : provider/ : fileId/rename
RT->>PR : renameFile(context, fileId, name)
PR-->>RT : CloudFileEntry
RT->>ACT : recordSessionFileActivity(...)
RT-->>FE : Updated entry
FE->>RT : DELETE /files/ : provider/ : fileId
RT->>PR : deleteFile(context, fileId)
PR-->>RT : { deleted, id }
RT->>ACT : recordSessionFileActivity(...)
RT-->>FE : Deletion confirmation
```

**Diagram sources**
- [files.routes.ts:282-402](file://backend/src/routes/files.routes.ts#L282-L402)

**Section sources**
- [files.routes.ts:282-402](file://backend/src/routes/files.routes.ts#L282-L402)

### Activity Tracking and Metadata Management
- Session activity is stored in-memory per owner with a cap and can be queried.
- When a database connection is active and the owner is a valid user ID, recent activity is read from the persistent audit log model.
- On listing, metadata for connected accounts is upserted in bulk for fast indexing and future analytics.

```mermaid
flowchart TD
Op(["File Operation"]) --> Record["recordSessionFileActivity(owner, entry)"]
Record --> Persist{"DB connected and valid userId?"}
Persist -- Yes --> Audit["Write to ActivityLogModel"]
Persist -- No --> Memory["Keep in-memory only"]
Op --> MetaSync["syncMetadataIfConnected(owner, provider, items)"]
MetaSync --> BulkUpsert["bulkWrite FileMetadataModel"]
```

**Diagram sources**
- [unifiedFiles.service.ts:90-180](file://backend/src/services/unifiedFiles.service.ts#L90-L180)
- [ActivityLog.model.ts:18-72](file://backend/src/models/ActivityLog.model.ts#L18-L72)
- [FileMetadata.model.ts:36-122](file://backend/src/models/FileMetadata.model.ts#L36-L122)

**Section sources**
- [unifiedFiles.service.ts:90-180](file://backend/src/services/unifiedFiles.service.ts#L90-L180)
- [ActivityLog.model.ts:1-73](file://backend/src/models/ActivityLog.model.ts#L1-L73)
- [FileMetadata.model.ts:1-123](file://backend/src/models/FileMetadata.model.ts#L1-L123)

### Provider Contract and Implementations
- BaseCloudProvider defines the shared interface and capability flags.
- GoogleDriveProvider, DropboxProvider, and OneDriveProvider implement listing/searching, uploading, downloading, renaming, deleting, quota reporting, and account profiles.
- Each provider maps its native response to the common CloudFileEntry shape.

```mermaid
classDiagram
class BaseCloudProvider {
+providerKey
+displayName
+authProtocol
+capabilities
+getAccountProfile(context)
+listFiles(context, options)
+uploadFile(context, payload)
+downloadFile(context, fileId)
+deleteFile(context, fileId)
+renameFile(context, fileId, newName)
+createFolder(context, input)
+getStorageQuota(context)
+searchFiles(context, options)
}
class GoogleDriveProvider
class DropboxProvider
class OneDriveProvider
BaseCloudProvider <|-- GoogleDriveProvider
BaseCloudProvider <|-- DropboxProvider
BaseCloudProvider <|-- OneDriveProvider
```

**Diagram sources**
- [BaseCloudProvider.ts:81-189](file://backend/src/providers/BaseCloudProvider.ts#L81-L189)
- [GoogleDriveProvider.ts:36-324](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L36-L324)
- [DropboxProvider.ts:41-348](file://backend/src/providers/dropbox/DropboxProvider.ts#L41-L348)
- [OneDriveProvider.ts:38-306](file://backend/src/providers/oneDrive/OneDriveProvider.ts#L38-L306)

**Section sources**
- [BaseCloudProvider.ts:1-190](file://backend/src/providers/BaseCloudProvider.ts#L1-L190)
- [GoogleDriveProvider.ts:1-325](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L1-L325)
- [DropboxProvider.ts:1-349](file://backend/src/providers/dropbox/DropboxProvider.ts#L1-L349)
- [OneDriveProvider.ts:1-307](file://backend/src/providers/oneDrive/OneDriveProvider.ts#L1-L307)

### Frontend Integration: File Explorer Workflow and Local Folder Access
- cloudService.ts provides typed wrappers for unified listing, activity retrieval, duplicate checking, upload, rename, delete, and download blob handling.
- folderAccess.ts integrates with the browser Directory Picker API to scan local folders, classify files, and prepare items for upload queues.

```mermaid
sequenceDiagram
participant UI as "File Explorer UI"
participant FA as "folderAccess.ts"
participant CS as "cloudService.ts"
participant API as "Backend Files API"
UI->>FA : requestReadDirectory()
FA-->>UI : rootName + LocalFolderItem[]
UI->>CS : uploadFileToCloud({provider, file, folderId, folderPath, onProgress})
CS->>API : POST /files/upload (headers + raw bytes)
API-->>CS : Uploaded metadata
CS-->>UI : Progress callbacks + result
UI->>CS : listUnifiedFiles(params)
CS->>API : GET /files?params
API-->>CS : UnifiedFilesResponse
CS-->>UI : Paged, filtered, sorted items
```

**Diagram sources**
- [cloudService.ts:63-214](file://frontend/src/services/cloudService.ts#L63-L214)
- [folderAccess.ts:60-181](file://frontend/src/utils/folderAccess.ts#L60-L181)
- [files.routes.ts:95-271](file://backend/src/routes/files.routes.ts#L95-L271)

**Section sources**
- [cloudService.ts:1-215](file://frontend/src/services/cloudService.ts#L1-L215)
- [folderAccess.ts:1-181](file://frontend/src/utils/folderAccess.ts#L1-L181)

## Dependency Analysis
- Routes depend on validation middleware, auth resolution, provider registry, and unified service functions.
- Unified service depends on OAuth token retrieval, provider registry, and models for metadata and activity.
- Providers depend on base contract and throw standardized provider errors.

```mermaid
graph LR
RT["files.routes.ts"] --> US["unifiedFiles.service.ts"]
US --> OAUTH["cloudOAuth.service.ts"]
US --> REG["ProviderRegistry"]
REG --> GD["GoogleDriveProvider.ts"]
REG --> DB["DropboxProvider.ts"]
REG --> OD["OneDriveProvider.ts"]
US --> META["FileMetadata.model.ts"]
US --> ACT["ActivityLog.model.ts"]
```

**Diagram sources**
- [files.routes.ts:1-24](file://backend/src/routes/files.routes.ts#L1-L24)
- [unifiedFiles.service.ts:1-12](file://backend/src/services/unifiedFiles.service.ts#L1-L12)
- [BaseCloudProvider.ts:1-3](file://backend/src/providers/BaseCloudProvider.ts#L1-L3)

**Section sources**
- [files.routes.ts:1-24](file://backend/src/routes/files.routes.ts#L1-L24)
- [unifiedFiles.service.ts:1-12](file://backend/src/services/unifiedFiles.service.ts#L1-L12)

## Performance Considerations
- Aggregation uses parallel provider calls to minimize latency across multiple clouds.
- Page size is capped to prevent large payloads; default page sizes are bounded server-side.
- Metadata sync is decoupled and non-blocking; failures do not affect live listing.
- Activity persistence falls back to in-memory store when database is unavailable.
- Large downloads stream provider content; ensure client handles streaming and timeouts appropriately.
- Duplicate checks limit scanned entries and normalize names to reduce false positives.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Unauthorized or expired tokens: Providers return specific unauthorized errors; reconnect or refresh tokens.
- Validation errors: Missing or malformed headers for upload; ensure Content-Type and required headers are set.
- Empty payload: Ensure raw bytes are sent; otherwise, an explicit empty payload error is returned.
- Provider not connected: Duplicate check and upload will fail gracefully; activity records failure status.
- Database unavailable: Activity falls back to in-memory store; metadata sync is skipped safely.

**Section sources**
- [files.routes.ts:171-271](file://backend/src/routes/files.routes.ts#L171-L271)
- [unifiedFiles.service.ts:137-180](file://backend/src/services/unifiedFiles.service.ts#L137-L180)
- [unifiedFiles.service.ts:292-346](file://backend/src/services/unifiedFiles.service.ts#L292-L346)

## Conclusion
CloudX’s unified file operations provide a consistent API over heterogeneous cloud providers. The unified service centralizes aggregation, filtering, sorting, pagination, duplicate checking, and activity tracking. Provider adapters encapsulate vendor-specific details behind a stable contract. The frontend integrates seamlessly with browser APIs for local folder access and offers typed helpers for all file operations. Together, these components deliver a robust, extensible, and user-friendly file management experience.

[No sources needed since this section summarizes without analyzing specific files]