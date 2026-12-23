# Application Setup & Bootstrap

<cite>
**Referenced Files in This Document**
- [main.tsx](file://frontend/src/main.tsx)
- [App.tsx](file://frontend/src/App.tsx)
- [index.html](file://frontend/index.html)
- [vite.config.ts](file://frontend/vite.config.ts)
- [tsconfig.json](file://frontend/tsconfig.json)
- [package.json](file://frontend/package.json)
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
This document explains how the CloudX frontend application is bootstrapped and configured. It covers React 19 initialization from main.tsx using createRoot, StrictMode configuration, and component tree mounting; the root App component that composes ErrorBoundary, AuthProvider, ThemeProvider, and routing; the HTML entry point; Vite development server and build settings; TypeScript configuration; CSS import patterns; environment variable handling; API proxy configuration; and the development workflow.

## Project Structure
The frontend project is a modern React + TypeScript application built with Vite. The bootstrap flow starts at index.html, which loads the module entry point main.tsx. main.tsx creates a React 19 root and mounts the App component tree under StrictMode. App.tsx composes global providers and routing. Styles are centralized in a single CSS file imported by main.tsx. Build and dev tooling are defined in vite.config.ts and package.json, while TypeScript behavior is controlled by tsconfig.json.

```mermaid
graph TB
A["index.html"] --> B["src/main.tsx"]
B --> C["src/App.tsx"]
C --> D["components/common/ErrorBoundary"]
C --> E["context/AuthContext"]
C --> F["context/ThemeContext"]
C --> G["routes/AppRouter"]
B --> H["styles/index.css"]
```

**Diagram sources**
- [index.html:1-18](file://frontend/index.html#L1-L18)
- [main.tsx:1-11](file://frontend/src/main.tsx#L1-L11)
- [App.tsx:1-27](file://frontend/src/App.tsx#L1-L27)
- [index.css:1-83](file://frontend/src/styles/index.css#L1-L83)

**Section sources**
- [index.html:1-18](file://frontend/index.html#L1-L18)
- [main.tsx:1-11](file://frontend/src/main.tsx#L1-L11)
- [App.tsx:1-27](file://frontend/src/App.tsx#L1-L27)
- [index.css:1-83](file://frontend/src/styles/index.css#L1-L83)

## Core Components
- Entry point (React 19): main.tsx uses createRoot to render the App component inside StrictMode and imports global styles.
- Root component: App.tsx wraps the UI with ErrorBoundary, ThemeProvider, AuthProvider, and BrowserRouter, then renders AppRouter. It also shows a SplashLoader during initial boot.
- Global styles: index.css sets up Tailwind, dark mode variants, base typography, and custom animations.

Key responsibilities:
- Initialization and mounting: main.tsx
- Provider composition and routing: App.tsx
- Styling and theme base: index.css

**Section sources**
- [main.tsx:1-11](file://frontend/src/main.tsx#L1-L11)
- [App.tsx:1-27](file://frontend/src/App.tsx#L1-L27)
- [index.css:1-83](file://frontend/src/styles/index.css#L1-L83)

## Architecture Overview
The frontend follows a layered architecture:
- HTML shell provides the DOM mount point and metadata.
- React bootstrap initializes the app and applies strict checks.
- Providers supply authentication state, theming, and error boundaries.
- Router manages page navigation.
- Vite handles dev server, asset bundling, and proxying API calls.

```mermaid
graph TB
subgraph "Browser"
HTML["index.html"]
JS["main.tsx"]
APP["App.tsx"]
ROUTER["AppRouter"]
PROVIDERS["ErrorBoundary / ThemeProvider / AuthProvider"]
STYLES["index.css"]
end
subgraph "Vite Dev Server"
DEV["Vite Server<br/>port 5173"]
PROXY["Proxy '/api' -> backend"]
end
HTML --> JS
JS --> APP
APP --> PROVIDERS
APP --> ROUTER
JS --> STYLES
DEV --> |Serves assets| HTML
DEV --> |Proxies requests| PROXY
```

**Diagram sources**
- [index.html:1-18](file://frontend/index.html#L1-L18)
- [main.tsx:1-11](file://frontend/src/main.tsx#L1-L11)
- [App.tsx:1-27](file://frontend/src/App.tsx#L1-L27)
- [vite.config.ts:1-24](file://frontend/vite.config.ts#L1-L24)
- [index.css:1-83](file://frontend/src/styles/index.css#L1-L83)

## Detailed Component Analysis

### Bootstrap Flow: main.tsx
- Uses React 19 createRoot to obtain a root instance for the #root element.
- Renders App inside StrictMode to enable additional development-time checks.
- Imports global styles from index.css.

```mermaid
sequenceDiagram
participant Browser as "Browser"
participant HTML as "index.html"
participant Main as "main.tsx"
participant React as "React 19 createRoot"
participant App as "App.tsx"
Browser->>HTML : Load page
HTML-->>Main : Import module
Main->>React : createRoot("#root")
React-->>Main : root instance
Main->>App : Render <StrictMode><App/></StrictMode>
App-->>Browser : UI rendered
```

**Diagram sources**
- [index.html:1-18](file://frontend/index.html#L1-L18)
- [main.tsx:1-11](file://frontend/src/main.tsx#L1-L11)
- [App.tsx:1-27](file://frontend/src/App.tsx#L1-L27)

**Section sources**
- [main.tsx:1-11](file://frontend/src/main.tsx#L1-L11)

### Root Component: App.tsx
- Wraps the entire application in ErrorBoundary for resilient error handling.
- Provides ThemeProvider for theme context.
- Provides AuthProvider for authentication context.
- Enables client-side routing via BrowserRouter and renders AppRouter.
- Displays a SplashLoader until boot completes.

```mermaid
flowchart TD
Start(["App Mount"]) --> WrapError["Wrap with ErrorBoundary"]
WrapError --> Theme["Provide ThemeContext"]
Theme --> Auth["Provide AuthContext"]
Auth --> Router["Enable BrowserRouter"]
Router --> Routes["Render AppRouter"]
Router --> Splash{"isBooting?"}
Splash --> |Yes| ShowSplash["Show SplashLoader"]
Splash --> |No| HideSplash["Hide SplashLoader"]
ShowSplash --> End(["Ready"])
HideSplash --> End
```

**Diagram sources**
- [App.tsx:1-27](file://frontend/src/App.tsx#L1-L27)

**Section sources**
- [App.tsx:1-27](file://frontend/src/App.tsx#L1-L27)

### HTML Entry Point: index.html
- Declares meta tags, title, and favicon.
- Contains the #root div where React mounts.
- Loads the application module script from /src/main.tsx.

**Section sources**
- [index.html:1-18](file://frontend/index.html#L1-L18)

### Vite Configuration: Development Server, Proxy, and Tests
- Plugins: @vitejs/plugin-react and Tailwind CSS integration.
- Dev server: port 5173.
- Proxy: forwards /api requests to http://localhost:5001 with changeOrigin enabled.
- Test runner: Vitest configured with jsdom environment and setup file.

```mermaid
flowchart TD
Client["Browser Requests /api/*"] --> Vite["Vite Dev Server :5173"]
Vite --> Proxy["Proxy Rule '/api' -> 'http://localhost:5001'"]
Proxy --> Backend["Backend API"]
```

**Diagram sources**
- [vite.config.ts:1-24](file://frontend/vite.config.ts#L1-L24)

**Section sources**
- [vite.config.ts:1-24](file://frontend/vite.config.ts#L1-L24)

### TypeScript Configuration
- Target ES2022, module ESNext, JSX react-jsx.
- Strict mode enabled with noUnusedLocals and noUnusedParameters.
- Module resolution set to bundler; isolatedModules on.
- Types include vite/client for Vite-generated types.
- Includes only src directory.

**Section sources**
- [tsconfig.json:1-22](file://frontend/tsconfig.json#L1-L22)

### CSS Import Patterns and Global Styling
- Single global stylesheet imported in main.tsx.
- Tailwind is imported via @import "tailwindcss".
- Dark mode variant defined with a custom variant selector.
- Base layer sets color scheme, font stack, and body transitions.
- Custom keyframes and utility classes define brand animations and respect prefers-reduced-motion.

**Section sources**
- [index.css:1-83](file://frontend/src/styles/index.css#L1-L83)
- [main.tsx:1-11](file://frontend/src/main.tsx#L1-L11)

### Environment Variables Handling
- No .env or VITE_ variables are referenced in the frontend source files analyzed here.
- For adding environment-specific values, use Vite’s supported pattern of importing import.meta.env.* in modules.
- Keep secrets out of the frontend; sensitive configuration belongs to the backend.

[No sources needed since this section provides general guidance]

### API Proxy Configuration for Development
- All API calls should be made to relative paths starting with /api.
- Vite proxies these requests to the backend running at http://localhost:5001.
- Ensure the backend is started before running the dev server so proxy targets are reachable.

**Section sources**
- [vite.config.ts:1-24](file://frontend/vite.config.ts#L1-L24)

### Development Workflow
- Scripts available in package.json:
  - dev: start Vite dev server
  - typecheck: run TypeScript check without emitting
  - build: typecheck then build production bundle
  - preview: serve the built output locally
  - lint: run ESLint over src
  - test / test:watch: run Vitest tests

Recommended steps:
1. Start backend service on port 5001.
2. Run npm run dev to launch Vite on port 5173.
3. Use npm run typecheck and npm run lint before committing.
4. Run npm run test to execute unit/integration tests.
5. Use npm run build and npm run preview to validate production output.

**Section sources**
- [package.json:1-45](file://frontend/package.json#L1-L45)

## Dependency Analysis
High-level dependency relationships among bootstrap components and tooling:

```mermaid
graph LR
HTML["index.html"] --> MAIN["main.tsx"]
MAIN --> APP["App.tsx"]
APP --> EB["ErrorBoundary"]
APP --> THEME["ThemeProvider"]
APP --> AUTH["AuthProvider"]
APP --> ROUTER["BrowserRouter"]
ROUTER --> ROUTES["AppRouter"]
MAIN --> CSS["index.css"]
PKG["package.json scripts"] --> VITE["vite.config.ts"]
TS["tsconfig.json"] --> MAIN
```

**Diagram sources**
- [index.html:1-18](file://frontend/index.html#L1-L18)
- [main.tsx:1-11](file://frontend/src/main.tsx#L1-L11)
- [App.tsx:1-27](file://frontend/src/App.tsx#L1-L27)
- [index.css:1-83](file://frontend/src/styles/index.css#L1-L83)
- [package.json:1-45](file://frontend/package.json#L1-L45)
- [vite.config.ts:1-24](file://frontend/vite.config.ts#L1-L24)
- [tsconfig.json:1-22](file://frontend/tsconfig.json#L1-L22)

**Section sources**
- [package.json:1-45](file://frontend/package.json#L1-L45)
- [vite.config.ts:1-24](file://frontend/vite.config.ts#L1-L24)
- [tsconfig.json:1-22](file://frontend/tsconfig.json#L1-L22)

## Performance Considerations
- Keep provider overhead minimal; wrap only what needs context access.
- Prefer code splitting at route level (via AppRouter) to reduce initial bundle size.
- Use Vite’s production build optimizations; avoid heavy synchronous work during App bootstrap.
- Respect prefers-reduced-motion for animations to improve accessibility and perceived performance.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Blank screen after load:
  - Verify #root exists in index.html and main.tsx mounts to it.
  - Check browser console for errors; ErrorBoundary will catch component-level issues.
- Styles not applied:
  - Ensure index.css is imported in main.tsx and Tailwind is configured in vite.config.ts.
- API calls fail in development:
  - Confirm backend is running on port 5001 and Vite proxy rule for /api is active.
- Type errors:
  - Run npm run typecheck to surface TypeScript issues early.
- Tests failing:
  - Ensure Vitest environment is jsdom and setup file path matches vite.config.ts.

**Section sources**
- [index.html:1-18](file://frontend/index.html#L1-L18)
- [main.tsx:1-11](file://frontend/src/main.tsx#L1-L11)
- [vite.config.ts:1-24](file://frontend/vite.config.ts#L1-L24)
- [tsconfig.json:1-22](file://frontend/tsconfig.json#L1-L22)

## Conclusion
CloudX’s frontend is bootstrapped with React 19 and Vite, providing a clean separation between initialization, provider composition, and routing. The HTML shell mounts the React root, main.tsx configures StrictMode and global styles, and App.tsx composes essential providers and routes. Vite’s dev server and proxy simplify local development against the backend, while TypeScript and Tailwind ensure strong typing and consistent styling. Following the documented workflow and troubleshooting tips will help you develop, test, and deploy confidently.