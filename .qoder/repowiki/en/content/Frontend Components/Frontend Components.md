# Frontend Components

<cite>
**Referenced Files in This Document**
- [ErrorBoundary.tsx](file://frontend/src/components/common/ErrorBoundary.tsx)
- [SplashLoader.tsx](file://frontend/src/components/common/SplashLoader.tsx)
- [ThemeToggle.tsx](file://frontend/src/components/common/ThemeToggle.tsx)
- [ProviderCard.tsx](file://frontend/src/components/dashboard/ProviderCard.tsx)
- [CloudWorkloadCard.tsx](file://frontend/src/components/dashboard/CloudWorkloadCard.tsx)
- [StorageStatisticCard.tsx](file://frontend/src/components/dashboard/StorageStatisticCard.tsx)
- [CloudUploadDock.tsx](file://frontend/src/components/files/CloudUploadDock.tsx)
- [FileActionModals.tsx](file://frontend/src/components/files/FileActionModals.tsx)
- [useTheme.ts](file://frontend/src/hooks/useTheme.ts)
- [ThemeContext.tsx](file://frontend/src/context/ThemeContext.tsx)
- [cloudx.ts](file://frontend/src/types/cloudx.ts)
- [format.ts](file://frontend/src/utils/format.ts)
- [devPreviewData.ts](file://frontend/src/data/devPreviewData.ts)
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
This document provides comprehensive documentation for CloudX’s reusable frontend components. It covers common UI primitives, dashboard cards, and file operation components. The focus is on props, events, composition patterns, styling approaches, responsive behavior, accessibility, and integration with contexts and hooks. Where applicable, diagrams illustrate component relationships and data flows.

## Project Structure
The frontend organizes components by feature:
- Common components: shared UI primitives such as error boundaries, loaders, and theme toggles.
- Dashboard components: provider selection, workload tables, and storage statistics.
- File components: upload dock and action modals for rename, delete, and preview.

```mermaid
graph TB
subgraph "Common"
EB["ErrorBoundary"]
SL["SplashLoader"]
TT["ThemeToggle"]
end
subgraph "Dashboard"
PC["ProviderCard"]
CWC["CloudWorkloadCard"]
SSC["StorageStatisticCard"]
end
subgraph "Files"
CUD["CloudUploadDock"]
FAM["FileActionModals"]
end
subgraph "Contexts & Hooks"
TC["ThemeContext"]
TH["useTheme"]
end
subgraph "Types & Utils"
T["cloudx.ts"]
F["format.ts"]
D["devPreviewData.ts"]
end
TT --> TH
TH --> TC
PC --> T
CWC --> T
CWC --> F
SSC --> T
SSC --> F
SSC --> D
CUD --> T
CUD --> F
FAM --> T
FAM --> F
```

**Diagram sources**
- [ErrorBoundary.tsx:1-63](file://frontend/src/components/common/ErrorBoundary.tsx#L1-L63)
- [SplashLoader.tsx:1-104](file://frontend/src/components/common/SplashLoader.tsx#L1-L104)
- [ThemeToggle.tsx:1-58](file://frontend/src/components/common/ThemeToggle.tsx#L1-L58)
- [ProviderCard.tsx:1-97](file://frontend/src/components/dashboard/ProviderCard.tsx#L1-L97)
- [CloudWorkloadCard.tsx:1-181](file://frontend/src/components/dashboard/CloudWorkloadCard.tsx#L1-L181)
- [StorageStatisticCard.tsx:1-243](file://frontend/src/components/dashboard/StorageStatisticCard.tsx#L1-L243)
- [CloudUploadDock.tsx:1-389](file://frontend/src/components/files/CloudUploadDock.tsx#L1-L389)
- [FileActionModals.tsx:1-281](file://frontend/src/components/files/FileActionModals.tsx#L1-L281)
- [useTheme.ts:1-11](file://frontend/src/hooks/useTheme.ts#L1-L11)
- [ThemeContext.tsx:1-51](file://frontend/src/context/ThemeContext.tsx#L1-L51)
- [cloudx.ts:1-256](file://frontend/src/types/cloudx.ts#L1-L256)
- [format.ts:1-24](file://frontend/src/utils/format.ts#L1-L24)
- [devPreviewData.ts:1-213](file://frontend/src/data/devPreviewData.ts#L1-L213)

**Section sources**
- [ErrorBoundary.tsx:1-63](file://frontend/src/components/common/ErrorBoundary.tsx#L1-L63)
- [SplashLoader.tsx:1-104](file://frontend/src/components/common/SplashLoader.tsx#L1-L104)
- [ThemeToggle.tsx:1-58](file://frontend/src/components/common/ThemeToggle.tsx#L1-L58)
- [ProviderCard.tsx:1-97](file://frontend/src/components/dashboard/ProviderCard.tsx#L1-L97)
- [CloudWorkloadCard.tsx:1-181](file://frontend/src/components/dashboard/CloudWorkloadCard.tsx#L1-L181)
- [StorageStatisticCard.tsx:1-243](file://frontend/src/components/dashboard/StorageStatisticCard.tsx#L1-L243)
- [CloudUploadDock.tsx:1-389](file://frontend/src/components/files/CloudUploadDock.tsx#L1-L389)
- [FileActionModals.tsx:1-281](file://frontend/src/components/files/FileActionModals.tsx#L1-L281)
- [useTheme.ts:1-11](file://frontend/src/hooks/useTheme.ts#L1-L11)
- [ThemeContext.tsx:1-51](file://frontend/src/context/ThemeContext.tsx#L1-L51)
- [cloudx.ts:1-256](file://frontend/src/types/cloudx.ts#L1-L256)
- [format.ts:1-24](file://frontend/src/utils/format.ts#L1-L24)
- [devPreviewData.ts:1-213](file://frontend/src/data/devPreviewData.ts#L1-L213)

## Core Components
This section documents the foundational components used across the application.

### ErrorBoundary
- Purpose: Catches rendering errors within its subtree and shows a user-friendly fallback UI with a reload action.
- Props:
  - children: ReactNode to wrap.
- Behavior:
  - On error, displays an alert tile, message, and a button that reloads the page.
  - Uses Tailwind classes for light/dark themes.
- Accessibility:
  - Uses semantic headings and buttons; no explicit ARIA beyond standard semantics.
- Styling:
  - Centered layout with borders, shadows, and dark mode overrides.

**Section sources**
- [ErrorBoundary.tsx:1-63](file://frontend/src/components/common/ErrorBoundary.tsx#L1-L63)

### SplashLoader
- Purpose: Shows an animated brand splash screen during initial load or transitions.
- Props:
  - durationMs: Number of milliseconds before fade-out begins.
  - fadeMs: Additional milliseconds after fade-out before calling onFinish.
  - onFinish: Optional callback invoked after the full animation sequence.
- Behavior:
  - Animates logo blocks and brand letters using CSS animations.
  - Applies exiting state to fade out and disable pointer events.
- Accessibility:
  - Uses role="status" and aria-label for loading context.
- Styling:
  - Fixed overlay with z-index, background, and transition classes.

**Section sources**
- [SplashLoader.tsx:1-104](file://frontend/src/components/common/SplashLoader.tsx#L1-L104)

### ThemeToggle
- Purpose: Switches between light and dark themes via the theme context.
- Props:
  - variant: 'header' | 'sidebar'. Defaults to 'header'.
- Behavior:
  - Reads current mode from useTheme and calls toggleTheme on click.
  - Renders different layouts for header vs sidebar variants.
- Accessibility:
  - Buttons include aria-label and aria-pressed for toggle state.
- Styling:
  - Header variant uses compact pill style; sidebar variant includes a text label and custom toggle switch.

**Section sources**
- [ThemeToggle.tsx:1-58](file://frontend/src/components/common/ThemeToggle.tsx#L1-L58)
- [useTheme.ts:1-11](file://frontend/src/hooks/useTheme.ts#L1-L11)
- [ThemeContext.tsx:1-51](file://frontend/src/context/ThemeContext.tsx#L1-L51)

## Architecture Overview
The components integrate through React Context and typed interfaces. Theme management is centralized in ThemeContext and exposed via useTheme. Dashboard and file components consume shared types and formatting utilities.

```mermaid
sequenceDiagram
participant App as "App Root"
participant Provider as "ThemeProvider"
participant Toggle as "ThemeToggle"
participant Hook as "useTheme"
participant DOM as "Document"
App->>Provider : Render with children
Provider->>DOM : Apply 'dark' class based on mode
Toggle->>Hook : Read mode and toggleTheme
Hook-->>Toggle : {mode, toggleTheme}
Toggle->>Hook : toggleTheme()
Hook->>Provider : setModeState(next)
Provider->>DOM : Update 'dark' class and localStorage
```

**Diagram sources**
- [ThemeContext.tsx:1-51](file://frontend/src/context/ThemeContext.tsx#L1-L51)
- [useTheme.ts:1-11](file://frontend/src/hooks/useTheme.ts#L1-L11)
- [ThemeToggle.tsx:1-58](file://frontend/src/components/common/ThemeToggle.tsx#L1-L58)

## Detailed Component Analysis

### ProviderCard
- Purpose: Displays a cloud provider card with usage metrics and selection state.
- Props:
  - providerKey: Provider identifier.
  - displayName: Human-readable name.
  - usedLabel: Used space label (e.g., “6.4”).
  - totalLabel: Total space label (e.g., “15 GB”).
  - badgeLabel: Optional secondary label.
  - usagePercent: Percentage value clamped between 0 and 100.
  - isSelected: Whether the card is selected.
  - onSelect: Callback invoked with providerKey when clicked.
- Events:
  - onClick triggers onSelect(providerKey).
- Customization:
  - Selected state applies gradient backgrounds and accent colors.
  - Progress bar width reflects clamped percentage.
- Accessibility:
  - Button element with aria-pressed reflecting selection.
- Responsive:
  - Flex column layout with min-height and truncation for long names.

```mermaid
classDiagram
class ProviderCardProps {
+providerKey
+displayName
+usedLabel
+totalLabel
+badgeLabel?
+usagePercent
+isSelected
+onSelect(key)
}
class ProviderCard {
+render()
}
ProviderCard ..> ProviderCardProps : "consumes"
```

**Diagram sources**
- [ProviderCard.tsx:1-97](file://frontend/src/components/dashboard/ProviderCard.tsx#L1-L97)

**Section sources**
- [ProviderCard.tsx:1-97](file://frontend/src/components/dashboard/ProviderCard.tsx#L1-L97)

### CloudWorkloadCard
- Purpose: Shows a table of recent cloud workload items with optional sample metrics and live data filtering.
- Props:
  - showSampleMetrics: Boolean to enable sample data when liveItems are empty.
  - liveItems: Array of UnifiedFileItem to display instead of samples.
- Internal State:
  - providerFilter: Filters rows by provider key.
- Data Flow:
  - If liveItems provided, filters and maps to display rows; otherwise uses sample dataset.
  - Limits displayed rows to 25.
- Navigation:
  - Footer link navigates to /files or /files?provider=selected.
- Accessibility:
  - Section with labeled heading; select has aria-label.
- Styling:
  - Table with hover states and dark mode overrides.

```mermaid
flowchart TD
Start(["Render CloudWorkloadCard"]) --> CheckLive{"liveItems present?"}
CheckLive --> |Yes| FilterLive["Filter by providerFilter<br/>Map to DisplayWorkloadRow"]
CheckLive --> |No| UseSamples{"showSampleMetrics?"}
UseSamples --> |Yes| MapSamples["Map DEV_PREVIEW_WORKLOAD"]
UseSamples --> |No| Empty["Return empty rows"]
FilterLive --> BuildTable["Build table rows"]
MapSamples --> BuildTable
Empty --> EmptyState["Show empty state message"]
BuildTable --> Footer["Footer with count and navigation link"]
Footer --> End(["Done"])
```

**Diagram sources**
- [CloudWorkloadCard.tsx:1-181](file://frontend/src/components/dashboard/CloudWorkloadCard.tsx#L1-L181)
- [devPreviewData.ts:99-213](file://frontend/src/data/devPreviewData.ts#L99-L213)

**Section sources**
- [CloudWorkloadCard.tsx:1-181](file://frontend/src/components/dashboard/CloudWorkloadCard.tsx#L1-L181)
- [devPreviewData.ts:99-213](file://frontend/src/data/devPreviewData.ts#L99-L213)

### StorageStatisticCard
- Purpose: Visualizes storage usage per provider with a donut chart and per-provider breakdown.
- Props:
  - selectedProvider: Currently selected provider key.
  - onSelectProvider: Callback to change selection.
  - showSampleMetrics: Enables sample segments when no live connections exist.
  - liveConnections: Map of provider connection status including quota info.
- Data Logic:
  - Computes live segments from connected quotas; falls back to sample or placeholder data.
  - Center readout shows used/total or live values depending on connection state.
- Interactions:
  - Clicking segment callouts or list rows updates selectedProvider via onSelectProvider.
- Accessibility:
  - Section with labeled heading; tooltips for chart segments.
- Styling:
  - SVG pattern overlay and Recharts PieChart with custom cells and tooltip.

```mermaid
flowchart TD
Start(["Render StorageStatisticCard"]) --> HasConnected{"Any connected?"}
HasConnected --> |Yes| LiveSegments["Compute live segments from quotas"]
HasConnected --> |No| Samples{"showSampleMetrics?"}
Samples --> |Yes| UseSample["Use CHART_SEGMENTS"]
Samples --> |No| Placeholder["Use single placeholder segment"]
LiveSegments --> ChartData["Pie data = liveSegments or 'Connected'"]
UseSample --> ChartData
Placeholder --> ChartData
ChartData --> RenderChart["Render PieChart + Tooltip"]
RenderChart --> Callouts["Render provider callouts"]
Callouts --> Breakdown["Render per-provider quota rows"]
Breakdown --> End(["Done"])
```

**Diagram sources**
- [StorageStatisticCard.tsx:1-243](file://frontend/src/components/dashboard/StorageStatisticCard.tsx#L1-L243)
- [devPreviewData.ts:1-213](file://frontend/src/data/devPreviewData.ts#L1-L213)

**Section sources**
- [StorageStatisticCard.tsx:1-243](file://frontend/src/components/dashboard/StorageStatisticCard.tsx#L1-L243)
- [devPreviewData.ts:1-213](file://frontend/src/data/devPreviewData.ts#L1-L213)

### CloudUploadDock
- Purpose: Centralized upload interface supporting multi-cloud selection, OAuth authorization, direct folder sync, queue progress, and activity logs.
- Props:
  - connections: Array of CloudConnectionStatus entries.
  - targetProvider: Active provider key.
  - onSelectProvider: Callback to switch target provider.
  - activeConnection: Current connection details.
  - remotePathInput: Destination folder path input value.
  - onChangeRemotePath: Handler to update destination path.
  - selectedFiles: Local files staged for upload.
  - authorizedTargetDir: Authorized local directory handle (if any).
  - onSelectTargetFolderWrite: Opens folder picker for write access.
  - onSaveToAuthorizedFolder: Copies selected files to authorized folder.
  - onAuthorizeProvider: Initiates OAuth flow if supported.
  - onStartUpload: Starts upload process.
  - onRetryFailed: Retries failed jobs.
  - uploadJobs: Array of UploadJobStatus entries.
  - uploadStatus: Object with busy, progress, message, error, missingKeys.
  - duplicateWarning: Optional warning string.
  - activityLogs: Recent file activity records.
- Events:
  - Provider selection, OAuth authorization, upload start/retry, folder selection, and save actions all delegate to parent handlers.
- Behavior:
  - Shows StatusBadge for connection state.
  - Displays duplicate warnings, progress bars, and collapsible activity feed.
  - Supports both API uploads and direct Mac sync folder bridge.
- Accessibility:
  - Uses role="alert" for error messages; buttons have descriptive labels.
- Styling:
  - Card-based layout with grid provider selector, badges, and progress indicators.

```mermaid
sequenceDiagram
participant User as "User"
participant Dock as "CloudUploadDock"
participant Parent as "Parent Component"
participant Provider as "Cloud Provider"
User->>Dock : Select provider
Dock->>Parent : onSelectProvider(key)
User->>Dock : Authorize provider (OAuth)
Dock->>Parent : onAuthorizeProvider()
Parent->>Provider : Initiate OAuth flow
Provider-->>Parent : Connection updated
Parent-->>Dock : activeConnection refreshed
User->>Dock : Start upload
Dock->>Parent : onStartUpload()
Parent->>Provider : Upload files
Provider-->>Parent : Jobs updated
Parent-->>Dock : uploadJobs/uploadStatus updated
User->>Dock : Retry failed
Dock->>Parent : onRetryFailed()
Parent->>Provider : Retry jobs
Provider-->>Parent : Jobs updated
Parent-->>Dock : uploadJobs/uploadStatus updated
```

**Diagram sources**
- [CloudUploadDock.tsx:1-389](file://frontend/src/components/files/CloudUploadDock.tsx#L1-L389)
- [cloudx.ts:61-81](file://frontend/src/types/cloudx.ts#L61-L81)

**Section sources**
- [CloudUploadDock.tsx:1-389](file://frontend/src/components/files/CloudUploadDock.tsx#L1-L389)
- [cloudx.ts:61-81](file://frontend/src/types/cloudx.ts#L61-L81)

### FileActionModals
- Purpose: Provides modal dialogs for renaming files/folders, confirming deletion, and previewing file details.
- Components:
  - RenameFileModal:
    - Props: isOpen, initialName, busy, onClose, onConfirm(nextName).
    - Behavior: Validates non-empty name; prevents submit if unchanged; calls async onConfirm.
  - DeleteConfirmModal:
    - Props: isOpen, fileName, providerKey, busy, onClose, onConfirm().
    - Behavior: Confirms destructive action against the specified provider.
  - FilePreviewDetailsModal:
    - Props: target (PreviewTarget), onClose, onDownload?.
    - Behavior: Shows image preview, text snippet, metadata, and optional download/open-in-cloud actions.
- Accessibility:
  - Dialogs use role="dialog", aria-modal, and aria-labelledby; close buttons have aria-label.
- Styling:
  - Backdrop blur, centered modals, and consistent dark/light styles.

```mermaid
classDiagram
class RenameFileModal {
+isOpen
+initialName
+busy
+onClose()
+onConfirm(nextName) Promise~void~
}
class DeleteConfirmModal {
+isOpen
+fileName
+providerKey
+busy
+onClose()
+onConfirm() Promise~void~
}
class FilePreviewDetailsModal {
+target
+onClose()
+onDownload()?
}
class PreviewTarget {
+id
+name
+size
+mimeType
+modifiedAt
+providerKey?
+checksum?
+webViewUrl?
+objectUrl?
+textSnippet?
}
FilePreviewDetailsModal ..> PreviewTarget : "renders"
```

**Diagram sources**
- [FileActionModals.tsx:1-281](file://frontend/src/components/files/FileActionModals.tsx#L1-L281)

**Section sources**
- [FileActionModals.tsx:1-281](file://frontend/src/components/files/FileActionModals.tsx#L1-L281)

## Dependency Analysis
Components rely on shared types, formatting utilities, and preview data.

```mermaid
graph LR
PC["ProviderCard"] --> T["cloudx.ts"]
CWC["CloudWorkloadCard"] --> T
CWC --> F["format.ts"]
SSC["StorageStatisticCard"] --> T
SSC --> F
SSC --> D["devPreviewData.ts"]
CUD["CloudUploadDock"] --> T
CUD --> F
FAM["FileActionModals"] --> T
FAM --> F
TT["ThemeToggle"] --> TH["useTheme"]
TH --> TC["ThemeContext"]
```

**Diagram sources**
- [ProviderCard.tsx:1-97](file://frontend/src/components/dashboard/ProviderCard.tsx#L1-L97)
- [CloudWorkloadCard.tsx:1-181](file://frontend/src/components/dashboard/CloudWorkloadCard.tsx#L1-L181)
- [StorageStatisticCard.tsx:1-243](file://frontend/src/components/dashboard/StorageStatisticCard.tsx#L1-L243)
- [CloudUploadDock.tsx:1-389](file://frontend/src/components/files/CloudUploadDock.tsx#L1-L389)
- [FileActionModals.tsx:1-281](file://frontend/src/components/files/FileActionModals.tsx#L1-L281)
- [ThemeToggle.tsx:1-58](file://frontend/src/components/common/ThemeToggle.tsx#L1-L58)
- [useTheme.ts:1-11](file://frontend/src/hooks/useTheme.ts#L1-L11)
- [ThemeContext.tsx:1-51](file://frontend/src/context/ThemeContext.tsx#L1-L51)
- [cloudx.ts:1-256](file://frontend/src/types/cloudx.ts#L1-L256)
- [format.ts:1-24](file://frontend/src/utils/format.ts#L1-L24)
- [devPreviewData.ts:1-213](file://frontend/src/data/devPreviewData.ts#L1-L213)

**Section sources**
- [cloudx.ts:1-256](file://frontend/src/types/cloudx.ts#L1-L256)
- [format.ts:1-24](file://frontend/src/utils/format.ts#L1-L24)
- [devPreviewData.ts:1-213](file://frontend/src/data/devPreviewData.ts#L1-L213)

## Performance Considerations
- Avoid unnecessary re-renders by memoizing derived data where possible (e.g., CloudWorkloadCard uses useMemo for row computation).
- Keep large lists bounded; CloudWorkloadCard limits displayed rows to 25.
- Prefer controlled inputs and minimal state updates in modals to reduce render overhead.
- For charts, consider disabling animations when data changes frequently (StorageStatisticCard sets isAnimationActive=false).

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- ThemeToggle not responding:
  - Ensure useTheme is wrapped inside ThemeProvider; otherwise it throws an error indicating incorrect context usage.
- SplashLoader not finishing:
  - Verify durationMs and fadeMs are valid numbers; ensure onFinish is provided if cleanup is required.
- ErrorBoundary showing fallback:
  - Inspect child component errors; the boundary displays a generic message and offers a reload action.
- CloudUploadDock disabled upload:
  - Check uploadStatus.busy and selectedFiles.length; ensure activeConnection.connected is true or OAuth setup is complete.
- FileActionModals submit disabled:
  - Rename requires a non-empty name different from initialName; Delete is disabled while busy.

**Section sources**
- [useTheme.ts:1-11](file://frontend/src/hooks/useTheme.ts#L1-L11)
- [SplashLoader.tsx:1-104](file://frontend/src/components/common/SplashLoader.tsx#L1-L104)
- [ErrorBoundary.tsx:1-63](file://frontend/src/components/common/ErrorBoundary.tsx#L1-L63)
- [CloudUploadDock.tsx:1-389](file://frontend/src/components/files/CloudUploadDock.tsx#L1-L389)
- [FileActionModals.tsx:1-281](file://frontend/src/components/files/FileActionModals.tsx#L1-L281)

## Conclusion
CloudX’s frontend components follow a clear separation of concerns: common primitives provide robust UX foundations, dashboard cards visualize provider and storage metrics, and file components manage uploads and actions with accessible, themed UIs. Integration with ThemeContext and typed interfaces ensures consistency and extensibility. When extending components, preserve prop contracts, maintain accessibility attributes, and leverage existing utilities for formatting and preview data.

[No sources needed since this section summarizes without analyzing specific files]