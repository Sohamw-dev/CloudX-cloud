# System Architecture

<cite>
**Referenced Files in This Document**
- [app.ts](file://backend/src/app.ts)
- [server.ts](file://backend/src/server.ts)
- [index.ts](file://backend/src/routes/index.ts)
- [BaseCloudProvider.ts](file://backend/src/providers/BaseCloudProvider.ts)
- [ProviderRegistry.ts](file://backend/src/providers/ProviderRegistry.ts)
- [unifiedFiles.service.ts](file://backend/src/services/unifiedFiles.service.ts)
- [cloudOAuth.service.ts](file://backend/src/services/cloudOAuth.service.ts)
- [errorHandler.ts](file://backend/src/middleware/errorHandler.ts)
- [logger.ts](file://backend/src/config/logger.ts)
- [AppRouter.tsx](file://frontend/src/routes/AppRouter.tsx)
- [App.tsx](file://frontend/src/App.tsx)
- [main.tsx](file://frontend/src/main.tsx)
- [apiClient.ts](file://frontend/src/services/apiClient.ts)
- [AuthContext.tsx](file://frontend/src/context/AuthContext.tsx)
- [SYSTEM_ARCHITECTURE.md](file://docs/architecture/SYSTEM_ARCHITECTURE.md)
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
This document describes CloudX’s system architecture, focusing on the Express backend, React frontend, MongoDB, Redis, and external cloud providers. It explains the layered backend pattern (middleware → routes → controllers → services → models/providers), the component-based frontend structure (components, contexts, hooks, services, routing), and key design patterns including the adapter pattern for cloud providers, registry-based provider discovery, and capability gating. It also documents system boundaries, data flows for file listing and OAuth connection, integration points with external APIs, and cross-cutting concerns such as security, logging, error handling, and monitoring.

## Project Structure
The repository is organized into a backend and a frontend:
- Backend: Express application with structured layers for configuration, middleware, routes, controllers, services, models, providers, utilities, and tests.
- Frontend: React application using Vite, with components, pages, layouts, contexts, hooks, services, types, and tests.
- Documentation: A high-level architecture specification describing system boundaries, database schemas, API endpoints, Docker deployment, and roadmap.

```mermaid
graph TB
subgraph "Frontend"
FE_Main["frontend/src/main.tsx"]
FE_App["frontend/src/App.tsx"]
FE_Router["frontend/src/routes/AppRouter.tsx"]
FE_API["frontend/src/services/apiClient.ts"]
FE_Auth["frontend/src/context/AuthContext.tsx"]
end
subgraph "Backend"
BE_Server["backend/src/server.ts"]
BE_App["backend/src/app.ts"]
BE_Routes["backend/src/routes/index.ts"]
BE_Error["backend/src/middleware/errorHandler.ts"]
BE_Logger["backend/src/config/logger.ts"]
BE_OAuth["backend/src/services/cloudOAuth.service.ts"]
BE_Files["backend/src/services/unifiedFiles.service.ts"]
BE_Providers["backend/src/providers/BaseCloudProvider.ts"]
BE_Reg["backend/src/providers/ProviderRegistry.ts"]
end
subgraph "Data & External"
DB_Mongo["MongoDB"]
Cache_Redis["Redis"]
Ext_Google["Google Drive API"]
Ext_OneDrive["Microsoft Graph API"]
Ext_Dropbox["Dropbox API"]
end
FE_Main --> FE_App
FE_App --> FE_Router
FE_Router --> FE_API
FE_API --> BE_Routes
BE_Server --> BE_App
BE_App --> BE_Routes
BE_Routes --> BE_Files
BE_Files --> BE_OAuth
BE_Files --> BE_Reg
BE_Reg --> BE_Providers
BE_App --> BE_Error
BE_App --> BE_Logger
BE_OAuth --> DB_Mongo
BE_OAuth --> Cache_Redis
BE_Files --> Ext_Google
BE_Files --> Ext_OneDrive
BE_Files --> Ext_Dropbox
```

**Diagram sources**
- [main.tsx](file://frontend/src/main.tsx)
- [App.tsx](file://frontend/src/App.tsx)
- [AppRouter.tsx](file://frontend/src/routes/AppRouter.tsx)
- [apiClient.ts](file://frontend/src/services/apiClient.ts)
- [server.ts](file://backend/src/server.ts)
- [app.ts](file://backend/src/app.ts)
- [index.ts](file://backend/src/routes/index.ts)
- [errorHandler.ts](file://backend/src/middleware/errorHandler.ts)
- [logger.ts](file://backend/src/config/logger.ts)
- [cloudOAuth.service.ts](file://backend/src/services/cloudOAuth.service.ts)
- [unifiedFiles.service.ts](file://backend/src/services/unifiedFiles.service.ts)
- [BaseCloudProvider.ts](file://backend/src/providers/BaseCloudProvider.ts)
- [ProviderRegistry.ts](file://backend/src/providers/ProviderRegistry.ts)

**Section sources**
- [SYSTEM_ARCHITECTURE.md](file://docs/architecture/SYSTEM_ARCHITECTURE.md)
- [server.ts](file://backend/src/server.ts)
- [app.ts](file://backend/src/app.ts)
- [index.ts](file://backend/src/routes/index.ts)
- [AppRouter.tsx](file://frontend/src/routes/AppRouter.tsx)
- [App.tsx](file://frontend/src/App.tsx)
- [main.tsx](file://frontend/src/main.tsx)

## Core Components
- Express application factory configures request ID, security headers, JSON parsing, Swagger docs, versioned API routes, not-found handling, and centralized error handling.
- Server bootstrap connects to MongoDB and Redis, creates the app, listens on a port, and implements graceful shutdown with signal and unhandled rejection handling.
- Provider adapters define a common contract and capability flags; the registry discovers and exposes registered providers.
- Unified files service orchestrates multi-provider file listing, search, sorting, pagination, metadata sync, and duplicate checks.
- OAuth service manages PKCE state, authorization URLs, token exchange, encrypted token storage, refresh flow, quota sync, and activity logging.
- Frontend bootstraps React, wraps the app with providers, and uses a router to navigate between pages. The API client normalizes errors and attaches access tokens.

**Section sources**
- [app.ts](file://backend/src/app.ts)
- [server.ts](file://backend/src/server.ts)
- [BaseCloudProvider.ts](file://backend/src/providers/BaseCloudProvider.ts)
- [ProviderRegistry.ts](file://backend/src/providers/ProviderRegistry.ts)
- [unifiedFiles.service.ts](file://backend/src/services/unifiedFiles.service.ts)
- [cloudOAuth.service.ts](file://backend/src/services/cloudOAuth.service.ts)
- [AppRouter.tsx](file://frontend/src/routes/AppRouter.tsx)
- [App.tsx](file://frontend/src/App.tsx)
- [main.tsx](file://frontend/src/main.tsx)
- [apiClient.ts](file://frontend/src/services/apiClient.ts)

## Architecture Overview
CloudX follows a layered backend architecture and a component-based frontend architecture. The backend enforces middleware-first processing, route composition, controller/service orchestration, and provider abstraction via an adapter pattern. The frontend composes UI through components, shares global state via contexts, encapsulates logic in hooks, communicates with the backend via a typed API client, and navigates using React Router.

```mermaid
graph TB
Client["Browser SPA"] --> Nginx["Reverse Proxy / TLS"]
Nginx --> FE["React + Vite"]
Nginx --> BE["Express API"]
BE --> Mongo["MongoDB"]
BE --> Redis["Redis"]
BE --> GDrive["Google Drive API"]
BE --> OneDrive["Microsoft Graph API"]
BE --> Dropbox["Dropbox API"]
```

**Diagram sources**
- [SYSTEM_ARCHITECTURE.md](file://docs/architecture/SYSTEM_ARCHITECTURE.md)
- [server.ts](file://backend/src/server.ts)
- [app.ts](file://backend/src/app.ts)

## Detailed Component Analysis

### Backend Layered Architecture
The backend applies a strict layering:
- Middleware: Request ID injection, security headers, validation, and centralized error handling.
- Routes: Versioned routers aggregate domain routes (system, auth, clouds, files, analytics).
- Services: Business logic for authentication, OAuth, unified file operations, analytics, and assistant features.
- Models/Providers: Mongoose models store user, connection, file metadata, and audit logs; provider adapters implement the BaseCloudProvider contract.

```mermaid
flowchart TD
Req["HTTP Request"] --> MW["Middleware<br/>requestId, security, pinoHttp"]
MW --> RT["Routes<br/>/auth, /clouds, /files, /analytics"]
RT --> SVC["Services<br/>auth, oauth, unifiedFiles"]
SVC --> PROV["Providers<br/>BaseCloudProvider + Registry"]
PROV --> EXT["External Providers<br/>GDrive, OneDrive, Dropbox"]
SVC --> DB["Models<br/>Mongoose"]
SVC --> CACHE["Redis<br/>cache, queues, locks"]
RT --> ERR["Error Handler<br/>ApiError, ZodError"]
```

**Diagram sources**
- [app.ts](file://backend/src/app.ts)
- [index.ts](file://backend/src/routes/index.ts)
- [errorHandler.ts](file://backend/src/middleware/errorHandler.ts)
- [BaseCloudProvider.ts](file://backend/src/providers/BaseCloudProvider.ts)
- [ProviderRegistry.ts](file://backend/src/providers/ProviderRegistry.ts)
- [unifiedFiles.service.ts](file://backend/src/services/unifiedFiles.service.ts)
- [cloudOAuth.service.ts](file://backend/src/services/cloudOAuth.service.ts)

**Section sources**
- [app.ts](file://backend/src/app.ts)
- [index.ts](file://backend/src/routes/index.ts)
- [errorHandler.ts](file://backend/src/middleware/errorHandler.ts)

### Adapter Pattern and Capability Gating
Every cloud provider implements the BaseCloudProvider contract. Capabilities are declared explicitly and enforced before calling provider-specific methods. This ensures safe feature exposure and clear failure modes when a provider does not support a requested operation.

```mermaid
classDiagram
class BaseCloudProvider {
+providerKey
+displayName
+authProtocol
+capabilities
+getProviderInfo()
+assertCapability(capabilityName)
+listFiles(context, options)
+uploadFile(context, payload)
+downloadFile(context, fileId)
+deleteFile(context, fileId)
+renameFile(context, fileId, newName)
+createFolder(context, folderInput)
+getStorageQuota(context)
+searchFiles(context, queryOptions)
}
class GoogleDriveProvider
class OneDriveProvider
class DropboxProvider
class ICloudProvider
BaseCloudProvider <|-- GoogleDriveProvider
BaseCloudProvider <|-- OneDriveProvider
BaseCloudProvider <|-- DropboxProvider
BaseCloudProvider <|-- ICloudProvider
```

**Diagram sources**
- [BaseCloudProvider.ts](file://backend/src/providers/BaseCloudProvider.ts)
- [ProviderRegistry.ts](file://backend/src/providers/ProviderRegistry.ts)

**Section sources**
- [BaseCloudProvider.ts](file://backend/src/providers/BaseCloudProvider.ts)
- [ProviderRegistry.ts](file://backend/src/providers/ProviderRegistry.ts)

### Provider Registry and Discovery
The registry maintains a map of provider keys to adapter instances. It validates registration, provides retrieval by key, and enumerates descriptors that combine static configuration status with runtime capabilities. Planned providers appear without implementation until registered.

```mermaid
flowchart TD
Start(["Bootstrap"]) --> Register["Register Adapters<br/>GoogleDrive, OneDrive, Dropbox, iCloud"]
Register --> ListDesc["List Descriptors<br/>static config + capabilities"]
ListDesc --> Use["Use get(providerKey)<br/>for operations"]
Use --> End(["Adapter Ready"])
```

**Diagram sources**
- [ProviderRegistry.ts](file://backend/src/providers/ProviderRegistry.ts)

**Section sources**
- [ProviderRegistry.ts](file://backend/src/providers/ProviderRegistry.ts)

### Unified File Listing Flow
Unified file listing aggregates results across connected providers, supports filtering, searching, sorting, and pagination, and performs background metadata synchronization.

```mermaid
sequenceDiagram
participant FE as "Frontend"
participant API as "Express API"
participant Svc as "UnifiedFilesService"
participant OAuth as "cloudOAuthService"
participant Reg as "ProviderRegistry"
participant Prov as "Provider Adapter"
participant DB as "MongoDB"
FE->>API : GET /files?provider=all&q=&type=docs&sortBy=modifiedAt&page=1&pageSize=25
API->>Svc : listUnifiedCloudFiles(query, ownerKey)
Svc->>OAuth : listAllCloudConnections(ownerKey)
OAuth-->>Svc : connections[]
loop For each connected provider
Svc->>OAuth : getProviderAccessToken(providerKey, ownerKey)
OAuth-->>Svc : accessToken
Svc->>Reg : get(providerKey)
Reg-->>Svc : adapter
alt Search query present
Svc->>Prov : searchFiles(ctx, {q, pageSize})
else List
Svc->>Prov : listFiles(ctx, {folderId|folderPath, pageSize})
end
Prov-->>Svc : CloudListResult
Svc->>DB : upsert FileMetadata entries (background)
end
Svc->>Svc : filter, sort, paginate
Svc-->>API : UnifiedFilesResult
API-->>FE : { items, totalItems, page, totalPages, connectedProviders, providerErrors }
```

**Diagram sources**
- [unifiedFiles.service.ts](file://backend/src/services/unifiedFiles.service.ts)
- [cloudOAuth.service.ts](file://backend/src/services/cloudOAuth.service.ts)
- [ProviderRegistry.ts](file://backend/src/providers/ProviderRegistry.ts)
- [BaseCloudProvider.ts](file://backend/src/providers/BaseCloudProvider.ts)

**Section sources**
- [unifiedFiles.service.ts](file://backend/src/services/unifiedFiles.service.ts)

### OAuth Connection Flow
OAuth 2.0 with PKCE secures provider connections. The backend generates state and code verifier, stores ephemeral state, redirects to the provider, exchanges the code for tokens, encrypts them, persists connection records, and returns setup metadata.

```mermaid
sequenceDiagram
participant FE as "Frontend"
participant API as "Express API"
participant OAuth as "cloudOAuthService"
participant IdP as "Provider OAuth Server"
participant DB as "MongoDB"
participant Cache as "Redis"
FE->>API : GET /clouds/ : provider/connect
API->>OAuth : createOAuthAuthorizationUrl(provider, ownerKey)
OAuth->>Cache : SET oauth : state : <state> = {userId, provider, codeVerifier} EX 600
OAuth-->>API : { authorizationUrl, state }
API-->>FE : { authorizationUrl }
FE->>IdP : Redirect to consent screen
IdP-->>API : GET /clouds/ : provider/callback?code=...&state=...
API->>OAuth : completeOAuthCallback(provider, {code, state})
OAuth->>Cache : GETDEL oauth : state : <state>
OAuth->>IdP : POST token endpoint (code + code_verifier)
IdP-->>OAuth : { access_token, refresh_token, expires_in, scope }
OAuth->>OAuth : Encrypt tokens (AES-256-GCM)
OAuth->>DB : Upsert CloudConnection + ActivityLog
OAuth-->>API : ProviderSetupMetadata
API-->>FE : 302 Redirect to /clouds?status=connected
```

**Diagram sources**
- [cloudOAuth.service.ts](file://backend/src/services/cloudOAuth.service.ts)

**Section sources**
- [cloudOAuth.service.ts](file://backend/src/services/cloudOAuth.service.ts)

### Frontend Component-Based Architecture
The frontend composes the application shell with providers for theme and authentication, wraps routing inside a layout, and uses a typed API client for all backend calls. Error normalization centralizes error presentation.

```mermaid
graph TB
Main["main.tsx"] --> App["App.tsx"]
App --> Router["AppRouter.tsx"]
Router --> Pages["Pages<br/>Overview, Files, Clouds, Analytics, AI"]
Pages --> Services["services/*<br/>apiClient, authService, cloudService, systemService"]
App --> Contexts["contexts/*<br/>AuthContext, ThemeContext"]
Services --> API["apiClient.ts<br/>interceptors, normalizeApiError"]
```

**Diagram sources**
- [main.tsx](file://frontend/src/main.tsx)
- [App.tsx](file://frontend/src/App.tsx)
- [AppRouter.tsx](file://frontend/src/routes/AppRouter.tsx)
- [apiClient.ts](file://frontend/src/services/apiClient.ts)
- [AuthContext.tsx](file://frontend/src/context/AuthContext.tsx)

**Section sources**
- [AppRouter.tsx](file://frontend/src/routes/AppRouter.tsx)
- [App.tsx](file://frontend/src/App.tsx)
- [main.tsx](file://frontend/src/main.tsx)
- [apiClient.ts](file://frontend/src/services/apiClient.ts)
- [AuthContext.tsx](file://frontend/src/context/AuthContext.tsx)

## Dependency Analysis
The backend depends on environment configuration, secure logging, and persistence/cache clients. Routes depend on services and controllers. Services depend on provider adapters and models. The registry centralizes provider discovery. The frontend depends on the API client and context providers.

```mermaid
graph LR
AppTS["app.ts"] --> RoutesIDX["routes/index.ts"]
RoutesIDX --> OAuthSVC["services/cloudOAuth.service.ts"]
RoutesIDX --> FilesSVC["services/unifiedFiles.service.ts"]
FilesSVC --> ProvReg["providers/ProviderRegistry.ts"]
ProvReg --> BaseProv["providers/BaseCloudProvider.ts"]
OAuthSVC --> Models["models/*"]
OAuthSVC --> Cache["Redis"]
FilesSVC --> Models
FilesSVC --> Ext["External Providers"]
ErrorHandler["middleware/errorHandler.ts"] --> AppTS
Logger["config/logger.ts"] --> AppTS
```

**Diagram sources**
- [app.ts](file://backend/src/app.ts)
- [index.ts](file://backend/src/routes/index.ts)
- [cloudOAuth.service.ts](file://backend/src/services/cloudOAuth.service.ts)
- [unifiedFiles.service.ts](file://backend/src/services/unifiedFiles.service.ts)
- [ProviderRegistry.ts](file://backend/src/providers/ProviderRegistry.ts)
- [BaseCloudProvider.ts](file://backend/src/providers/BaseCloudProvider.ts)
- [errorHandler.ts](file://backend/src/middleware/errorHandler.ts)
- [logger.ts](file://backend/src/config/logger.ts)

**Section sources**
- [app.ts](file://backend/src/app.ts)
- [index.ts](file://backend/src/routes/index.ts)
- [cloudOAuth.service.ts](file://backend/src/services/cloudOAuth.service.ts)
- [unifiedFiles.service.ts](file://backend/src/services/unifiedFiles.service.ts)
- [ProviderRegistry.ts](file://backend/src/providers/ProviderRegistry.ts)
- [BaseCloudProvider.ts](file://backend/src/providers/BaseCloudProvider.ts)
- [errorHandler.ts](file://backend/src/middleware/errorHandler.ts)
- [logger.ts](file://backend/src/config/logger.ts)

## Performance Considerations
- Parallel provider queries: Unified file listing fetches from multiple providers concurrently to reduce latency.
- Pagination and limits: Page size is capped to prevent large payloads and excessive provider calls.
- Background metadata sync: Metadata indexing runs asynchronously to avoid blocking live listing.
- Token refresh optimization: Auto-refresh near expiry reduces failed requests and re-authentication overhead.
- Structured logging: Pino logger with redaction avoids sensitive data leakage while maintaining performance.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and their handling:
- Route not found: Centralized handler returns a normalized 404 response.
- Validation errors: Zod errors are converted to a consistent 400 response with path details.
- Malformed JSON: Syntax errors produce a 400 response indicating invalid JSON.
- Internal server errors: Unhandled exceptions log at error level and return a generic message in production.
- Provider capability unsupported: Capability assertion throws a specific error code for missing features.
- Missing credentials or required OAuth: Service layer returns actionable errors with missing environment variables or provider connection status.

**Section sources**
- [errorHandler.ts](file://backend/src/middleware/errorHandler.ts)
- [BaseCloudProvider.ts](file://backend/src/providers/BaseCloudProvider.ts)
- [cloudOAuth.service.ts](file://backend/src/services/cloudOAuth.service.ts)

## Conclusion
CloudX’s architecture combines a robust, layered Express backend with a modular React frontend. The adapter pattern isolates provider differences, the registry enables controlled discovery, and capability gating ensures safe feature exposure. Data flows for file listing and OAuth are clearly defined, with strong error handling, structured logging, and secure credential management. This design supports extensibility, observability, and operational reliability across multiple cloud storage providers.