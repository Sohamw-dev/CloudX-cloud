# Overview Page

<cite>
**Referenced Files in This Document**
- [OverviewPage.tsx](file://frontend/src/pages/OverviewPage.tsx)
- [useSystemSnapshot.ts](file://frontend/src/hooks/useSystemSnapshot.ts)
- [cloudService.ts](file://frontend/src/services/cloudService.ts)
- [ProviderCard.tsx](file://frontend/src/components/dashboard/ProviderCard.tsx)
- [CloudWorkloadCard.tsx](file://frontend/src/components/dashboard/CloudWorkloadCard.tsx)
- [StorageStatisticCard.tsx](file://frontend/src/components/dashboard/StorageStatisticCard.tsx)
- [devPreviewData.ts](file://frontend/src/data/devPreviewData.ts)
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
The OverviewPage component is the personal clouds dashboard. It presents provider connection status, live quota information, file categories, and recent workload statistics. It integrates with a system snapshot hook for backend health and configuration, fetches live cloud connections and unified files, and composes ProviderCard, CloudWorkloadCard, and StorageStatisticCard into a responsive grid. The page supports development preview mode with sample data, handles backend unavailability gracefully, and exposes user interactions such as provider selection and refresh.

## Project Structure
The overview page lives under the frontend pages directory and composes dashboard components from the components/dashboard folder. Data flows through a service layer and a shared types module. Development preview samples are centralized in a dedicated data module.

```mermaid
graph TB
OP["OverviewPage.tsx"] --> HOOK["useSystemSnapshot.ts"]
OP --> SVC["cloudService.ts"]
OP --> PC["ProviderCard.tsx"]
OP --> CWC["CloudWorkloadCard.tsx"]
OP --> SSC["StorageStatisticCard.tsx"]
OP --> DDP["devPreviewData.ts"]
OP --> T["cloudx.ts"]
```

**Diagram sources**
- [OverviewPage.tsx:1-263](file://frontend/src/pages/OverviewPage.tsx#L1-L263)
- [useSystemSnapshot.ts:1-50](file://frontend/src/hooks/useSystemSnapshot.ts#L1-L50)
- [cloudService.ts:1-215](file://frontend/src/services/cloudService.ts#L1-L215)
- [ProviderCard.tsx:1-97](file://frontend/src/components/dashboard/ProviderCard.tsx#L1-L97)
- [CloudWorkloadCard.tsx:1-158](file://frontend/src/components/dashboard/CloudWorkloadCard.tsx#L1-L158)
- [StorageStatisticCard.tsx:1-243](file://frontend/src/components/dashboard/StorageStatisticCard.tsx#L1-L243)
- [devPreviewData.ts:1-213](file://frontend/src/data/devPreviewData.ts#L1-L213)
- [cloudx.ts:1-256](file://frontend/src/types/cloudx.ts#L1-L256)

**Section sources**
- [OverviewPage.tsx:1-263](file://frontend/src/pages/OverviewPage.tsx#L1-L263)

## Core Components
- OverviewPage orchestrates state, data fetching, and layout. It renders:
  - A header with title, dev preview toggle (development only), navigation to files, refresh button, and architecture settings link.
  - A provider card grid using ProviderCard for each supported provider.
  - A category panel that shows file categories and their sizes.
  - A CloudWorkloadCard showing recent files across providers with filtering.
  - A sticky StorageStatisticCard showing per-provider storage usage and selection.

Key responsibilities:
- Fetch backend platform snapshot via useSystemSnapshot.
- Fetch live cloud connections and unified files via cloudService.
- Maintain selected provider and live connection map.
- Switch between live data and development preview samples.
- Handle errors when backend is unavailable.

**Section sources**
- [OverviewPage.tsx:35-263](file://frontend/src/pages/OverviewPage.tsx#L35-L263)

## Architecture Overview
The page uses a layered approach:
- UI layer: React components render the dashboard.
- Hook layer: useSystemSnapshot provides backend health, readiness, and provider descriptors.
- Service layer: cloudService calls REST endpoints for connections, quotas, and unified files.
- Data layer: types define contracts; devPreviewData supplies sample values for development.

```mermaid
sequenceDiagram
participant User as "User"
participant Page as "OverviewPage"
participant Hook as "useSystemSnapshot"
participant SysSvc as "systemService"
participant CloudSvc as "cloudService"
participant API as "Backend API"
User->>Page : Open Overview
Page->>Hook : Mount and call refresh()
Hook->>SysSvc : getPlatformSnapshot()
SysSvc-->>Hook : {health, readiness, info}
Hook-->>Page : status, info, error
Page->>CloudSvc : getConnections()
CloudSvc->>API : GET /clouds/connections
API-->>CloudSvc : providers[]
CloudSvc-->>Page : providers[]
alt Any provider connected
Page->>CloudSvc : listUnifiedFiles({page, pageSize, sortBy, sortOrder})
CloudSvc->>API : GET /files?params
API-->>CloudSvc : UnifiedFilesResponse
CloudSvc-->>Page : items[]
else No connected provider
Page-->>Page : Use devPreviewData for sample metrics
end
```

**Diagram sources**
- [OverviewPage.tsx:35-158](file://frontend/src/pages/OverviewPage.tsx#L35-L158)
- [useSystemSnapshot.ts:12-49](file://frontend/src/hooks/useSystemSnapshot.ts#L12-L49)
- [cloudService.ts:22-84](file://frontend/src/services/cloudService.ts#L22-L84)

## Detailed Component Analysis

### OverviewPage
Responsibilities:
- Initialize state for selected provider, dev preview mode, live connections, and live files.
- On mount, fetch connections and optionally unified files if any provider is connected.
- Build provider cards by merging backend descriptors, live connections, and dev samples.
- Compute category cards either from live files or dev samples.
- Render responsive grid with left column (providers, categories, workload) and right column (storage statistic).
- Show error banner when backend is unavailable.
- Provide accessibility attributes and keyboard-friendly controls.

Data flow highlights:
- useSystemSnapshot provides info.providers used to populate backend provider descriptors.
- cloudService.getConnections returns live connection statuses including quota details.
- If at least one provider is connected, cloudService.listUnifiedFiles retrieves recent files for categories and workload.

Dev vs production behavior:
- In development, a “Sample Data” toggle appears when no providers are connected, allowing preview of sample metrics.
- In production without connected providers, cards show free-tier placeholders and OAuth readiness based on backend descriptors.

Error handling:
- When useSystemSnapshot reports failed status, an alert banner displays the normalized error message.
- Failures to fetch unified files do not block the rest of the dashboard.

Accessibility:
- Uses semantic headings, aria-labels, role="alert", aria-pressed for selected provider, and focus rings.

Responsive layout:
- Single-column on small screens, two-column on larger screens, with sticky right column for storage statistics.

User interactions:
- Selecting a provider updates selectedProvider state and reflects in both ProviderCard and StorageStatisticCard.
- Refresh button triggers useSystemSnapshot.refresh to re-fetch backend snapshot.
- Dev preview toggle switches between sample and live modes.

**Section sources**
- [OverviewPage.tsx:35-263](file://frontend/src/pages/OverviewPage.tsx#L35-L263)

### useSystemSnapshot
Purpose:
- Encapsulates fetching platform snapshot containing health, readiness, and system info.
- Provides loading, succeeded, and failed states along with normalized error object.
- Exposes a refresh function to re-fetch data.

Integration:
- Used by OverviewPage to display backend availability and provider descriptors.
- Error state is surfaced in OverviewPage’s alert banner.

Complexity:
- O(1) state updates; network latency dominates performance.

**Section sources**
- [useSystemSnapshot.ts:1-50](file://frontend/src/hooks/useSystemSnapshot.ts#L1-L50)

### cloudService
Relevant methods:
- getConnections(): Returns array of CloudConnectionStatus objects including connected flag and quota summary.
- listUnifiedFiles(params): Returns paginated unified files with provider metadata and category classification.

Usage in OverviewPage:
- Connections fetched once on mount; if any provider is connected, unified files are fetched with sorting and pagination parameters.
- Errors from these calls are handled defensively to keep the dashboard responsive.

**Section sources**
- [cloudService.ts:22-84](file://frontend/src/services/cloudService.ts#L22-L84)

### ProviderCard
Props:
- providerKey, displayName, usedLabel, totalLabel, badgeLabel, usagePercent, isSelected, onSelect.

Behavior:
- Renders a selectable card with brand icon, name, badge, usage labels, percentage, and progress bar.
- Emits onSelect with providerKey when clicked.
- Applies visual selection state and focus ring for accessibility.

Integration:
- Used by OverviewPage to represent each provider with live or sample metrics.

**Section sources**
- [ProviderCard.tsx:1-97](file://frontend/src/components/dashboard/ProviderCard.tsx#L1-L97)

### CloudWorkloadCard
Props:
- liveItems: Array of UnifiedFileItem.

Behavior:
- Filters rows by selected provider and limits to first 25 entries.
- Displays table with name, provider, size, and modified date.
- Provides a filter dropdown and a link to open full files view with query parameters.

Integration:
- Receives live files from OverviewPage; falls back to empty state messaging when no data.

**Section sources**
- [CloudWorkloadCard.tsx:1-158](file://frontend/src/components/dashboard/CloudWorkloadCard.tsx#L1-L158)

### StorageStatisticCard
Props:
- selectedProvider, onSelectProvider, showSampleMetrics, liveConnections.

Behavior:
- Renders a donut chart with segments per provider.
- Chooses between live segments (from liveConnections quota) and sample segments (from devPreviewData).
- Shows center readout with selected provider’s used/total bytes or sample labels.
- Lists per-provider quota breakdown with clickable rows to select provider.

Integration:
- Driven by liveConnections and selectedProvider from OverviewPage.
- Falls back to sample metrics when no providers are connected and dev preview is enabled.

**Section sources**
- [StorageStatisticCard.tsx:1-243](file://frontend/src/components/dashboard/StorageStatisticCard.tsx#L1-L243)

### devPreviewData
Contents:
- PROVIDER_FREE_TIERS: Free tier limits per provider.
- DEV_PREVIEW_PROVIDERS: Sample used/total labels and percentages per provider.
- DEV_PREVIEW_CATEGORIES: Sample category metrics for images, video, apps, audio.
- DEV_PREVIEW_WORKLOAD: Sample workload rows for development preview.

Usage:
- OverviewPage uses sample categories and provider samples when no providers are connected and dev preview is enabled.
- StorageStatisticCard uses sample segments and free tiers for fallback visuals.

**Section sources**
- [devPreviewData.ts:1-213](file://frontend/src/data/devPreviewData.ts#L1-L213)

### Types
Key types:
- CloudProviderKey and ProviderCardKey identify providers.
- CloudConnectionStatus includes connected flag, quota, and account metadata.
- UnifiedFileItem extends CloudFileEntry with providerKey, providerLabel, and category.
- SystemInfoData includes providers descriptor array used to build backend provider metadata.

Usage:
- All components and services rely on these types for consistent contracts.

**Section sources**
- [cloudx.ts:1-256](file://frontend/src/types/cloudx.ts#L1-L256)

## Dependency Analysis
High-level dependencies:
- OverviewPage depends on useSystemSnapshot for backend snapshot and cloudService for live connections and files.
- ProviderCard, CloudWorkloadCard, and StorageStatisticCard depend on types and formatting utilities.
- StorageStatisticCard depends on devPreviewData for sample segments and free tiers.

```mermaid
graph LR
OverviewPage --> useSystemSnapshot
OverviewPage --> cloudService
OverviewPage --> ProviderCard
OverviewPage --> CloudWorkloadCard
OverviewPage --> StorageStatisticCard
StorageStatisticCard --> devPreviewData
ProviderCard --> types
CloudWorkloadCard --> types
StorageStatisticCard --> types
```

**Diagram sources**
- [OverviewPage.tsx:1-263](file://frontend/src/pages/OverviewPage.tsx#L1-L263)
- [useSystemSnapshot.ts:1-50](file://frontend/src/hooks/useSystemSnapshot.ts#L1-L50)
- [cloudService.ts:1-215](file://frontend/src/services/cloudService.ts#L1-L215)
- [ProviderCard.tsx:1-97](file://frontend/src/components/dashboard/ProviderCard.tsx#L1-L97)
- [CloudWorkloadCard.tsx:1-158](file://frontend/src/components/dashboard/CloudWorkloadCard.tsx#L1-L158)
- [StorageStatisticCard.tsx:1-243](file://frontend/src/components/dashboard/StorageStatisticCard.tsx#L1-L243)
- [devPreviewData.ts:1-213](file://frontend/src/data/devPreviewData.ts#L1-L213)
- [cloudx.ts:1-256](file://frontend/src/types/cloudx.ts#L1-L256)

**Section sources**
- [OverviewPage.tsx:1-263](file://frontend/src/pages/OverviewPage.tsx#L1-L263)

## Performance Considerations
- Network requests:
  - Platform snapshot is fetched once on mount and can be refreshed manually.
  - Connections are fetched once; unified files are fetched only if at least one provider is connected.
- Computation:
  - Provider cards and category cards are memoized to avoid unnecessary recalculations.
  - Workload rows are limited to 25 entries to reduce rendering cost.
- Rendering:
  - Responsive grid avoids heavy layouts on small screens.
  - Sticky right column keeps storage statistics visible while scrolling.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Backend API unavailable:
  - OverviewPage shows an alert banner with the normalized error message when useSystemSnapshot.status is failed.
  - Click the refresh button to retry fetching the platform snapshot.
- No connected providers:
  - Cards fall back to free-tier placeholders and OAuth readiness indicators from backend descriptors.
  - Enable development preview to see sample metrics and charts.
- File listing failures:
  - If unified files request fails, the dashboard remains responsive; workload table may show empty state.
- Provider selection not updating:
  - Ensure onSelect is wired correctly; selectedProvider state should propagate to StorageStatisticCard and ProviderCard.

**Section sources**
- [OverviewPage.tsx:217-225](file://frontend/src/pages/OverviewPage.tsx#L217-L225)
- [OverviewPage.tsx:195-204](file://frontend/src/pages/OverviewPage.tsx#L195-L204)
- [OverviewPage.tsx:56-76](file://frontend/src/pages/OverviewPage.tsx#L56-L76)

## Conclusion
OverviewPage delivers a cohesive personal clouds dashboard by combining backend snapshots, live cloud connections, and flexible sample data. It maintains clear separation of concerns through hooks and services, ensures resilience against backend failures, and offers accessible, responsive interactions for selecting providers and reviewing storage and workload metrics.

[No sources needed since this section summarizes without analyzing specific files]