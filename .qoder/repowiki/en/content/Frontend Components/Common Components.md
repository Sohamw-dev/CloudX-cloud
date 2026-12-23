# Common Components

<cite>
**Referenced Files in This Document**
- [ErrorBoundary.tsx](file://frontend/src/components/common/ErrorBoundary.tsx)
- [SplashLoader.tsx](file://frontend/src/components/common/SplashLoader.tsx)
- [ThemeToggle.tsx](file://frontend/src/components/common/ThemeToggle.tsx)
- [AppIcons.tsx](file://frontend/src/components/common/AppIcons.tsx)
- [ProviderIcons.tsx](file://frontend/src/components/common/ProviderIcons.tsx)
- [StatusBadge.tsx](file://frontend/src/components/common/StatusBadge.tsx)
- [useTheme.ts](file://frontend/src/hooks/useTheme.ts)
- [ThemeContext.tsx](file://frontend/src/context/ThemeContext.tsx)
- [App.tsx](file://frontend/src/App.tsx)
- [ArchitecturePage.tsx](file://frontend/src/pages/ArchitecturePage.tsx)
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
This document explains CloudX’s common reusable components used across the frontend: ErrorBoundary, SplashLoader, ThemeToggle, AppIcons, ProviderIcons, and StatusBadge. It covers their responsibilities, prop interfaces, styling with Tailwind CSS, accessibility features, integration patterns with React contexts, and usage examples throughout the application.

## Project Structure
The common components live under the shared UI layer and are consumed by pages, layouts, and the root application shell. The theme system is provided via a context and hook, while icons are centralized for consistent visual language.

```mermaid
graph TB
subgraph "Common Components"
EB["ErrorBoundary"]
SL["SplashLoader"]
TT["ThemeToggle"]
AI["AppIcons"]
PI["ProviderIcons"]
SB["StatusBadge"]
end
subgraph "Contexts & Hooks"
TC["ThemeContext"]
TH["useTheme"]
end
APP["App Shell"] --> EB
APP --> TC
APP --> SL
TT --> TH
TH --> TC
EB --> AI
TT --> AI
SB --> SB
PI --> PI
```

**Diagram sources**
- [App.tsx:1-26](file://frontend/src/App.tsx#L1-L26)
- [ErrorBoundary.tsx:1-63](file://frontend/src/components/common/ErrorBoundary.tsx#L1-L63)
- [SplashLoader.tsx:1-104](file://frontend/src/components/common/SplashLoader.tsx#L1-L104)
- [ThemeToggle.tsx:1-58](file://frontend/src/components/common/ThemeToggle.tsx#L1-L58)
- [AppIcons.tsx:1-703](file://frontend/src/components/common/AppIcons.tsx#L1-L703)
- [ProviderIcons.tsx:1-132](file://frontend/src/components/common/ProviderIcons.tsx#L1-L132)
- [StatusBadge.tsx:1-53](file://frontend/src/components/common/StatusBadge.tsx#L1-L53)
- [ThemeContext.tsx:1-51](file://frontend/src/context/ThemeContext.tsx#L1-L51)
- [useTheme.ts:1-11](file://frontend/src/hooks/useTheme.ts#L1-L11)

**Section sources**
- [App.tsx:1-26](file://frontend/src/App.tsx#L1-L26)
- [ErrorBoundary.tsx:1-63](file://frontend/src/components/common/ErrorBoundary.tsx#L1-L63)
- [SplashLoader.tsx:1-104](file://frontend/src/components/common/SplashLoader.tsx#L1-L104)
- [ThemeToggle.tsx:1-58](file://frontend/src/components/common/ThemeToggle.tsx#L1-L58)
- [AppIcons.tsx:1-703](file://frontend/src/components/common/AppIcons.tsx#L1-L703)
- [ProviderIcons.tsx:1-132](file://frontend/src/components/common/ProviderIcons.tsx#L1-L132)
- [StatusBadge.tsx:1-53](file://frontend/src/components/common/StatusBadge.tsx#L1-L53)
- [ThemeContext.tsx:1-51](file://frontend/src/context/ThemeContext.tsx#L1-L51)
- [useTheme.ts:1-11](file://frontend/src/hooks/useTheme.ts#L1-L11)

## Core Components
- ErrorBoundary: Class component that catches rendering errors, updates error state, and renders a fallback UI with an alert icon and reload action.
- SplashLoader: Animated loading screen with brand logo blocks and letter animations; supports duration and fade timing and calls onFinish when complete.
- ThemeToggle: Button to switch between light/dark modes using the theme context; includes header and sidebar variants with accessible labels and toggle visuals.
- AppIcons: Centralized monochrome icon set with a consistent tile wrapper and multiple semantic icons (overview, folders, cloud, analytics, etc.).
- ProviderIcons: Brand logos for Dropbox, Google Drive, OneDrive, iCloud, plus CloudX logo mark and brand lockup.
- StatusBadge: Compact status indicator with predefined variants for connection states and labels.

**Section sources**
- [ErrorBoundary.tsx:1-63](file://frontend/src/components/common/ErrorBoundary.tsx#L1-L63)
- [SplashLoader.tsx:1-104](file://frontend/src/components/common/SplashLoader.tsx#L1-L104)
- [ThemeToggle.tsx:1-58](file://frontend/src/components/common/ThemeToggle.tsx#L1-L58)
- [AppIcons.tsx:1-703](file://frontend/src/components/common/AppIcons.tsx#L1-L703)
- [ProviderIcons.tsx:1-132](file://frontend/src/components/common/ProviderIcons.tsx#L1-L132)
- [StatusBadge.tsx:1-53](file://frontend/src/components/common/StatusBadge.tsx#L1-L53)

## Architecture Overview
The application shell wraps routing and providers inside an ErrorBoundary. A splash loader is shown during boot and fades out before revealing the app. Theme toggling persists user preference in localStorage and applies a dark class on the document root.

```mermaid
sequenceDiagram
participant User as "User"
participant App as "App Shell"
participant EB as "ErrorBoundary"
participant TC as "ThemeProvider"
participant SL as "SplashLoader"
participant Router as "AppRouter"
User->>App : Load page
App->>EB : Wrap content
App->>TC : Provide theme
App->>SL : Show while booting
SL-->>App : onFinish()
App->>Router : Render routes
Note over SL,Router : Loader fades out after configured duration + fade
```

**Diagram sources**
- [App.tsx:1-26](file://frontend/src/App.tsx#L1-L26)
- [SplashLoader.tsx:1-104](file://frontend/src/components/common/SplashLoader.tsx#L1-L104)
- [ThemeContext.tsx:1-51](file://frontend/src/context/ThemeContext.tsx#L1-L51)

## Detailed Component Analysis

### ErrorBoundary
- Purpose: Catches child rendering errors and shows a friendly fallback UI.
- State management: Uses hasError and errorMessage to track error state.
- Lifecycle methods: getDerivedStateFromError updates state synchronously; componentDidCatch is available for logging or telemetry.
- Fallback UI: Displays an alert icon, error message, and a reload button.
- Styling: Tailwind classes for layout, colors, and dark mode support.
- Accessibility: Uses semantic heading and button elements; icons are decorative.

```mermaid
flowchart TD
Start(["Render children"]) --> CheckError{"hasError?"}
CheckError --> |No| Children["Render props.children"]
CheckError --> |Yes| Fallback["Render error card<br/>with alert icon and reload button"]
GetError["getDerivedStateFromError(error)"] --> SetState["Set hasError=true<br/>and errorMessage"]
SetState --> CheckError
```

**Diagram sources**
- [ErrorBoundary.tsx:1-63](file://frontend/src/components/common/ErrorBoundary.tsx#L1-L63)

**Section sources**
- [ErrorBoundary.tsx:1-63](file://frontend/src/components/common/ErrorBoundary.tsx#L1-L63)

### SplashLoader
- Purpose: Provides a branded loading experience during application boot.
- Props:
  - durationMs: Time before starting the exit animation.
  - fadeMs: Duration of the fade-out transition.
  - onFinish: Callback invoked after fade completes.
- Animation: Logo blocks and brand letters animate with staggered delays; CSS transitions handle fade and scale.
- Accessibility: Uses role="status" and aria-label for screen readers; decorative SVGs use aria-hidden.
- Integration: Used in the app shell to hide the loader once boot finishes.

```mermaid
sequenceDiagram
participant App as "App Shell"
participant SL as "SplashLoader"
participant DOM as "DOM"
App->>SL : Mount with durationMs/fadeMs/onFinish
SL->>SL : Start timers
SL->>DOM : Apply exiting class after durationMs
SL->>App : Call onFinish after durationMs+fadeMs
App->>SL : Unmount
```

**Diagram sources**
- [SplashLoader.tsx:1-104](file://frontend/src/components/common/SplashLoader.tsx#L1-L104)
- [App.tsx:1-26](file://frontend/src/App.tsx#L1-L26)

**Section sources**
- [SplashLoader.tsx:1-104](file://frontend/src/components/common/SplashLoader.tsx#L1-L104)
- [App.tsx:1-26](file://frontend/src/App.tsx#L1-L26)

### ThemeToggle
- Purpose: Switches between light and dark themes.
- Props:
  - variant: 'header' | 'sidebar'. Defaults to 'header'.
- Context integration: Uses useTheme to read current mode and call toggleTheme.
- Persistence: ThemeContext writes to localStorage and toggles the 'dark' class on the document root.
- Accessibility: Buttons include aria-label and aria-pressed (sidebar variant). Icons are decorative.
- Styling: Tailwind classes for both variants, including focus rings and hover states.

```mermaid
classDiagram
class ThemeToggle {
+variant : "header" | "sidebar"
+render()
}
class useTheme {
+mode : "light" | "dark"
+toggleTheme()
+setTheme(next)
}
class ThemeContext {
+mode
+toggleTheme()
+setTheme(next)
}
ThemeToggle --> useTheme : "consumes"
useTheme --> ThemeContext : "reads/writes"
```

**Diagram sources**
- [ThemeToggle.tsx:1-58](file://frontend/src/components/common/ThemeToggle.tsx#L1-L58)
- [useTheme.ts:1-11](file://frontend/src/hooks/useTheme.ts#L1-L11)
- [ThemeContext.tsx:1-51](file://frontend/src/context/ThemeContext.tsx#L1-L51)

**Section sources**
- [ThemeToggle.tsx:1-58](file://frontend/src/components/common/ThemeToggle.tsx#L1-L58)
- [useTheme.ts:1-11](file://frontend/src/hooks/useTheme.ts#L1-L11)
- [ThemeContext.tsx:1-51](file://frontend/src/context/ThemeContext.tsx#L1-L51)

### AppIcons
- Purpose: Centralized iconography with a consistent tile wrapper and multiple semantic icons.
- Key exports:
  - AppIconTile: Wrapper supporting size and active states, with nav/tile variants.
  - Icon components: TileOverviewIcon, TileFolderIcon, TileCloudIcon, TileSharedUsersIcon, TileRecentListIcon, TileStarredIcon, TileAnalyticsBarIcon, TileDocsNoteIcon, TileArchitecturePulseIcon, TileImagesPetalIcon, TileVideoDisplayIcon, TileAppsGridIcon, TileAudioWaveIcon, TileSecurityLockIcon, TileShieldCheckIcon, TileLayersAdapterIcon, TilePieStatIcon, TileKeyOAuthIcon, TilePlusIcon, TileSearchLensIcon, TileSettingsGearIcon, TileRefreshIcon, TileUploadIcon, TileGridIcon, TileListIcon, TileSunIcon, TileMoonIcon, TileAlertIcon, TileSignInIcon, TileSignOutIcon, TileExternalLinkIcon.
- Styling: Monochrome line art with currentColor; sizes controlled via Tailwind classes passed through className.
- Accessibility: All icons use aria-hidden="true" since they are purely decorative.

```mermaid
classDiagram
class AppIconTile {
+children
+size : "xs" | "sm" | "md" | "lg"
+active : boolean
+variant : "nav" | "tile"
+className
}
class TileOverviewIcon
class TileFolderIcon
class TileCloudIcon
class TileSharedUsersIcon
class TileRecentListIcon
class TileStarredIcon
class TileAnalyticsBarIcon
class TileDocsNoteIcon
class TileArchitecturePulseIcon
class TileImagesPetalIcon
class TileVideoDisplayIcon
class TileAppsGridIcon
class TileAudioWaveIcon
class TileSecurityLockIcon
class TileShieldCheckIcon
class TileLayersAdapterIcon
class TilePieStatIcon
class TileKeyOAuthIcon
class TilePlusIcon
class TileSearchLensIcon
class TileSettingsGearIcon
class TileRefreshIcon
class TileUploadIcon
class TileGridIcon
class TileListIcon
class TileSunIcon
class TileMoonIcon
class TileAlertIcon
class TileSignInIcon
class TileSignOutIcon
class TileExternalLinkIcon
AppIconTile <.. TileOverviewIcon : "wraps"
AppIconTile <.. TileFolderIcon : "wraps"
AppIconTile <.. TileCloudIcon : "wraps"
AppIconTile <.. TileSharedUsersIcon : "wraps"
AppIconTile <.. TileRecentListIcon : "wraps"
AppIconTile <.. TileStarredIcon : "wraps"
AppIconTile <.. TileAnalyticsBarIcon : "wraps"
AppIconTile <.. TileDocsNoteIcon : "wraps"
AppIconTile <.. TileArchitecturePulseIcon : "wraps"
AppIconTile <.. TileImagesPetalIcon : "wraps"
AppIconTile <.. TileVideoDisplayIcon : "wraps"
AppIconTile <.. TileAppsGridIcon : "wraps"
AppIconTile <.. TileAudioWaveIcon : "wraps"
AppIconTile <.. TileSecurityLockIcon : "wraps"
AppIconTile <.. TileShieldCheckIcon : "wraps"
AppIconTile <.. TileLayersAdapterIcon : "wraps"
AppIconTile <.. TilePieStatIcon : "wraps"
AppIconTile <.. TileKeyOAuthIcon : "wraps"
AppIconTile <.. TilePlusIcon : "wraps"
AppIconTile <.. TileSearchLensIcon : "wraps"
AppIconTile <.. TileSettingsGearIcon : "wraps"
AppIconTile <.. TileRefreshIcon : "wraps"
AppIconTile <.. TileUploadIcon : "wraps"
AppIconTile <.. TileGridIcon : "wraps"
AppIconTile <.. TileListIcon : "wraps"
AppIconTile <.. TileSunIcon : "wraps"
AppIconTile <.. TileMoonIcon : "wraps"
AppIconTile <.. TileAlertIcon : "wraps"
AppIconTile <.. TileSignInIcon : "wraps"
AppIconTile <.. TileSignOutIcon : "wraps"
AppIconTile <.. TileExternalLinkIcon : "wraps"
```

**Diagram sources**
- [AppIcons.tsx:1-703](file://frontend/src/components/common/AppIcons.tsx#L1-L703)

**Section sources**
- [AppIcons.tsx:1-703](file://frontend/src/components/common/AppIcons.tsx#L1-L703)

### ProviderIcons
- Purpose: Brand logos for supported cloud providers and CloudX branding assets.
- Key exports:
  - CloudXLogoMark: Geometric CloudX mark.
  - CloudXBrandLockup: Mark + text lockup.
  - DropboxIcon, GoogleDriveIcon, OneDriveIcon, ICloudIcon: Authentic provider marks.
  - ProviderBrandIcon: Switch-based selector returning the correct provider icon by key.
- Styling: Inline SVG paths with brand-specific colors; accepts className for sizing.
- Accessibility: Decorative SVGs use aria-hidden="true".

```mermaid
classDiagram
class ProviderIcons {
+CloudXLogoMark()
+CloudXBrandLockup()
+DropboxIcon()
+GoogleDriveIcon()
+OneDriveIcon()
+ICloudIcon()
+ProviderBrandIcon(providerKey, className)
}
```

**Diagram sources**
- [ProviderIcons.tsx:1-132](file://frontend/src/components/common/ProviderIcons.tsx#L1-L132)

**Section sources**
- [ProviderIcons.tsx:1-132](file://frontend/src/components/common/ProviderIcons.tsx#L1-L132)

### StatusBadge
- Purpose: Displays compact status indicators for connections and system health.
- Props:
  - status?: string — maps to predefined styles and labels.
- Variants: ok, ready, connected, connected_ready, ready_to_connect, ready_standalone, awaiting_oauth_implementation, not_configured, missing_credentials, planned, degraded, disconnected, error.
- Styling: Tailwind classes define border, background, and text color per variant; includes dark mode overrides.
- Labels: Human-readable strings mapped from status keys.

```mermaid
flowchart TD
Input["status prop"] --> Lookup["Lookup style and label by key"]
Lookup --> Default{"Key exists?"}
Default --> |Yes| Render["Render badge with matched style and label"]
Default --> |No| Fallback["Use default style and label"]
Render --> End(["Done"])
Fallback --> End
```

**Diagram sources**
- [StatusBadge.tsx:1-53](file://frontend/src/components/common/StatusBadge.tsx#L1-L53)

**Section sources**
- [StatusBadge.tsx:1-53](file://frontend/src/components/common/StatusBadge.tsx#L1-L53)

## Dependency Analysis
- ErrorBoundary depends on AppIcons for alert and refresh icons.
- SplashLoader is independent of other common components but integrates with the app shell lifecycle.
- ThemeToggle depends on useTheme and ThemeContext for state and persistence.
- StatusBadge is self-contained and styled via Tailwind.
- ProviderIcons are standalone brand assets.

```mermaid
graph LR
EB["ErrorBoundary"] --> AI["AppIcons"]
TT["ThemeToggle"] --> TH["useTheme"]
TH --> TC["ThemeContext"]
SL["SplashLoader"] --> APP["App Shell"]
SB["StatusBadge"] --> SB
PI["ProviderIcons"] --> PI
```

**Diagram sources**
- [ErrorBoundary.tsx:1-63](file://frontend/src/components/common/ErrorBoundary.tsx#L1-L63)
- [ThemeToggle.tsx:1-58](file://frontend/src/components/common/ThemeToggle.tsx#L1-L58)
- [useTheme.ts:1-11](file://frontend/src/hooks/useTheme.ts#L1-L11)
- [ThemeContext.tsx:1-51](file://frontend/src/context/ThemeContext.tsx#L1-L51)
- [SplashLoader.tsx:1-104](file://frontend/src/components/common/SplashLoader.tsx#L1-L104)
- [App.tsx:1-26](file://frontend/src/App.tsx#L1-L26)
- [StatusBadge.tsx:1-53](file://frontend/src/components/common/StatusBadge.tsx#L1-L53)
- [ProviderIcons.tsx:1-132](file://frontend/src/components/common/ProviderIcons.tsx#L1-L132)

**Section sources**
- [ErrorBoundary.tsx:1-63](file://frontend/src/components/common/ErrorBoundary.tsx#L1-L63)
- [ThemeToggle.tsx:1-58](file://frontend/src/components/common/ThemeToggle.tsx#L1-L58)
- [useTheme.ts:1-11](file://frontend/src/hooks/useTheme.ts#L1-L11)
- [ThemeContext.tsx:1-51](file://frontend/src/context/ThemeContext.tsx#L1-L51)
- [SplashLoader.tsx:1-104](file://frontend/src/components/common/SplashLoader.tsx#L1-L104)
- [App.tsx:1-26](file://frontend/src/App.tsx#L1-L26)
- [StatusBadge.tsx:1-53](file://frontend/src/components/common/StatusBadge.tsx#L1-L53)
- [ProviderIcons.tsx:1-132](file://frontend/src/components/common/ProviderIcons.tsx#L1-L132)

## Performance Considerations
- ErrorBoundary: Minimal overhead; only renders fallback when an error occurs. Avoid heavy work in componentDidCatch.
- SplashLoader: Uses setTimeout and CSS transitions; keep durationMs and fadeMs reasonable to avoid blocking initial paint.
- ThemeToggle: Toggling theme updates a single DOM class and localStorage; negligible cost.
- AppIcons: Lightweight inline SVGs; prefer passing className instead of duplicating styles.
- StatusBadge: Pure presentational component; no side effects.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- ErrorBoundary not catching errors: Ensure it wraps the tree where errors may occur. Verify getDerivedStateFromError returns a valid state object.
- SplashLoader not hiding: Confirm onFinish is called and parent state updates to unmount the loader.
- ThemeToggle not persisting: Ensure ThemeProvider is mounted above ThemeToggle and localStorage is accessible.
- StatusBadge showing unknown state: Use one of the predefined status keys; otherwise, it falls back to a neutral style.

**Section sources**
- [ErrorBoundary.tsx:1-63](file://frontend/src/components/common/ErrorBoundary.tsx#L1-L63)
- [SplashLoader.tsx:1-104](file://frontend/src/components/common/SplashLoader.tsx#L1-L104)
- [ThemeContext.tsx:1-51](file://frontend/src/context/ThemeContext.tsx#L1-L51)
- [StatusBadge.tsx:1-53](file://frontend/src/components/common/StatusBadge.tsx#L1-L53)

## Conclusion
These common components provide robust error handling, a polished loading experience, accessible theme switching, consistent iconography, provider branding, and clear status indicators. They integrate cleanly with React contexts and Tailwind CSS, enabling scalable and maintainable UI development across CloudX.

[No sources needed since this section summarizes without analyzing specific files]