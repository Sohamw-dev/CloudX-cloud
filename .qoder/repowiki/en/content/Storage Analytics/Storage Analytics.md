# Storage Analytics

<cite>
**Referenced Files in This Document**
- [analytics.service.ts](file://backend/src/services/analytics.service.ts)
- [analytics.routes.ts](file://backend/src/routes/analytics.routes.ts)
- [unifiedFiles.service.ts](file://backend/src/services/unifiedFiles.service.ts)
- [FileMetadata.model.ts](file://backend/src/models/FileMetadata.model.ts)
- [ActivityLog.model.ts](file://backend/src/models/ActivityLog.model.ts)
- [BaseCloudProvider.ts](file://backend/src/providers/BaseCloudProvider.ts)
- [ProviderRegistry.ts](file://backend/src/providers/ProviderRegistry.ts)
- [env.ts](file://backend/src/config/env.ts)
- [AnalyticsPage.tsx](file://frontend/src/pages/AnalyticsPage.tsx)
- [cloudx.ts](file://frontend/src/types/cloudx.ts)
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
This document explains CloudX storage analytics. It covers the backend analytics endpoint, data aggregation across multiple cloud providers, duplicate detection, quota integrity reporting, and recent activity timelines. It also documents how the frontend consumes analytics data and renders Recharts visualizations. The goal is to help developers understand response schemas, filtering options, integration patterns, performance characteristics, and scalability considerations for large datasets.

## Project Structure
The analytics feature spans backend services, routes, models, provider abstractions, and a React frontend page.

```mermaid
graph TB
subgraph "Backend"
AR["analytics.routes.ts"]
AS["analytics.service.ts"]
UF["unifiedFiles.service.ts"]
FM["FileMetadata.model.ts"]
AL["ActivityLog.model.ts"]
PR["ProviderRegistry.ts"]
BP["BaseCloudProvider.ts"]
EV["env.ts"]
end
subgraph "Frontend"
AP["AnalyticsPage.tsx"]
CT["cloudx.ts"]
end
AP --> |"GET /analytics/summary"| AR
AR --> AS
AS --> UF
AS --> |"listAllCloudQuotas"| UF
UF --> FM
UF --> AL
UF --> PR
PR --> BP
AS --> EV
AP --> CT
```

**Diagram sources**
- [analytics.routes.ts:1-47](file://backend/src/routes/analytics.routes.ts#L1-L47)
- [analytics.service.ts:1-151](file://backend/src/services/analytics.service.ts#L1-L151)
- [unifiedFiles.service.ts:1-351](file://backend/src/services/unifiedFiles.service.ts#L1-L351)
- [FileMetadata.model.ts:1-123](file://backend/src/models/FileMetadata.model.ts#L1-L123)
- [ActivityLog.model.ts:1-73](file://backend/src/models/ActivityLog.model.ts#L1-L73)
- [ProviderRegistry.ts:1-95](file://backend/src/providers/ProviderRegistry.ts#L1-L95)
- [BaseCloudProvider.ts:1-190](file://backend/src/providers/BaseCloudProvider.ts#L1-L190)
- [env.ts:1-102](file://backend/src/config/env.ts#L1-L102)
- [AnalyticsPage.tsx:1-480](file://frontend/src/pages/AnalyticsPage.tsx#L1-L480)
- [cloudx.ts:1-256](file://frontend/src/types/cloudx.ts#L1-L256)

**Section sources**
- [analytics.routes.ts:1-47](file://backend/src/routes/analytics.routes.ts#L1-L47)
- [analytics.service.ts:1-151](file://backend/src/services/analytics.service.ts#L1-L151)
- [unifiedFiles.service.ts:1-351](file://backend/src/services/unifiedFiles.service.ts#L1-L351)
- [FileMetadata.model.ts:1-123](file://backend/src/models/FileMetadata.model.ts#L1-L123)
- [ActivityLog.model.ts:1-73](file://backend/src/models/ActivityLog.model.ts#L1-L73)
- [ProviderRegistry.ts:1-95](file://backend/src/providers/ProviderRegistry.ts#L1-L95)
- [BaseCloudProvider.ts:1-190](file://backend/src/providers/BaseCloudProvider.ts#L1-L190)
- [env.ts:1-102](file://backend/src/config/env.ts#L1-L102)
- [AnalyticsPage.tsx:1-480](file://frontend/src/pages/AnalyticsPage.tsx#L1-L480)
- [cloudx.ts:1-256](file://frontend/src/types/cloudx.ts#L1-L256)

## Core Components
- Analytics route exposes a single GET endpoint that returns a comprehensive summary including per-provider quotas, file-type distribution, largest files, cross-provider duplicates, and recent activity.
- Analytics service aggregates data from quota listing, unified file listing, and recent activity retrieval. It computes totals, type breakdowns, duplicate groups, and largest files.
- Unified files service lists files across connected providers, classifies categories, sorts and paginates results, syncs metadata into MongoDB when available, and provides recent activity records.
- Models define file metadata and activity logs with indexes optimized for user-scoped queries.
- Provider registry and base provider contract standardize capabilities such as quota reporting, checksum support, search, and listing.
- Frontend analytics page consumes the summary, renders Recharts bar charts, progress bars, and timeline lists.

**Section sources**
- [analytics.routes.ts:1-47](file://backend/src/routes/analytics.routes.ts#L1-L47)
- [analytics.service.ts:1-151](file://backend/src/services/analytics.service.ts#L1-L151)
- [unifiedFiles.service.ts:1-351](file://backend/src/services/unifiedFiles.service.ts#L1-L351)
- [FileMetadata.model.ts:1-123](file://backend/src/models/FileMetadata.model.ts#L1-L123)
- [ActivityLog.model.ts:1-73](file://backend/src/models/ActivityLog.model.ts#L1-L73)
- [ProviderRegistry.ts:1-95](file://backend/src/providers/ProviderRegistry.ts#L1-L95)
- [BaseCloudProvider.ts:1-190](file://backend/src/providers/BaseCloudProvider.ts#L1-L190)
- [AnalyticsPage.tsx:1-480](file://frontend/src/pages/AnalyticsPage.tsx#L1-L480)
- [cloudx.ts:1-256](file://frontend/src/types/cloudx.ts#L1-L256)

## Architecture Overview
The analytics pipeline starts at the HTTP route, delegates to the analytics service, which concurrently fetches quotas, unified files, and recent activity. Aggregation logic produces a normalized summary consumed by the frontend.

```mermaid
sequenceDiagram
participant FE as "Frontend AnalyticsPage"
participant API as "analytics.routes.ts"
participant SVC as "analytics.service.ts"
participant UFS as "unifiedFiles.service.ts"
participant REG as "ProviderRegistry.ts"
participant PROV as "BaseCloudProvider.ts"
participant DB as "FileMetadata.model.ts / ActivityLog.model.ts"
FE->>API : GET /analytics/summary
API->>SVC : getStorageAnalyticsSummary(ownerKey)
par Quotas
SVC->>UFS : listAllCloudQuotas(config, ownerKey)
and Unified Files
SVC->>UFS : listUnifiedCloudFiles(config, registry, ownerKey, {provider : 'all', sortBy : 'size', sortOrder : 'desc', page : 1, pageSize : 100})
UFS->>REG : get(providerKey)
REG-->>UFS : BaseCloudProvider adapter
UFS->>PROV : listFiles/searchFiles
PROV-->>UFS : CloudListResult
UFS->>DB : bulkWrite metadata (optional)
and Recent Activity
SVC->>UFS : listRecentFileActivity(ownerKey, 15)
UFS->>DB : find activity logs (optional)
SVC-->>API : StorageAnalyticsSummary
API-->>FE : sendSuccess({data : summary})
```

**Diagram sources**
- [analytics.routes.ts:1-47](file://backend/src/routes/analytics.routes.ts#L1-L47)
- [analytics.service.ts:1-151](file://backend/src/services/analytics.service.ts#L1-L151)
- [unifiedFiles.service.ts:1-351](file://backend/src/services/unifiedFiles.service.ts#L1-L351)
- [ProviderRegistry.ts:1-95](file://backend/src/providers/ProviderRegistry.ts#L1-L95)
- [BaseCloudProvider.ts:1-190](file://backend/src/providers/BaseCloudProvider.ts#L1-L190)
- [FileMetadata.model.ts:1-123](file://backend/src/models/FileMetadata.model.ts#L1-L123)
- [ActivityLog.model.ts:1-73](file://backend/src/models/ActivityLog.model.ts#L1-L73)

## Detailed Component Analysis

### Analytics Endpoint and Route
- Endpoint: GET /analytics/summary
- Authentication: Optional auth middleware; owner key resolved from authenticated user or fallback.
- Response envelope: success wrapper containing message and data payload.
- Data source: analytics service aggregates quotas, unified files, and recent activity.

```mermaid
flowchart TD
Start(["HTTP GET /analytics/summary"]) --> ResolveOwner["Resolve ownerKey from request.user.sub"]
ResolveOwner --> CallService["Call getStorageAnalyticsSummary(config, registry, ownerKey)"]
CallService --> BuildResponse["Build sendSuccess response"]
BuildResponse --> End(["Return JSON"])
```

**Diagram sources**
- [analytics.routes.ts:1-47](file://backend/src/routes/analytics.routes.ts#L1-L47)
- [analytics.service.ts:1-151](file://backend/src/services/analytics.service.ts#L1-L151)

**Section sources**
- [analytics.routes.ts:1-47](file://backend/src/routes/analytics.routes.ts#L1-L47)

### Analytics Service Aggregation
Responsibilities:
- Concurrently retrieve quotas, unified files, and recent activity.
- Compute totals: connected accounts, reported quotas, unavailable quotas, used bytes, quota bytes, scanned files.
- Build type breakdown across predefined categories.
- Identify largest files by sorting order from unified listing.
- Detect cross-provider duplicates using checksum or name+size buckets.
- Return provider errors surfaced from unified listing.

```mermaid
flowchart TD
Entry(["getStorageAnalyticsSummary"]) --> FetchAll["Promise.all([quotas, unified, recentActivity])"]
FetchAll --> Totals["Compute totals from quotas and unified items"]
Totals --> Categories["Initialize category map and aggregate counts/bytes"]
Categories --> DupBuckets["Create duplicate buckets keyed by hash:name:size or name:size:name"]
DupBuckets --> Largest["Select top N largest non-folder items"]
Largest --> Summary["Assemble StorageAnalyticsSummary"]
Summary --> Exit(["Return summary"])
```

**Diagram sources**
- [analytics.service.ts:1-151](file://backend/src/services/analytics.service.ts#L1-L151)

**Section sources**
- [analytics.service.ts:1-151](file://backend/src/services/analytics.service.ts#L1-L151)

### Unified Files Service
Responsibilities:
- List files across connected providers using provider adapters.
- Classify files into categories based on MIME types and extensions.
- Sort and paginate results safely.
- Sync metadata to MongoDB when connection state allows.
- Provide recent activity records from database or in-memory session cache.

```mermaid
flowchart TD
Start(["listUnifiedCloudFiles"]) --> Connections["Fetch connected accounts"]
Connections --> Providers{"Any connected?"}
Providers --> |No| Empty["Return empty result with connectedProviders"]
Providers --> |Yes| Parallel["Parallel list/search per provider"]
Parallel --> Classify["Classify each item into category"]
Classify --> SyncMeta["Optional bulkWrite metadata upsert"]
SyncMeta --> FilterSort["Filter by type/search, sort by name/size/modifiedAt"]
FilterSort --> Page["Apply pagination bounds"]
Page --> Result["Return UnifiedFilesResult"]
```

**Diagram sources**
- [unifiedFiles.service.ts:1-351](file://backend/src/services/unifiedFiles.service.ts#L1-L351)

**Section sources**
- [unifiedFiles.service.ts:1-351](file://backend/src/services/unifiedFiles.service.ts#L1-L351)

### Duplicate Detection Algorithm
Strategy:
- For each non-folder file with size > 0, create a bucket key:
  - If checksum exists: `hash:<size>:<checksum>`
  - Else: `name:<size>:<normalized_name>`
- Group files by bucket key; groups with more than one entry are considered duplicates.
- Match type recorded as either checksum-based or name-and-size-based.

```mermaid
flowchart TD
A["Iterate unified items"] --> B{"isFolder or size <= 0?"}
B --> |Yes| C["Skip"]
B --> |No| D{"Has checksum?"}
D --> |Yes| E["key = 'hash:' + size + ':' + checksum"]
D --> |No| F["key = 'name:' + size + ':' + trimmedLowerName"]
E --> G["Append to dupBuckets[key]"]
F --> G
G --> H{"Group length > 1?"}
H --> |Yes| I["Add to duplicateGroups"]
H --> |No| J["Ignore"]
```

**Diagram sources**
- [analytics.service.ts:1-151](file://backend/src/services/analytics.service.ts#L1-L151)

**Section sources**
- [analytics.service.ts:1-151](file://backend/src/services/analytics.service.ts#L1-L151)

### Quota Integrity Checks
Behavior:
- Only quotas with reportingStatus 'reported' and non-null usedBytes contribute to reportedUsedBytes.
- If totalBytes is non-null, it contributes to reportedQuotaBytes.
- reportedQuotaCount increments for each valid reported quota.
- unavailableQuotaCount is computed as max(0, total quotas - reportedQuotaCount).

```mermaid
flowchart TD
QStart(["Process quotas"]) --> Loop["For each quota"]
Loop --> CheckReported{"reportingStatus === 'reported' AND usedBytes !== null?"}
CheckReported --> |Yes| AddUsed["Accumulate reportedUsedBytes"]
AddUsed --> CheckTotal{"totalBytes !== null?"}
CheckTotal --> |Yes| AddTotal["Accumulate reportedQuotaBytes"]
CheckTotal --> |No| SkipTotal["Skip total accumulation"]
AddTotal --> IncCount["Increment reportedQuotaCount"]
SkipTotal --> IncCount
CheckReported --> |No| Next["Next quota"]
IncCount --> Next
Next --> QEnd(["Compute unavailableQuotaCount"])
```

**Diagram sources**
- [analytics.service.ts:1-151](file://backend/src/services/analytics.service.ts#L1-L151)

**Section sources**
- [analytics.service.ts:1-151](file://backend/src/services/analytics.service.ts#L1-L151)

### Activity Timeline Generation
Sources:
- When a valid MongoDB connection exists and ownerKey is a valid ObjectId, recent activity is read from ActivityLogModel sorted by timestamp descending with limit.
- If database query fails or conditions are not met, it falls back to an in-memory session cache limited to a maximum number of entries per owner.

```mermaid
flowchart TD
A["listRecentFileActivity(ownerKey, limit)"] --> B{"Valid ownerKey and DB ready?"}
B --> |Yes| C["Query ActivityLogModel by userId, sort desc, limit"]
C --> D{"Docs found?"}
D --> |Yes| E["Map docs to FileActivityRecord"]
D --> |No| F["Fallback to in-memory session cache"]
B --> |No| F
E --> G["Return records"]
F --> G
```

**Diagram sources**
- [unifiedFiles.service.ts:1-351](file://backend/src/services/unifiedFiles.service.ts#L1-L351)
- [ActivityLog.model.ts:1-73](file://backend/src/models/ActivityLog.model.ts#L1-L73)

**Section sources**
- [unifiedFiles.service.ts:1-351](file://backend/src/services/unifiedFiles.service.ts#L1-L351)
- [ActivityLog.model.ts:1-73](file://backend/src/models/ActivityLog.model.ts#L1-L73)

### Frontend Integration with Recharts
- The analytics page calls the backend summary endpoint and maps quotas to a Recharts BarChart series showing used and available GB per provider.
- Type breakdown is rendered as horizontal progress bars with percentage derived from the maximum category bytes.
- Largest files and duplicate groups are listed with provider labels and sizes.
- Recent activity is displayed as a timeline with action, time, and status badge.

```mermaid
classDiagram
class AnalyticsPage {
+loadAnalytics()
+chartSeries
+renderQuotaBarChart()
+renderTypeBreakdown()
+renderLargestFiles()
+renderDuplicateGroups()
+renderRecentActivity()
}
class StorageAnalyticsSummary {
+quotas
+totals
+typeBreakdown
+largestFiles
+duplicateGroups
+recentActivity
+providerErrors
}
AnalyticsPage --> StorageAnalyticsSummary : "consumes"
```

**Diagram sources**
- [AnalyticsPage.tsx:1-480](file://frontend/src/pages/AnalyticsPage.tsx#L1-L480)
- [cloudx.ts:1-256](file://frontend/src/types/cloudx.ts#L1-L256)

**Section sources**
- [AnalyticsPage.tsx:1-480](file://frontend/src/pages/AnalyticsPage.tsx#L1-L480)
- [cloudx.ts:1-256](file://frontend/src/types/cloudx.ts#L1-L256)

## Dependency Analysis
Key dependencies:
- Routes depend on analytics service and optional auth middleware.
- Analytics service depends on unified files service and environment configuration.
- Unified files service depends on provider registry, base provider contract, and MongoDB models.
- Provider registry registers concrete provider adapters implementing base provider interface.
- Environment schema validates configuration keys and defaults.

```mermaid
graph LR
AR["analytics.routes.ts"] --> AS["analytics.service.ts"]
AS --> UF["unifiedFiles.service.ts"]
UF --> PR["ProviderRegistry.ts"]
PR --> BP["BaseCloudProvider.ts"]
UF --> FM["FileMetadata.model.ts"]
UF --> AL["ActivityLog.model.ts"]
AS --> EV["env.ts"]
```

**Diagram sources**
- [analytics.routes.ts:1-47](file://backend/src/routes/analytics.routes.ts#L1-L47)
- [analytics.service.ts:1-151](file://backend/src/services/analytics.service.ts#L1-L151)
- [unifiedFiles.service.ts:1-351](file://backend/src/services/unifiedFiles.service.ts#L1-L351)
- [ProviderRegistry.ts:1-95](file://backend/src/providers/ProviderRegistry.ts#L1-L95)
- [BaseCloudProvider.ts:1-190](file://backend/src/providers/BaseCloudProvider.ts#L1-L190)
- [FileMetadata.model.ts:1-123](file://backend/src/models/FileMetadata.model.ts#L1-L123)
- [ActivityLog.model.ts:1-73](file://backend/src/models/ActivityLog.model.ts#L1-L73)
- [env.ts:1-102](file://backend/src/config/env.ts#L1-L102)

**Section sources**
- [analytics.routes.ts:1-47](file://backend/src/routes/analytics.routes.ts#L1-L47)
- [analytics.service.ts:1-151](file://backend/src/services/analytics.service.ts#L1-L151)
- [unifiedFiles.service.ts:1-351](file://backend/src/services/unifiedFiles.service.ts#L1-L351)
- [ProviderRegistry.ts:1-95](file://backend/src/providers/ProviderRegistry.ts#L1-L95)
- [BaseCloudProvider.ts:1-190](file://backend/src/providers/BaseCloudProvider.ts#L1-L190)
- [FileMetadata.model.ts:1-123](file://backend/src/models/FileMetadata.model.ts#L1-L123)
- [ActivityLog.model.ts:1-73](file://backend/src/models/ActivityLog.model.ts#L1-L73)
- [env.ts:1-102](file://backend/src/config/env.ts#L1-L102)

## Performance Considerations
- Concurrency: The analytics service uses parallel execution to fetch quotas, unified files, and recent activity, reducing overall latency.
- Pagination and limits: Unified files listing enforces safe page bounds and caps pageSize to prevent excessive memory usage.
- Sorting and filtering: In-memory sort and filter occur after fetching provider results; consider pushing filters to provider APIs where supported.
- Metadata sync: Bulk write operations are capped and wrapped in try/catch to avoid blocking live listing.
- Activity fallback: Database queries fall back to in-memory cache if unavailable, ensuring responsiveness.
- Large dataset strategies:
  - Increase pageSize cautiously and implement client-side pagination for heavy views.
  - Precompute type breakdown and duplicate buckets server-side to minimize client processing.
  - Use provider search endpoints to reduce payload size when applicable.
  - Consider caching aggregated summaries at the API layer for repeated requests within short windows.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- No quotas reported: Ensure OAuth connections are active and providers report quota; check reportingStatus and note fields.
- Unavailable quotas: Verify provider credentials and connectivity; review providerErrors array for messages.
- Empty file listings: Confirm connected providers and permissions; verify provider list/search implementation.
- Missing recent activity: Validate MongoDB connection and indexes; ensure activity logs are written during uploads or operations.
- Duplicate groups not appearing: Confirm checksum availability; otherwise rely on name-and-size matching.

**Section sources**
- [analytics.service.ts:1-151](file://backend/src/services/analytics.service.ts#L1-L151)
- [unifiedFiles.service.ts:1-351](file://backend/src/services/unifiedFiles.service.ts#L1-L351)
- [ActivityLog.model.ts:1-73](file://backend/src/models/ActivityLog.model.ts#L1-L73)

## Conclusion
CloudX storage analytics consolidates multi-provider data into a single summary for consumption by the frontend. The analytics service orchestrates concurrent data retrieval, performs robust aggregation, and surfaces actionable insights such as per-provider quotas, file-type distribution, largest files, duplicate groups, and recent activity. The design emphasizes safety, clarity, and extensibility through provider abstractions and standardized contracts. For scale, adopt pagination, server-side precomputation, and optional caching to maintain responsive dashboards under heavy workloads.

[No sources needed since this section summarizes without analyzing specific files]