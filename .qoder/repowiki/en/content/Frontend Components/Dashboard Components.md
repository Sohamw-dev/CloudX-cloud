# Dashboard Components

<cite>
**Referenced Files in This Document**
- [ProviderCard.tsx](file://frontend/src/components/dashboard/ProviderCard.tsx)
- [CloudWorkloadCard.tsx](file://frontend/src/components/dashboard/CloudWorkloadCard.tsx)
- [StorageStatisticCard.tsx](file://frontend/src/components/dashboard/StorageStatisticCard.tsx)
- [CategoryCard.tsx](file://frontend/src/components/dashboard/CategoryCard.tsx)
- [OverviewPage.tsx](file://frontend/src/pages/OverviewPage.tsx)
- [cloudx.ts](file://frontend/src/types/cloudx.ts)
- [ProviderIcons.tsx](file://frontend/src/components/common/ProviderIcons.tsx)
- [format.ts](file://frontend/src/utils/format.ts)
- [providerTiers.ts](file://frontend/src/data/providerTiers.ts)
- [ThemeContext.tsx](file://frontend/src/context/ThemeContext.tsx)
- [index.css](file://frontend/src/styles/index.css)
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
This document explains the CloudX dashboard components that display cloud provider information and storage analytics. It covers ProviderCard, CloudWorkloadCard, StorageStatisticCard, and CategoryCard, including their props, interactions, responsive behavior, theme support, accessibility, and how they compose the main dashboard view.

## Project Structure
The dashboard is composed of four focused cards and a page that wires them together:
- ProviderCard shows per-provider status, connection state, and quick selection.
- CloudWorkloadCard lists recent files across providers with filtering.
- StorageStatisticCard visualizes quota usage by provider using a donut chart.
- CategoryCard groups file categories with counts and sizes.
- OverviewPage orchestrates data fetching and composes all cards into the Personal Clouds view.

```mermaid
graph TB
Overview["OverviewPage"] --> PCard["ProviderCard"]
Overview --> CWork["CloudWorkloadCard"]
Overview --> Stat["StorageStatisticCard"]
Overview --> Cat["CategoryPanel (CategoryCard)"]
PCard --> Icons["ProviderBrandIcon"]
Stat --> Icons
Stat --> Tiers["PROVIDER_FREE_TIERS"]
CWork --> Format["formatBytes / getProviderLabel"]
Stat --> Format
Cat --> Format
```

**Diagram sources**
- [OverviewPage.tsx:1-218](file://frontend/src/pages/OverviewPage.tsx#L1-L218)
- [ProviderCard.tsx:1-109](file://frontend/src/components/dashboard/ProviderCard.tsx#L1-L109)
- [CloudWorkloadCard.tsx:1-158](file://frontend/src/components/dashboard/CloudWorkloadCard.tsx#L1-L158)
- [StorageStatisticCard.tsx:1-221](file://frontend/src/components/dashboard/StorageStatisticCard.tsx#L1-L221)
- [CategoryCard.tsx:1-77](file://frontend/src/components/dashboard/CategoryCard.tsx#L1-L77)
- [ProviderIcons.tsx:114-132](file://frontend/src/components/common/ProviderIcons.tsx#L114-L132)
- [format.ts:1-24](file://frontend/src/utils/format.ts#L1-L24)
- [providerTiers.ts:1-13](file://frontend/src/data/providerTiers.ts#L1-L13)

**Section sources**
- [OverviewPage.tsx:1-218](file://frontend/src/pages/OverviewPage.tsx#L1-L218)

## Core Components
- ProviderCard: Displays a single provider’s name, badge, usage percentage, and progress bar. Supports selection state and an onSelect callback for quick actions such as focusing related analytics.
- CloudWorkloadCard: Shows a table of recent files from connected providers with a provider filter dropdown and a link to the full files view.
- StorageStatisticCard: Renders a donut chart of used bytes by provider, center readout for selected provider, callout buttons, and a list of quota summaries.
- CategoryCard (CategoryPanel): Presents category tiles (images, video, apps, audio) with file count, size label, and percentage bars.

These components are styled with Tailwind CSS classes and adapt to light/dark themes via the root .dark class. Accessibility attributes include aria-label, aria-labelledby, aria-pressed, and semantic headings.

**Section sources**
- [ProviderCard.tsx:1-109](file://frontend/src/components/dashboard/ProviderCard.tsx#L1-L109)
- [CloudWorkloadCard.tsx:1-158](file://frontend/src/components/dashboard/CloudWorkloadCard.tsx#L1-L158)
- [StorageStatisticCard.tsx:1-221](file://frontend/src/components/dashboard/StorageStatisticCard.tsx#L1-L221)
- [CategoryCard.tsx:1-77](file://frontend/src/components/dashboard/CategoryCard.tsx#L1-L77)

## Architecture Overview
The dashboard follows a unidirectional data flow:
- OverviewPage fetches connections and unified files, then derives card data.
- Cards receive props and emit events back to the parent for selection or navigation.
- Shared utilities format values; shared icons render provider logos consistently.

```mermaid
sequenceDiagram
participant User as "User"
participant Page as "OverviewPage"
participant API as "cloudService"
participant PCard as "ProviderCard"
participant Stat as "StorageStatisticCard"
participant Work as "CloudWorkloadCard"
User->>Page : Open Personal Clouds
Page->>API : getConnections()
API-->>Page : providers[]
Page->>API : listUnifiedFiles()
API-->>Page : items[]
Page->>PCard : props (status, usage, isSelected, onSelect)
Page->>Stat : props (selectedProvider, liveConnections, onSelectProvider)
Page->>Work : props (liveItems)
User->>PCard : Click provider
PCard-->>Page : onSelect(key)
Page->>Stat : update selectedProvider
Stat-->>User : Updated chart + readout
```

**Diagram sources**
- [OverviewPage.tsx:29-69](file://frontend/src/pages/OverviewPage.tsx#L29-L69)
- [OverviewPage.tsx:189-213](file://frontend/src/pages/OverviewPage.tsx#L189-L213)
- [ProviderCard.tsx:17-27](file://frontend/src/components/dashboard/ProviderCard.tsx#L17-L27)
- [StorageStatisticCard.tsx:38-46](file://frontend/src/components/dashboard/StorageStatisticCard.tsx#L38-L46)

## Detailed Component Analysis

### ProviderCard
Purpose
- Show individual cloud provider status, connection state, and quick selection.
- Display usage percent and a progress bar when quota is available; otherwise show a status text placeholder.

Props
- providerKey: Provider identifier key.
- displayName: Human-readable provider name.
- usedLabel: Used amount label (e.g., formatted bytes).
- totalLabel: Total capacity label (e.g., formatted bytes).
- badgeLabel: Optional account email or status badge.
- usagePercent: Number between 0–100 clamped internally.
- statusText: Replaces numeric block when no live quota exists.
- isSelected: Visual selection state.
- onSelect: Callback invoked on click with providerKey.

Behavior
- Clicking the button triggers onSelect(providerKey).
- Google Drive icon is slightly larger for brand recognition.
- Progress bar width is clamped to 0–100%.
- Selected state changes colors and shadows for both light and dark themes.

Accessibility
- Button element with aria-pressed reflecting isSelected.
- Focus ring styling for keyboard navigation.

Responsive design
- Uses flexbox and min-height to keep consistent card height.
- Typography scales with Tailwind utilities.

Integration points
- Uses ProviderBrandIcon for consistent provider logos.
- Consumed by OverviewPage to select the active provider for StorageStatisticCard.

```mermaid
flowchart TD
Start(["Render ProviderCard"]) --> CheckStatus{"statusText provided?"}
CheckStatus --> |Yes| ShowStatus["Show status text<br/>and empty progress bar"]
CheckStatus --> |No| ShowUsage["Show used/total labels<br/>and usagePercent bar"]
ShowUsage --> Clamp["Clamp usagePercent to 0..100"]
ShowStatus --> End(["End"])
Clamp --> End
```

**Diagram sources**
- [ProviderCard.tsx:17-108](file://frontend/src/components/dashboard/ProviderCard.tsx#L17-L108)

**Section sources**
- [ProviderCard.tsx:1-109](file://frontend/src/components/dashboard/ProviderCard.tsx#L1-L109)
- [OverviewPage.tsx:75-105](file://frontend/src/pages/OverviewPage.tsx#L75-L105)

### CloudWorkloadCard
Purpose
- Display per-provider file counts, storage usage, and workload metrics in a compact table.
- Allow filtering by provider and linking to the full files view.

Props
- liveItems?: UnifiedFileItem[] — array of files from all connected providers.

Behavior
- Filters rows by selected provider (All, Google Drive, Dropbox, OneDrive, iCloud).
- Maps each item to a display row with category icon, provider label, formatted size, and localized date.
- Limits displayed rows to 25 for performance.
- Empty states guide users to connect providers or adjust filters.

Data binding
- Uses formatBytes for size formatting and getProviderLabel for provider names.
- Uses AppIconTile and CATEGORY_ICONS mapping to render type-specific icons.

Accessibility
- Section with aria-labelledby pointing to heading.
- Select has aria-label for screen readers.

Responsive design
- Horizontal scroll container for the table.
- Grid header layout with centered title and right-aligned filter.

Navigation
- “Open My Files” link navigates to /files with optional provider query parameter.

```mermaid
flowchart TD
A["Receive liveItems"] --> B["Filter by providerFilter"]
B --> C["Map to DisplayWorkloadRow (name, category, provider, size, modifiedAt)"]
C --> D{"rows.length > 0?"}
D --> |No| E["Show empty state message"]
D --> |Yes| F["Render table rows (max 25)"]
F --> G["Footer: count + 'Open My Files' link"]
```

**Diagram sources**
- [CloudWorkloadCard.tsx:35-157](file://frontend/src/components/dashboard/CloudWorkloadCard.tsx#L35-L157)

**Section sources**
- [CloudWorkloadCard.tsx:1-158](file://frontend/src/components/dashboard/CloudWorkloadCard.tsx#L1-L158)
- [format.ts:1-24](file://frontend/src/utils/format.ts#L1-L24)

### StorageStatisticCard
Purpose
- Visualize quota utilization by provider with a donut chart, center readout, callout buttons, and a summary list.

Props
- selectedProvider: Currently selected provider key.
- onSelectProvider: Callback to change selection.
- liveConnections?: Record<string, CloudConnectionStatus> — live connection and quota data.

Behavior
- Builds segments from liveConnections where usedBytes is available; otherwise uses an empty segment.
- Converts used bytes to GB for chart values.
- Center readout shows “used / total” or “Not connected” / “Quota unavailable”.
- Callout buttons positioned around the chart allow quick selection.
- Bottom list shows per-provider quota readouts or free tier labels.

Chart integration
- Uses recharts PieChart with custom Cell colors and Tooltip.
- Hides animation for deterministic rendering.

Theming and visuals
- Dark mode styles applied via Tailwind dark variants.
- SVG hatch pattern background behind the chart.

Free-tier reference
- When not connected, displays vendor free-tier limit label from PROVIDER_FREE_TIERS.

```mermaid
classDiagram
class StorageStatisticCard {
+selectedProvider : ProviderCardKey
+onSelectProvider(key)
+liveConnections : Record~string, CloudConnectionStatus~
-quotaReadout(conn) string
}
class PROVIDER_CHART_META {
+key : ProviderCardKey
+label : string
+color : string
}
class PROVIDER_FREE_TIERS {
+google_drive.limitLabel
+onedrive.limitLabel
+icloud.limitLabel
+dropbox.limitLabel
}
StorageStatisticCard --> PROVIDER_CHART_META : "uses"
StorageStatisticCard --> PROVIDER_FREE_TIERS : "reads"
```

**Diagram sources**
- [StorageStatisticCard.tsx:1-221](file://frontend/src/components/dashboard/StorageStatisticCard.tsx#L1-L221)
- [providerTiers.ts:1-13](file://frontend/src/data/providerTiers.ts#L1-L13)

**Section sources**
- [StorageStatisticCard.tsx:1-221](file://frontend/src/components/dashboard/StorageStatisticCard.tsx#L1-L221)
- [providerTiers.ts:1-13](file://frontend/src/data/providerTiers.ts#L1-L13)

### CategoryCard (CategoryPanel)
Purpose
- Organize dashboard sections by file category with counts, sizes, and proportional bars.

Props
- categories: Array of CategoryMetric objects with id, title, filesCount, sizeLabel, and percent.

Behavior
- Renders a grid of category tiles.
- Each tile links to /files?category=<id>.
- Percentage bar reflects relative size contribution.

Accessibility
- Container has aria-label.
- Semantic headings inside each tile.

Responsive design
- Single column on small screens, two columns on medium, four columns on large screens.

```mermaid
flowchart TD
A["categories[]"] --> B["Map to tiles"]
B --> C["Compute widthPct = clamp(percent)"]
C --> D["Link to /files?category=id"]
D --> E["Render icon, title, filesCount, sizeLabel, bar"]
```

**Diagram sources**
- [CategoryCard.tsx:10-77](file://frontend/src/components/dashboard/CategoryCard.tsx#L10-L77)

**Section sources**
- [CategoryCard.tsx:1-77](file://frontend/src/components/dashboard/CategoryCard.tsx#L1-L77)

## Dependency Analysis
Components depend on shared types, utilities, and icons:
- Types define provider keys, file items, and connection statuses.
- Utilities format bytes and provider labels.
- Provider icons provide consistent branding.
- Data module provides free-tier labels.

```mermaid
graph LR
Types["types/cloudx.ts"] --> PCard["ProviderCard.tsx"]
Types --> Work["CloudWorkloadCard.tsx"]
Types --> Stat["StorageStatisticCard.tsx"]
Utils["utils/format.ts"] --> Work
Utils --> Stat
Utils --> Cat["CategoryCard.tsx"]
Icons["components/common/ProviderIcons.tsx"] --> PCard
Icons --> Stat
Tiers["data/providerTiers.ts"] --> Stat
Overview["pages/OverviewPage.tsx"] --> PCard
Overview --> Work
Overview --> Stat
Overview --> Cat
```

**Diagram sources**
- [cloudx.ts:1-256](file://frontend/src/types/cloudx.ts#L1-L256)
- [format.ts:1-24](file://frontend/src/utils/format.ts#L1-L24)
- [ProviderIcons.tsx:114-132](file://frontend/src/components/common/ProviderIcons.tsx#L114-L132)
- [providerTiers.ts:1-13](file://frontend/src/data/providerTiers.ts#L1-L13)
- [OverviewPage.tsx:1-218](file://frontend/src/pages/OverviewPage.tsx#L1-L218)

**Section sources**
- [cloudx.ts:1-256](file://frontend/src/types/cloudx.ts#L1-L256)
- [OverviewPage.tsx:1-218](file://frontend/src/pages/OverviewPage.tsx#L1-L218)

## Performance Considerations
- CloudWorkloadCard limits displayed rows to 25 and computes filtered rows with useMemo to avoid unnecessary recalculations.
- StorageStatisticCard disables chart animations to prevent re-renders during updates.
- OverviewPage catches errors when listing unified files so the dashboard remains responsive even if partial data fails.
- Formatting functions are pure and lightweight; avoid heavy computations in render paths.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- No quota data shown: Ensure connections are established and quota fields are populated. The component falls back to “Not connected” or “Quota unavailable.”
- Chart appears empty: Only segments with positive usedBytes are rendered; verify usedBytes values in liveConnections.
- Filter returns no results: Confirm providerFilter matches item.providerKey and that liveItems contain expected entries.
- Theme not applying: Verify the root .dark class is toggled by ThemeProvider and that Tailwind dark variants are enabled.

**Section sources**
- [StorageStatisticCard.tsx:28-36](file://frontend/src/components/dashboard/StorageStatisticCard.tsx#L28-L36)
- [StorageStatisticCard.tsx:47-65](file://frontend/src/components/dashboard/StorageStatisticCard.tsx#L47-L65)
- [CloudWorkloadCard.tsx:38-51](file://frontend/src/components/dashboard/CloudWorkloadCard.tsx#L38-L51)
- [ThemeContext.tsx:19-22](file://frontend/src/context/ThemeContext.tsx#L19-L22)

## Conclusion
The dashboard components provide a cohesive, accessible, and responsive overview of cloud provider status and storage analytics. ProviderCard enables quick selection, CloudWorkloadCard offers actionable insights into recent files, StorageStatisticCard visualizes quota distribution, and CategoryCard organizes content by type. Together, they form a clear entry point for users to understand and manage their personal cloud storage.

[No sources needed since this section summarizes without analyzing specific files]