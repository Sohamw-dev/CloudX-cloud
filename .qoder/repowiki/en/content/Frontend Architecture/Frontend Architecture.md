# Frontend Architecture

<cite>
**Referenced Files in This Document**
- [main.tsx](file://frontend/src/main.tsx)
- [App.tsx](file://frontend/src/App.tsx)
- [contexts.ts](file://frontend/src/context/contexts.ts)
- [AuthContext.tsx](file://frontend/src/context/AuthContext.tsx)
- [ThemeContext.tsx](file://frontend/src/context/ThemeContext.tsx)
- [useAuth.ts](file://frontend/src/hooks/useAuth.ts)
- [useTheme.ts](file://frontend/src/hooks/useTheme.ts)
- [AppRouter.tsx](file://frontend/src/routes/AppRouter.tsx)
- [MainLayout.tsx](file://frontend/src/layouts/MainLayout.tsx)
- [apiClient.ts](file://frontend/src/services/apiClient.ts)
- [authService.ts](file://frontend/src/services/authService.ts)
- [cloudService.ts](file://frontend/src/services/cloudService.ts)
- [systemService.ts](file://frontend/src/services/systemService.ts)
- [ErrorBoundary.tsx](file://frontend/src/components/common/ErrorBoundary.tsx)
- [SplashLoader.tsx](file://frontend/src/components/common/SplashLoader.tsx)
- [index.css](file://frontend/src/styles/index.css)
- [package.json](file://frontend/package.json)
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
This document explains the CloudX frontend architecture, focusing on the React application bootstrap from main.tsx through App.tsx, context-based state management with AuthContext and ThemeContext, custom hooks for authentication and theme, routing via AppRouter, layout patterns using MainLayout, and the service layer for API communication. It also covers Google Drive-inspired UI design principles, responsive behavior, accessibility considerations, integration with Tailwind CSS, Recharts, and Lucide icons, as well as performance optimization techniques, error boundary implementation, and loading states management.

## Project Structure
The frontend is a Vite + React 19 + TypeScript project organized by feature areas:
- Entry and root composition: main.tsx, App.tsx
- Contexts and hooks: context/, hooks/
- Routing and layout: routes/, layouts/
- Pages: pages/
- Services: services/ (API clients)
- Shared components: components/common/
- Types: types/
- Styles: styles/ (Tailwind CSS configuration and animations)

```mermaid
graph TB
A["main.tsx"] --> B["App.tsx"]
B --> C["ThemeProvider"]
B --> D["AuthProvider"]
B --> E["BrowserRouter"]
E --> F["AppRouter"]
F --> G["MainLayout"]
G --> H["Pages"]
H --> I["Recharts Visualizations"]
G --> J["Lucide Icons"]
D --> K["authService"]
G --> L["cloudService"]
K --> M["apiClient"]
L --> M
```

**Diagram sources**
- [main.tsx:1-11](file://frontend/src/main.tsx#L1-L11)
- [App.tsx:1-27](file://frontend/src/App.tsx#L1-L27)
- [AppRouter.tsx:1-27](file://frontend/src/routes/AppRouter.tsx#L1-L27)
- [MainLayout.tsx:1-610](file://frontend/src/layouts/MainLayout.tsx#L1-L610)
- [apiClient.ts:1-72](file://frontend/src/services/apiClient.ts#L1-L72)
- [authService.ts:1-50](file://frontend/src/services/authService.ts#L1-L50)
- [cloudService.ts:1-215](file://frontend/src/services/cloudService.ts#L1-L215)

**Section sources**
- [main.tsx:1-11](file://frontend/src/main.tsx#L1-L11)
- [App.tsx:1-27](file://frontend/src/App.tsx#L1-L27)
- [package.json:1-45](file://frontend/package.json#L1-L45)

## Core Components
- Application bootstrap: main.tsx renders the React tree inside StrictMode and mounts App.tsx.
- Root composition: App.tsx wraps the app with ErrorBoundary, ThemeProvider, AuthProvider, BrowserRouter, and AppRouter. It also shows a SplashLoader during initial boot.
- Context providers:
  - ThemeContext manages light/dark mode persistence and DOM class toggling.
  - AuthContext manages user session, sign-in/sign-up/sign-out, activity feed, and error handling.
- Custom hooks:
  - useAuth provides typed access to AuthContext.
  - useTheme provides typed access to ThemeContext.
- Routing: AppRouter defines all top-level routes and nests them under MainLayout.
- Layout: MainLayout implements a Google Drive-inspired sidebar, top search bar, mobile drawer, storage summary, and workspace area.
- Service layer: apiClient centralizes Axios configuration, token injection, and error normalization; authService, cloudService, and systemService encapsulate domain endpoints.

**Section sources**
- [main.tsx:1-11](file://frontend/src/main.tsx#L1-L11)
- [App.tsx:1-27](file://frontend/src/App.tsx#L1-L27)
- [contexts.ts:1-25](file://frontend/src/context/contexts.ts#L1-L25)
- [AuthContext.tsx:1-116](file://frontend/src/context/AuthContext.tsx#L1-L116)
- [ThemeContext.tsx:1-51](file://frontend/src/context/ThemeContext.tsx#L1-L51)
- [useAuth.ts:1-11](file://frontend/src/hooks/useAuth.ts#L1-L11)
- [useTheme.ts:1-11](file://frontend/src/hooks/useTheme.ts#L1-L11)
- [AppRouter.tsx:1-27](file://frontend/src/routes/AppRouter.tsx#L1-L27)
- [MainLayout.tsx:1-610](file://frontend/src/layouts/MainLayout.tsx#L1-L610)
- [apiClient.ts:1-72](file://frontend/src/services/apiClient.ts#L1-L72)
- [authService.ts:1-50](file://frontend/src/services/authService.ts#L1-L50)
- [cloudService.ts:1-215](file://frontend/src/services/cloudService.ts#L1-L215)
- [systemService.ts:1-43](file://frontend/src/services/systemService.ts#L1-L43)

## Architecture Overview
The frontend follows a layered architecture:
- Presentation layer: React components and pages
- Layout and navigation: MainLayout and AppRouter
- State layer: Context providers (Auth, Theme) and custom hooks
- Data layer: Service modules that call a centralized Axios client
- Styling and UX: Tailwind CSS, CSS animations, Lucide icons, Recharts

```mermaid
graph TB
subgraph "Presentation"
P1["Pages"]
P2["Common Components"]
end
subgraph "Navigation & Layout"
R["AppRouter"]
L["MainLayout"]
end
subgraph "State"
AC["AuthContext"]
TC["ThemeContext"]
HA["useAuth"]
HT["useTheme"]
end
subgraph "Data"
S1["authService"]
S2["cloudService"]
S3["systemService"]
ACli["apiClient"]
end
P1 --> R
R --> L
L --> P1
P2 --> L
AC --> HA
TC --> HT
S1 --> ACli
S2 --> ACli
S3 --> ACli
AC --> S1
L --> S2
```

**Diagram sources**
- [AppRouter.tsx:1-27](file://frontend/src/routes/AppRouter.tsx#L1-L27)
- [MainLayout.tsx:1-610](file://frontend/src/layouts/MainLayout.tsx#L1-L610)
- [AuthContext.tsx:1-116](file://frontend/src/context/AuthContext.tsx#L1-L116)
- [ThemeContext.tsx:1-51](file://frontend/src/context/ThemeContext.tsx#L1-L51)
- [useAuth.ts:1-11](file://frontend/src/hooks/useAuth.ts#L1-L11)
- [useTheme.ts:1-11](file://frontend/src/hooks/useTheme.ts#L1-L11)
- [authService.ts:1-50](file://frontend/src/services/authService.ts#L1-L50)
- [cloudService.ts:1-215](file://frontend/src/services/cloudService.ts#L1-L215)
- [systemService.ts:1-43](file://frontend/src/services/systemService.ts#L1-L43)
- [apiClient.ts:1-72](file://frontend/src/services/apiClient.ts#L1-L72)

## Detailed Component Analysis

### Bootstrap and Root Composition
- main.tsx initializes the React root and mounts App within StrictMode.
- App.tsx composes global providers and routing:
  - ErrorBoundary wraps everything for crash resilience.
  - ThemeProvider sets dark/light mode and persists it.
  - AuthProvider initializes session refresh and exposes auth actions.
  - BrowserRouter enables declarative routing.
  - AppRouter renders page content under MainLayout.
  - SplashLoader displays an animated brand intro until boot completes.

```mermaid
sequenceDiagram
participant Boot as "main.tsx"
participant App as "App.tsx"
participant Router as "AppRouter.tsx"
participant Layout as "MainLayout.tsx"
participant Pages as "Pages"
Boot->>App : Render <App />
App->>App : Initialize splash state
App->>Router : Render <AppRouter />
Router->>Layout : Wrap children in <MainLayout>
Layout->>Pages : Render matched route component
App-->>Boot : SplashLoader finishes -> hide
```

**Diagram sources**
- [main.tsx:1-11](file://frontend/src/main.tsx#L1-L11)
- [App.tsx:1-27](file://frontend/src/App.tsx#L1-L27)
- [AppRouter.tsx:1-27](file://frontend/src/routes/AppRouter.tsx#L1-L27)
- [MainLayout.tsx:1-610](file://frontend/src/layouts/MainLayout.tsx#L1-L610)

**Section sources**
- [main.tsx:1-11](file://frontend/src/main.tsx#L1-L11)
- [App.tsx:1-27](file://frontend/src/App.tsx#L1-L27)
- [SplashLoader.tsx:1-104](file://frontend/src/components/common/SplashLoader.tsx#L1-L104)

### Context-Based State Management

#### AuthContext and Authentication Flow
- AuthProvider holds user, activities, submission state, and errors.
- On mount, if a session hint exists, it attempts to refresh the session and load recent activities.
- signIn/signUp set the in-memory access token via authService, persist a session hint, and refresh activities.
- signOut clears local state and removes the session hint.
- useAuth provides typed access to the context.

```mermaid
flowchart TD
Start(["Mount AuthProvider"]) --> CheckHint{"Session hint present?"}
CheckHint --> |Yes| Refresh["authService.refresh()"]
Refresh --> SetUser["Set user + refreshActivities()"]
CheckHint --> |No| Idle["Idle"]
SignIn["signIn(input)"] --> CallLogin["authService.login()"]
CallLogin --> SetToken["setAccessToken(token)"]
SetToken --> PersistHint["localStorage hint = '1'"]
PersistHint --> LoadActivities["refreshActivities()"]
SignOut["signOut()"] --> Logout["authService.logout()"]
Logout --> ClearState["Clear user, activities, hint"]
```

**Diagram sources**
- [AuthContext.tsx:1-116](file://frontend/src/context/AuthContext.tsx#L1-L116)
- [authService.ts:1-50](file://frontend/src/services/authService.ts#L1-L50)
- [apiClient.ts:1-72](file://frontend/src/services/apiClient.ts#L1-L72)

**Section sources**
- [AuthContext.tsx:1-116](file://frontend/src/context/AuthContext.tsx#L1-L116)
- [useAuth.ts:1-11](file://frontend/src/hooks/useAuth.ts#L1-L11)
- [authService.ts:1-50](file://frontend/src/services/authService.ts#L1-L50)

#### ThemeContext and Theme Management
- ThemeProvider reads persisted theme or defaults to light, applies the .dark class to the document root, and persists changes.
- useTheme provides typed access to mode and setters.

```mermaid
flowchart TD
Init(["Initialize ThemeProvider"]) --> ReadStorage["Read localStorage theme"]
ReadStorage --> ApplyClass["Toggle .dark on documentElement"]
ApplyClass --> Persist["Write theme to localStorage"]
Toggle["toggleTheme()"] --> UpdateState["Update mode state"]
UpdateState --> ApplyClass
```

**Diagram sources**
- [ThemeContext.tsx:1-51](file://frontend/src/context/ThemeContext.tsx#L1-L51)

**Section sources**
- [ThemeContext.tsx:1-51](file://frontend/src/context/ThemeContext.tsx#L1-L51)
- [useTheme.ts:1-11](file://frontend/src/hooks/useTheme.ts#L1-L11)

### Routing Structure with AppRouter
- AppRouter uses react-router-dom Routes to map paths to page components.
- All routes are wrapped by MainLayout for consistent navigation and header.
- A catch-all route redirects unknown paths to a 404 page.

```mermaid
graph LR
R["AppRouter"] --> O["OverviewPage (/)"]
R --> F["FilesPage (/files)"]
R --> C["CloudsPage (/clouds)"]
R --> A["AnalyticsPage (/analytics)"]
R --> AI["AssistantPage (/ai)"]
R --> AR["ArchitecturePage (/architecture)"]
R --> N["NotFoundPage (/404)"]
R --> X["* -> Navigate to /404"]
```

**Diagram sources**
- [AppRouter.tsx:1-27](file://frontend/src/routes/AppRouter.tsx#L1-L27)

**Section sources**
- [AppRouter.tsx:1-27](file://frontend/src/routes/AppRouter.tsx#L1-L27)

### Layout Patterns with MainLayout
- MainLayout implements:
  - Desktop left sidebar with navigation groups and provider links
  - Mobile slide-over drawer with overlay
  - Top search bar with keyboard shortcut (⌘K) to open command palette
  - Storage usage summary computed from connected clouds
  - Workspace area for page content
- Uses Lucide icons and Tailwind utility classes for styling.
- Integrates AuthModal and CommandPalette.

```mermaid
classDiagram
class MainLayout {
+children
+renderSidebarContent(onNavigate)
+mobileOpen
+authModalOpen
+newMenuOpen
+filesExpanded
+cloudsExpanded
+paletteOpen
+sidebarConnections
}
class NavLink
class Link
class ThemeToggle
class AuthModal
class CommandPalette
MainLayout --> NavLink : "uses"
MainLayout --> Link : "uses"
MainLayout --> ThemeToggle : "renders"
MainLayout --> AuthModal : "renders"
MainLayout --> CommandPalette : "renders"
```

**Diagram sources**
- [MainLayout.tsx:1-610](file://frontend/src/layouts/MainLayout.tsx#L1-L610)

**Section sources**
- [MainLayout.tsx:1-610](file://frontend/src/layouts/MainLayout.tsx#L1-L610)

### Service Layer Architecture for API Communication
- apiClient:
  - Centralized Axios instance with base URL, timeout, credentials, and JSON headers.
  - Request interceptor injects Authorization Bearer token from in-memory store.
  - Response interceptor normalizes errors into a unified shape.
- authService:
  - Encapsulates register, login, refresh, logout, getMe, and getActivity endpoints.
  - Sets access token after successful auth flows.
- cloudService:
  - Handles connections, quotas, analytics, OAuth URLs, file operations, uploads with progress, downloads, and metadata queries.
- systemService:
  - Aggregates health, readiness, and system info, including parallel fetching for platform snapshots.

```mermaid
sequenceDiagram
participant UI as "UI Component"
participant CS as "cloudService"
participant AC as "apiClient"
participant BE as "Backend API"
UI->>CS : listUnifiedFiles(params)
CS->>AC : GET /files?params
AC->>BE : HTTP request with Authorization
BE-->>AC : JSON response
AC-->>CS : Normalized data
CS-->>UI : UnifiedFilesResponse
```

**Diagram sources**
- [cloudService.ts:1-215](file://frontend/src/services/cloudService.ts#L1-L215)
- [apiClient.ts:1-72](file://frontend/src/services/apiClient.ts#L1-L72)

**Section sources**
- [apiClient.ts:1-72](file://frontend/src/services/apiClient.ts#L1-L72)
- [authService.ts:1-50](file://frontend/src/services/authService.ts#L1-L50)
- [cloudService.ts:1-215](file://frontend/src/services/cloudService.ts#L1-L215)
- [systemService.ts:1-43](file://frontend/src/services/systemService.ts#L1-L43)

### Google Drive-Inspired UI Design Principles
- Clean, minimal sidebar with grouped navigation similar to Google Drive.
- Prominent “+ New” action button with contextual menu items.
- Provider brand icons and labels for quick access to specific clouds.
- Sticky top search bar with keyboard shortcut hint.
- Storage usage indicator at the bottom of the sidebar.

**Section sources**
- [MainLayout.tsx:1-610](file://frontend/src/layouts/MainLayout.tsx#L1-L610)

### Responsive Design Patterns
- Desktop: fixed left sidebar with scrollable content.
- Mobile: hidden sidebar replaced by a slide-over drawer with backdrop and close control.
- Header includes a hamburger toggle for mobile navigation.
- Max-width constraints and padding adjustments for larger screens.

**Section sources**
- [MainLayout.tsx:1-610](file://frontend/src/layouts/MainLayout.tsx#L1-L610)

### Accessibility Considerations
- Semantic roles and labels:
  - Navigation landmarks and aria-labels for sidebar and search input.
  - Menu roles for dropdown actions.
  - Keyboard shortcuts announced visually and functionally.
- Focus management:
  - Focus rings on interactive elements.
  - Close buttons with clear labels.
- Motion preferences:
  - Animations disabled when prefers-reduced-motion is enabled.

**Section sources**
- [MainLayout.tsx:1-610](file://frontend/src/layouts/MainLayout.tsx#L1-L610)
- [index.css:1-83](file://frontend/src/styles/index.css#L1-L83)

### Integration with Tailwind CSS, Recharts, and Lucide Icons
- Tailwind CSS:
  - Imported via index.css with @import "tailwindcss".
  - Dark mode variant configured with @custom-variant.
  - Base styles and animations defined for brand transitions.
- Recharts:
  - Declared as a dependency for visualizations used across analytics and overview pages.
- Lucide Icons:
  - Used throughout MainLayout and common components for consistent iconography.

**Section sources**
- [index.css:1-83](file://frontend/src/styles/index.css#L1-L83)
- [package.json:1-45](file://frontend/package.json#L1-L45)
- [MainLayout.tsx:1-610](file://frontend/src/layouts/MainLayout.tsx#L1-L610)

### Performance Optimization Techniques
- In-memory access token avoids unnecessary re-fetching and keeps requests fast.
- Axios timeout prevents hanging requests; upload/download endpoints increase timeouts where needed.
- Parallel fetching in systemService reduces total latency for snapshot data.
- Memoization in contexts minimizes re-renders.
- CSS animations respect reduced motion preferences.

**Section sources**
- [apiClient.ts:1-72](file://frontend/src/services/apiClient.ts#L1-L72)
- [systemService.ts:1-43](file://frontend/src/services/systemService.ts#L1-L43)
- [AuthContext.tsx:1-116](file://frontend/src/context/AuthContext.tsx#L1-L116)
- [ThemeContext.tsx:1-51](file://frontend/src/context/ThemeContext.tsx#L1-L51)
- [index.css:1-83](file://frontend/src/styles/index.css#L1-L83)

### Error Boundary Implementation
- ErrorBoundary catches rendering errors and presents a friendly recovery UI with reload option.
- Wrapped around the entire app to protect against unhandled exceptions.

**Section sources**
- [ErrorBoundary.tsx:1-63](file://frontend/src/components/common/ErrorBoundary.tsx#L1-L63)
- [App.tsx:1-27](file://frontend/src/App.tsx#L1-L27)

### Loading States Management
- SplashLoader animates brand logo and text, then fades out after a configurable duration.
- App tracks boot state to show/hide the splash screen.
- Services expose progress callbacks for long-running uploads.

**Section sources**
- [SplashLoader.tsx:1-104](file://frontend/src/components/common/SplashLoader.tsx#L1-L104)
- [App.tsx:1-27](file://frontend/src/App.tsx#L1-L27)
- [cloudService.ts:1-215](file://frontend/src/services/cloudService.ts#L1-L215)

## Dependency Analysis
Key dependencies and their roles:
- React and ReactDOM: UI framework and DOM rendering.
- react-router-dom: Declarative routing and navigation.
- axios: HTTP client with interceptors and error normalization.
- lucide-react: Icon library used across the UI.
- recharts: Charting library for analytics and insights.
- tailwindcss: Utility-first CSS framework for styling and dark mode variants.

```mermaid
graph TB
D1["react"] --> U["UI Components"]
D2["react-dom"] --> U
D3["react-router-dom"] --> R["Routing"]
D4["axios"] --> S["Services"]
D5["lucide-react"] --> I["Icons"]
D6["recharts"] --> V["Visualizations"]
D7["tailwindcss"] --> T["Styling"]
U --> R
R --> S
S --> D4
U --> I
U --> V
U --> T
```

**Diagram sources**
- [package.json:1-45](file://frontend/package.json#L1-L45)

**Section sources**
- [package.json:1-45](file://frontend/package.json#L1-L45)

## Performance Considerations
- Use memoization in contexts to avoid unnecessary re-renders.
- Keep network requests efficient with timeouts and proper error normalization.
- Prefer parallel fetching for independent data (e.g., system snapshot).
- Respect user preferences for reduced motion to improve perceived performance.
- Avoid heavy computations in render paths; offload to services or workers where applicable.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Network errors:
  - apiClient normalizes errors into a consistent structure with status codes and messages.
  - Ensure backend is reachable and CORS/credentials are correctly configured.
- Authentication issues:
  - Verify accessToken is set after login/register/refresh.
  - Session hint must be present for auto-refresh on mount.
- Rendering errors:
  - ErrorBoundary will display a recovery UI; reload the application to recover.
- Theme not applying:
  - Confirm .dark class is toggled on documentElement and localStorage contains a valid theme value.

**Section sources**
- [apiClient.ts:1-72](file://frontend/src/services/apiClient.ts#L1-L72)
- [AuthContext.tsx:1-116](file://frontend/src/context/AuthContext.tsx#L1-L116)
- [ErrorBoundary.tsx:1-63](file://frontend/src/components/common/ErrorBoundary.tsx#L1-L63)
- [ThemeContext.tsx:1-51](file://frontend/src/context/ThemeContext.tsx#L1-L51)

## Conclusion
CloudX’s frontend is structured around a clean separation of concerns: presentation, layout/navigation, state via contexts, and a robust service layer backed by a centralized Axios client. The Google Drive-inspired UI emphasizes clarity and familiarity, while responsive patterns and accessibility features ensure broad usability. Tailwind CSS, Recharts, and Lucide integrate seamlessly to deliver a modern, performant experience. With error boundaries, loading states, and thoughtful performance optimizations, the application remains resilient and user-friendly.

[No sources needed since this section summarizes without analyzing specific files]