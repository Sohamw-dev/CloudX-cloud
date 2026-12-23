# System Overview & Design Principles

<cite>
**Referenced Files in This Document**
- [README.md](file://README.md)
- [SYSTEM_ARCHITECTURE.md](file://docs/architecture/SYSTEM_ARCHITECTURE.md)
- [app.ts](file://backend/src/app.ts)
- [server.ts](file://backend/src/server.ts)
- [env.ts](file://backend/src/config/env.ts)
- [security.ts](file://backend/src/middleware/security.ts)
- [BaseCloudProvider.ts](file://backend/src/providers/BaseCloudProvider.ts)
- [ProviderRegistry.ts](file://backend/src/providers/ProviderRegistry.ts)
- [GoogleDriveProvider.ts](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts)
- [OneDriveProvider.ts](file://backend/src/providers/oneDrive/OneDriveProvider.ts)
- [DropboxProvider.ts](file://backend/src/providers/dropbox/DropboxProvider.ts)
- [ICloudProvider.ts](file://backend/src/providers/icloud/ICloudProvider.ts)
- [cloudOAuth.service.ts](file://backend/src/services/cloudOAuth.service.ts)
- [encryption.ts](file://backend/src/utils/encryption.ts)
- [App.tsx](file://frontend/src/App.tsx)
- [main.tsx](file://frontend/src/main.tsx)
- [AuthContext.tsx](file://frontend/src/context/AuthContext.tsx)
- [apiClient.ts](file://frontend/src/services/apiClient.ts)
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
CloudX is a unified multi-cloud storage management interface that lets users connect and manage Google Drive, OneDrive, Dropbox, and iCloud accounts from one workspace. It does not pool provider quotas or store raw credentials; instead, it acts as an authorized bridge using OAuth 2.0 with PKCE for secure provider authorization. The platform currently implements Phases 1 through 4: foundation and authentication, provider integrations, unified file operations, and analytics.

Target audience includes individual users and teams who want a single dashboard to browse, upload, search, rename, delete, and analyze files across multiple cloud providers while keeping data ownership and quota boundaries intact.

Current project phases:
- Phase 1: Project foundation, TypeScript MERN stack, health checks, and auth foundation.
- Phase 2: Provider architecture and OAuth 2.0 + PKCE integration for Google Drive, OneDrive, Dropbox, and iCloud restrictions.
- Phase 3: Unified file explorer, upload/download, duplicate check, retry queue, search, rename, delete, and folders.
- Phase 4: Storage analytics including per-provider quotas, Recharts visualizations, largest files, duplicate review, and activity timeline.
- Future phases include AI intelligence, extended security hardening, and DevOps automation.

**Section sources**
- [README.md:1-10](file://README.md#L1-L10)
- [README.md:13-38](file://README.md#L13-L38)
- [README.md:78-86](file://README.md#L78-L86)

## Project Structure
The repository separates frontend and backend concerns:
- Frontend: React 19 application built with Vite, Tailwind CSS, and Recharts. It provides the user interface for authentication, connected clouds, unified file browsing, and analytics.
- Backend: Node.js Express API with TypeScript, MongoDB for persistence, Redis for state and queues, and provider adapters for external cloud services.
- Documentation: Architecture specification describing system boundaries, data models, API endpoints, and OAuth flows.

```mermaid
graph TB
FE["Frontend<br/>React + Vite"] --> BE["Backend<br/>Express + TypeScript"]
BE --> DB["MongoDB"]
BE --> Cache["Redis"]
BE --> GDrive["Google Drive API"]
BE --> OneDrive["Microsoft Graph API"]
BE --> Dropbox["Dropbox API v2"]
BE --> iCloud["iCloud / CloudKit"]
```

**Diagram sources**
- [SYSTEM_ARCHITECTURE.md:11-69](file://docs/architecture/SYSTEM_ARCHITECTURE.md#L11-L69)
- [app.ts:25-65](file://backend/src/app.ts#L25-L65)
- [server.ts:7-22](file://backend/src/server.ts#L7-L22)

**Section sources**
- [SYSTEM_ARCHITECTURE.md:80-190](file://docs/architecture/SYSTEM_ARCHITECTURE.md#L80-L190)
- [app.ts:25-65](file://backend/src/app.ts#L25-L65)
- [server.ts:7-22](file://backend/src/server.ts#L7-L22)

## Core Components
CloudX’s core components are organized around clear responsibilities:
- Express application bootstrap and middleware pipeline for security, logging, validation, and routing.
- Provider adapter layer implementing a common contract for each cloud service.
- OAuth service handling authorization URLs, token exchange, encrypted token storage, refresh, and quota synchronization.
- Encryption utilities for AES-256-GCM token vaulting.
- Frontend context and API client for authenticated sessions and normalized error handling.

Key design principles:
- Adapter pattern isolates provider-specific logic behind a shared interface.
- Registry pattern centralizes provider discovery and capability metadata.
- Capability gating prevents unsupported operations from being called on providers that do not support them.
- Layered architecture separates configuration, middleware, routes, services, models, and providers.
- Context-based state management on the frontend manages authentication, theme, and UI state.

**Section sources**
- [app.ts:25-65](file://backend/src/app.ts#L25-L65)
- [BaseCloudProvider.ts:77-189](file://backend/src/providers/BaseCloudProvider.ts#L77-L189)
- [ProviderRegistry.ts:31-95](file://backend/src/providers/ProviderRegistry.ts#L31-L95)
- [cloudOAuth.service.ts:319-392](file://backend/src/services/cloudOAuth.service.ts#L319-L392)
- [encryption.ts:16-48](file://backend/src/utils/encryption.ts#L16-L48)
- [AuthContext.tsx:8-115](file://frontend/src/context/AuthContext.tsx#L8-L115)
- [apiClient.ts:16-72](file://frontend/src/services/apiClient.ts#L16-L72)

## Architecture Overview
CloudX follows a layered, multi-tier architecture:
- Client tier: React SPA served by Vite.
- Application tier: Express REST API with MVC structure, security middleware, and Swagger documentation.
- Data tier: MongoDB for persistent records and Redis for transient state and queues.
- External tier: User-authorized cloud APIs accessed via least-privilege OAuth scopes.

System boundaries:
- The backend never stores raw uploaded binaries or unencrypted provider tokens.
- Quotas remain per-provider; no fake combined pools are created.
- Every operation is scoped to the authenticated user and validated against provider permissions.

```mermaid
flowchart TB
subgraph "Client"
App["React SPA"]
end
subgraph "Application"
API["Express API"]
MW["Security, CORS, Rate Limit, Logging"]
Routes["Routes & Controllers"]
Services["Business Services"]
Providers["Provider Adapters"]
end
subgraph "Data"
Mongo["MongoDB"]
Redis["Redis"]
end
subgraph "External Providers"
GD["Google Drive"]
OD["OneDrive"]
DBX["Dropbox"]
IC["iCloud"]
end
App --> API
API --> MW
API --> Routes
Routes --> Services
Services --> Providers
Services --> Mongo
Services --> Redis
Providers --> GD
Providers --> OD
Providers --> DBX
Providers --> IC
```

**Diagram sources**
- [SYSTEM_ARCHITECTURE.md:11-69](file://docs/architecture/SYSTEM_ARCHITECTURE.md#L11-L69)
- [app.ts:25-65](file://backend/src/app.ts#L25-L65)
- [security.ts:12-64](file://backend/src/middleware/security.ts#L12-L64)

## Detailed Component Analysis

### Provider Adapter Pattern and Capability Gating
The adapter pattern defines a shared contract for all cloud providers. Each provider declares its capabilities such as quota reporting, resumable uploads, checksums, rename, folder creation, and search. Capability gating ensures unsupported features throw explicit errors rather than failing silently.

```mermaid
classDiagram
class BaseCloudProvider {
+providerKey
+displayName
+authProtocol
+capabilities
+getAccountProfile(context)
+listFiles(context, options)
+uploadFile(context, fileInput)
+downloadFile(context, fileId)
+deleteFile(context, fileId)
+renameFile(context, fileId, newName)
+createFolder(context, folderInput)
+getStorageQuota(context)
+searchFiles(context, queryOptions)
+assertCapability(capabilityName)
}
class GoogleDriveProvider {
+getAccountProfile(context)
+getStorageQuota(context)
+listFiles(context, options)
+searchFiles(context, queryOptions)
+createFolder(context, folderInput)
+uploadFile(context, fileInput)
+downloadFile(context, fileId)
+renameFile(context, fileId, newName)
+deleteFile(context, fileId)
}
class OneDriveProvider {
+getAccountProfile(context)
+getStorageQuota(context)
+listFiles(context, options)
+searchFiles(context, queryOptions)
+createFolder(context, folderInput)
+uploadFile(context, fileInput)
+downloadFile(context, fileId)
+renameFile(context, fileId, newName)
+deleteFile(context, fileId)
}
class DropboxProvider {
+getAccountProfile(context)
+getStorageQuota(context)
+listFiles(context, options)
+searchFiles(context, queryOptions)
+createFolder(context, folderInput)
+uploadFile(context, fileInput)
+downloadFile(context, fileId)
+renameFile(context, fileId, newName)
+deleteFile(context, fileId)
}
class ICloudProvider {
+getStorageQuota(context)
+restrictedError()
}
BaseCloudProvider <|-- GoogleDriveProvider
BaseCloudProvider <|-- OneDriveProvider
BaseCloudProvider <|-- DropboxProvider
BaseCloudProvider <|-- ICloudProvider
```

**Diagram sources**
- [BaseCloudProvider.ts:77-189](file://backend/src/providers/BaseCloudProvider.ts#L77-L189)
- [GoogleDriveProvider.ts:36-324](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L36-L324)
- [OneDriveProvider.ts:38-306](file://backend/src/providers/oneDrive/OneDriveProvider.ts#L38-L306)
- [DropboxProvider.ts:41-348](file://backend/src/providers/dropbox/DropboxProvider.ts#L41-L348)
- [ICloudProvider.ts:12-65](file://backend/src/providers/icloud/ICloudProvider.ts#L12-L65)

**Section sources**
- [BaseCloudProvider.ts:77-189](file://backend/src/providers/BaseCloudProvider.ts#L77-L189)
- [GoogleDriveProvider.ts:36-324](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L36-L324)
- [OneDriveProvider.ts:38-306](file://backend/src/providers/oneDrive/OneDriveProvider.ts#L38-L306)
- [DropboxProvider.ts:41-348](file://backend/src/providers/dropbox/DropboxProvider.ts#L41-L348)
- [ICloudProvider.ts:12-65](file://backend/src/providers/icloud/ICloudProvider.ts#L12-L65)

### Registry Pattern for Service Discovery
The registry maintains registered provider adapters and exposes descriptors that combine environment configuration status, planned phase, credentials availability, OAuth implementation status, and capability metadata. This enables safe discovery and feature gating without tight coupling between routes and providers.

```mermaid
flowchart TD
Start(["Bootstrap"]) --> Register["Register Providers"]
Register --> ListDescriptors["List Descriptors"]
ListDescriptors --> ResolveStatus{"Credentials Configured?"}
ResolveStatus --> |Yes| ReadyToConnect["Integration Status: ready_to_connect"]
ResolveStatus --> |No| MissingCredentials["Integration Status: missing_credentials"]
ReadyToConnect --> ReturnDescriptors["Return Provider Metadata"]
MissingCredentials --> ReturnDescriptors
```

**Diagram sources**
- [ProviderRegistry.ts:31-95](file://backend/src/providers/ProviderRegistry.ts#L31-L95)

**Section sources**
- [ProviderRegistry.ts:31-95](file://backend/src/providers/ProviderRegistry.ts#L31-L95)

### OAuth 2.0 with PKCE Flow and Token Security
CloudX uses Authorization Code Flow with PKCE (S256) and cryptographic state protection. Tokens are encrypted at rest using AES-256-GCM and decrypted only in memory during authorized provider operations. Refresh tokens are rotated and stored securely; invalid or revoked tokens transition connections to a failed state and prompt reconnection.

```mermaid
sequenceDiagram
participant User as "User"
participant FE as "React Frontend"
participant API as "Express Backend"
participant IdP as "Provider OAuth Server"
participant Vault as "Token Encryption"
participant Store as "MongoDB"
User->>FE : "Connect provider"
FE->>API : "GET /connect"
API->>API : "Generate state + PKCE code_verifier"
API-->>FE : "authorizationUrl"
FE->>IdP : "Redirect to consent screen"
IdP-->>API : "Callback with code + state"
API->>API : "Validate state, exchange code for tokens"
API->>Vault : "Encrypt access_token + refresh_token"
API->>Store : "Upsert connection record"
API-->>FE : "Connected status"
```

**Diagram sources**
- [cloudOAuth.service.ts:319-392](file://backend/src/services/cloudOAuth.service.ts#L319-L392)
- [cloudOAuth.service.ts:461-582](file://backend/src/services/cloudOAuth.service.ts#L461-L582)
- [encryption.ts:16-48](file://backend/src/utils/encryption.ts#L16-L48)

**Section sources**
- [cloudOAuth.service.ts:319-392](file://backend/src/services/cloudOAuth.service.ts#L319-L392)
- [cloudOAuth.service.ts:461-582](file://backend/src/services/cloudOAuth.service.ts#L461-L582)
- [encryption.ts:16-48](file://backend/src/utils/encryption.ts#L16-L48)

### Layered Architecture and Middleware Pipeline
The Express application composes middleware for request ID tracking, security headers, CORS allowlist, compression, rate limiting, JSON parsing, and error handling. Configuration is validated at startup using Zod schemas, ensuring strict environment setup.

```mermaid
flowchart TD
Entry(["Request"]) --> ReqID["Request ID Middleware"]
ReqID --> Security["Helmet, CORS, Compression, Rate Limit"]
Security --> Logger["Structured Logging"]
Logger --> Parse["JSON & URL Parsing"]
Parse --> Docs["Swagger Docs"]
Docs --> Router["API Routes"]
Router --> NotFound["Not Found Handler"]
NotFound --> Error["Global Error Handler"]
```

**Diagram sources**
- [app.ts:25-65](file://backend/src/app.ts#L25-L65)
- [security.ts:12-64](file://backend/src/middleware/security.ts#L12-L64)
- [env.ts:26-101](file://backend/src/config/env.ts#L26-L101)

**Section sources**
- [app.ts:25-65](file://backend/src/app.ts#L25-L65)
- [security.ts:12-64](file://backend/src/middleware/security.ts#L12-L64)
- [env.ts:26-101](file://backend/src/config/env.ts#L26-L101)

### Frontend Context-Based State Management
The React application wraps the router with providers for error boundaries, theme, and authentication. The AuthContext manages sign-in, sign-up, sign-out, session refresh, and activity retrieval, exposing a stable value object to components. The API client injects bearer tokens and normalizes server errors into a consistent shape.

```mermaid
flowchart TD
Boot["App Bootstrap"] --> Providers["ErrorBoundary, ThemeProvider, AuthProvider"]
Providers --> Router["BrowserRouter + AppRouter"]
AuthProvider --> SessionCheck{"Has Local Session Hint?"}
SessionCheck --> |Yes| Refresh["Refresh Access Token"]
SessionCheck --> |No| Idle["Idle State"]
Refresh --> SetUser["Set User + Activities"]
Idle --> SetUser
SetUser --> UI["Render Pages"]
```

**Diagram sources**
- [App.tsx:9-24](file://frontend/src/App.tsx#L9-L24)
- [AuthContext.tsx:8-115](file://frontend/src/context/AuthContext.tsx#L8-L115)
- [apiClient.ts:16-72](file://frontend/src/services/apiClient.ts#L16-L72)

**Section sources**
- [App.tsx:9-24](file://frontend/src/App.tsx#L9-L24)
- [AuthContext.tsx:8-115](file://frontend/src/context/AuthContext.tsx#L8-L115)
- [apiClient.ts:16-72](file://frontend/src/services/apiClient.ts#L16-L72)

## Dependency Analysis
CloudX’s dependencies are intentionally decoupled:
- Frontend depends on the backend API through a typed client and contexts.
- Backend depends on configuration, database, cache, and provider adapters.
- Providers depend only on their respective cloud APIs and the shared base contract.
- OAuth service depends on encryption utilities and registry for provider resolution.

```mermaid
graph LR
FE["Frontend"] --> API["Backend API"]
API --> Env["Environment Config"]
API --> DB["MongoDB"]
API --> Cache["Redis"]
API --> OAuth["OAuth Service"]
OAuth --> Encrypt["Encryption Utils"]
OAuth --> Registry["Provider Registry"]
Registry --> GD["GoogleDriveProvider"]
Registry --> OD["OneDriveProvider"]
Registry --> DBX["DropboxProvider"]
Registry --> IC["ICloudProvider"]
```

**Diagram sources**
- [app.ts:25-65](file://backend/src/app.ts#L25-L65)
- [env.ts:26-101](file://backend/src/config/env.ts#L26-L101)
- [ProviderRegistry.ts:31-95](file://backend/src/providers/ProviderRegistry.ts#L31-L95)
- [cloudOAuth.service.ts:319-392](file://backend/src/services/cloudOAuth.service.ts#L319-L392)
- [encryption.ts:16-48](file://backend/src/utils/encryption.ts#L16-L48)

**Section sources**
- [app.ts:25-65](file://backend/src/app.ts#L25-L65)
- [env.ts:26-101](file://backend/src/config/env.ts#L26-L101)
- [ProviderRegistry.ts:31-95](file://backend/src/providers/ProviderRegistry.ts#L31-L95)
- [cloudOAuth.service.ts:319-392](file://backend/src/services/cloudOAuth.service.ts#L319-L392)
- [encryption.ts:16-48](file://backend/src/utils/encryption.ts#L16-L48)

## Performance Considerations
- Use pagination and cursors when listing files to avoid large payloads.
- Prefer streaming downloads where supported by providers.
- Cache short-lived state in Redis and avoid redundant provider calls by refreshing tokens proactively.
- Compress responses and limit payload sizes at the middleware layer.
- Validate inputs early to reduce downstream work and errors.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Missing provider credentials: Ensure client IDs, secrets, and redirect URIs are set in the backend environment.
- Invalid or expired OAuth state: Reinitiate the connection flow; states are single-use and time-limited.
- Token refresh failures: Check provider scope grants and reconnect if tokens are revoked.
- iCloud restrictions: Personal iCloud Drive does not expose third-party web OAuth upload APIs; use Authorized Destination Folder mode or iCloud.com.
- Network or normalization errors: Inspect normalized API errors returned by the frontend client and verify backend logs.

**Section sources**
- [cloudOAuth.service.ts:319-392](file://backend/src/services/cloudOAuth.service.ts#L319-L392)
- [cloudOAuth.service.ts:461-582](file://backend/src/services/cloudOAuth.service.ts#L461-L582)
- [ICloudProvider.ts:29-65](file://backend/src/providers/icloud/ICloudProvider.ts#L29-L65)
- [apiClient.ts:40-72](file://frontend/src/services/apiClient.ts#L40-L72)

## Conclusion
CloudX delivers a secure, extensible, and honest multi-cloud storage interface. Its adapter pattern isolates provider differences, the registry pattern centralizes discovery, capability gating enforces realistic feature support, layered architecture separates concerns, and context-based frontend state simplifies user workflows. OAuth 2.0 with PKCE ensures secure authorization without pooling quotas or storing raw credentials. The current Phases 1–4 provide a solid foundation for unified file management and analytics, with future phases expanding intelligence, security, and operational maturity.

[No sources needed since this section summarizes without analyzing specific files]