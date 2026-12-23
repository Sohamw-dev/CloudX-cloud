# Testing Strategy

<cite>
**Referenced Files in This Document**
- [backend/vitest.config.ts](file://backend/vitest.config.ts)
- [frontend/vite.config.ts](file://frontend/vite.config.ts)
- [backend/package.json](file://backend/package.json)
- [frontend/package.json](file://frontend/package.json)
- [backend/src/app.ts](file://backend/src/app.ts)
- [backend/src/server.ts](file://backend/src/server.ts)
- [backend/tests/integration/auth.test.ts](file://backend/tests/integration/auth.test.ts)
- [backend/tests/integration/analytics.test.ts](file://backend/tests/integration/analytics.test.ts)
- [backend/tests/unit/providerContract.test.ts](file://backend/tests/unit/providerContract.test.ts)
- [backend/tests/unit/models.test.ts](file://backend/tests/unit/models.test.ts)
- [frontend/src/tests/setup.ts](file://frontend/src/tests/setup.ts)
- [frontend/src/tests/ThemeToggle.test.tsx](file://frontend/src/tests/ThemeToggle.test.tsx)
- [frontend/src/tests/FilesWorkspace.test.tsx](file://frontend/src/tests/FilesWorkspace.test.tsx)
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
This document defines the comprehensive testing strategy for CloudX across backend and frontend. It covers unit, integration, and component tests; Vitest configuration; Supertest usage for API testing; jsdom setup for React components; provider contracts; OAuth flows; authentication; file operations; analytics endpoints; mocking strategies; database testing approaches; test data management; organization and naming conventions; coverage requirements; continuous integration; isolation; and debugging techniques. The goal is to provide a clear, actionable guide that ensures reliable, maintainable, and fast tests.

## Project Structure
CloudX uses a monorepo-style structure with separate backend and frontend packages. Each package has its own Vitest configuration and test directories:
- Backend tests live under backend/tests with unit and integration subfolders.
- Frontend tests live under frontend/src/tests and use jsdom via Vite/Vitest.

```mermaid
graph TB
subgraph "Backend"
B_Vit["backend/vitest.config.ts"]
B_Pkg["backend/package.json"]
B_App["backend/src/app.ts"]
B_Srv["backend/src/server.ts"]
B_IntAuth["backend/tests/integration/auth.test.ts"]
B_IntAna["backend/tests/integration/analytics.test.ts"]
B_UnitProv["backend/tests/unit/providerContract.test.ts"]
B_UnitModels["backend/tests/unit/models.test.ts"]
end
subgraph "Frontend"
F_Vit["frontend/vite.config.ts"]
F_Setup["frontend/src/tests/setup.ts"]
F_Theme["frontend/src/tests/ThemeToggle.test.tsx"]
F_Files["frontend/src/tests/FilesWorkspace.test.tsx"]
end
B_Vit --> B_IntAuth
B_Vit --> B_IntAna
B_Vit --> B_UnitProv
B_Vit --> B_UnitModels
B_App --> B_IntAuth
B_App --> B_IntAna
B_Srv --> B_App
F_Vit --> F_Setup
F_Vit --> F_Theme
F_Vit --> F_Files
```

**Diagram sources**
- [backend/vitest.config.ts:1-10](file://backend/vitest.config.ts#L1-L10)
- [frontend/vite.config.ts:1-23](file://frontend/vite.config.ts#L1-L23)
- [backend/src/app.ts:15-41](file://backend/src/app.ts#L15-L41)
- [backend/src/server.ts:1-51](file://backend/src/server.ts#L1-L51)
- [backend/tests/integration/auth.test.ts:1-209](file://backend/tests/integration/auth.test.ts#L1-L209)
- [backend/tests/integration/analytics.test.ts:1-141](file://backend/tests/integration/analytics.test.ts#L1-L141)
- [backend/tests/unit/providerContract.test.ts:1-80](file://backend/tests/unit/providerContract.test.ts#L1-L80)
- [backend/tests/unit/models.test.ts:1-84](file://backend/tests/unit/models.test.ts#L1-L84)
- [frontend/src/tests/setup.ts:1-29](file://frontend/src/tests/setup.ts#L1-L29)
- [frontend/src/tests/ThemeToggle.test.tsx:1-41](file://frontend/src/tests/ThemeToggle.test.tsx#L1-L41)
- [frontend/src/tests/FilesWorkspace.test.tsx:1-255](file://frontend/src/tests/FilesWorkspace.test.tsx#L1-L255)

**Section sources**
- [backend/vitest.config.ts:1-10](file://backend/vitest.config.ts#L1-L10)
- [frontend/vite.config.ts:1-23](file://frontend/vite.config.ts#L1-L23)
- [backend/package.json:1-60](file://backend/package.json#L1-L60)
- [frontend/package.json:1-45](file://frontend/package.json#L1-L45)

## Core Components
- Backend test runner: Vitest configured for Node environment, global includes, and mock clearing.
- Frontend test runner: Vitest configured for jsdom, setup files, and global includes.
- Express app factory: createApp enables shared middleware between runtime and tests without binding a port.
- Supertest: Used to send HTTP requests against the in-memory Express app for integration tests.
- Provider contract tests: Validate BaseCloudProvider behavior and ProviderRegistry resolution.
- Model validation tests: Ensure Mongoose schemas validate correctly and sensitive fields are hidden by default.
- Frontend component tests: Use @testing-library/react with jsdom to assert UI interactions and state changes.

Key responsibilities:
- Unit tests verify isolated logic (providers, models, utilities).
- Integration tests exercise full request/response cycles through the Express app.
- Component tests render React trees, simulate user actions, and assert DOM and side effects.

**Section sources**
- [backend/vitest.config.ts:1-10](file://backend/vitest.config.ts#L1-L10)
- [frontend/vite.config.ts:1-23](file://frontend/vite.config.ts#L1-L23)
- [backend/src/app.ts:15-41](file://backend/src/app.ts#L15-L41)
- [backend/tests/unit/providerContract.test.ts:1-80](file://backend/tests/unit/providerContract.test.ts#L1-L80)
- [backend/tests/unit/models.test.ts:1-84](file://backend/tests/unit/models.test.ts#L1-L84)
- [frontend/src/tests/ThemeToggle.test.tsx:1-41](file://frontend/src/tests/ThemeToggle.test.tsx#L1-L41)
- [frontend/src/tests/FilesWorkspace.test.tsx:1-255](file://frontend/src/tests/FilesWorkspace.test.tsx#L1-L255)

## Architecture Overview
The testing architecture separates concerns by environment and layer:
- Backend: Node-based Vitest runs integration tests against an Express app created via createApp. Supertest issues HTTP requests. External services are mocked or stubbed.
- Frontend: jsdom-based Vitest renders React components using @testing-library/react. Global mocks and polyfills are provided via setup.ts.

```mermaid
sequenceDiagram
participant Test as "Vitest Test"
participant App as "Express App (createApp)"
participant Routes as "API Routes"
participant Services as "Services"
participant DB as "Database/Mocks"
participant Ext as "External APIs"
Test->>App : "HTTP Request (Supertest)"
App->>Routes : "Dispatch route"
Routes->>Services : "Call service logic"
Services->>DB : "Query/Update (Mongoose or in-memory)"
Services->>Ext : "OAuth / Cloud APIs (mocked)"
Ext-->>Services : "Mocked responses"
DB-->>Services : "Documents or mock results"
Services-->>Routes : "Business result"
Routes-->>App : "Response payload"
App-->>Test : "HTTP Response"
```

**Diagram sources**
- [backend/src/app.ts:15-41](file://backend/src/app.ts#L15-L41)
- [backend/tests/integration/auth.test.ts:1-209](file://backend/tests/integration/auth.test.ts#L1-L209)
- [backend/tests/integration/analytics.test.ts:1-141](file://backend/tests/integration/analytics.test.ts#L1-L141)

## Detailed Component Analysis

### Backend Vitest Configuration
- Environment: node
- Globals: disabled
- Include pattern: tests/**/*.test.ts
- Mocks: cleared automatically per test

Recommendations:
- Keep environment-specific config minimal and explicit.
- Use clearMocks to avoid cross-test contamination.
- Add coverage thresholds if needed via Vitest coverage options.

**Section sources**
- [backend/vitest.config.ts:1-10](file://backend/vitest.config.ts#L1-L10)

### Frontend Vitest Configuration
- Environment: jsdom
- Setup file: src/tests/setup.ts
- Globals: disabled
- Include pattern: src/tests/**/*.test.{ts,tsx}
- Mocks: cleared automatically per test

Setup file responsibilities:
- Import jest-dom matchers for Vitest.
- Cleanup after each test.
- Polyfill window.matchMedia and ResizeObserver.

**Section sources**
- [frontend/vite.config.ts:1-23](file://frontend/vite.config.ts#L1-L23)
- [frontend/src/tests/setup.ts:1-29](file://frontend/src/tests/setup.ts#L1-L29)

### Supertest Usage for API Testing
Integration tests construct an Express app via createApp and issue HTTP requests using Supertest. Tests cover:
- Authentication flows: register, login, refresh cookie, logout, protected routes.
- Analytics endpoints: summary aggregation, quota reporting, duplicate detection.
- Provider OAuth flows: URL generation and callback handling.

Patterns:
- Provide minimal env via parseEnv for deterministic behavior.
- Stub external fetch calls for OAuth and cloud APIs when necessary.
- Use agent for cookie-aware sessions where required.

```mermaid
flowchart TD
Start(["Start Integration Test"]) --> BuildApp["Create Express app via createApp"]
BuildApp --> SendReq["Send HTTP request with Supertest"]
SendReq --> RouteHandler["Route handler invokes service"]
RouteHandler --> ServiceLogic["Service performs business logic"]
ServiceLogic --> ExternalCalls{"External calls?"}
ExternalCalls --> |Yes| MockFetch["Use vi.stubGlobal('fetch', ...)"]
ExternalCalls --> |No| DBAccess["Query/update models"]
MockFetch --> ReturnResp["Return JSON response"]
DBAccess --> ReturnResp
ReturnResp --> Assert["Assert status, body, headers"]
Assert --> End(["End Test"])
```

**Diagram sources**
- [backend/tests/integration/auth.test.ts:1-209](file://backend/tests/integration/auth.test.ts#L1-L209)
- [backend/tests/integration/analytics.test.ts:1-141](file://backend/tests/integration/analytics.test.ts#L1-L141)

**Section sources**
- [backend/tests/integration/auth.test.ts:1-209](file://backend/tests/integration/auth.test.ts#L1-L209)
- [backend/tests/integration/analytics.test.ts:1-141](file://backend/tests/integration/analytics.test.ts#L1-L141)

### Provider Contracts and Registry
Tests ensure:
- BaseCloudProvider cannot be instantiated directly.
- Capability enforcement returns appropriate error codes for unimplemented features.
- ProviderRegistry registers adapters and resolves them by key.
- Honest integration status reporting based on environment configuration.

```mermaid
classDiagram
class BaseCloudProvider {
+getProviderInfo()
+getStorageQuota(ctx)
+renameFile(ctx, id, name)
}
class TestCloudProvider {
}
class ProviderRegistry {
+register(adapter)
+has(key) bool
+get(key) BaseCloudProvider
+listDescriptors(env) Array
}
TestCloudProvider --|> BaseCloudProvider : "extends"
ProviderRegistry --> BaseCloudProvider : "manages"
```

**Diagram sources**
- [backend/tests/unit/providerContract.test.ts:1-80](file://backend/tests/unit/providerContract.test.ts#L1-L80)

**Section sources**
- [backend/tests/unit/providerContract.test.ts:1-80](file://backend/tests/unit/providerContract.test.ts#L1-L80)

### Database Testing Approaches
Model tests validate schema definitions and security defaults:
- UserModel hides passwordHash by default.
- ConnectedCloudAccountModel hides encrypted tokens by default.
- FileMetadataModel, ActivityLogModel, AIProcessingJobModel, UserPreferenceModel all validate successfully with expected fields.

Best practices:
- Use real Mongoose models to validate schema constraints.
- Assert select options for sensitive fields.
- Keep test data minimal and deterministic.

**Section sources**
- [backend/tests/unit/models.test.ts:1-84](file://backend/tests/unit/models.test.ts#L1-L84)

### Authentication Flow Testing
Integration tests cover:
- Registration with weak password rejection.
- Duplicate registration rejection.
- Login returning JWT and setting refresh cookie.
- Protected /auth/me endpoint requiring Authorization header.
- Preference updates and activity log retrieval.
- Refresh endpoint rotating access token.
- Logout clearing refresh cookie.

```mermaid
sequenceDiagram
participant Client as "Supertest Agent"
participant API as "Auth Routes"
participant Service as "AuthService"
participant Models as "In-Memory Models"
participant Log as "Activity Logs"
Client->>API : "POST /api/v1/auth/register"
API->>Service : "Register user"
Service->>Models : "Create user"
Models-->>Service : "User doc"
Service-->>API : "JWT + user"
API-->>Client : "201 Created"
Client->>API : "POST /api/v1/auth/login"
API->>Service : "Authenticate"
Service->>Models : "Find user"
Models-->>Service : "User doc"
Service-->>API : "JWT + refresh cookie"
API-->>Client : "200 OK"
Client->>API : "GET /api/v1/auth/me"
API->>Service : "Get profile"
Service-->>API : "User + preferences"
API-->>Client : "200 OK"
Client->>API : "PATCH /api/v1/auth/preferences"
API->>Service : "Update preferences"
Service->>Models : "Save preferences"
Models-->>Service : "Updated"
Service->>Log : "Record activity"
Log-->>Service : "Logged"
Service-->>API : "Preferences"
API-->>Client : "200 OK"
Client->>API : "POST /api/v1/auth/refresh"
API->>Service : "Rotate access token"
Service-->>API : "New JWT"
API-->>Client : "200 OK"
Client->>API : "POST /api/v1/auth/logout"
API->>Service : "Clear refresh cookie"
Service->>Log : "Record activity"
Log-->>Service : "Logged"
Service-->>API : "Success"
API-->>Client : "200 OK"
```

**Diagram sources**
- [backend/tests/integration/auth.test.ts:1-209](file://backend/tests/integration/auth.test.ts#L1-L209)

**Section sources**
- [backend/tests/integration/auth.test.ts:1-209](file://backend/tests/integration/auth.test.ts#L1-L209)

### Analytics Endpoints and Cross-Provider Aggregation
Integration tests verify:
- Honest unavailable quotas when no accounts are connected.
- Live quota aggregation, type distribution, largest files, and duplicate groups without pooling.
- OAuth URL generation and callback handling for Google Drive and Dropbox.
- Mocking fetch for OAuth token endpoints and provider APIs.

```mermaid
flowchart TD
A["Start Analytics Test"] --> B["Create app with configured env"]
B --> C["Stub global fetch for OAuth and provider APIs"]
C --> D["Request OAuth URL for Google Drive"]
D --> E["Handle callback with code and state"]
E --> F["Request OAuth URL for Dropbox"]
F --> G["Handle callback with code and state"]
G --> H["GET /api/v1/analytics/summary"]
H --> I["Aggregate quotas, files, duplicates"]
I --> J["Assert totals, largest files, duplicate groups"]
J --> K["Cleanup stores and globals"]
```

**Diagram sources**
- [backend/tests/integration/analytics.test.ts:1-141](file://backend/tests/integration/analytics.test.ts#L1-L141)

**Section sources**
- [backend/tests/integration/analytics.test.ts:1-141](file://backend/tests/integration/analytics.test.ts#L1-L141)

### Frontend Component Testing Patterns
Component tests demonstrate:
- Theme toggle behavior and DOM class updates.
- Sidebar variant with aria-pressed state.
- Unified Cloud Explorer rendering across providers.
- Folder selection, duplicate warnings, and upload flows.
- Rename and delete confirmation modals.
- Honest guidance for iCloud sync folder authorization.

```mermaid
flowchart TD
Start(["Render Component"]) --> Interact["Fire events (click, change)"]
Interact --> AssertDOM["Assert DOM classes, attributes, text"]
AssertDOM --> AssertSideEffects["Assert service calls and state changes"]
AssertSideEffects --> Cleanup["Cleanup and restore mocks"]
Cleanup --> End(["End Test"])
```

**Diagram sources**
- [frontend/src/tests/ThemeToggle.test.tsx:1-41](file://frontend/src/tests/ThemeToggle.test.tsx#L1-L41)
- [frontend/src/tests/FilesWorkspace.test.tsx:1-255](file://frontend/src/tests/FilesWorkspace.test.tsx#L1-L255)

**Section sources**
- [frontend/src/tests/ThemeToggle.test.tsx:1-41](file://frontend/src/tests/ThemeToggle.test.tsx#L1-L41)
- [frontend/src/tests/FilesWorkspace.test.tsx:1-255](file://frontend/src/tests/FilesWorkspace.test.tsx#L1-L255)

## Dependency Analysis
Testing dependencies are declared in package manifests:
- Backend: vitest, supertest, @types/supertest, tsx, typescript.
- Frontend: vitest, jsdom, @testing-library/jest-dom, @testing-library/react.

```mermaid
graph LR
subgraph "Backend Dev Dependencies"
BV["vitest"]
ST["supertest"]
TST["@types/supertest"]
TSX["tsx"]
TS["typescript"]
end
subgraph "Frontend Dev Dependencies"
FV["vitest"]
JS["jsdom"]
JSDOM["@testing-library/jest-dom"]
RTL["@testing-library/react"]
end
BV --> ST
ST --> TST
FV --> JS
FV --> JSDOM
FV --> RTL
```

**Diagram sources**
- [backend/package.json:1-60](file://backend/package.json#L1-L60)
- [frontend/package.json:1-45](file://frontend/package.json#L1-L45)

**Section sources**
- [backend/package.json:1-60](file://backend/package.json#L1-L60)
- [frontend/package.json:1-45](file://frontend/package.json#L1-L45)

## Performance Considerations
- Keep integration tests focused and minimal to reduce flakiness and runtime.
- Prefer in-memory models or lightweight mocks over real databases when possible.
- Use vi.unstubAllGlobals and cleanup to prevent global pollution.
- Avoid heavy network calls; mock external APIs deterministically.
- Leverage clearMocks to reset module-level mocks between tests.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Missing polyfills in jsdom: Ensure setup.ts includes matchMedia and ResizeObserver mocks.
- Stale globals: Call vi.unstubAllGlobals in afterEach hooks for integration tests.
- Cookie handling: Use Supertest agent for session-aware flows like login/refresh/logout.
- Provider capability errors: Expect NOT_IMPLEMENTED or PROVIDER_CAPABILITY_UNSUPPORTED codes for unimplemented methods.
- Sensitive field exposure: Verify schema select options hide passwordHash and encrypted tokens.

**Section sources**
- [frontend/src/tests/setup.ts:1-29](file://frontend/src/tests/setup.ts#L1-L29)
- [backend/tests/integration/analytics.test.ts:1-141](file://backend/tests/integration/analytics.test.ts#L1-L141)
- [backend/tests/unit/providerContract.test.ts:1-80](file://backend/tests/unit/providerContract.test.ts#L1-L80)
- [backend/tests/unit/models.test.ts:1-84](file://backend/tests/unit/models.test.ts#L1-L84)

## Conclusion
CloudX’s testing strategy combines Vitest for both Node and jsdom environments, Supertest for API integration, and @testing-library/react for component testing. Provider contracts, OAuth flows, authentication, file operations, and analytics endpoints are covered with deterministic mocks and in-memory models. Clear organization, naming conventions, and isolation practices ensure reliability. Continuous integration should run backend and frontend test suites independently, enforce coverage thresholds, and fail on regressions. Debugging relies on targeted assertions, global cleanup, and minimal, focused tests.

[No sources needed since this section summarizes without analyzing specific files]