# Provider Adapter Architecture

<cite>
**Referenced Files in This Document**
- [BaseCloudProvider.ts](file://backend/src/providers/BaseCloudProvider.ts)
- [ProviderRegistry.ts](file://backend/src/providers/ProviderRegistry.ts)
- [GoogleDriveProvider.ts](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts)
- [OneDriveProvider.ts](file://backend/src/providers/oneDrive/OneDriveProvider.ts)
- [DropboxProvider.ts](file://backend/src/providers/dropbox/DropboxProvider.ts)
- [ICloudProvider.ts](file://backend/src/providers/icloud/ICloudProvider.ts)
- [googleDrive/index.ts](file://backend/src/providers/googleDrive/index.ts)
- [oneDrive/index.ts](file://backend/src/providers/oneDrive/index.ts)
- [dropbox/index.ts](file://backend/src/providers/dropbox/index.ts)
- [icloud/index.ts](file://backend/src/providers/icloud/index.ts)
- [providerContract.test.ts](file://backend/tests/unit/providerContract.test.ts)
- [cloudAdapters.test.ts](file://backend/tests/unit/cloudAdapters.test.ts)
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
This document explains CloudX’s provider adapter architecture for integrating multiple cloud storage services behind a unified interface. It focuses on:
- The abstract contract defined by BaseCloudProvider that standardizes operations such as getAccountProfile, getStorageQuota, listFiles, searchFiles, createFolder, uploadFile, downloadFile, renameFile, and deleteFile.
- The ProviderRegistry pattern used for dynamic provider discovery and configuration reporting.
- Capability gating to prevent unsupported operations across providers.
- Concrete implementations for Google Drive, OneDrive, Dropbox, and iCloud with honest restriction reporting.
- How to integrate new providers, handle provider-specific configurations, errors, and testing strategies.

## Project Structure
The provider subsystem lives under backend/src/providers and is organized by provider plus shared abstractions and registry:
- Shared contracts and base class: BaseCloudProvider.ts
- Registry for discovery and descriptor reporting: ProviderRegistry.ts
- Per-provider folders containing the implementation and a small index module exposing environment status:
  - googleDrive/GoogleDriveProvider.ts + index.ts
  - oneDrive/OneDriveProvider.ts + index.ts
  - dropbox/DropboxProvider.ts + index.ts
  - icloud/ICloudProvider.ts + index.ts

```mermaid
graph TB
subgraph "Providers"
G["GoogleDriveProvider"]
O["OneDriveProvider"]
D["DropboxProvider"]
I["ICloudProvider"]
end
B["BaseCloudProvider (abstract)"]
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
- [BaseCloudProvider.ts:77-189](file://backend/src/providers/BaseCloudProvider.ts#L77-L189)
- [ProviderRegistry.ts:31-94](file://backend/src/providers/ProviderRegistry.ts#L31-L94)
- [GoogleDriveProvider.ts:36-51](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L36-L51)
- [OneDriveProvider.ts:38-53](file://backend/src/providers/oneDrive/OneDriveProvider.ts#L38-L53)
- [DropboxProvider.ts:41-56](file://backend/src/providers/dropbox/DropboxProvider.ts#L41-L56)
- [ICloudProvider.ts:12-27](file://backend/src/providers/icloud/ICloudProvider.ts#L12-L27)

**Section sources**
- [BaseCloudProvider.ts:1-190](file://backend/src/providers/BaseCloudProvider.ts#L1-L190)
- [ProviderRegistry.ts:1-95](file://backend/src/providers/ProviderRegistry.ts#L1-L95)

## Core Components
- BaseCloudProvider defines the abstract contract and capability model. It enforces that subclasses cannot be instantiated directly, exposes getProviderInfo(), and provides assertCapability() to gate operations based on declared capabilities. Default methods throw not-implemented unless overridden.
- ProviderRegistry registers adapters, resolves them by key, and lists descriptors including environment-based integration status and capabilities.
- Each concrete provider implements the contract and declares its capabilities. Providers also implement their own error mapping from upstream HTTP responses into standardized API errors.

Key responsibilities:
- Standardized operations: getAccountProfile, getStorageQuota, listFiles, searchFiles, createFolder, uploadFile, downloadFile, renameFile, deleteFile.
- Capability gating: supportsQuotaReporting, supportsResumableUpload, supportsChecksums, supportsRename, supportsFolderCreation, supportsSearch.
- Honest restriction reporting: providers like iCloud explicitly report unavailable quota and restrict operations via capability flags and explicit errors.

**Section sources**
- [BaseCloudProvider.ts:4-189](file://backend/src/providers/BaseCloudProvider.ts#L4-L189)
- [ProviderRegistry.ts:14-94](file://backend/src/providers/ProviderRegistry.ts#L14-L94)

## Architecture Overview
The architecture uses an adapter pattern with a central registry:
- Adapters extend BaseCloudProvider and implement provider-specific logic.
- The registry holds adapters and exposes descriptors that combine static metadata, runtime capabilities, and environment configuration status.
- Consumers call registry.get(providerKey) to obtain an adapter and then invoke standardized operations. Capability checks ensure unsupported operations fail fast with clear errors.

```mermaid
classDiagram
class BaseCloudProvider {
+providerKey
+displayName
+authProtocol
+capabilities
+getProviderInfo()
+assertCapability(capabilityName)
+getAccountProfile(context)
+getStorageQuota(context)
+listFiles(context, options)
+searchFiles(context, queryOptions)
+createFolder(context, folderInput)
+uploadFile(context, fileInput)
+downloadFile(context, fileId)
+renameFile(context, fileId, newName)
+deleteFile(context, fileId)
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
- [BaseCloudProvider.ts:77-189](file://backend/src/providers/BaseCloudProvider.ts#L77-L189)
- [ProviderRegistry.ts:31-94](file://backend/src/providers/ProviderRegistry.ts#L31-L94)
- [GoogleDriveProvider.ts:36-51](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L36-L51)
- [OneDriveProvider.ts:38-53](file://backend/src/providers/oneDrive/OneDriveProvider.ts#L38-L53)
- [DropboxProvider.ts:41-56](file://backend/src/providers/dropbox/DropboxProvider.ts#L41-L56)
- [ICloudProvider.ts:12-27](file://backend/src/providers/icloud/ICloudProvider.ts#L12-L27)

## Detailed Component Analysis

### BaseCloudProvider Contract
- Defines interfaces for provider context, file entries, listing results, upload payload, download result, account profile, and quota report.
- Constructor validates required fields and sets default capabilities; subclasses must pass providerKey, displayName, authProtocol, and capabilities.
- getProviderInfo returns a stable descriptor combining identity, protocol, and capabilities.
- assertCapability throws a not-implemented error when a capability is missing, enabling early gating.
- Default method bodies throw not-implemented; concrete providers override only what they support.

```mermaid
flowchart TD
Start(["Call operation"]) --> CheckCap{"Capability enabled?"}
CheckCap --> |No| ThrowCap["Throw PROVIDER_CAPABILITY_UNSUPPORTED"]
CheckCap --> |Yes| CallImpl["Call provider-specific implementation"]
CallImpl --> ReturnResult["Return typed result"]
ThrowCap --> End(["Exit"])
ReturnResult --> End
```

**Diagram sources**
- [BaseCloudProvider.ts:128-189](file://backend/src/providers/BaseCloudProvider.ts#L128-L189)

**Section sources**
- [BaseCloudProvider.ts:4-189](file://backend/src/providers/BaseCloudProvider.ts#L4-L189)

### ProviderRegistry Pattern
- Maintains a map of provider keys to adapter instances.
- register enforces that only BaseCloudProvider subclasses are accepted.
- get retrieves an adapter or throws a not-registered error.
- has checks existence without throwing.
- listDescriptors composes environment status from each provider’s index function and merges it with adapter info, returning integrationStatus values such as ready_to_connect, connected_ready, awaiting_oauth_implementation, or missing_credentials.

```mermaid
sequenceDiagram
participant Client as "Caller"
participant Registry as "ProviderRegistry"
participant Adapter as "BaseCloudProvider subclass"
Client->>Registry : register(adapter)
Registry->>Registry : validate instanceof BaseCloudProvider
Registry->>Registry : store by providerKey
Client->>Registry : get(providerKey)
Registry-->>Client : adapter instance
Client->>Adapter : listFiles(context, options)
Adapter-->>Client : CloudListResult
```

**Diagram sources**
- [ProviderRegistry.ts:31-94](file://backend/src/providers/ProviderRegistry.ts#L31-L94)

**Section sources**
- [ProviderRegistry.ts:1-95](file://backend/src/providers/ProviderRegistry.ts#L1-L95)

### GoogleDriveProvider
- Declares full capabilities: quota reporting, resumable uploads, checksums, rename, folder creation, and search.
- Implements all core operations using Google Drive REST APIs with proper pagination and field selection.
- Error handling maps HTTP 401 to token expired and other failures to bad request with provider-specific codes.

```mermaid
sequenceDiagram
participant Caller as "Caller"
participant G as "GoogleDriveProvider"
participant GD as "Google Drive API"
Caller->>G : getStorageQuota(ctx)
G->>GD : GET /about?fields=storageQuota,user
GD-->>G : quota + user
G-->>Caller : CloudQuotaReport
Caller->>G : listFiles(ctx, opts)
G->>GD : GET /files?q=...&pageSize=...
GD-->>G : files + nextPageToken
G-->>Caller : CloudListResult
```

**Diagram sources**
- [GoogleDriveProvider.ts:36-51](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L36-L51)
- [GoogleDriveProvider.ts:86-119](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L86-L119)
- [GoogleDriveProvider.ts:121-160](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L121-L160)

**Section sources**
- [GoogleDriveProvider.ts:1-325](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L1-L325)

### OneDriveProvider
- Also declares full capabilities and implements all core operations against Microsoft Graph.
- Uses Graph endpoints for drive root and children, search, upload, download, rename, and delete.
- Normalizes items to CloudFileEntry and maps checksums where available.

```mermaid
sequenceDiagram
participant Caller as "Caller"
participant O as "OneDriveProvider"
participant MG as "Microsoft Graph"
Caller->>O : searchFiles(ctx, {q})
O->>MG : GET /me/drive/root/search(q='...')
MG-->>O : value[]
O-->>Caller : CloudListResult
```

**Diagram sources**
- [OneDriveProvider.ts:38-53](file://backend/src/providers/oneDrive/OneDriveProvider.ts#L38-L53)
- [OneDriveProvider.ts:158-181](file://backend/src/providers/oneDrive/OneDriveProvider.ts#L158-L181)

**Section sources**
- [OneDriveProvider.ts:1-307](file://backend/src/providers/oneDrive/OneDriveProvider.ts#L1-L307)

### DropboxProvider
- Full capabilities and comprehensive implementation over Dropbox v2 APIs.
- Handles path normalization, cursor-based pagination, search_v2, and content endpoints for upload/download.
- Maps Dropbox entries to CloudFileEntry and preserves checksums when present.

```mermaid
sequenceDiagram
participant Caller as "Caller"
participant D as "DropboxProvider"
participant DB as "Dropbox API"
Caller->>D : listFiles(ctx, {folderPath})
D->>DB : POST /files/list_folder
DB-->>D : entries + cursor
D-->>Caller : CloudListResult
```

**Diagram sources**
- [DropboxProvider.ts:41-56](file://backend/src/providers/dropbox/DropboxProvider.ts#L41-L56)
- [DropboxProvider.ts:124-159](file://backend/src/providers/dropbox/DropboxProvider.ts#L124-L159)

**Section sources**
- [DropboxProvider.ts:1-349](file://backend/src/providers/dropbox/DropboxProvider.ts#L1-L349)

### ICloudProvider (Honest Restriction Reporting)
- Uses cloudkit auth protocol and declares no capabilities beyond minimal defaults.
- Explicitly blocks file operations with a restricted error explaining Apple’s limitations for third-party OAuth access to personal iCloud Drive.
- Returns unavailable quota with a note clarifying why quota is not reported via web OAuth APIs.

```mermaid
flowchart TD
Start(["Operation requested"]) --> CapCheck{"Capability supported?"}
CapCheck --> |No| Restricted["Throw ICLOUD_API_RESTRICTED"]
CapCheck --> |Yes| Proceed["Proceed (none currently implemented)"]
Restricted --> End(["Exit"])
Proceed --> End
```

**Diagram sources**
- [ICloudProvider.ts:12-65](file://backend/src/providers/icloud/ICloudProvider.ts#L12-L65)

**Section sources**
- [ICloudProvider.ts:1-66](file://backend/src/providers/icloud/ICloudProvider.ts#L1-L66)

### Configuration Status Functions
Each provider’s index.ts exports a function that inspects environment variables and returns a descriptor describing credentials configuration, OAuth implementation status, planned phase, and integration status. These functions are consumed by ProviderRegistry.listDescriptors to produce a unified view of readiness.

- Google Drive: requires client id, secret, redirect uri; oauthImplemented true.
- OneDrive: requires client id, secret, redirect uri; oauthImplemented true.
- Dropbox: requires client id, secret, redirect uri; oauthImplemented true.
- iCloud: requires container id and api token; oauthImplemented false with limitations note.

**Section sources**
- [googleDrive/index.ts:1-20](file://backend/src/providers/googleDrive/index.ts#L1-L20)
- [oneDrive/index.ts:1-20](file://backend/src/providers/oneDrive/index.ts#L1-L20)
- [dropbox/index.ts:1-20](file://backend/src/providers/dropbox/index.ts#L1-L20)
- [icloud/index.ts:1-22](file://backend/src/providers/icloud/index.ts#L1-L22)

## Dependency Analysis
- BaseCloudProvider depends on ApiError for consistent error types and on ConnectedCloudAccount.model.js for CloudProviderKey type.
- ProviderRegistry imports all provider classes and their config status functions, then registers all adapters at module load time.
- Each provider imports BaseCloudProvider and ApiError, and calls external APIs via fetch.

```mermaid
graph LR
A["BaseCloudProvider.ts"] --> E["ApiError"]
R["ProviderRegistry.ts"] --> A
R --> GIdx["googleDrive/index.ts"]
R --> OIdx["oneDrive/index.ts"]
R --> DIdx["dropbox/index.ts"]
R --> IIdx["icloud/index.ts"]
R --> GP["GoogleDriveProvider.ts"]
R --> OP["OneDriveProvider.ts"]
R --> DP["DropboxProvider.ts"]
R --> IP["ICloudProvider.ts"]
```

**Diagram sources**
- [ProviderRegistry.ts:1-12](file://backend/src/providers/ProviderRegistry.ts#L1-L12)
- [ProviderRegistry.ts:90-94](file://backend/src/providers/ProviderRegistry.ts#L90-L94)

**Section sources**
- [ProviderRegistry.ts:1-95](file://backend/src/providers/ProviderRegistry.ts#L1-L95)

## Performance Considerations
- Pagination: All providers return nextCursor/pageToken to avoid large payloads. Ensure callers iterate until nextCursor is null.
- Field selection: Providers select minimal fields to reduce payload size (e.g., Google Drive fields parameter).
- Buffer handling: Upload and download use buffers; for very large files, consider streaming or chunked uploads if providers support resumable uploads.
- Quota reporting: Some providers may not expose total quota; consumers should treat null values as unavailable and display appropriate UI states.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and how to diagnose them:
- Token expiration: Upstream HTTP 401 is mapped to PROVIDER_TOKEN_EXPIRED. Refresh tokens or reconnect the account.
- Capability unsupported: Calling an operation not enabled by the provider’s capabilities throws PROVIDER_CAPABILITY_UNSUPPORTED. Check getProviderInfo().capabilities before calling.
- Not registered: Accessing a provider key not registered in the current phase throws PROVIDER_NOT_REGISTERED. Verify registration and environment configuration.
- iCloud restrictions: File operations throw ICLOUD_API_RESTRICTED because Apple does not expose personal iCloud Drive files via third-party OAuth. Use Authorized Destination Folder mode or iCloud.com.

Testing strategies:
- Unit tests mock fetch to simulate provider responses and verify lifecycle flows for each provider.
- Tests assert capability gating and error codes for unimplemented operations and token expiration scenarios.
- Provider contract tests validate that BaseCloudProvider cannot be instantiated directly and that capability assertions work as expected.

**Section sources**
- [cloudAdapters.test.ts:21-255](file://backend/tests/unit/cloudAdapters.test.ts#L21-L255)
- [providerContract.test.ts:19-79](file://backend/tests/unit/providerContract.test.ts#L19-L79)

## Conclusion
CloudX’s provider adapter architecture provides a clean, extensible way to integrate multiple cloud storage services behind a unified interface. BaseCloudProvider defines a strict contract and capability model, while ProviderRegistry centralizes discovery and configuration reporting. Concrete providers implement provider-specific logic and error mapping, with iCloud demonstrating honest restriction reporting. New providers can be added by extending BaseCloudProvider, declaring accurate capabilities, implementing operations, and registering with the registry. Robust unit tests ensure reliability and guide maintainers through expected behaviors and error handling.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Integrating a New Provider
Steps to add a new provider:
- Create a new folder under backend/src/providers with your provider name.
- Implement a class extending BaseCloudProvider, passing providerKey, displayName, authProtocol, and capabilities.
- Override only the operations you support; leave others unimplemented so capability gating prevents misuse.
- Add an index.ts exporting a configuration status function that inspects environment variables and returns a descriptor.
- Register the provider in ProviderRegistry.ts and include its config status function in listDescriptors.
- Write unit tests mocking fetch to cover success paths, pagination, and error mapping.

**Section sources**
- [BaseCloudProvider.ts:77-189](file://backend/src/providers/BaseCloudProvider.ts#L77-L189)
- [ProviderRegistry.ts:31-94](file://backend/src/providers/ProviderRegistry.ts#L31-L94)