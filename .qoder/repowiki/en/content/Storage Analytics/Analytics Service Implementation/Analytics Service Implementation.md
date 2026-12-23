# Analytics Service Implementation

<cite>
**Referenced Files in This Document**
- [analytics.service.ts](file://backend/src/services/analytics.service.ts)
- [unifiedFiles.service.ts](file://backend/src/services/unifiedFiles.service.ts)
- [cloudOAuth.service.ts](file://backend/src/services/cloudOAuth.service.ts)
- [ProviderRegistry.ts](file://backend/src/providers/ProviderRegistry.ts)
- [BaseCloudProvider.ts](file://backend/src/providers/BaseCloudProvider.ts)
- [GoogleDriveProvider.ts](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts)
- [DropboxProvider.ts](file://backend/src/providers/dropbox/DropboxProvider.ts)
- [OneDriveProvider.ts](file://backend/src/providers/oneDrive/OneDriveProvider.ts)
- [ConnectedCloudAccount.model.ts](file://backend/src/models/ConnectedCloudAccount.model.ts)
- [analytics.routes.ts](file://backend/src/routes/analytics.routes.ts)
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
This document explains the analytics service implementation that powers per-provider storage analytics, file-type distribution, largest files identification, and cross-provider duplicate detection. The central function is `getStorageAnalyticsSummary`, which aggregates data from multiple cloud providers through a provider registry and returns a normalized summary for the frontend dashboard.

The service coordinates:
- Per-provider quota aggregation without pooling quotas into a shared total.
- Unified file listing across connected providers with normalization and classification.
- Duplicate detection using checksums when available, otherwise name-and-size matching.
- Recent activity retrieval from persistent logs or in-memory session records.
- Provider error reporting so failures do not block partial results.

## Project Structure
The analytics feature spans routes, services, provider adapters, and models:
- Route layer exposes `/analytics/summary`.
- Service layer orchestrates quota fetching, unified file listing, and result aggregation.
- Provider registry manages adapter instances and capability metadata.
- Base provider contract defines interfaces for quota, listing, search, upload, download, rename, folder creation, and profile access.
- Concrete providers implement provider-specific API calls and normalize responses to the shared contract.
- OAuth and connection services manage tokens, connections, and quota persistence.

```mermaid
graph TB
Client["Frontend Dashboard"] --> Route["Analytics Route<br/>GET /analytics/summary"]
Route --> Service["Analytics Service<br/>getStorageAnalyticsSummary"]
Service --> Quotas["Cloud OAuth Service<br/>listAllCloudQuotas"]
Service --> Unified["Unified Files Service<br/>listUnifiedCloudFiles"]
Service --> Activity["Unified Files Service<br/>listRecentFileActivity"]
Unified --> Registry["Provider Registry<br/>ProviderRegistry"]
Registry --> Google["GoogleDriveProvider"]
Registry --> Dropbox["DropboxProvider"]
Registry --> OneDrive["OneDriveProvider"]
Registry --> ICloud["ICloudProvider"]
Quotas --> Providers["Provider Adapters<br/>getStorageQuota"]
```

**Diagram sources**
- [analytics.routes.ts:15-46](file://backend/src/routes/analytics.routes.ts#L15-L46)
- [analytics.service.ts:55-150](file://backend/src/services/analytics.service.ts#L55-L150)
- [unifiedFiles.service.ts:182-290](file://backend/src/services/unifiedFiles.service.ts#L182-L290)
- [cloudOAuth.service.ts:763-769](file://backend/src/services/cloudOAuth.service.ts#L763-L769)
- [ProviderRegistry.ts:31-95](file://backend/src/providers/ProviderRegistry.ts#L31-L95)
- [GoogleDriveProvider.ts:36-51](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L36-L51)
- [DropboxProvider.ts:41-56](file://backend/src/providers/dropbox/DropboxProvider.ts#L41-L56)
- [OneDriveProvider.ts:38-53](file://backend/src/providers/oneDrive/OneDriveProvider.ts#L38-L53)

**Section sources**
- [analytics.routes.ts:15-46](file://backend/src/routes/analytics.routes.ts#L15-L46)
- [analytics.service.ts:55-150](file://backend/src/services/analytics.service.ts#L55-L150)
- [unifiedFiles.service.ts:182-290](file://backend/src/services/unifiedFiles.service.ts#L182-L290)
- [cloudOAuth.service.ts:763-769](file://backend/src/services/cloudOAuth.service.ts#L763-L769)
- [ProviderRegistry.ts:31-95](file://backend/src/providers/ProviderRegistry.ts#L31-L95)

## Core Components
- Analytics service: Aggregates quotas, unified files, recent activity, and computes totals, type breakdown, largest files, and duplicate groups.
- Unified files service: Lists files across providers, normalizes entries, classifies categories, sorts, paginates, and indexes metadata.
- Cloud OAuth service: Manages provider connections, token refresh, and per-provider quota synchronization.
- Provider registry: Holds registered provider adapters and provides descriptors and capability checks.
- Base provider contract: Defines shared types and abstract methods for quota, listing, search, and other operations.
- Concrete providers: Implement provider-specific API calls and map responses to the shared contract.

Key responsibilities:
- `getStorageAnalyticsSummary` orchestrates parallel data collection and aggregation.
- `listUnifiedCloudFiles` fetches files from all connected providers, normalizes them, and applies filters and sorting.
- `listAllCloudQuotas` synchronizes live quota information for each provider and returns a consistent report array.
- Provider adapters expose capabilities such as quota reporting, checksum support, and search.

**Section sources**
- [analytics.service.ts:14-150](file://backend/src/services/analytics.service.ts#L14-L150)
- [unifiedFiles.service.ts:13-351](file://backend/src/services/unifiedFiles.service.ts#L13-L351)
- [cloudOAuth.service.ts:763-769](file://backend/src/services/cloudOAuth.service.ts#L763-L769)
- [ProviderRegistry.ts:31-95](file://backend/src/providers/ProviderRegistry.ts#L31-L95)
- [BaseCloudProvider.ts:4-190](file://backend/src/providers/BaseCloudProvider.ts#L4-L190)

## Architecture Overview
The analytics request flows through a layered architecture:
- HTTP route resolves owner context and delegates to the analytics service.
- Analytics service concurrently requests quotas, unified files, and recent activity.
- Unified files service iterates over connected providers via the registry, obtains access tokens, lists files, normalizes entries, classifies categories, and applies pagination and sorting.
- Quota service synchronizes per-provider quotas by calling provider adapters' quota endpoints.
- Results are aggregated into a single summary including totals, type breakdown, largest files, duplicate groups, recent activity, and provider errors.

```mermaid
sequenceDiagram
participant FE as "Frontend"
participant RT as "Analytics Route"
participant AS as "Analytics Service"
participant CO as "Cloud OAuth Service"
participant UF as "Unified Files Service"
participant PR as "Provider Registry"
participant PA as "Provider Adapter"
FE->>RT : GET /analytics/summary
RT->>AS : getStorageAnalyticsSummary(ownerKey)
AS->>CO : listAllCloudQuotas(config, ownerKey)
AS->>UF : listUnifiedCloudFiles({config,registry}, ownerKey, query)
AS->>UF : listRecentFileActivity(ownerKey, limit)
UF->>PR : get(providerKey)
PR-->>UF : BaseCloudProvider instance
UF->>PA : listFiles(ctx, options)
PA-->>UF : CloudListResult
UF-->>AS : UnifiedFilesResult
CO->>PA : getStorageQuota(ctx)
PA-->>CO : CloudQuotaReport
CO-->>AS : CloudQuotaReport[]
AS-->>RT : StorageAnalyticsSummary
RT-->>FE : sendSuccess(summary)
```

**Diagram sources**
- [analytics.routes.ts:15-46](file://backend/src/routes/analytics.routes.ts#L15-L46)
- [analytics.service.ts:55-150](file://backend/src/services/analytics.service.ts#L55-L150)
- [unifiedFiles.service.ts:182-290](file://backend/src/services/unifiedFiles.service.ts#L182-L290)
- [cloudOAuth.service.ts:763-769](file://backend/src/services/cloudOAuth.service.ts#L763-L769)
- [ProviderRegistry.ts:31-95](file://backend/src/providers/ProviderRegistry.ts#L31-L95)
- [BaseCloudProvider.ts:177-188](file://backend/src/providers/BaseCloudProvider.ts#L177-L188)

## Detailed Component Analysis

### Analytics Service: getStorageAnalyticsSummary
The analytics service composes three concurrent operations:
- Per-provider quotas via `listAllCloudQuotas`.
- Unified file listing via `listUnifiedCloudFiles` with size-descending sort and page size capped at 100.
- Recent activity via `listRecentFileActivity` with a limit of 15.

Aggregation logic:
- Totals:
  - `connectedCount` comes from unified results.
  - `reportedQuotaCount` counts quotas with `reportingStatus === 'reported'` and non-null used bytes.
  - `unavailableQuotaCount` is derived from total quotas minus reported count.
  - `reportedUsedBytes` sums used bytes from reported quotas.
  - `reportedQuotaBytes` sums total bytes from reported quotas where available.
  - `totalFilesScanned` equals the number of unified items returned.
- Type breakdown:
  - Initializes counters for all known categories.
  - Iterates unified items and increments category counts and total bytes.
  - Returns an ordered array of category items with count and total bytes.
- Largest files:
  - Filters out folders and takes the first 10 items from the already size-sorted unified list.
- Duplicate detection:
  - Buckets non-folder files by key:
    - If checksum exists, key is `hash:<size>:<checksum>`.
    - Otherwise, key is `name:<size>:<normalizedName>`.
  - Groups files sharing the same key; only groups with more than one file are included.
  - Each group includes match type (`checksum` or `name_and_size`), size, optional checksum, and file list.
- Recent activity:
  - Returned directly from unified files service.
- Provider errors:
  - Propagated from unified files results to inform consumers about failed providers.

```mermaid
flowchart TD
Start(["Start getStorageAnalyticsSummary"]) --> Parallel["Parallel Fetch:<br/>Quotas, Unified Files, Recent Activity"]
Parallel --> Totals["Compute Totals:<br/>connectedCount, reportedQuotaCount,<br/>unavailableQuotaCount, reportedUsedBytes,<br/>reportedQuotaBytes, totalFilesScanned"]
Parallel --> Categories["Initialize Category Map"]
Parallel --> Duplicates["Initialize Duplicate Buckets"]
Totals --> Iterate["Iterate Unified Items"]
Categories --> Iterate
Duplicates --> Iterate
Iterate --> Classify["Classify Category and Update Counters"]
Classify --> Bucket["Build Duplicate Key:<br/>checksum or name+size"]
Bucket --> Group{"Group Size > 1?"}
Group --> |Yes| Keep["Keep Duplicate Group"]
Group --> |No| Skip["Skip Single File"]
Keep --> Largest["Select Largest Files (non-folders, top 10)"]
Skip --> Largest
Largest --> Return(["Return Summary"])
```

**Diagram sources**
- [analytics.service.ts:55-150](file://backend/src/services/analytics.service.ts#L55-L150)

**Section sources**
- [analytics.service.ts:14-150](file://backend/src/services/analytics.service.ts#L14-L150)

### Unified Files Service: Data Normalization and Classification
Normalization and classification:
- `classifyUnifiedCategory` maps file names and MIME types to categories:
  - Folders map to `folders`.
  - Images include common image MIME prefixes and extensions.
  - Video includes video MIME prefixes and common video extensions.
  - Audio includes audio MIME prefixes and common audio extensions.
  - Apps include archive and installer extensions.
  - Everything else falls back to `docs`.
- `listUnifiedCloudFiles`:
  - Resolves connected providers and filters by provider and type.
  - For each provider, obtains access token, retrieves adapter from registry, and lists files.
  - Normalizes entries by adding `providerKey`, `providerLabel`, and `category`.
  - Syncs metadata to local database if connected and DB is active.
  - Applies type filter and search filter.
  - Sorts by name, size, or modifiedAt with ascending or descending order.
  - Paginates results safely and returns totals and provider errors.

```mermaid
classDiagram
class UnifiedFileItem {
+string id
+string name
+string mimeType
+number size
+boolean isFolder
+string modifiedAt
+string webViewUrl
+string checksum
+string providerKey
+string providerLabel
+UnifiedFileCategory category
}
class UnifiedFilesQuery {
+CloudProviderKey|string provider
+string q
+UnifiedFileCategory|string type
+UnifiedSortBy sortBy
+UnifiedSortOrder sortOrder
+number page
+number pageSize
+string folderId
+string folderPath
}
class UnifiedFilesResult {
+UnifiedFileItem[] items
+number totalItems
+number page
+number pageSize
+number totalPages
+CloudProviderKey[] connectedProviders
+{providerKey,message}[] providerErrors
}
UnifiedFilesResult --> UnifiedFileItem : "contains"
```

**Diagram sources**
- [unifiedFiles.service.ts:13-43](file://backend/src/services/unifiedFiles.service.ts#L13-L43)
- [unifiedFiles.service.ts:182-290](file://backend/src/services/unifiedFiles.service.ts#L182-L290)

**Section sources**
- [unifiedFiles.service.ts:66-88](file://backend/src/services/unifiedFiles.service.ts#L66-L88)
- [unifiedFiles.service.ts:182-290](file://backend/src/services/unifiedFiles.service.ts#L182-L290)

### Cloud OAuth Service: Quota Synchronization and Connection Management
Quota synchronization:
- `syncProviderQuota` handles special cases like iCloud and missing connections.
- It obtains access tokens, calls provider adapter's `getStorageQuota`, updates in-memory connection record, persists to database, and returns the report.
- `listAllCloudQuotas` iterates all provider keys and returns a promise array of reports.

Connection management:
- `getProviderSetupMetadata` builds static setup info and merges stored connection state.
- `listAllCloudConnections` loads stored records and returns metadata for each provider.
- Token refresh and auto-refresh on expiry are handled transparently before listing files or syncing quotas.

```mermaid
sequenceDiagram
participant OS as "OS Layer"
participant CO as "Cloud OAuth Service"
participant PR as "Provider Registry"
participant PA as "Provider Adapter"
OS->>CO : syncProviderQuota(providerKey, config, ownerKey)
CO->>CO : getStoredRecord(ownerKey, providerKey)
alt Connected
CO->>CO : getProviderAccessToken(providerKey, config, ownerKey)
CO->>PR : get(providerKey)
PR-->>CO : BaseCloudProvider
CO->>PA : getStorageQuota(ctx)
PA-->>CO : CloudQuotaReport
CO->>CO : update in-memory record and persist to DB
CO-->>OS : CloudQuotaReport
else Not Connected
CO-->>OS : Unavailable Quota Report
end
```

**Diagram sources**
- [cloudOAuth.service.ts:710-769](file://backend/src/services/cloudOAuth.service.ts#L710-L769)
- [ProviderRegistry.ts:41-50](file://backend/src/providers/ProviderRegistry.ts#L41-L50)
- [BaseCloudProvider.ts:177-180](file://backend/src/providers/BaseCloudProvider.ts#L177-L180)

**Section sources**
- [cloudOAuth.service.ts:710-769](file://backend/src/services/cloudOAuth.service.ts#L710-L769)

### Provider Registry and Base Contract
Registry:
- Maintains a map of provider keys to adapter instances.
- Provides `register`, `get`, `has`, `listDescriptors`, and `clear`.
- Descriptors include display name, auth protocol, planned phase, credentials status, OAuth implementation status, limitations, integration status, and capabilities.

Base contract:
- Defines shared types for provider capabilities, descriptor, context, file entry, list result, upload payload, download result, account profile, and quota report.
- Abstract base class enforces required fields and throws not-implemented errors for unimplemented methods.
- Capability assertions ensure features like rename, folder creation, and quota reporting are supported before use.

```mermaid
classDiagram
class BaseCloudProvider {
+string providerKey
+string displayName
+string authProtocol
+ProviderCapabilities capabilities
+getProviderInfo() ProviderDescriptor
+assertCapability(capabilityName) void
+getAccountProfile(context) CloudAccountProfile
+listFiles(context, options) CloudListResult
+uploadFile(context, fileInput) CloudFileEntry
+downloadFile(context, fileId) DownloadFileResult
+deleteFile(context, fileId) {deleted,id}
+renameFile(context, fileId, newName) CloudFileEntry
+createFolder(context, folderInput) CloudFileEntry
+getStorageQuota(context) CloudQuotaReport
+searchFiles(context, queryOptions) CloudListResult
}
class ProviderRegistry {
-Map~CloudProviderKey,BaseCloudProvider~ adapters
+register(adapter) void
+get(providerKey) BaseCloudProvider
+has(providerKey) boolean
+listDescriptors(config) ProviderConfigDescriptor[]
+clear() void
}
ProviderRegistry --> BaseCloudProvider : "manages"
```

**Diagram sources**
- [BaseCloudProvider.ts:4-190](file://backend/src/providers/BaseCloudProvider.ts#L4-L190)
- [ProviderRegistry.ts:31-95](file://backend/src/providers/ProviderRegistry.ts#L31-L95)

**Section sources**
- [BaseCloudProvider.ts:4-190](file://backend/src/providers/BaseCloudProvider.ts#L4-L190)
- [ProviderRegistry.ts:31-95](file://backend/src/providers/ProviderRegistry.ts#L31-L95)

### Provider Adapters: Quota Reporting and File Listing
Each provider implements:
- Account profile retrieval.
- Storage quota retrieval with mapping to shared `CloudQuotaReport`.
- File listing with pagination and cursor handling.
- Search functionality where supported.
- Upload, download, rename, create folder, and delete operations.

Examples:
- Google Drive: Uses Drive v3 API, supports checksums via MD5, and reports quota usage and limit.
- Dropbox: Uses Dropbox API v2, supports content hash checksums, and reports space usage and allocation.
- OneDrive: Uses Microsoft Graph API, supports SHA256 or QuickXorHash checksums, and reports quota usage, total, and remaining.

```mermaid
classDiagram
class GoogleDriveProvider {
+getAccountProfile(context) CloudAccountProfile
+getStorageQuota(context) CloudQuotaReport
+listFiles(context, options) CloudListResult
+searchFiles(context, queryOptions) CloudListResult
+createFolder(context, folderInput) CloudFileEntry
+uploadFile(context, fileInput) CloudFileEntry
+downloadFile(context, fileId) DownloadFileResult
+renameFile(context, fileId, newName) CloudFileEntry
+deleteFile(context, fileId) {deleted,id}
}
class DropboxProvider {
+getAccountProfile(context) CloudAccountProfile
+getStorageQuota(context) CloudQuotaReport
+listFiles(context, options) CloudListResult
+searchFiles(context, queryOptions) CloudListResult
+createFolder(context, folderInput) CloudFileEntry
+uploadFile(context, fileInput) CloudFileEntry
+downloadFile(context, fileIdOrPath) DownloadFileResult
+renameFile(context, fileIdOrPath, newName) CloudFileEntry
+deleteFile(context, fileIdOrPath) {deleted,id}
}
class OneDriveProvider {
+getAccountProfile(context) CloudAccountProfile
+getStorageQuota(context) CloudQuotaReport
+listFiles(context, options) CloudListResult
+searchFiles(context, queryOptions) CloudListResult
+createFolder(context, folderInput) CloudFileEntry
+uploadFile(context, fileInput) CloudFileEntry
+downloadFile(context, fileId) DownloadFileResult
+renameFile(context, fileId, newName) CloudFileEntry
+deleteFile(context, fileId) {deleted,id}
}
GoogleDriveProvider --|> BaseCloudProvider
DropboxProvider --|> BaseCloudProvider
OneDriveProvider --|> BaseCloudProvider
```

**Diagram sources**
- [GoogleDriveProvider.ts:36-325](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L36-L325)
- [DropboxProvider.ts:41-349](file://backend/src/providers/dropbox/DropboxProvider.ts#L41-L349)
- [OneDriveProvider.ts:38-307](file://backend/src/providers/oneDrive/OneDriveProvider.ts#L38-L307)
- [BaseCloudProvider.ts:81-190](file://backend/src/providers/BaseCloudProvider.ts#L81-L190)

**Section sources**
- [GoogleDriveProvider.ts:86-119](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L86-L119)
- [DropboxProvider.ts:93-122](file://backend/src/providers/dropbox/DropboxProvider.ts#L93-L122)
- [OneDriveProvider.ts:91-126](file://backend/src/providers/oneDrive/OneDriveProvider.ts#L91-L126)

## Dependency Analysis
The analytics service depends on:
- Cloud OAuth service for quota synchronization and connection resolution.
- Unified files service for normalized file listings and activity records.
- Provider registry for adapter discovery and capability checks.
- Base provider contract for shared types and method signatures.
- Concrete providers for provider-specific API interactions.

```mermaid
graph LR
Analytics["Analytics Service"] --> OAuth["Cloud OAuth Service"]
Analytics --> Unified["Unified Files Service"]
Unified --> Registry["Provider Registry"]
Registry --> Base["BaseCloudProvider"]
Registry --> GDrive["GoogleDriveProvider"]
Registry --> Dropbox["DropboxProvider"]
Registry --> OneDrive["OneDriveProvider"]
OAuth --> Providers["Provider Adapters"]
```

**Diagram sources**
- [analytics.service.ts:1-150](file://backend/src/services/analytics.service.ts#L1-L150)
- [unifiedFiles.service.ts:1-351](file://backend/src/services/unifiedFiles.service.ts#L1-L351)
- [cloudOAuth.service.ts:1-795](file://backend/src/services/cloudOAuth.service.ts#L1-L795)
- [ProviderRegistry.ts:1-95](file://backend/src/providers/ProviderRegistry.ts#L1-L95)
- [BaseCloudProvider.ts:1-190](file://backend/src/providers/BaseCloudProvider.ts#L1-L190)

**Section sources**
- [analytics.service.ts:1-150](file://backend/src/services/analytics.service.ts#L1-L150)
- [unifiedFiles.service.ts:1-351](file://backend/src/services/unifiedFiles.service.ts#L1-L351)
- [cloudOAuth.service.ts:1-795](file://backend/src/services/cloudOAuth.service.ts#L1-L795)
- [ProviderRegistry.ts:1-95](file://backend/src/providers/ProviderRegistry.ts#L1-L95)
- [BaseCloudProvider.ts:1-190](file://backend/src/providers/BaseCloudProvider.ts#L1-L190)

## Performance Considerations
- Parallel execution:
  - Quotas, unified files, and recent activity are fetched concurrently to reduce latency.
- Pagination and limits:
  - Unified file listing caps page size at 100 and sorts by size descending for efficient largest-file selection.
  - Provider listing uses provider-specific pagination cursors and next links.
- In-memory deduplication:
  - Duplicate buckets use a Map keyed by checksum or normalized name plus size to avoid O(n^2) comparisons.
- Metadata indexing:
  - File metadata is upserted in bulk with limited batch size to avoid blocking live listing.
- Error isolation:
  - Provider errors are collected and propagated rather than failing the entire request.
- Token management:
  - Auto-refresh prevents expired token errors during listing and quota sync.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Provider not registered:
  - Ensure the provider adapter is registered in the registry and capabilities are declared.
- Missing credentials:
  - Configure environment variables for OAuth clients or CloudKit tokens.
- Token expiration:
  - Use refresh flow or reconnect via OAuth callback.
- Quota unavailable:
  - Some providers may return unavailable status; check connection status and retry sync.
- Duplicate detection false positives:
  - Name-and-size matches can collide; prefer checksum-based matches when available.
- Large dataset performance:
  - Reduce page size, rely on server-side sorting, and avoid full scans when possible.

**Section sources**
- [ProviderRegistry.ts:41-50](file://backend/src/providers/ProviderRegistry.ts#L41-L50)
- [cloudOAuth.service.ts:666-708](file://backend/src/services/cloudOAuth.service.ts#L666-L708)
- [unifiedFiles.service.ts:137-180](file://backend/src/services/unifiedFiles.service.ts#L137-L180)
- [analytics.service.ts:91-123](file://backend/src/services/analytics.service.ts#L91-L123)

## Conclusion
The analytics service provides a robust, extensible foundation for multi-cloud storage insights. By leveraging the provider registry, normalized file listings, and careful aggregation strategies, it delivers accurate per-provider quotas, file-type distributions, largest files, and cross-provider duplicate detection while maintaining performance and resilience against provider errors.

[No sources needed since this section summarizes without analyzing specific files]