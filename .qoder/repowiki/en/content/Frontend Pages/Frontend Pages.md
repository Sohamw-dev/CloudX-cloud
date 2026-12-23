# Frontend Pages

<cite>
**Referenced Files in This Document**
- [OverviewPage.tsx](file://frontend/src/pages/OverviewPage.tsx)
- [FilesPage.tsx](file://frontend/src/pages/FilesPage.tsx)
- [CloudsPage.tsx](file://frontend/src/pages/CloudsPage.tsx)
- [AnalyticsPage.tsx](file://frontend/src/pages/AnalyticsPage.tsx)
- [AssistantPage.tsx](file://frontend/src/pages/AssistantPage.tsx)
- [ArchitecturePage.tsx](file://frontend/src/pages/ArchitecturePage.tsx)
- [NotFoundPage.tsx](file://frontend/src/pages/NotFoundPage.tsx)
- [AppRouter.tsx](file://frontend/src/routes/AppRouter.tsx)
- [cloudService.ts](file://frontend/src/services/cloudService.ts)
- [useSystemSnapshot.ts](file://frontend/src/hooks/useSystemSnapshot.ts)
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
This document explains CloudX’s frontend page components that power the personal cloud dashboard, unified file explorer, provider management, storage analytics, AI assistant, system architecture view, and error handling. It covers data fetching patterns, state management, component composition, user interaction flows, backend integration, navigation, responsive design, loading states, error handling, accessibility, and page-specific features such as filtering, sorting, pagination, and real-time updates.

## Project Structure
The pages live under `frontend/src/pages` and are mounted by a single router. Each page composes shared UI components, uses typed service calls, and integrates with either the system snapshot hook or direct cloud services.

```mermaid
graph TB
Router["AppRouter<br/>Routes"] --> Overview["OverviewPage"]
Router --> Files["FilesPage"]
Router --> Clouds["CloudsPage"]
Router --> Analytics["AnalyticsPage"]
Router --> Assistant["AssistantPage"]
Router --> Architecture["ArchitecturePage"]
Router --> NotFound["NotFoundPage"]
Overview --> CloudSvc["cloudService"]
Files --> CloudSvc
Clouds --> CloudSvc
Analytics --> CloudSvc
Architecture --> Snapshot["useSystemSnapshot"]
Assistant --> AssistantSvc["assistantService"]
```

**Diagram sources**
- [AppRouter.tsx:11-26](file://frontend/src/routes/AppRouter.tsx#L11-L26)
- [OverviewPage.tsx:35-262](file://frontend/src/pages/OverviewPage.tsx#L35-L262)
- [FilesPage.tsx:122-800](file://frontend/src/pages/FilesPage.tsx#L122-L800)
- [CloudsPage.tsx:22-351](file://frontend/src/pages/CloudsPage.tsx#L22-L351)
- [AnalyticsPage.tsx:98-479](file://frontend/src/pages/AnalyticsPage.tsx#L98-L479)
- [ArchitecturePage.tsx:55-258](file://frontend/src/pages/ArchitecturePage.tsx#L55-L258)
- [useSystemSnapshot.ts:12-49](file://frontend/src/hooks/useSystemSnapshot.ts#L12-L49)
- [cloudService.ts:22-214](file://frontend/src/services/cloudService.ts#L22-L214)

**Section sources**
- [AppRouter.tsx:1-27](file://frontend/src/routes/AppRouter.tsx#L1-L27)

## Core Components
- OverviewPage: Personal clouds dashboard showing provider cards, category metrics, recent workload, and storage statistics.
- FilesPage: Unified file explorer supporting local folder access, cloud uploads, search, filters, sorting, pagination, previews, rename/delete, and activity logs.
- CloudsPage: Provider connection manager for OAuth connect, refresh, quota sync, disconnect, and deep links to files.
- AnalyticsPage: Storage analytics with per-provider quotas, type breakdown, largest files, duplicate groups, and recent activity.
- AssistantPage: Metadata-only AI assistant with query input, citations, suggestions, and provider error reporting.
- ArchitecturePage: System status, provider adapter registry, and development phases.
- NotFoundPage: Simple 404 fallback with navigation back to overview.

Key cross-cutting concerns:
- Data fetching via `cloudService` and `systemService`, wrapped by `useSystemSnapshot`.
- Typed contracts from `cloudx.ts`.
- Responsive Tailwind layouts, dark mode classes, and accessible labels.
- Loading indicators, disabled controls during operations, and alert regions.

**Section sources**
- [OverviewPage.tsx:1-263](file://frontend/src/pages/OverviewPage.tsx#L1-L263)
- [FilesPage.tsx:1-800](file://frontend/src/pages/FilesPage.tsx#L1-L800)
- [CloudsPage.tsx:1-352](file://frontend/src/pages/CloudsPage.tsx#L1-L352)
- [AnalyticsPage.tsx:1-480](file://frontend/src/pages/AnalyticsPage.tsx#L1-L480)
- [AssistantPage.tsx:1-303](file://frontend/src/pages/AssistantPage.tsx#L1-L303)
- [ArchitecturePage.tsx:1-259](file://frontend/src/pages/ArchitecturePage.tsx#L1-L259)
- [NotFoundPage.tsx:1-20](file://frontend/src/pages/NotFoundPage.tsx#L1-L20)
- [cloudService.ts:1-215](file://frontend/src/services/cloudService.ts#L1-L215)
- [useSystemSnapshot.ts:1-50](file://frontend/src/hooks/useSystemSnapshot.ts#L1-L50)
- [cloudx.ts:1-256](file://frontend/src/types/cloudx.ts#L1-L256)

## Architecture Overview
Pages follow a consistent pattern:
- Fetch initial data on mount using `useEffect` or the `useSystemSnapshot` hook.
- Maintain local UI state for filters, sorting, pagination, modals, and upload progress.
- Call `cloudService` methods to interact with backend endpoints.
- Render responsive grids, badges, charts, and alerts based on fetched data.
- Provide accessible labels, roles, and keyboard-friendly interactions.

```mermaid
sequenceDiagram
participant User as "User"
participant Page as "Page Component"
participant Hook as "useSystemSnapshot"
participant Svc as "cloudService / systemService"
participant API as "Backend API"
User->>Page : Open page
Page->>Hook : Mount (auto-refresh)
Hook->>Svc : getPlatformSnapshot()
Svc->>API : GET /health, /readiness, /info
API-->>Svc : Health, Readiness, Info
Svc-->>Hook : Snapshot
Hook-->>Page : status, info, error
User->>Page : Interact (filter/sort/upload/query)
Page->>Svc : listUnifiedFiles / uploadFileToCloud / query
Svc->>API : POST/GET endpoints
API-->>Svc : Response
Svc-->>Page : Typed result
Page-->>User : Updated UI
```

**Diagram sources**
- [useSystemSnapshot.ts:20-49](file://frontend/src/hooks/useSystemSnapshot.ts#L20-L49)
- [cloudService.ts:22-214](file://frontend/src/services/cloudService.ts#L22-L214)
- [OverviewPage.tsx:44-76](file://frontend/src/pages/OverviewPage.tsx#L44-L76)
- [FilesPage.tsx:239-284](file://frontend/src/pages/FilesPage.tsx#L239-L284)
- [AnalyticsPage.tsx:103-137](file://frontend/src/pages/AnalyticsPage.tsx#L103-L137)
- [AssistantPage.tsx:32-70](file://frontend/src/pages/AssistantPage.tsx#L32-L70)

## Detailed Component Analysis

### OverviewPage
Purpose:
- Show connected providers, category metrics, recent workload, and storage statistics.
- Support dev preview mode when no live connections exist.
- Navigate to Files and Architecture pages.

Data fetching and state:
- Uses `useSystemSnapshot` for backend status and provider descriptors.
- Calls `cloudService.getConnections()` and optionally `listUnifiedFiles()` to populate live data.
- Maintains selected provider, dev preview toggle, live connections map, and live files array.

Component composition:
- Renders `ProviderCard`, `CategoryPanel`, `CloudWorkloadCard`, and `StorageStatisticCard`.
- Provides header actions: Go to Folder link, refresh button, and architecture settings link.

User interactions:
- Toggle sample vs live data in development.
- Refresh backend connection.
- Select provider to update storage statistics.

Responsive and accessibility:
- Grid layout adapts across breakpoints.
- ARIA labels and roles for buttons and alerts.
- Disabled states while loading.

Navigation:
- Links to `/files?action=open-folder` and `/architecture`.

Error handling:
- Displays backend unavailable banner when `status === 'failed'`.
- Gracefully ignores partial file listing failures.

```mermaid
flowchart TD
Start(["Mount OverviewPage"]) --> FetchConnections["Fetch connections"]
FetchConnections --> HasConnected{"Any connected?"}
HasConnected --> |Yes| FetchFiles["Fetch unified files (page=1, pageSize=50)"]
HasConnected --> |No| UseDevPreview["Use dev preview data"]
FetchFiles --> BuildCards["Build provider and category cards"]
UseDevPreview --> BuildCards
BuildCards --> Render["Render dashboard grid"]
Render --> Actions["Refresh / Go to Folder / Architecture"]
Actions --> End(["Idle"])
```

**Diagram sources**
- [OverviewPage.tsx:44-76](file://frontend/src/pages/OverviewPage.tsx#L44-L76)
- [OverviewPage.tsx:87-158](file://frontend/src/pages/OverviewPage.tsx#L87-L158)
- [OverviewPage.tsx:160-262](file://frontend/src/pages/OverviewPage.tsx#L160-L262)

**Section sources**
- [OverviewPage.tsx:1-263](file://frontend/src/pages/OverviewPage.tsx#L1-L263)

### FilesPage
Purpose:
- Unified file explorer combining local folders and connected cloud providers.
- Supports search, category/provider filters, sorting, pagination, previews, rename/delete, and uploads.

Data fetching and state:
- Loads connections and activity logs on mount.
- Filters and sorts local items client-side; fetches unified cloud files server-side with pagination.
- Tracks upload jobs, progress, duplicate warnings, and modal targets.

Component composition:
- Header with open folder/select files actions.
- Tabs and filters derived from URL search params.
- File list with grid/list views, selection, and action modals.
- Upload dock and activity log panel.

User interactions:
- Open local folder via directory picker or file input.
- Select target provider and create remote folders.
- Upload files with progress, retries, and duplicate checks.
- Preview images/text, download files, rename, delete.

Pagination and real-time updates:
- Pagination controlled by `page` and `pageSize`.
- After upload or folder changes, refreshes unified files and activity logs.

Error handling:
- Shows OAuth errors, missing environment keys, and upload failures.
- Handles browser write permission errors and network retries.

Accessibility:
- Hidden inputs for file/folder selection.
- Alert regions for notices and errors.
- Keyboard-friendly buttons and links.

```mermaid
sequenceDiagram
participant User as "User"
participant Page as "FilesPage"
participant Local as "Local Folder Utils"
participant Cloud as "cloudService"
participant API as "Backend API"
User->>Page : Open Local Folder
Page->>Local : requestReadDirectory()
Local-->>Page : rootName + items
Page->>Page : applyLocalFolderData()
User->>Page : Select Files + Target Provider
Page->>Cloud : checkDuplicate(...)
Cloud->>API : POST /files/check-duplicate
API-->>Cloud : isDuplicate
Cloud-->>Page : warning
User->>Page : Upload
Page->>Cloud : uploadFileToCloud({provider, file, folderId/path})
Cloud->>API : POST /files/upload (streaming)
API-->>Cloud : entry
Cloud-->>Page : progress callbacks
Page->>Cloud : listUnifiedFiles()
Cloud->>API : GET /files
API-->>Cloud : items, totalItems, totalPages
Cloud-->>Page : updated list
```

**Diagram sources**
- [FilesPage.tsx:211-284](file://frontend/src/pages/FilesPage.tsx#L211-L284)
- [FilesPage.tsx:307-342](file://frontend/src/pages/FilesPage.tsx#L307-L342)
- [FilesPage.tsx:492-598](file://frontend/src/pages/FilesPage.tsx#L492-L598)
- [cloudService.ts:86-160](file://frontend/src/services/cloudService.ts#L86-L160)

**Section sources**
- [FilesPage.tsx:1-800](file://frontend/src/pages/FilesPage.tsx#L1-L800)
- [cloudService.ts:63-160](file://frontend/src/services/cloudService.ts#L63-L160)

### CloudsPage
Purpose:
- Manage provider connections: connect via OAuth, refresh tokens, sync quota, disconnect.
- Display live quota usage and credentials configuration state.

Data fetching and state:
- Uses `useSystemSnapshot` for provider descriptors and system status.
- Calls `cloudService.getConnections()` to build a live connection map.

User interactions:
- Connect via OAuth 2.0 redirect.
- Refresh token if available.
- Sync quota and disconnect accounts.
- Deep link to Files filtered by provider.

Error handling:
- Action alerts for success and failure.
- Disables buttons during busy operations.

Accessibility:
- Alerts with role attributes.
- Descriptive labels and disabled states.

```mermaid
flowchart TD
Start(["Mount CloudsPage"]) --> Fetch["Fetch connections"]
Fetch --> Render["Render provider cards"]
Render --> Connect{"Connect?"}
Connect --> |Yes| OAuth["Get OAuth URL and redirect"]
Connect --> |No| Actions["Sync Quota / Refresh Token / Disconnect"]
Actions --> Update["Update live connections"]
Update --> Render
OAuth --> End(["Redirect to provider"])
```

**Diagram sources**
- [CloudsPage.tsx:32-63](file://frontend/src/pages/CloudsPage.tsx#L32-L63)
- [CloudsPage.tsx:65-143](file://frontend/src/pages/CloudsPage.tsx#L65-L143)
- [CloudsPage.tsx:194-347](file://frontend/src/pages/CloudsPage.tsx#L194-L347)

**Section sources**
- [CloudsPage.tsx:1-352](file://frontend/src/pages/CloudsPage.tsx#L1-L352)

### AnalyticsPage
Purpose:
- Present storage analytics: per-provider quotas, type distribution, largest files, duplicate groups, and recent activity.

Data fetching and state:
- Loads `StorageAnalyticsSummary` via `cloudService.getAnalyticsSummary()`.
- Maintains loading and error states.

Component composition:
- KPI strip for connected accounts, reported storage, scanned items, and duplicates.
- Bar chart for used vs available GB per provider.
- Quota integrity cards with status badges.
- Type breakdown bars, largest files list, duplicate report, and activity timeline.

Error handling:
- Displays error message when analytics load fails.
- Empty states guide users to connect providers.

Accessibility:
- Alert region for errors.
- Clear headings and structured lists.

```mermaid
flowchart TD
Start(["Mount AnalyticsPage"]) --> Load["Load analytics summary"]
Load --> Success{"Success?"}
Success --> |Yes| Charts["Render charts and cards"]
Success --> |No| Error["Show error alert"]
Charts --> Refresh["Refresh analytics"]
Refresh --> Load
```

**Diagram sources**
- [AnalyticsPage.tsx:103-137](file://frontend/src/pages/AnalyticsPage.tsx#L103-L137)
- [AnalyticsPage.tsx:150-479](file://frontend/src/pages/AnalyticsPage.tsx#L150-L479)

**Section sources**
- [AnalyticsPage.tsx:1-480](file://frontend/src/pages/AnalyticsPage.tsx#L1-L480)

### AssistantPage
Purpose:
- Provide metadata-only AI answers with citations and suggestions.

Data fetching and state:
- Accepts query from URL or input.
- Calls `assistantService.query()` and manages answer, error, and loading states.

User interactions:
- Submit queries, try example prompts, and follow suggested next steps.
- View intent label, engine, latency, citations, provider errors, and matched counts.

Accessibility:
- Form labels, aria-live region for results, and clear error alerts.

```mermaid
sequenceDiagram
participant User as "User"
participant Page as "AssistantPage"
participant Svc as "assistantService"
participant API as "Backend AI API"
User->>Page : Enter query
Page->>Svc : query({query})
Svc->>API : POST /ai/query
API-->>Svc : AssistantAnswer
Svc-->>Page : Answer + Citations
Page-->>User : Render answer, sources, suggestions
```

**Diagram sources**
- [AssistantPage.tsx:32-70](file://frontend/src/pages/AssistantPage.tsx#L32-L70)
- [AssistantPage.tsx:77-303](file://frontend/src/pages/AssistantPage.tsx#L77-L303)

**Section sources**
- [AssistantPage.tsx:1-303](file://frontend/src/pages/AssistantPage.tsx#L1-L303)

### ArchitecturePage
Purpose:
- Display core platform architecture, live backend telemetry, provider adapter registry, and development phases.

Data fetching and state:
- Uses `useSystemSnapshot` to fetch health, readiness, and info.
- Renders status badges and last checked timestamp.

User interactions:
- Open Swagger API docs.
- Run live check to refresh telemetry.

Accessibility:
- Alert region for backend unavailability.
- Structured sections with headings.

```mermaid
flowchart TD
Start(["Mount ArchitecturePage"]) --> Snapshot["Fetch system snapshot"]
Snapshot --> Status{"Status succeeded?"}
Status --> |Yes| Registry["Render health, readiness, providers"]
Status --> |No| Alert["Show backend unavailable alert"]
Registry --> Refresh["Run Live Check"]
Refresh --> Snapshot
```

**Diagram sources**
- [ArchitecturePage.tsx:55-91](file://frontend/src/pages/ArchitecturePage.tsx#L55-L91)
- [ArchitecturePage.tsx:123-223](file://frontend/src/pages/ArchitecturePage.tsx#L123-L223)
- [useSystemSnapshot.ts:20-49](file://frontend/src/hooks/useSystemSnapshot.ts#L20-L49)

**Section sources**
- [ArchitecturePage.tsx:1-259](file://frontend/src/pages/ArchitecturePage.tsx#L1-L259)

### NotFoundPage
Purpose:
- Provide a friendly 404 experience with navigation back to overview.

User interactions:
- Click “Return to Overview” to navigate home.

Accessibility:
- Clear heading and descriptive paragraph.

**Section sources**
- [NotFoundPage.tsx:1-20](file://frontend/src/pages/NotFoundPage.tsx#L1-L20)

## Dependency Analysis
Pages depend on:
- `cloudService` for cloud operations: connections, quotas, unified files, activity, duplicate checks, uploads, downloads, and folder operations.
- `useSystemSnapshot` for health, readiness, and provider descriptors.
- `cloudx.ts` types for strongly-typed payloads and responses.
- Shared components for icons, provider branding, status badges, and dashboards.

```mermaid
graph LR
Overview["OverviewPage"] --> CloudSvc["cloudService"]
Files["FilesPage"] --> CloudSvc
Clouds["CloudsPage"] --> CloudSvc
Analytics["AnalyticsPage"] --> CloudSvc
Architecture["ArchitecturePage"] --> Snapshot["useSystemSnapshot"]
Assistant["AssistantPage"] --> AssistantSvc["assistantService"]
CloudSvc --> Types["cloudx.ts"]
Snapshot --> Types
```

**Diagram sources**
- [cloudService.ts:22-214](file://frontend/src/services/cloudService.ts#L22-L214)
- [useSystemSnapshot.ts:12-49](file://frontend/src/hooks/useSystemSnapshot.ts#L12-L49)
- [cloudx.ts:1-256](file://frontend/src/types/cloudx.ts#L1-L256)

**Section sources**
- [cloudService.ts:1-215](file://frontend/src/services/cloudService.ts#L1-L215)
- [useSystemSnapshot.ts:1-50](file://frontend/src/hooks/useSystemSnapshot.ts#L1-L50)
- [cloudx.ts:1-256](file://frontend/src/types/cloudx.ts#L1-L256)

## Performance Considerations
- Prefer server-side pagination and filtering for large file sets; FilesPage uses `page` and `pageSize` for unified files.
- Avoid unnecessary re-renders by memoizing computed values where possible (e.g., provider cards, category metrics).
- Revoke object URLs after previews to free memory.
- Limit text previews to small sizes to prevent heavy DOM updates.
- Debounce search inputs if adding client-side search across large datasets.
- Use efficient sorting for local items and rely on backend sort for cloud items.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Backend unavailable: ArchitecturePage and OverviewPage show alerts when `status === 'failed'`. Use the refresh action to retry.
- OAuth flow failures: FilesPage and CloudsPage surface error messages and missing environment keys; verify `.env` configuration and redirect URIs.
- Upload size limits: FilesPage enforces a 50 MB limit per request; use smaller files or chunked transfer for larger assets.
- Browser write permissions: FilesPage shows an error when File System Access write mode is unsupported; use supported browsers or authorize OAuth upload.
- Duplicate detection: FilesPage warns about existing files before upload; confirm destination path and provider.

**Section sources**
- [ArchitecturePage.tsx:144-152](file://frontend/src/pages/ArchitecturePage.tsx#L144-L152)
- [OverviewPage.tsx:217-225](file://frontend/src/pages/OverviewPage.tsx#L217-L225)
- [FilesPage.tsx:475-490](file://frontend/src/pages/FilesPage.tsx#L475-L490)
- [FilesPage.tsx:492-504](file://frontend/src/pages/FilesPage.tsx#L492-L504)
- [FilesPage.tsx:420-448](file://frontend/src/pages/FilesPage.tsx#L420-L448)
- [FilesPage.tsx:307-342](file://frontend/src/pages/FilesPage.tsx#L307-L342)

## Conclusion
CloudX’s frontend pages provide a cohesive, secure, and responsive experience for managing personal cloud storage. They integrate cleanly with backend services through typed contracts, handle errors gracefully, and offer accessible interfaces. FilesPage stands out with comprehensive local and cloud capabilities, including filtering, sorting, pagination, previews, and uploads. AnalyticsPage and AssistantPage deliver insights and metadata-grounded intelligence, while ArchitecturePage offers transparency into system health and provider adapters. Together, these pages form a robust foundation for multi-cloud file management.