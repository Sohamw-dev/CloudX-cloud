# File Upload & Download

<cite>
**Referenced Files in This Document**
- [files.routes.ts](file://backend/src/routes/files.routes.ts)
- [unifiedFiles.service.ts](file://backend/src/services/unifiedFiles.service.ts)
- [cloudOAuth.service.ts](file://backend/src/services/cloudOAuth.service.ts)
- [BaseCloudProvider.ts](file://backend/src/providers/BaseCloudProvider.ts)
- [GoogleDriveProvider.ts](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts)
- [DropboxProvider.ts](file://backend/src/providers/dropbox/DropboxProvider.ts)
- [OneDriveProvider.ts](file://backend/src/providers/oneDrive/OneDriveProvider.ts)
- [ICloudProvider.ts](file://backend/src/providers/icloud/ICloudProvider.ts)
- [FileMetadata.model.ts](file://backend/src/models/FileMetadata.model.ts)
- [ActivityLog.model.ts](file://backend/src/models/ActivityLog.model.ts)
- [security.ts](file://backend/src/middleware/security.ts)
- [CloudUploadDock.tsx](file://frontend/src/components/files/CloudUploadDock.tsx)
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
10. [Appendices](#appendices)

## Introduction
This document explains CloudX’s file upload and download operations, focusing on:
- POST /api/v1/files/upload for raw binary uploads to a connected cloud provider
- GET /api/v1/files/:provider/:fileId/download for retrieving files through authorized provider APIs
It covers request validation, metadata handling, provider access token retrieval, adapter-based execution, activity recording, response formatting, security constraints, error patterns, and frontend integration guidance.

## Project Structure
The upload and download endpoints live under the backend routes layer and delegate work to services and provider adapters. The frontend exposes an upload UI that orchestrates selection, provider choice, optional duplicate checks, and status display.

```mermaid
graph TB
Client["Frontend Browser"] --> API["Express Router<br/>files.routes.ts"]
API --> OAuth["cloudOAuth.service.ts"]
API --> Service["unifiedFiles.service.ts"]
API --> Registry["ProviderRegistry"]
Registry --> Google["GoogleDriveProvider.ts"]
Registry --> Dropbox["DropboxProvider.ts"]
Registry --> OneDrive["OneDriveProvider.ts"]
Registry --> iCloud["ICloudProvider.ts"]
Service --> Activity["ActivityLog.model.ts"]
Service --> Metadata["FileMetadata.model.ts"]
```

**Diagram sources**
- [files.routes.ts:171-311](file://backend/src/routes/files.routes.ts#L171-L311)
- [cloudOAuth.service.ts:666-708](file://backend/src/services/cloudOAuth.service.ts#L666-L708)
- [unifiedFiles.service.ts:90-135](file://backend/src/services/unifiedFiles.service.ts#L90-L135)
- [BaseCloudProvider.ts:141-188](file://backend/src/providers/BaseCloudProvider.ts#L141-L188)

**Section sources**
- [files.routes.ts:1-406](file://backend/src/routes/files.routes.ts#L1-L406)
- [CloudUploadDock.tsx:30-389](file://frontend/src/components/files/CloudUploadDock.tsx#L30-L389)

## Core Components
- Upload route handler validates headers, enforces payload presence and size, resolves owner context, retrieves provider access tokens, calls the selected provider adapter, records success or failure activity, and returns a standardized response.
- Download route handler validates parameters, resolves owner context, retrieves provider access tokens, calls the provider adapter to fetch file bytes, sets safe response headers, and streams the buffer back.
- Provider adapters implement uploadFile and downloadFile according to each cloud’s API contract.
- Services manage access tokens, connection state, quota reporting, and activity logging.
- Models persist audit logs and file metadata when available.

**Section sources**
- [files.routes.ts:171-311](file://backend/src/routes/files.routes.ts#L171-L311)
- [BaseCloudProvider.ts:42-55](file://backend/src/providers/BaseCloudProvider.ts#L42-L55)
- [GoogleDriveProvider.ts:221-284](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L221-L284)
- [DropboxProvider.ts:233-297](file://backend/src/providers/dropbox/DropboxProvider.ts#L233-L297)
- [OneDriveProvider.ts:213-265](file://backend/src/providers/oneDrive/OneDriveProvider.ts#L213-L265)
- [ICloudProvider.ts:40-46](file://backend/src/providers/icloud/ICloudProvider.ts#L40-L46)
- [cloudOAuth.service.ts:666-708](file://backend/src/services/cloudOAuth.service.ts#L666-L708)
- [unifiedFiles.service.ts:90-135](file://backend/src/services/unifiedFiles.service.ts#L90-L135)
- [ActivityLog.model.ts:1-73](file://backend/src/models/ActivityLog.model.ts#L1-L73)
- [FileMetadata.model.ts:1-123](file://backend/src/models/FileMetadata.model.ts#L1-L123)

## Architecture Overview
The upload flow validates input, ensures the user has an active provider connection, obtains an access token, delegates to the provider adapter, and records activity. The download flow validates inputs, obtains an access token, downloads via the provider, and returns a secure response with appropriate headers.

```mermaid
sequenceDiagram
participant FE as "Frontend"
participant API as "files.routes.ts"
participant OAuth as "cloudOAuth.service.ts"
participant Adapter as "ProviderAdapter"
participant Audit as "ActivityLog.model.ts"
FE->>API : POST /api/v1/files/upload<br/>raw octet-stream + headers
API->>API : Validate headers and payload
API->>OAuth : getProviderAccessToken(provider, ownerKey)
OAuth-->>API : accessToken
API->>Adapter : uploadFile(context, {name, mimeType, buffer, parentId, parentPath})
Adapter-->>API : uploaded entry
API->>Audit : recordSessionFileActivity(success)
API->>Audit : recordCloudActivity(success)
API-->>FE : 201 JSON result
Note over API,Adapter : On failure, recordSessionFileActivity(failure)<br/>and recordCloudActivity(failure), then throw error
```

**Diagram sources**
- [files.routes.ts:171-271](file://backend/src/routes/files.routes.ts#L171-L271)
- [cloudOAuth.service.ts:666-708](file://backend/src/services/cloudOAuth.service.ts#L666-L708)
- [unifiedFiles.service.ts:90-135](file://backend/src/services/unifiedFiles.service.ts#L90-L135)
- [ActivityLog.model.ts:1-73](file://backend/src/models/ActivityLog.model.ts#L1-L73)

## Detailed Component Analysis

### Upload Endpoint: POST /api/v1/files/upload
- Content type: application/octet-stream
- Required headers:
  - x-file-name: URL-encoded file name (decoded server-side)
  - x-provider: one of google_drive, onedrive, dropbox, icloud
  - x-mime-type: defaults to application/octet-stream if missing
- Optional headers:
  - x-folder-id: target folder id (provider-specific)
  - x-folder-path: target path (used by Dropbox-style providers)
- Payload: raw binary data; must be non-empty
- Size limit: 50mb enforced by Express raw body parser
- Validation:
  - Header decoding errors return a bad request
  - Zod schema validates provider, fileName length, mime type defaulting, and optional folder fields
  - Empty payload returns a specific empty payload error
- Owner resolution:
  - Uses resolveOwnerKey from the authenticated request context
- Access token:
  - Retrieves provider access token via getProviderAccessToken
- Adapter call:
  - Calls adapter.uploadFile with userId, connectionId, accessToken, name, mimeType, buffer, and optional parent identifiers
- Activity recording:
  - Success: records session activity and persistent cloud activity
  - Failure: records session activity and persistent cloud activity with error message, then rethrows
- Response:
  - 201 with standardized success envelope containing provider-specific upload result

```mermaid
flowchart TD
Start(["Request received"]) --> ParseHeaders["Decode x-file-name<br/>Parse x-provider, x-mime-type,<br/>x-folder-id, x-folder-path"]
ParseHeaders --> Validate{"Zod validation passed?"}
Validate --> |No| ErrValidation["Return 400 VALIDATION_ERROR"]
Validate --> |Yes| CheckPayload{"Buffer present and non-empty?"}
CheckPayload --> |No| ErrEmpty["Return 400 EMPTY_FILE_PAYLOAD"]
CheckPayload --> |Yes| ResolveOwner["Resolve ownerKey"]
ResolveOwner --> GetToken["getProviderAccessToken(provider, ownerKey)"]
GetToken --> CallAdapter["adapter.uploadFile(context, payload)"]
CallAdapter --> Success{"Upload succeeded?"}
Success --> |Yes| RecordSuccess["recordSessionFileActivity + recordCloudActivity"]
RecordSuccess --> Respond201["Return 201 with uploaded data"]
Success --> |No| RecordFailure["recordSessionFileActivity + recordCloudActivity"]
RecordFailure --> ThrowError["Throw provider error"]
```

**Diagram sources**
- [files.routes.ts:171-271](file://backend/src/routes/files.routes.ts#L171-L271)
- [cloudOAuth.service.ts:666-708](file://backend/src/services/cloudOAuth.service.ts#L666-L708)
- [unifiedFiles.service.ts:90-135](file://backend/src/services/unifiedFiles.service.ts#L90-L135)

**Section sources**
- [files.routes.ts:171-271](file://backend/src/routes/files.routes.ts#L171-L271)
- [security.ts:33-45](file://backend/src/middleware/security.ts#L33-L45)

### Download Endpoint: GET /api/v1/files/:provider/:fileId/download
- Path parameters:
  - provider: one of google_drive, onedrive, dropbox, icloud
  - fileId: required string identifier
- Query parameter:
  - path: optional override used by some providers (e.g., Dropbox path-based IDs)
- Flow:
  - Validates params
  - Resolves ownerKey
  - Retrieves provider access token
  - Calls adapter.downloadFile(context, targetId)
  - Records successful download activity
  - Sets response headers:
    - Cache-Control: no-store
    - X-File-Name: URL-encoded original filename
    - Content-Type: provider-provided MIME type or application/octet-stream
    - Content-Disposition: attachment with sanitized filename
  - Streams buffer back to client

```mermaid
sequenceDiagram
participant FE as "Frontend"
participant API as "files.routes.ts"
participant OAuth as "cloudOAuth.service.ts"
participant Adapter as "ProviderAdapter"
FE->>API : GET /api/v1/files/ : provider/ : fileId/download
API->>API : validate params, resolve ownerKey
API->>OAuth : getProviderAccessToken(provider, ownerKey)
OAuth-->>API : accessToken
API->>Adapter : downloadFile(context, targetId)
Adapter-->>API : {fileName, mimeType, size, buffer}
API->>API : set Cache-Control, X-File-Name,<br/>Content-Type, Content-Disposition
API-->>FE : Binary stream
```

**Diagram sources**
- [files.routes.ts:282-311](file://backend/src/routes/files.routes.ts#L282-L311)
- [cloudOAuth.service.ts:666-708](file://backend/src/services/cloudOAuth.service.ts#L666-L708)

**Section sources**
- [files.routes.ts:282-311](file://backend/src/routes/files.routes.ts#L282-L311)

### Provider Adapters
- BaseCloudProvider defines the contract for uploadFile, downloadFile, listFiles, renameFile, createFolder, searchFiles, and getStorageQuota. It also provides capability flags and assertion helpers.
- GoogleDriveProvider:
  - Uploads using multipart upload endpoint
  - Downloads by fetching metadata then media
  - Supports quota reporting, checksums, rename, folder creation, and search
- DropboxProvider:
  - Uploads using content API with Dropbox-API-Arg header
  - Downloads using content API and parses result header for filename
  - Supports quota reporting, checksums, rename, folder creation, and search
- OneDriveProvider:
  - Uploads using PUT content endpoint
  - Downloads by fetching metadata then content
  - Supports quota reporting, checksums, rename, folder creation, and search
- ICloudProvider:
  - Restricted: personal iCloud Drive does not expose third-party web OAuth APIs for direct file operations
  - Returns not implemented errors for file operations
  - Provides quota report marked unavailable

```mermaid
classDiagram
class BaseCloudProvider {
+providerKey
+displayName
+authProtocol
+capabilities
+uploadFile(context, fileInput)
+downloadFile(context, fileId)
+listFiles(context, options)
+renameFile(context, fileId, newName)
+createFolder(context, folderInput)
+searchFiles(context, queryOptions)
+getStorageQuota(context)
}
class GoogleDriveProvider
class DropboxProvider
class OneDriveProvider
class ICloudProvider
BaseCloudProvider <|-- GoogleDriveProvider
BaseCloudProvider <|-- DropboxProvider
BaseCloudProvider <|-- OneDriveProvider
BaseCloudProvider <|-- ICloudProvider
```

**Diagram sources**
- [BaseCloudProvider.ts:81-188](file://backend/src/providers/BaseCloudProvider.ts#L81-L188)
- [GoogleDriveProvider.ts:36-51](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L36-L51)
- [DropboxProvider.ts:41-56](file://backend/src/providers/dropbox/DropboxProvider.ts#L41-L56)
- [OneDriveProvider.ts:38-53](file://backend/src/providers/oneDrive/OneDriveProvider.ts#L38-L53)
- [ICloudProvider.ts:12-27](file://backend/src/providers/icloud/ICloudProvider.ts#L12-L27)

**Section sources**
- [BaseCloudProvider.ts:1-190](file://backend/src/providers/BaseCloudProvider.ts#L1-L190)
- [GoogleDriveProvider.ts:221-284](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L221-L284)
- [DropboxProvider.ts:233-297](file://backend/src/providers/dropbox/DropboxProvider.ts#L233-L297)
- [OneDriveProvider.ts:213-265](file://backend/src/providers/oneDrive/OneDriveProvider.ts#L213-L265)
- [ICloudProvider.ts:40-66](file://backend/src/providers/icloud/ICloudProvider.ts#L40-L66)

### Security and Middleware
- CORS allows required custom headers for upload: X-Provider, X-File-Name, X-Mime-Type, X-Folder-Id, X-Folder-Path
- Rate limiting applies to /api
- Helmet is enabled with CSP disabled for Swagger UI
- Payload compression is applied globally

**Section sources**
- [security.ts:12-64](file://backend/src/middleware/security.ts#L12-L64)

### Activity Recording and Models
- Session activity is recorded in-memory per owner key with a cap and timestamp
- Persistent activity is written to ActivityLog model when database is active
- File metadata is synchronized into FileMetadata model during unified listing when connected

**Section sources**
- [unifiedFiles.service.ts:90-135](file://backend/src/services/unifiedFiles.service.ts#L90-L135)
- [ActivityLog.model.ts:1-73](file://backend/src/models/ActivityLog.model.ts#L1-L73)
- [FileMetadata.model.ts:1-123](file://backend/src/models/FileMetadata.model.ts#L1-L123)

## Dependency Analysis
- Upload and download routes depend on:
  - Authentication middleware for optional auth
  - Zod validation for headers and params
  - cloudOAuth service for access token retrieval and connection state
  - Provider registry for adapter lookup
  - Unified file service for activity recording and metadata sync
- Provider adapters depend on:
  - BaseCloudProvider contract
  - HTTP calls to provider APIs
  - Error mapping to ApiError types

```mermaid
graph LR
Routes["files.routes.ts"] --> OAuth["cloudOAuth.service.ts"]
Routes --> Service["unifiedFiles.service.ts"]
Routes --> Registry["ProviderRegistry"]
Registry --> GDrive["GoogleDriveProvider.ts"]
Registry --> DB["DropboxProvider.ts"]
Registry --> OD["OneDriveProvider.ts"]
Registry --> IC["ICloudProvider.ts"]
Service --> Activity["ActivityLog.model.ts"]
Service --> Meta["FileMetadata.model.ts"]
```

**Diagram sources**
- [files.routes.ts:1-406](file://backend/src/routes/files.routes.ts#L1-L406)
- [cloudOAuth.service.ts:1-795](file://backend/src/services/cloudOAuth.service.ts#L1-L795)
- [unifiedFiles.service.ts:1-351](file://backend/src/services/unifiedFiles.service.ts#L1-L351)

**Section sources**
- [files.routes.ts:1-406](file://backend/src/routes/files.routes.ts#L1-L406)
- [cloudOAuth.service.ts:1-795](file://backend/src/services/cloudOAuth.service.ts#L1-L795)
- [unifiedFiles.service.ts:1-351](file://backend/src/services/unifiedFiles.service.ts#L1-L351)

## Performance Considerations
- Upload payload is limited to 50mb at the Express layer to prevent large payloads from consuming memory
- Provider adapters read entire buffers into memory; consider streaming for very large files in future iterations
- Activity logging writes are best-effort; failures do not block primary operations
- Unified listing performs parallel provider queries and caps page sizes to reduce network overhead
- Token auto-refresh avoids repeated 401 errors by refreshing near expiry

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Malformed x-file-name header:
  - Cause: Invalid percent encoding
  - Resolution: Ensure proper URL encoding on the client side
- Empty payload:
  - Cause: Missing or zero-length body
  - Resolution: Send raw binary data with Content-Type application/octet-stream
- Provider not connected or credentials missing:
  - Cause: No valid access token or missing environment configuration
  - Resolution: Complete OAuth flow or configure backend/.env keys
- iCloud restrictions:
  - Cause: Personal iCloud Drive does not support third-party web OAuth file operations
  - Resolution: Use Authorized Destination Folder mode or iCloud.com
- Provider-specific upload constraints:
  - Cause: Provider API rejects request due to permissions, naming, or capacity
  - Resolution: Review provider error details returned by adapter and adjust folder/path or file name

**Section sources**
- [files.routes.ts:171-271](file://backend/src/routes/files.routes.ts#L171-L271)
- [cloudOAuth.service.ts:666-708](file://backend/src/services/cloudOAuth.service.ts#L666-L708)
- [ICloudProvider.ts:29-46](file://backend/src/providers/icloud/ICloudProvider.ts#L29-L46)

## Conclusion
CloudX’s file upload and download endpoints provide a consistent, validated, and audited interface for interacting with multiple cloud providers. The upload flow enforces strict metadata and payload rules, secures provider access via tokens, delegates to provider adapters, and records both success and failure events. The download flow securely streams files with appropriate headers. Frontend components guide users through provider authorization, destination selection, and status monitoring.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Request and Response Summary

- Upload
  - Method: POST
  - Path: /api/v1/files/upload
  - Content-Type: application/octet-stream
  - Required headers: x-file-name, x-provider, x-mime-type
  - Optional headers: x-folder-id, x-folder-path
  - Body: raw binary data (max 50mb)
  - Success: 201 with standardized envelope
  - Errors: 400 for validation or empty payload; provider errors propagated after activity recording

- Download
  - Method: GET
  - Path: /api/v1/files/:provider/:fileId/download
  - Optional query: path
  - Headers set: Cache-Control: no-store, X-File-Name (encoded), Content-Type, Content-Disposition (attachment)
  - Response: binary stream

**Section sources**
- [files.routes.ts:171-311](file://backend/src/routes/files.routes.ts#L171-L311)

### Frontend Integration Example
The CloudUploadDock component demonstrates:
- Provider selection and connection status display
- Optional remote path input
- Duplicate warning display
- Direct OAuth upload button when connected
- Authorization prompt when not connected
- Queue progress and retry controls
- Activity log panel showing recent uploads and failures

**Section sources**
- [CloudUploadDock.tsx:30-389](file://frontend/src/components/files/CloudUploadDock.tsx#L30-L389)