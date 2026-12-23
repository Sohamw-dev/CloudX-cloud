# BaseCloudProvider Contract

<cite>
**Referenced Files in This Document**
- [BaseCloudProvider.ts](file://backend/src/providers/BaseCloudProvider.ts)
- [ProviderRegistry.ts](file://backend/src/providers/ProviderRegistry.ts)
- [GoogleDriveProvider.ts](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts)
- [OneDriveProvider.ts](file://backend/src/providers/oneDrive/OneDriveProvider.ts)
- [DropboxProvider.ts](file://backend/src/providers/dropbox/DropboxProvider.ts)
- [ICloudProvider.ts](file://backend/src/providers/icloud/ICloudProvider.ts)
- [providerContract.test.ts](file://backend/tests/unit/providerContract.test.ts)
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
This document explains the standardized contract for cloud storage provider adapters through the BaseCloudProvider abstract class and its related interfaces. It covers capability flags, provider descriptors, context objects, core data structures, constructor behavior, capability gating, and all abstract methods that concrete providers must implement. The goal is to help developers understand how to extend or integrate with the unified cloud file system safely and consistently.

## Project Structure
The BaseCloudProvider contract lives under backend/src/providers and is extended by per-provider implementations:
- Google Drive
- OneDrive
- Dropbox
- iCloud

A ProviderRegistry manages adapter registration and exposes provider descriptors used by services and tests.

```mermaid
graph TB
subgraph "Providers"
G["GoogleDriveProvider"]
O["OneDriveProvider"]
D["DropboxProvider"]
I["ICloudProvider"]
end
B["BaseCloudProvider"]
R["ProviderRegistry"]
G --> B
O --> B
D --> B
I --> B
R --> G
R --> O
R --> D
R --> I
```

**Diagram sources**
- [BaseCloudProvider.ts:81-189](file://backend/src/providers/BaseCloudProvider.ts#L81-L189)
- [ProviderRegistry.ts:31-95](file://backend/src/providers/ProviderRegistry.ts#L31-L95)
- [GoogleDriveProvider.ts:36-51](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L36-L51)
- [OneDriveProvider.ts:38-53](file://backend/src/providers/oneDrive/OneDriveProvider.ts#L38-L53)
- [DropboxProvider.ts:41-56](file://backend/src/providers/dropbox/DropboxProvider.ts#L41-L56)
- [ICloudProvider.ts:12-27](file://backend/src/providers/icloud/ICloudProvider.ts#L12-L27)

**Section sources**
- [BaseCloudProvider.ts:1-189](file://backend/src/providers/BaseCloudProvider.ts#L1-L189)
- [ProviderRegistry.ts:1-95](file://backend/src/providers/ProviderRegistry.ts#L1-L95)

## Core Components
This section documents the shared types and the abstract base contract.

- ProviderCapabilities
  - Boolean flags describing supported features: supportsQuotaReporting, supportsResumableUpload, supportsChecksums, supportsRename, supportsFolderCreation, supportsSearch.
- ProviderDescriptor
  - Describes a provider’s identity and capabilities: providerKey, displayName, authProtocol, capabilities.
- ProviderContext
  - Per-operation context carrying userId, connectionId, accessToken.
- CloudFileEntry
  - Represents a file or folder entry returned by listing or operations: id, name, mimeType, size, isFolder, modifiedAt, optional webViewUrl and checksum.
- CloudListResult
  - Paginated list result: items array and nextCursor.
- UploadFilePayload
  - Input for upload: name, mimeType, buffer, optional parentId or parentPath.
- DownloadFileResult
  - Output for download: fileName, mimeType, size, buffer.
- CloudAccountProfile
  - Account profile: accountId, email, optional displayName.
- CloudQuotaReport
  - Quota information: providerKey, displayName, usedBytes, totalBytes, availableBytes, isEstimated, reportingStatus, accountEmail, accountId, syncedAt, note.

BaseCloudProvider
- Constructor
  - Validates direct instantiation and required fields.
  - Sets providerKey, displayName, authProtocol (default oauth2), and merges default false capabilities with provided overrides.
- getProviderInfo()
  - Returns a snapshot descriptor including capabilities.
- assertCapability(capabilityName)
  - Throws a not-implemented error when a capability flag is false.
- Abstract methods
  - getAccountProfile(context): Promise<CloudAccountProfile>
  - listFiles(context, options?): Promise<CloudListResult>
  - uploadFile(context, payload): Promise<CloudFileEntry>
  - downloadFile(context, fileId): Promise<DownloadFileResult>
  - deleteFile(context, fileId): Promise<{ deleted: boolean; id: string }>
  - renameFile(context, fileId, newName): Promise<CloudFileEntry>
  - createFolder(context, folderInput): Promise<CloudFileEntry>
  - getStorageQuota(context): Promise<CloudQuotaReport>
  - searchFiles(context, queryOptions?): Promise<CloudListResult>

Capability gating examples
- renameFile, createFolder, getStorageQuota, and searchFiles call assertCapability before throwing not-implemented errors if the corresponding flag is false.

Error handling patterns
- BaseCloudProvider uses ApiError.notImplemented for unimplemented methods and unsupported capabilities.
- Concrete providers throw provider-specific unauthorized or bad request errors on API failures.

**Section sources**
- [BaseCloudProvider.ts:4-75](file://backend/src/providers/BaseCloudProvider.ts#L4-L75)
- [BaseCloudProvider.ts:81-189](file://backend/src/providers/BaseCloudProvider.ts#L81-L189)

## Architecture Overview
The BaseCloudProvider defines a uniform interface for all cloud storage providers. Providers register themselves via ProviderRegistry, which exposes descriptors and resolves instances by providerKey. Services use ProviderContext to pass user-scoped credentials and call provider methods uniformly.

```mermaid
classDiagram
class BaseCloudProvider {
+providerKey
+displayName
+authProtocol
+capabilities
+getProviderInfo()
+assertCapability(name)
+getAccountProfile(context)
+listFiles(context, options)
+uploadFile(context, payload)
+downloadFile(context, fileId)
+deleteFile(context, fileId)
+renameFile(context, fileId, newName)
+createFolder(context, folderInput)
+getStorageQuota(context)
+searchFiles(context, queryOptions)
}
class GoogleDriveProvider
class OneDriveProvider
class DropboxProvider
class ICloudProvider
class ProviderRegistry {
+register(adapter)
+get(providerKey)
+has(providerKey)
+listDescriptors(config)
+clear()
}
GoogleDriveProvider --|> BaseCloudProvider
OneDriveProvider --|> BaseCloudProvider
DropboxProvider --|> BaseCloudProvider
ICloudProvider --|> BaseCloudProvider
ProviderRegistry --> BaseCloudProvider : "manages"
```

**Diagram sources**
- [BaseCloudProvider.ts:81-189](file://backend/src/providers/BaseCloudProvider.ts#L81-L189)
- [ProviderRegistry.ts:31-95](file://backend/src/providers/ProviderRegistry.ts#L31-L95)
- [GoogleDriveProvider.ts:36-51](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L36-L51)
- [OneDriveProvider.ts:38-53](file://backend/src/providers/oneDrive/OneDriveProvider.ts#L38-L53)
- [DropboxProvider.ts:41-56](file://backend/src/providers/dropbox/DropboxProvider.ts#L41-L56)
- [ICloudProvider.ts:12-27](file://backend/src/providers/icloud/ICloudProvider.ts#L12-L27)

## Detailed Component Analysis

### Capability Model and Descriptor
- ProviderCapabilities declares six boolean flags that gate advanced operations.
- ProviderDescriptor packages provider identity and capabilities for discovery and UI rendering.
- BaseCloudProvider.getProviderInfo returns a copy of capabilities to prevent external mutation.

```mermaid
flowchart TD
Start(["Call getProviderInfo"]) --> Build["Build descriptor object<br/>with providerKey, displayName,<br/>authProtocol, capabilities"]
Build --> Return["Return descriptor"]
```

**Diagram sources**
- [BaseCloudProvider.ts:119-126](file://backend/src/providers/BaseCloudProvider.ts#L119-L126)

**Section sources**
- [BaseCloudProvider.ts:4-18](file://backend/src/providers/BaseCloudProvider.ts#L4-L18)
- [BaseCloudProvider.ts:119-126](file://backend/src/providers/BaseCloudProvider.ts#L119-L126)

### Provider Context and Data Structures
- ProviderContext carries userId, connectionId, accessToken for each operation.
- CloudFileEntry, CloudListResult, UploadFilePayload, DownloadFileResult, CloudAccountProfile, CloudQuotaReport define consistent input/output shapes across providers.

```mermaid
erDiagram
PROVIDER_CONTEXT {
string userId
string connectionId
string accessToken
}
CLOUD_FILE_ENTRY {
string id
string name
string mimeType
number size
boolean isFolder
string modifiedAt
string webViewUrl
string checksum
}
CLOUD_LIST_RESULT {
CLOUD_FILE_ENTRY[] items
string nextCursor
}
UPLOAD_PAYLOAD {
string name
string mimeType
Buffer buffer
string parentId
string parentPath
}
DOWNLOAD_RESULT {
string fileName
string mimeType
number size
Buffer buffer
}
ACCOUNT_PROFILE {
string accountId
string email
string displayName
}
QUOTA_REPORT {
string providerKey
string displayName
number usedBytes
number totalBytes
number availableBytes
boolean isEstimated
string reportingStatus
string accountEmail
string accountId
string syncedAt
string note
}
```

[No sources needed since this diagram shows conceptual data models]

**Section sources**
- [BaseCloudProvider.ts:20-75](file://backend/src/providers/BaseCloudProvider.ts#L20-L75)

### BaseCloudProvider Constructor and Validation
- Prevents direct instantiation of the abstract class.
- Requires providerKey and displayName.
- Defaults authProtocol to oauth2.
- Merges default false capabilities with partial overrides.

```mermaid
flowchart TD
Entry(["new BaseCloudProvider(...)"]) --> CheckAbstract{"Is new.target === BaseCloudProvider?"}
CheckAbstract --> |Yes| ThrowAbstract["Throw TypeError"]
CheckAbstract --> |No| ValidateFields{"providerKey and displayName present?"}
ValidateFields --> |No| ThrowMissing["Throw TypeError"]
ValidateFields --> |Yes| SetProps["Set providerKey, displayName,<br/>authProtocol, capabilities"]
SetProps --> Done(["Instance ready"])
```

**Diagram sources**
- [BaseCloudProvider.ts:87-117](file://backend/src/providers/BaseCloudProvider.ts#L87-L117)

**Section sources**
- [BaseCloudProvider.ts:87-117](file://backend/src/providers/BaseCloudProvider.ts#L87-L117)

### Capability Gating Mechanism
- assertCapability checks the capability flag and throws a not-implemented error when false.
- Methods like renameFile, createFolder, getStorageQuota, and searchFiles gate their logic behind capability checks.

```mermaid
flowchart TD
Call(["Call gated method"]) --> Assert["assertCapability(flag)"]
Assert --> HasCap{"Flag true?"}
HasCap --> |No| ThrowErr["Throw not-implemented error"]
HasCap --> |Yes| Proceed["Proceed to implementation"]
```

**Diagram sources**
- [BaseCloudProvider.ts:128-135](file://backend/src/providers/BaseCloudProvider.ts#L128-L135)
- [BaseCloudProvider.ts:160-188](file://backend/src/providers/BaseCloudProvider.ts#L160-L188)

**Section sources**
- [BaseCloudProvider.ts:128-135](file://backend/src/providers/BaseCloudProvider.ts#L128-L135)
- [BaseCloudProvider.ts:160-188](file://backend/src/providers/BaseCloudProvider.ts#L160-L188)

### Abstract Method Contracts and Implementation Examples

#### getAccountProfile
- Purpose: Retrieve connected account profile.
- Example: GoogleDriveProvider calls the provider API and maps response to CloudAccountProfile.

```mermaid
sequenceDiagram
participant Caller as "Caller"
participant Provider as "GoogleDriveProvider"
participant API as "Google Drive API"
Caller->>Provider : getAccountProfile(context)
Provider->>API : GET /about?fields=user(...)
API-->>Provider : user info
Provider-->>Caller : CloudAccountProfile
```

**Diagram sources**
- [GoogleDriveProvider.ts:68-84](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L68-L84)

**Section sources**
- [BaseCloudProvider.ts:137-139](file://backend/src/providers/BaseCloudProvider.ts#L137-L139)
- [GoogleDriveProvider.ts:68-84](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L68-L84)

#### listFiles
- Purpose: List files/folders with pagination.
- Example: GoogleDriveProvider builds query parameters and maps results to CloudListResult.

```mermaid
sequenceDiagram
participant Caller as "Caller"
participant Provider as "GoogleDriveProvider"
participant API as "Google Drive API"
Caller->>Provider : listFiles(context, options)
Provider->>API : GET /files?q=...&pageSize=...
API-->>Provider : files + nextPageToken
Provider-->>Caller : CloudListResult
```

**Diagram sources**
- [GoogleDriveProvider.ts:121-160](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L121-L160)

**Section sources**
- [BaseCloudProvider.ts:141-146](file://backend/src/providers/BaseCloudProvider.ts#L141-L146)
- [GoogleDriveProvider.ts:121-160](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L121-L160)

#### uploadFile
- Purpose: Upload binary content to provider storage.
- Example: GoogleDriveProvider constructs multipart upload and returns CloudFileEntry.

```mermaid
sequenceDiagram
participant Caller as "Caller"
participant Provider as "GoogleDriveProvider"
participant API as "Google Drive API"
Caller->>Provider : uploadFile(context, payload)
Provider->>API : POST /upload/drive/v3/files?uploadType=multipart
API-->>Provider : uploaded file metadata
Provider-->>Caller : CloudFileEntry
```

**Diagram sources**
- [GoogleDriveProvider.ts:221-258](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L221-L258)

**Section sources**
- [BaseCloudProvider.ts:148-150](file://backend/src/providers/BaseCloudProvider.ts#L148-L150)
- [GoogleDriveProvider.ts:221-258](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L221-L258)

#### downloadFile
- Purpose: Download file content as a buffer.
- Example: GoogleDriveProvider fetches metadata then media and returns DownloadFileResult.

```mermaid
sequenceDiagram
participant Caller as "Caller"
participant Provider as "GoogleDriveProvider"
participant API as "Google Drive API"
Caller->>Provider : downloadFile(context, fileId)
Provider->>API : GET /files/{id}?fields=...
API-->>Provider : metadata
Provider->>API : GET /files/{id}?alt=media
API-->>Provider : bytes
Provider-->>Caller : DownloadFileResult
```

**Diagram sources**
- [GoogleDriveProvider.ts:260-284](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L260-L284)

**Section sources**
- [BaseCloudProvider.ts:152-154](file://backend/src/providers/BaseCloudProvider.ts#L152-L154)
- [GoogleDriveProvider.ts:260-284](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L260-L284)

#### deleteFile
- Purpose: Delete a file by identifier.
- Example: GoogleDriveProvider issues DELETE and returns deletion confirmation.

```mermaid
sequenceDiagram
participant Caller as "Caller"
participant Provider as "GoogleDriveProvider"
participant API as "Google Drive API"
Caller->>Provider : deleteFile(context, fileId)
Provider->>API : DELETE /files/{id}
API-->>Provider : success
Provider-->>Caller : { deleted : true, id }
```

**Diagram sources**
- [GoogleDriveProvider.ts:311-323](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L311-L323)

**Section sources**
- [BaseCloudProvider.ts:156-158](file://backend/src/providers/BaseCloudProvider.ts#L156-L158)
- [GoogleDriveProvider.ts:311-323](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L311-L323)

#### renameFile
- Purpose: Rename a file or folder.
- Capability gating: requires supportsRename.
- Example: GoogleDriveProvider PATCHes file metadata.

```mermaid
sequenceDiagram
participant Caller as "Caller"
participant Provider as "GoogleDriveProvider"
participant API as "Google Drive API"
Caller->>Provider : renameFile(context, fileId, newName)
Provider->>Provider : assertCapability('supportsRename')
Provider->>API : PATCH /files/{id}
API-->>Provider : updated metadata
Provider-->>Caller : CloudFileEntry
```

**Diagram sources**
- [BaseCloudProvider.ts:160-167](file://backend/src/providers/BaseCloudProvider.ts#L160-L167)
- [GoogleDriveProvider.ts:286-309](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L286-L309)

**Section sources**
- [BaseCloudProvider.ts:160-167](file://backend/src/providers/BaseCloudProvider.ts#L160-L167)
- [GoogleDriveProvider.ts:286-309](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L286-L309)

#### createFolder
- Purpose: Create a folder under a parent.
- Capability gating: requires supportsFolderCreation.
- Example: GoogleDriveProvider POSTs folder metadata.

```mermaid
sequenceDiagram
participant Caller as "Caller"
participant Provider as "GoogleDriveProvider"
participant API as "Google Drive API"
Caller->>Provider : createFolder(context, folderInput)
Provider->>Provider : assertCapability('supportsFolderCreation')
Provider->>API : POST /files
API-->>Provider : created folder
Provider-->>Caller : CloudFileEntry
```

**Diagram sources**
- [BaseCloudProvider.ts:169-175](file://backend/src/providers/BaseCloudProvider.ts#L169-L175)
- [GoogleDriveProvider.ts:195-219](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L195-L219)

**Section sources**
- [BaseCloudProvider.ts:169-175](file://backend/src/providers/BaseCloudProvider.ts#L169-L175)
- [GoogleDriveProvider.ts:195-219](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L195-L219)

#### getStorageQuota
- Purpose: Retrieve quota usage and limits.
- Capability gating: requires supportsQuotaReporting.
- Example: GoogleDriveProvider queries about endpoint and computes available space.

```mermaid
sequenceDiagram
participant Caller as "Caller"
participant Provider as "GoogleDriveProvider"
participant API as "Google Drive API"
Caller->>Provider : getStorageQuota(context)
Provider->>Provider : assertCapability('supportsQuotaReporting')
Provider->>API : GET /about?fields=storageQuota,user
API-->>Provider : quota + user
Provider-->>Caller : CloudQuotaReport
```

**Diagram sources**
- [BaseCloudProvider.ts:177-180](file://backend/src/providers/BaseCloudProvider.ts#L177-L180)
- [GoogleDriveProvider.ts:86-119](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L86-L119)

**Section sources**
- [BaseCloudProvider.ts:177-180](file://backend/src/providers/BaseCloudProvider.ts#L177-L180)
- [GoogleDriveProvider.ts:86-119](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L86-L119)

#### searchFiles
- Purpose: Search files by query.
- Capability gating: requires supportsSearch.
- Example: GoogleDriveProvider composes query and returns paginated results.

```mermaid
sequenceDiagram
participant Caller as "Caller"
participant Provider as "GoogleDriveProvider"
participant API as "Google Drive API"
Caller->>Provider : searchFiles(context, queryOptions)
Provider->>Provider : assertCapability('supportsSearch')
Provider->>API : GET /files?q=name contains '...'
API-->>Provider : files + nextPageToken
Provider-->>Caller : CloudListResult
```

**Diagram sources**
- [BaseCloudProvider.ts:182-188](file://backend/src/providers/BaseCloudProvider.ts#L182-L188)
- [GoogleDriveProvider.ts:162-193](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L162-L193)

**Section sources**
- [BaseCloudProvider.ts:182-188](file://backend/src/providers/BaseCloudProvider.ts#L182-L188)
- [GoogleDriveProvider.ts:162-193](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L162-L193)

### Provider Registry Integration
- ProviderRegistry.register enforces that only BaseCloudProvider subclasses are registered.
- ProviderRegistry.listDescriptors merges provider configuration status with adapter.getProviderInfo().
- Tests validate capability enforcement and not-implemented error codes.

```mermaid
sequenceDiagram
participant Test as "Test Suite"
participant Registry as "ProviderRegistry"
participant Adapter as "TestCloudProvider"
Test->>Adapter : new TestCloudProvider()
Adapter->>Adapter : super({ providerKey, displayName, capabilities })
Test->>Registry : register(Adapter)
Registry->>Registry : validate instanceof BaseCloudProvider
Registry-->>Test : registered
Test->>Adapter : getStorageQuota(ctx)
Adapter->>Adapter : assertCapability('supportsQuotaReporting')
Adapter-->>Test : NOT_IMPLEMENTED error
```

**Diagram sources**
- [ProviderRegistry.ts:31-95](file://backend/src/providers/ProviderRegistry.ts#L31-L95)
- [providerContract.test.ts:1-42](file://backend/tests/unit/providerContract.test.ts#L1-L42)

**Section sources**
- [ProviderRegistry.ts:31-95](file://backend/src/providers/ProviderRegistry.ts#L31-L95)
- [providerContract.test.ts:1-42](file://backend/tests/unit/providerContract.test.ts#L1-L42)

## Dependency Analysis
- BaseCloudProvider depends on:
  - CloudProviderKey type from ConnectedCloudAccount model
  - ApiError utility for structured error responses
- Concrete providers depend on:
  - BaseCloudProvider for contract and capability gating
  - ApiError for provider-specific error mapping
- ProviderRegistry depends on:
  - All concrete providers
  - Environment config for integration status

```mermaid
graph LR
A["BaseCloudProvider"] --> E["ApiError"]
A --> K["CloudProviderKey"]
G["GoogleDriveProvider"] --> A
O["OneDriveProvider"] --> A
D["DropboxProvider"] --> A
I["ICloudProvider"] --> A
R["ProviderRegistry"] --> G
R --> O
R --> D
R --> I
```

**Diagram sources**
- [BaseCloudProvider.ts:1-2](file://backend/src/providers/BaseCloudProvider.ts#L1-L2)
- [ProviderRegistry.ts:1-12](file://backend/src/providers/ProviderRegistry.ts#L1-L12)

**Section sources**
- [BaseCloudProvider.ts:1-2](file://backend/src/providers/BaseCloudProvider.ts#L1-L2)
- [ProviderRegistry.ts:1-12](file://backend/src/providers/ProviderRegistry.ts#L1-L12)

## Performance Considerations
- Pagination: Use nextCursor to avoid loading entire directories at once.
- Page sizes: Clamp page sizes to provider limits (e.g., max 100).
- Metadata vs media: For downloads, fetch metadata first to determine names and types, then stream media.
- Error classification: Map provider HTTP statuses to application-level errors to reduce retries and improve UX.
- Capability checks: Gate expensive operations early to fail fast when unsupported.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Direct instantiation error
  - Cause: Instantiating BaseCloudProvider directly.
  - Resolution: Extend BaseCloudProvider and instantiate the subclass.
- Missing required fields
  - Cause: Omitting providerKey or displayName in constructor.
  - Resolution: Provide both fields during construction.
- Unsupported capability
  - Cause: Calling a method gated by a capability flag that is false.
  - Resolution: Enable the capability flag in the provider constructor or handle the not-implemented error gracefully.
- Provider API errors
  - Cause: Unauthorized tokens or API failures.
  - Resolution: Refresh tokens and map provider errors using the provider’s throwProviderError helper.

**Section sources**
- [BaseCloudProvider.ts:98-103](file://backend/src/providers/BaseCloudProvider.ts#L98-L103)
- [BaseCloudProvider.ts:128-135](file://backend/src/providers/BaseCloudProvider.ts#L128-L135)
- [GoogleDriveProvider.ts:53-66](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L53-L66)
- [OneDriveProvider.ts:55-68](file://backend/src/providers/oneDrive/OneDriveProvider.ts#L55-L68)
- [DropboxProvider.ts:58-71](file://backend/src/providers/dropbox/DropboxProvider.ts#L58-L71)

## Conclusion
BaseCloudProvider establishes a robust, extensible contract for cloud storage adapters. By standardizing capabilities, descriptors, context, and data structures, it enables consistent behavior across providers while allowing per-provider nuances. Proper use of assertCapability ensures clear, early failure when features are unavailable, and concrete providers demonstrate reliable error handling and pagination patterns.

[No sources needed since this section summarizes without analyzing specific files]