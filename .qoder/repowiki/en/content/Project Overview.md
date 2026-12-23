# Project Overview

<cite>
**Referenced Files in This Document**
- [README.md](file://README.md)
- [SYSTEM_ARCHITECTURE.md](file://docs/architecture/SYSTEM_ARCHITECTURE.md)
- [backend/package.json](file://backend/package.json)
- [frontend/package.json](file://frontend/package.json)
- [cloudOAuth.service.ts](file://backend/src/services/cloudOAuth.service.ts)
- [clouds.routes.ts](file://backend/src/routes/clouds.routes.ts)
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
CloudX is a unified multi-cloud storage management interface that lets developers and end users connect Google Drive, OneDrive, Dropbox, and iCloud accounts from one dashboard. The platform does not pool provider quotas into a fake shared capacity and does not store raw cloud passwords. Instead, it uses OAuth 2.0 with PKCE to obtain least-privilege access tokens for each user account and keeps encrypted tokens only where needed.

The current implementation covers Phases 1 through 4:
- Phase 1: Project foundation, TypeScript MERN structure, health checks, authentication foundation, and UI shell.
- Phase 2: Provider adapter architecture and OAuth 2.0 + PKCE integrations for supported providers.
- Phase 3: Unified file explorer, upload/download, duplicate checking, search, rename, delete, and folder operations.
- Phase 4: Storage analytics including per-provider quota reporting, Recharts visualizations, largest files, duplicate review, and activity timelines.

Planned future work includes an AI microservice phase for document extraction, embeddings, RAG, and semantic search, followed by extended security hardening and DevOps phases covering Docker Compose, CI/CD, AWS deployment, Kubernetes, Terraform, Prometheus, and Grafana.

This overview helps beginners understand what CloudX does and gives experienced developers a clear map of the codebase structure, security model, and roadmap.

**Section sources**
- [README.md:1-10](file://README.md#L1-L10)
- [README.md:78-86](file://README.md#L78-L86)

## Project Structure
CloudX is organized as a monorepo-style workspace with separate frontend and backend packages plus documentation describing the target system architecture.

- Frontend: React 19, TypeScript, Vite, Tailwind CSS v4, Redux Toolkit, Axios, React Router, and Recharts.
- Backend: Node.js, Express, TypeScript, MongoDB via Mongoose, Redis via ioredis, JWT, bcryptjs, Zod validation, Pino logging, Swagger/OpenAPI, and modular provider adapters.
- Documentation: A detailed architecture specification describes the intended separation between frontend, backend API, background worker, optional Python AI microservice, MongoDB, Redis, external cloud providers, and observability tools.

```mermaid
graph TB
FE["Frontend<br/>React + Vite + Tailwind + Recharts"] --> BE["Backend API<br/>Express + TypeScript"]
BE --> DB["MongoDB"]
BE --> Cache["Redis"]
BE --> GDrive["Google Drive API"]
BE --> OneDrive["Microsoft Graph / OneDrive"]
BE --> Dropbox["Dropbox API"]
BE --> Docs["Swagger / OpenAPI"]
```

**Diagram sources**
- [SYSTEM_ARCHITECTURE.md:11-69](file://docs/architecture/SYSTEM_ARCHITECTURE.md#L11-L69)
- [backend/package.json:21-38](file://backend/package.json#L21-L38)
- [frontend/package.json:16-25](file://frontend/package.json#L16-L25)

**Section sources**
- [README.md:15-38](file://README.md#L15-L38)
- [backend/package.json:1-60](file://backend/package.json#L1-L60)
- [frontend/package.json:1-45](file://frontend/package.json#L1-L45)
- [SYSTEM_ARCHITECTURE.md:80-190](file://docs/architecture/SYSTEM_ARCHITECTURE.md#L80-L190)

## Core Components
CloudX’s core value comes from combining secure OAuth 2.0 + PKCE authorization with a provider adapter layer and a unified file and analytics experience.

Key capabilities include:
- Secure connection flow that generates a PKCE authorization URL, exchanges the authorization code, refreshes tokens when needed, and stores encrypted OAuth tokens without pooling provider quotas or storing raw cloud passwords.
- Provider adapters implementing a common contract so Google Drive, OneDrive, Dropbox, and iCloud can be added consistently while respecting each provider’s real limitations.
- Unified file operations across connected providers, including listing, searching, uploading, downloading, renaming, deleting, and folder creation.
- Analytics endpoints and UI components showing per-provider quotas, type breakdowns, largest files, cross-provider duplicate candidates, and recent activity.
- OpenAPI documentation exposed at `/api/docs` and `/api/docs.json`.

For beginners, think of CloudX as a single dashboard that talks directly to your existing cloud accounts using secure, short-lived tokens. For experienced developers, the important parts are the OAuth service, provider registry, routes, services, models, middleware, and analytics endpoints.

**Section sources**
- [README.md:15-38](file://README.md#L15-L38)
- [README.md:41-74](file://README.md#L41-L74)
- [SYSTEM_ARCHITECTURE.md:71-77](file://docs/architecture/SYSTEM_ARCHITECTURE.md#L71-L77)

## Architecture Overview
CloudX follows a separated client-server architecture with strong emphasis on zero unauthorized storage bypass, adapter isolation, least-privilege encryption, strict tenant scoping, and independent service boundaries.

At runtime:
- The browser-based React frontend communicates with the Express REST API.
- The backend authenticates users, manages OAuth connections, calls provider APIs through adapters, persists metadata, and exposes analytics.
- External providers are accessed over HTTPS using OAuth 2.0 bearer tokens.
- The documented long-term design also envisions a background worker and an optional Python FastAPI AI microservice communicating over HTTP or Redis queues.

```mermaid
flowchart TB
Client["Browser App<br/>React + Vite + Tailwind"] --> API["Express API<br/>Auth, Clouds, Files, Analytics"]
API --> Mongo["MongoDB<br/>Users, Connections, Metadata, Jobs"]
API --> Redis["Redis<br/>State, Queues, Cache"]
API --> Providers["External Providers<br/>Google Drive, OneDrive, Dropbox"]
Worker["Background Worker<br/>Planned"] --> Redis
Worker --> Providers
AI["Python AI Microservice<br/>Planned"] --> Mongo
API --> AI
```

**Diagram sources**
- [SYSTEM_ARCHITECTURE.md:11-69](file://docs/architecture/SYSTEM_ARCHITECTURE.md#L11-L69)
- [SYSTEM_ARCHITECTURE.md:436-452](file://docs/architecture/SYSTEM_ARCHITECTURE.md#L436-L452)

## Detailed Component Analysis

### OAuth 2.0 + PKCE Authorization Flow
CloudX generates a secure authorization URL with a random state and PKCE `code_challenge`, stores the verifier temporarily, redirects the user to the provider consent screen, validates the callback state, exchanges the code for tokens, refreshes them if needed, fetches initial quota information, encrypts stored tokens, and records the connection.

```mermaid
sequenceDiagram
participant User as "User"
participant FE as "React Frontend"
participant API as "Express Backend"
participant State as "PKCE State Store"
participant IdP as "Provider OAuth Server"
participant DB as "MongoDB"
User->>FE : "Connect provider"
FE->>API : "GET /api/v1/clouds/ : provider/oauth/url"
API->>State : "Store state + code_verifier"
API-->>FE : "Authorization URL + state"
FE->>IdP : "Redirect to provider consent"
IdP-->>API : "Callback with code + state"
API->>State : "Validate and remove state"
API->>IdP : "Exchange code for tokens"
IdP-->>API : "Access token + refresh token"
API->>API : "Encrypt tokens"
API->>DB : "Save connection + quota"
API-->>FE : "Connection success redirect"
```

**Diagram sources**
- [clouds.routes.ts:117-160](file://backend/src/routes/clouds.routes.ts#L117-L160)
- [cloudOAuth.service.ts:319-352](file://backend/src/services/cloudOAuth.service.ts#L319-L352)
- [cloudOAuth.service.ts:461-509](file://backend/src/services/cloudOAuth.service.ts#L461-L509)

**Section sources**
- [clouds.routes.ts:117-160](file://backend/src/routes/clouds.routes.ts#L117-L160)
- [cloudOAuth.service.ts:319-352](file://backend/src/services/cloudOAuth.service.ts#L319-L352)
- [cloudOAuth.service.ts:461-509](file://backend/src/services/cloudOAuth.service.ts#L461-L509)

### Provider Adapter Contract and Registry
The backend uses an abstract base provider contract and a registry to standardize operations such as profile retrieval, quota fetching, paginated file listing, search, folder creation, upload, download, rename, and delete. Each provider implements its own behavior while exposing consistent methods. iCloud is explicitly handled as a restricted case rather than a full consumer OAuth integration.

```mermaid
classDiagram
class BaseCloudProvider {
+getAccountProfile()
+getStorageQuota()
+listFiles()
+searchFiles()
+createFolder()
+uploadFile()
+downloadFile()
+renameFile()
+deleteFile()
}
class GoogleDriveProvider
class OneDriveProvider
class DropboxProvider
class ICloudProvider
class ProviderRegistry {
+register(provider)
+resolve(providerKey)
}
BaseCloudProvider <|-- GoogleDriveProvider
BaseCloudProvider <|-- OneDriveProvider
BaseCloudProvider <|-- DropboxProvider
BaseCloudProvider <|-- ICloudProvider
ProviderRegistry --> BaseCloudProvider : "resolves implementations"
```

**Diagram sources**
- [README.md:21-24](file://README.md#L21-L24)

**Section sources**
- [README.md:21-24](file://README.md#L21-L24)

### Unified File Explorer and Upload Pipeline
Phase 3 adds a unified file experience across providers. Users can browse, filter, sort, paginate, preview, upload, rename, delete, and create folders. The backend exposes unified file endpoints and provider-specific file endpoints, while the frontend provides a clean workspace inspired by familiar cloud interfaces.

```mermaid
flowchart TD
Start(["User selects action"]) --> Browse["Browse unified files"]
Browse --> Filter["Filter by type, provider, name, size, date"]
Filter --> Sort["Sort and paginate results"]
Sort --> Action{"Choose action"}
Action --> |Upload| Upload["Stream upload with progress and retry"]
Action --> |Rename| Rename["Call provider rename endpoint"]
Action --> |Delete| Delete["Confirm and call provider delete endpoint"]
Action --> |Preview| Preview["Open preview or details modal"]
Upload --> Done(["Operation complete"])
Rename --> Done
Delete --> Done
Preview --> Done
```

**Section sources**
- [README.md:32-38](file://README.md#L32-L38)
- [README.md:24-30](file://README.md#L24-L30)

### Storage Analytics and Duplicate Review
Phase 4 introduces analytics endpoints and Recharts visualizations. The backend returns live per-provider quotas, type breakdowns, largest files, cross-provider duplicate groups, and recent activity. The frontend displays these insights in charts and tables while keeping duplicate review manual and safe.

```mermaid
flowchart TD
Fetch(["Fetch analytics summary"]) --> Quotas["Per-provider quotas"]
Fetch --> Types["File-type distribution"]
Fetch --> Largest["Largest files"]
Fetch --> Duplicates["Cross-provider duplicate candidates"]
Fetch --> Activity["Recent activity timeline"]
Quotas --> Chart["Recharts visualization"]
Types --> Chart
Largest --> Chart
Duplicates --> Review["Manual review panel"]
Activity --> Timeline["Activity feed"]
```

**Section sources**
- [README.md:24-30](file://README.md#L24-L30)
- [README.md:32-38](file://README.md#L32-L38)

### Development Roadmap Context
The repository README documents Phases 1 through 4 as implemented and lists planned AI and DevOps phases. The architecture document expands this into a longer roadmap that includes Docker, CI/CD, AWS deployment, monitoring, Kubernetes, Terraform, and final security and performance sign-off.

```mermaid
flowchart LR
P1["Phase 1<br/>Foundation & Auth"] --> P2["Phase 2<br/>OAuth + Provider Integrations"]
P2 --> P3["Phase 3<br/>Unified File Management"]
P3 --> P4["Phase 4<br/>Analytics & Duplicate Audit"]
P4 --> P5["Phase 5<br/>AI Microservice"]
P5 --> P6["Phase 6<br/>Security Hardening"]
P6 --> P7["Phase 7<br/>DevOps & Observability"]
```

**Diagram sources**
- [README.md:78-86](file://README.md#L78-L86)
- [SYSTEM_ARCHITECTURE.md:459-478](file://docs/architecture/SYSTEM_ARCHITECTURE.md#L459-L478)

**Section sources**
- [README.md:78-86](file://README.md#L78-L86)
- [SYSTEM_ARCHITECTURE.md:459-478](file://docs/architecture/SYSTEM_ARCHITECTURE.md#L459-L478)
- [ArchitecturePage.tsx:226-258](file://frontend/src/pages/ArchitecturePage.tsx#L226-L258)

## Dependency Analysis
CloudX depends on modern TypeScript tooling, Express routing, Mongoose data modeling, Redis-backed state and caching, JWT-based authentication, Zod validation, structured logging, and OpenAPI documentation. The frontend depends on React 19, Redux Toolkit, Axios, React Router, Tailwind CSS v4, and Recharts.

```mermaid
graph TB
FE["Frontend Dependencies<br/>React, Redux Toolkit, Axios, Router, Tailwind, Recharts"] --> API["Backend Dependencies<br/>Express, Mongoose, Redis, JWT, Zod, Pino, Swagger"]
API --> Providers["External Provider APIs"]
API --> DB["MongoDB"]
API --> Cache["Redis"]
```

**Diagram sources**
- [backend/package.json:21-38](file://backend/package.json#L21-L38)
- [frontend/package.json:16-25](file://frontend/package.json#L16-L25)

**Section sources**
- [backend/package.json:1-60](file://backend/package.json#L1-L60)
- [frontend/package.json:1-45](file://frontend/package.json#L1-L45)

## Performance Considerations
CloudX emphasizes streaming uploads, pagination, provider capability flags, and encrypted token handling. The documented architecture also plans background workers for resumable uploads, sync jobs, indexing, retries, and queue-driven processing. For production readiness, the roadmap includes rate limiting, health checks, metrics scraping, and load testing.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues during setup and usage include missing provider credentials, invalid or expired PKCE state, unsupported iCloud OAuth behavior, token exchange failures, and unconfigured environment variables. The backend validates environment configuration, rejects unsupported providers early, and returns structured errors for OAuth callbacks and token exchange steps.

Recommended steps:
- Verify provider client IDs, secrets, and redirect URIs in the backend environment.
- Ensure the token encryption key is configured before storing OAuth tokens.
- Check that the PKCE state exists and matches the provider before completing the callback.
- Inspect provider error responses during token exchange and quota retrieval.
- Use the OpenAPI documentation and health endpoints to validate backend readiness.

**Section sources**
- [cloudOAuth.service.ts:319-352](file://backend/src/services/cloudOAuth.service.ts#L319-L352)
- [cloudOAuth.service.ts:461-509](file://backend/src/services/cloudOAuth.service.ts#L461-L509)
- [clouds.routes.ts:117-160](file://backend/src/routes/clouds.routes.ts#L117-L160)

## Conclusion
CloudX provides a secure, unified interface for managing multiple cloud storage accounts without pooling quotas or storing raw passwords. Phases 1 through 4 deliver foundation, OAuth 2.0 + PKCE integrations, unified file operations, and analytics. Future phases plan an AI microservice, stronger security controls, and comprehensive DevOps automation. Beginners can start with the dashboard and connected clouds view, while experienced developers should explore the OAuth service, provider adapters, routes, services, models, and analytics endpoints.

[No sources needed since this section summarizes without analyzing specific files]