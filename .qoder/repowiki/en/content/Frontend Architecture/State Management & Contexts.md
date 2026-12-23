# State Management & Contexts

<cite>
**Referenced Files in This Document**
- [AuthContext.tsx](file://frontend/src/context/AuthContext.tsx)
- [ThemeContext.tsx](file://frontend/src/context/ThemeContext.tsx)
- [contexts.ts](file://frontend/src/context/contexts.ts)
- [useAuth.ts](file://frontend/src/hooks/useAuth.ts)
- [useTheme.ts](file://frontend/src/hooks/useTheme.ts)
- [authService.ts](file://frontend/src/services/authService.ts)
- [apiClient.ts](file://frontend/src/services/apiClient.ts)
- [cloudx.ts](file://frontend/src/types/cloudx.ts)
- [ErrorBoundary.tsx](file://frontend/src/components/common/ErrorBoundary.tsx)
- [App.tsx](file://frontend/src/App.tsx)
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
This document explains the CloudX frontend state management built with React Context API. It covers:
- Authentication state via AuthContext, including login, registration, session refresh, and activity retrieval.
- Theme state via ThemeContext for dark/light mode with persistent preferences.
- Custom hooks useAuth and useTheme for safe context access.
- Context composition patterns in contexts.ts.
- Error handling strategies within contexts and integration points with backend services.
- Performance optimizations such as memoization and stable callbacks.

## Project Structure
The relevant files are organized under the frontend source tree:
- Context providers live in src/context.
- Custom hooks live in src/hooks.
- Services encapsulate HTTP calls and token handling in src/services.
- Shared types are defined in src/types.
- App.tsx composes providers around the router.

```mermaid
graph TB
subgraph "Providers"
A["AuthProvider<br/>src/context/AuthContext.tsx"]
B["ThemeProvider<br/>src/context/ThemeContext.tsx"]
end
subgraph "Hooks"
C["useAuth<br/>src/hooks/useAuth.ts"]
D["useTheme<br/>src/hooks/useTheme.ts"]
end
subgraph "Services"
E["authService<br/>src/services/authService.ts"]
F["apiClient<br/>src/services/apiClient.ts"]
end
subgraph "Types"
G["cloudx types<br/>src/types/cloudx.ts"]
end
subgraph "Composition"
H["App.tsx<br/>src/App.tsx"]
end
H --> B
H --> A
A --> E
E --> F
C --> A
D --> B
A --> G
E --> G
```

**Diagram sources**
- [App.tsx:1-27](file://frontend/src/App.tsx#L1-L27)
- [AuthContext.tsx:1-116](file://frontend/src/context/AuthContext.tsx#L1-L116)
- [ThemeContext.tsx:1-51](file://frontend/src/context/ThemeContext.tsx#L1-L51)
- [useAuth.ts:1-11](file://frontend/src/hooks/useAuth.ts#L1-L11)
- [useTheme.ts:1-11](file://frontend/src/hooks/useTheme.ts#L1-L11)
- [authService.ts:1-50](file://frontend/src/services/authService.ts#L1-L50)
- [apiClient.ts](file://frontend/src/services/apiClient.ts)
- [cloudx.ts:1-256](file://frontend/src/types/cloudx.ts#L1-L256)

**Section sources**
- [App.tsx:1-27](file://frontend/src/App.tsx#L1-L27)

## Core Components
- AuthProvider manages user session, activities, submission states, and errors. It persists a simple session hint to localStorage and refreshes the session on mount if present.
- ThemeProvider manages theme mode, applies it to the DOM, and persists the preference to localStorage.
- contexts.ts defines shared types and React contexts for both auth and theme.
- useAuth and useTheme provide typed access to their respective contexts with safety checks.

Key responsibilities:
- AuthContext: sign-in, sign-up, sign-out, refresh, activity fetch, error clearing, and session persistence hints.
- ThemeContext: toggle/set theme, persist selection, apply CSS class to root element.

**Section sources**
- [AuthContext.tsx:1-116](file://frontend/src/context/AuthContext.tsx#L1-L116)
- [ThemeContext.tsx:1-51](file://frontend/src/context/ThemeContext.tsx#L1-L51)
- [contexts.ts:1-25](file://frontend/src/context/contexts.ts#L1-L25)
- [useAuth.ts:1-11](file://frontend/src/hooks/useAuth.ts#L1-L11)
- [useTheme.ts:1-11](file://frontend/src/hooks/useTheme.ts#L1-L11)

## Architecture Overview
The application composes providers at the root level. The router is wrapped by both ThemeProvider and AuthProvider. Components consume context through custom hooks. Authentication flows call authService, which sets access tokens via apiClient and returns payloads used to update context state.

```mermaid
sequenceDiagram
participant UI as "Components"
participant Hook as "useAuth / useTheme"
participant AuthCtx as "AuthProvider"
participant ThemeCtx as "ThemeProvider"
participant Svc as "authService"
participant Api as "apiClient"
participant BE as "Backend API"
UI->>Hook : read context values
Hook-->>UI : user, activities, isSubmitting, error, etc.
UI->>AuthCtx : signIn(input)
AuthCtx->>Svc : login(input)
Svc->>Api : POST /auth/login
Api->>BE : HTTP request
BE-->>Api : { accessToken, user }
Api-->>Svc : payload
Svc->>Api : setAccessToken(token)
Svc-->>AuthCtx : payload
AuthCtx->>AuthCtx : setUser(user), refreshActivities()
AuthCtx-->>UI : updated state
UI->>ThemeCtx : toggleTheme()
ThemeCtx->>ThemeCtx : setModeState(...)
ThemeCtx->>ThemeCtx : applyThemeToDom(mode)
ThemeCtx-->>UI : updated theme
```

**Diagram sources**
- [AuthContext.tsx:40-98](file://frontend/src/context/AuthContext.tsx#L40-L98)
- [authService.ts:10-34](file://frontend/src/services/authService.ts#L10-L34)
- [apiClient.ts](file://frontend/src/services/apiClient.ts)
- [ThemeContext.tsx:33-47](file://frontend/src/context/ThemeContext.tsx#L33-L47)

## Detailed Component Analysis

### AuthContext Implementation
- State fields: user, activities, isSubmitting, error.
- Session persistence: uses a localStorage flag to trigger session refresh on mount.
- Actions:
  - signIn: calls authService.login, sets user, persists session hint, refreshes activities, handles errors.
  - signUp: similar flow with register endpoint.
  - signOut: calls logout, clears local state and session hint.
  - clearError: resets error state.
  - refreshActivities: fetches recent activity list.
- Memoization: value object is created with useMemo; actions are wrapped in useCallback.

```mermaid
flowchart TD
Start(["Mount Provider"]) --> CheckHint{"localStorage has session hint?"}
CheckHint --> |Yes| Refresh["authService.refresh()"]
Refresh --> SetUser["setUser(user)"]
SetUser --> LoadActivities["refreshActivities()"]
CheckHint --> |No| Idle["Idle"]
LoadActivities --> Idle
Idle --> SignIn["signIn(input)"]
SignIn --> CallLogin["authService.login(input)"]
CallLogin --> PersistHint["Set session hint"]
PersistHint --> UpdateUser["setUser(user)"]
UpdateUser --> LoadActivities
LoadActivities --> Done(["Ready"])
```

**Diagram sources**
- [AuthContext.tsx:25-38](file://frontend/src/context/AuthContext.tsx#L25-L38)
- [AuthContext.tsx:40-61](file://frontend/src/context/AuthContext.tsx#L40-L61)
- [AuthContext.tsx:16-23](file://frontend/src/context/AuthContext.tsx#L16-L23)

**Section sources**
- [AuthContext.tsx:1-116](file://frontend/src/context/AuthContext.tsx#L1-L116)

### ThemeContext Implementation
- Initial theme resolution:
  - On first run, writes a migration flag and defaults to light.
  - Reads persisted theme from localStorage; falls back to light.
- DOM application: toggles a 'dark' class on the root element.
- Persistence: writes current mode to localStorage on change.
- Exposed API: mode, toggleTheme, setTheme.

```mermaid
flowchart TD
Init(["Initialize Theme"]) --> ReadStorage["Read localStorage"]
ReadStorage --> HasFlag{"Migration flag set?"}
HasFlag --> |No| Migrate["Set migration flag + default 'light'"]
HasFlag --> |Yes| UseSaved["Use saved or default 'light'"]
Migrate --> Apply["applyThemeToDom(mode)"]
UseSaved --> Apply
Apply --> Render(["Render with theme"])
Render --> Toggle["toggleTheme()"]
Toggle --> Update["setModeState(newMode)"]
Update --> Persist["Write to localStorage"]
Persist --> Apply
```

**Diagram sources**
- [ThemeContext.tsx:7-17](file://frontend/src/context/ThemeContext.tsx#L7-L17)
- [ThemeContext.tsx:19-22](file://frontend/src/context/ThemeContext.tsx#L19-L22)
- [ThemeContext.tsx:33-47](file://frontend/src/context/ThemeContext.tsx#L33-L47)

**Section sources**
- [ThemeContext.tsx:1-51](file://frontend/src/context/ThemeContext.tsx#L1-L51)

### Context Composition (contexts.ts)
- Defines shared types:
  - ThemeMode: 'dark' | 'light'.
  - ThemeContextValue: mode, toggleTheme, setTheme.
  - AuthContextValue: user, activities, isSubmitting, error, clearError, signIn, signUp, signOut.
- Creates React contexts for both themes and auth.

These types ensure consistent contracts between providers and consumers.

**Section sources**
- [contexts.ts:1-25](file://frontend/src/context/contexts.ts#L1-L25)

### Custom Hooks: useAuth and useTheme
- useAuth: reads AuthContext and throws if not inside AuthProvider.
- useTheme: reads ThemeContext and throws if not inside ThemeProvider.

These hooks centralize context consumption and enforce correct usage.

**Section sources**
- [useAuth.ts:1-11](file://frontend/src/hooks/useAuth.ts#L1-L11)
- [useTheme.ts:1-11](file://frontend/src/hooks/useTheme.ts#L1-L11)

### Service Integration and Token Management
- authService exposes:
  - register, login, refresh, logout, getMe, getActivity.
- Token handling:
  - After successful login/register/refresh, authService calls setAccessToken(token) on apiClient.
  - Logout clears the access token.
- Activity fetching:
  - AuthContext.refreshActivities calls authService.getActivity and updates context state.

```mermaid
sequenceDiagram
participant AC as "AuthProvider"
participant AS as "authService"
participant AP as "apiClient"
participant BE as "Backend API"
AC->>AS : login({ email, password })
AS->>AP : POST /auth/login
AP->>BE : HTTP request
BE-->>AP : { accessToken, user }
AP-->>AS : response
AS->>AP : setAccessToken(accessToken)
AS-->>AC : { user, accessToken }
AC->>AC : setUser(user), refreshActivities()
```

**Diagram sources**
- [authService.ts:10-34](file://frontend/src/services/authService.ts#L10-L34)
- [apiClient.ts](file://frontend/src/services/apiClient.ts)

**Section sources**
- [authService.ts:1-50](file://frontend/src/services/authService.ts#L1-L50)

### Error Handling and Boundaries
- AuthContext:
  - Normalizes errors from authService into a string message and stores in error state.
  - Provides clearError to reset error state.
  - Handles failures gracefully during refresh and activity loading.
- ErrorBoundary:
  - Catches rendering errors and shows a user-friendly message with reload option.
- Composition:
  - App wraps everything in ErrorBoundary, then ThemeProvider, then AuthProvider.

```mermaid
flowchart TD
Throw(["Component throws"]) --> EB["ErrorBoundary.getDerivedStateFromError"]
EB --> Show["Render error UI"]
Show --> Reload["User clicks Reload"]
Reload --> WindowReload["window.location.reload()"]
```

**Diagram sources**
- [ErrorBoundary.tsx:13-62](file://frontend/src/components/common/ErrorBoundary.tsx#L13-L62)

**Section sources**
- [AuthContext.tsx:52-58](file://frontend/src/context/AuthContext.tsx#L52-L58)
- [ErrorBoundary.tsx:1-63](file://frontend/src/components/common/ErrorBoundary.tsx#L1-L63)
- [App.tsx:1-27](file://frontend/src/App.tsx#L1-L27)

## Dependency Analysis
- Providers depend on:
  - AuthContext depends on authService and types.
  - ThemeContext depends only on React and localStorage.
- Services depend on:
  - authService depends on apiClient for HTTP and token management.
- Types define contracts for user, activity, and API errors.

```mermaid
graph LR
AuthContext["AuthContext.tsx"] --> authService["authService.ts"]
authService --> apiClient["apiClient.ts"]
AuthContext --> types["cloudx.ts"]
ThemeContext["ThemeContext.tsx"] --> types
useAuth["useAuth.ts"] --> AuthContext
useTheme["useTheme.ts"] --> ThemeContext
App["App.tsx"] --> ThemeContext
App --> AuthContext
```

**Diagram sources**
- [AuthContext.tsx:1-116](file://frontend/src/context/AuthContext.tsx#L1-L116)
- [authService.ts:1-50](file://frontend/src/services/authService.ts#L1-L50)
- [apiClient.ts](file://frontend/src/services/apiClient.ts)
- [cloudx.ts:1-256](file://frontend/src/types/cloudx.ts#L1-L256)
- [ThemeContext.tsx:1-51](file://frontend/src/context/ThemeContext.tsx#L1-L51)
- [useAuth.ts:1-11](file://frontend/src/hooks/useAuth.ts#L1-L11)
- [useTheme.ts:1-11](file://frontend/src/hooks/useTheme.ts#L1-L11)
- [App.tsx:1-27](file://frontend/src/App.tsx#L1-L27)

**Section sources**
- [AuthContext.tsx:1-116](file://frontend/src/context/AuthContext.tsx#L1-L116)
- [authService.ts:1-50](file://frontend/src/services/authService.ts#L1-L50)
- [ThemeContext.tsx:1-51](file://frontend/src/context/ThemeContext.tsx#L1-L51)
- [contexts.ts:1-25](file://frontend/src/context/contexts.ts#L1-L25)
- [useAuth.ts:1-11](file://frontend/src/hooks/useAuth.ts#L1-L11)
- [useTheme.ts:1-11](file://frontend/src/hooks/useTheme.ts#L1-L11)
- [App.tsx:1-27](file://frontend/src/App.tsx#L1-L27)

## Performance Considerations
- Memoization:
  - AuthContext.value is memoized with useMemo to avoid unnecessary re-renders.
  - All actions are wrapped in useCallback to keep referential stability.
- Local storage reads/writes:
  - ThemeContext reads once on initialization and writes on mode changes.
  - AuthContext reads session hint once on mount and writes on sign-in/sign-up/sign-out.
- Network requests:
  - Activities are fetched after authentication actions to minimize redundant calls.
- Best practices:
  - Keep context values minimal and derived where possible.
  - Avoid heavy computations inside render paths; move to effects or memoized values.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Sign-in fails:
  - Check error state exposed by AuthContext and normalize messages from authService.
  - Verify that authService.login correctly calls apiClient and sets access token.
- Session not restored:
  - Ensure localStorage contains the session hint key and that AuthContext useEffect runs refresh on mount.
- Theme not applied:
  - Confirm ThemeContext useEffect applies the 'dark' class to the root element.
  - Verify localStorage contains a valid theme value.
- Rendering errors:
  - ErrorBoundary will catch and display an error UI; use the reload action to recover.

**Section sources**
- [AuthContext.tsx:52-58](file://frontend/src/context/AuthContext.tsx#L52-L58)
- [authService.ts:16-34](file://frontend/src/services/authService.ts#L16-L34)
- [ThemeContext.tsx:33-47](file://frontend/src/context/ThemeContext.tsx#L33-L47)
- [ErrorBoundary.tsx:13-62](file://frontend/src/components/common/ErrorBoundary.tsx#L13-L62)

## Conclusion
CloudX’s frontend state management leverages React Context for both authentication and theming. AuthProvider coordinates session lifecycle and integrates with authService for token management and activity retrieval. ThemeProvider persists and applies theme preferences efficiently. Custom hooks provide safe access to context values, while ErrorBoundary ensures resilient rendering. The design emphasizes clarity, performance, and maintainability through memoization, stable callbacks, and well-defined contracts in contexts.ts.

[No sources needed since this section summarizes without analyzing specific files]