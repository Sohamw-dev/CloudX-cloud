# CloudX (CloudFusion AI) — Complete System Architecture

> **Platform:** CloudX / CloudFusion AI — Unified Intelligent Multi-Cloud Storage Platform  
> **Assistant:** CloudFusion Intelligence  
> **Architecture:** Separated React (Vite) Frontend + Node.js/Express MVC Backend + BullMQ/Redis Worker + Python FastAPI AI Microservice + MongoDB

---

## 1. High-Level Architecture Diagram

```mermaid
flowchart TB
    subgraph Client["Client Tier (Browser / Mobile PWA)"]
        UI["React + Vite + Tailwind + Redux Toolkit\n(CloudFusion AI SaaS Dashboard)"]
    end

    subgraph Edge["Edge / Reverse Proxy Tier"]
        Nginx["Nginx Reverse Proxy\nTLS Termination, Security Headers, Routing"]
    end

    subgraph Core["Application & Async Processing Tier"]
        API["Node.js + Express REST API\n(MVC + RBAC + Swagger + Provider Adapters)"]
        Worker["Background Worker Service\n(BullMQ / Redis Job Consumers:\nResumable Uploads, Sync, Indexing, Retries)"]
        AI["Python FastAPI AI Microservice\n(CloudFusion Intelligence:\nText Extraction, Chunking, Embeddings, RAG)"]
    end

    subgraph Data["Persistence & Cache Tier"]
        Mongo["MongoDB / Atlas\n(Users, CloudConnections, Files Metadata,\nAIIndex / Vector Search, ActivityLogs, Jobs)"]
        Redis["Redis\n(Job Queues, OAuth State TTL, Quota Cache,\nRate-Limit Counters)"]
    end

    subgraph Providers["External Cloud Storage Providers (User-Authorized OAuth 2.0)"]
        GDrive["Google Drive API v3"]
        OneDrive["Microsoft Graph API\n(OneDrive)"]
        Dropbox["Dropbox API v2"]
    end

    subgraph Observability["Observability Stack"]
        Prom["Prometheus\n(/metrics Scraper)"]
        Grafana["Grafana\n(Dashboards & Alerts)"]
        Logs["Centralized Logs\n(Pino JSON / CloudWatch)"]
    end

    UI -->|HTTPS| Nginx
    Nginx -->|/api/*, /api/docs| API
    Nginx -->|Static SPA| UI

    API <-->|Mongoose ODM| Mongo
    API <-->|Cache / Enqueue| Redis
    API <-->|Internal Signed API + Service Secret| AI
    API -->|HTTPS + OAuth 2.0 Bearer| GDrive
    API -->|HTTPS + OAuth 2.0 Bearer| OneDrive
    API -->|HTTPS + OAuth 2.0 Bearer| Dropbox

    Worker <-->|Dequeue / State| Redis
    Worker <-->|Metadata & Job Status| Mongo
    Worker -->|Authorized File Streams| GDrive
    Worker -->|Authorized File Streams| OneDrive
    Worker -->|Authorized File Streams| Dropbox
    Worker -->|Async Index Trigger| AI

    AI <-->|Vector Search / Chunk Refs| Mongo
    Prom -->|Scrape| API
    Prom -->|Scrape| AI
    Grafana -->|Query| Prom
    API --> Logs
    Worker --> Logs
    AI --> Logs
```

### Key Architectural Principles
1. **Zero Unauthorized Storage Bypass:** Files stay inside the user's connected cloud providers (Google Drive, OneDrive, Dropbox). CloudFusion AI never claims unlimited storage and never pools separate provider quotas into one shared capacity.
2. **Adapter Pattern Isolation:** Every provider implements the common `BaseCloudProvider` contract while preserving explicit capability flags (e.g., whether checksums, native rename, or exact quota reporting are supported).
3. **Least-Privilege & Encrypted Credentials:** OAuth 2.0 tokens are encrypted at rest (AES-256-GCM envelope encryption) inside `CloudConnections` and decrypted only in memory during authorized provider operations.
4. **Strict Multi-Tenant Authorization:** Every file, metadata query, AI vector search, and share check scopes strictly by `userId` (and `organizationId` when org-scoped) and validates underlying provider permissions.
5. **Independent Service Boundaries:** Frontend, Backend API, Worker, and AI Microservice remain decoupled and communicate over versioned HTTP/REST or Redis queues.

---

## 2. Detailed Folder Structure

### Repository Root
```text
CloudX/
├── .editorconfig
├── .gitignore
├── .prettierrc
├── README.md
├── docs/
│   └── architecture/
│       └── SYSTEM_ARCHITECTURE.md
├── frontend/                     # React + Vite SPA (Phase 1+)
├── backend/                      # Express MVC API & Worker (Phase 1+)
├── ai-service/                   # Python FastAPI RAG Microservice (Phase 8+)
├── infra/                        # Docker, Nginx, K8s, Terraform, Monitoring (Phases 10-14)
│   ├── docker/
│   ├── nginx/
│   ├── prometheus/
│   ├── grafana/
│   ├── k8s/
│   └── terraform/
└── .github/
    └── workflows/                # GitHub Actions CI/CD (Phase 11)
```

### Frontend Structure (`frontend/`)
```text
frontend/
├── index.html
├── package.json
├── vite.config.js
├── eslint.config.js
├── .env.example
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── app/
    │   └── store.js              # Redux Toolkit store (theme, auth, clouds, files, ui)
    ├── api/
    │   ├── axiosClient.js        # Axios instance with interceptors & token refresh queue
    │   └── systemApi.js          # Phase 1 live health & platform metadata API client
    ├── components/
    │   ├── common/               # ErrorBoundary, StatusBadge, ThemeToggle, ConfirmModal
    │   ├── layout/               # AppShell, Navbar, Sidebar
    │   ├── auth/                 # (Phase 2) Login/Register/OAuth UI
    │   ├── clouds/               # (Phases 3-6) Provider connection cards & quota widgets
    │   ├── files/                # (Phases 4-7) Explorer table/grid, preview, upload queue
    │   ├── analytics/            # (Phase 7) Recharts storage & distribution visualizations
    │   └── ai/                   # (Phases 8-9) CloudFusion Intelligence assistant panel
    ├── context/                  # Theme synchronization & lightweight UI contexts
    ├── features/                 # Redux slices per domain (themeSlice, systemSlice, ...)
    ├── hooks/                    # Reusable React hooks (useDebounce, usePagination, ...)
    ├── pages/
    │   ├── LandingPage.jsx       # Phase 1 SaaS overview + live backend status
    │   ├── ArchitecturePage.jsx  # Phase 1 system readiness & roadmap view
    │   ├── NotFoundPage.jsx
    │   └── ...                   # Dashboard, Clouds, Explorer, AI, Analytics, Admin (Phases 2+)
    ├── routes/
    │   └── AppRouter.jsx         # React Router configuration + guarded routes
    ├── styles/
    │   └── index.css             # Tailwind CSS v4 + light/dark design tokens
    ├── utils/                    # Formatting helpers (bytes, dates, mime badges)
    └── tests/                    # Vitest + React Testing Library test suites
```

### Backend Structure (`backend/`)
```text
backend/
├── package.json
├── eslint.config.js
├── vitest.config.js
├── .env.example
└── src/
    ├── app.js                    # Express app factory (security, parsing, Swagger, routes, errors)
    ├── server.js                 # Process entrypoint, DB/Redis bootstrap, graceful shutdown
    ├── worker.js                 # (Phase 7+) Dedicated BullMQ background worker process
    ├── config/
    │   ├── env.js                # Zod-validated environment configuration
    │   ├── database.js           # Mongoose connection lifecycle & health reporting
    │   ├── redis.js              # Redis client lifecycle & health reporting
    │   ├── logger.js             # Pino structured logger with secret redaction
    │   └── swagger.js            # OpenAPI 3.0 spec & Swagger UI setup
    ├── controllers/
    │   └── system.controller.js  # Health, readiness, system info (Phase 1)
    ├── services/                 # Business logic layer (Auth, CloudSync, Files, Analytics, AI)
    ├── models/                   # Mongoose schemas & indexes (Phases 2-8)
    ├── routes/
    │   ├── index.js              # /api/v1 router aggregator
    │   └── system.routes.js      # System & health endpoints (Phase 1)
    ├── middleware/
    │   ├── requestId.js          # Correlation X-Request-Id header & request context
    │   ├── security.js           # Helmet, CORS allowlist, rate limiter, parameter hygiene
    │   ├── validate.js           # Zod schema validation middleware (body, query, params)
    │   └── errorHandler.js       # 404 handler + normalized JSON error handler
    ├── providers/
    │   ├── BaseCloudProvider.js  # Abstract adapter contract & capability flags
    │   ├── ProviderRegistry.js   # Adapter registry & provider metadata resolver
    │   ├── GoogleDriveProvider.js# (Phase 3-4)
    │   ├── OneDriveProvider.js   # (Phase 5)
    │   └── DropboxProvider.js    # (Phase 6)
    ├── integrations/             # External API clients (AI microservice HTTP client, Mailer)
    ├── jobs/                     # BullMQ queue definitions & job processors
    ├── utils/
    │   ├── ApiError.js           # Operational error hierarchy
    │   ├── ApiResponse.js        # Consistent JSON response envelope
    │   └── asyncHandler.js       # Express async error forwarding wrapper
    └── validators/
        └── common.validator.js   # Shared Zod validation schemas (pagination, IDs)
tests/                            # Unit & Supertest integration tests
```

### AI Microservice Structure (`ai-service/`, Phase 8+)
```text
ai-service/
├── pyproject.toml
├── .env.example
└── app/
    ├── main.py                   # FastAPI entrypoint + internal auth middleware + /metrics
    ├── core/                     # Settings, structured logging, security verification
    ├── api/                      # /health, /ingest, /search, /summarize, /qa, /categorize
    ├── extractors/               # PDF, DOCX, TXT, Markdown, CSV safe streaming parsers
    ├── rag/                      # Chunking, embeddings, vector retrieval, grounded citations
    └── tests/                    # Pytest unit & FastAPI TestClient suites
```

---

## 3. MongoDB Schema Design

> **Security Rule:** Never store raw uploaded file binaries, unencrypted OAuth tokens, or unrestricted sensitive document text in MongoDB.

### 3.1 `Users` (`users`)
| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `_id` | ObjectId | Primary key |
| `name` | String | Required, trimmed, max 120 chars |
| `email` | String | Required, unique, lowercase, indexed |
| `passwordHash` | String | Argon2id/bcrypt hash (`select: false`), nullable for OAuth-only signup |
| `role` | String | Enum: `['user', 'org_admin', 'admin']`, default `'user'` |
| `organizationId` | ObjectId | Optional ref `Organization` (multi-user org support) |
| `isEmailVerified` | Boolean | Default `false` |
| `emailVerificationTokenHash` | String | SHA-256 hash (`select: false`) |
| `passwordResetTokenHash` | String | SHA-256 hash (`select: false`) |
| `passwordResetExpiresAt` | Date | TTL/expiry timestamp |
| `googleAuthId` | String | Optional sparse unique index for Google Sign-In |
| `preferences` | Object | `{ theme, defaultProvider, aiIndexingOptIn }` |
| `createdAt` / `updatedAt` | Date | Managed timestamps |

### 3.2 `Sessions` (`sessions`)
| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `_id` | ObjectId | Primary key |
| `userId` | ObjectId | Ref `User`, indexed |
| `refreshTokenHash` | String | SHA-256 hash of rotating refresh token, unique |
| `tokenFamily` | String | UUID for refresh-token reuse detection |
| `userAgent` | String | Client metadata |
| `ipAddress` | String | Masked/stored for security audit |
| `revokedAt` | Date | Null if active |
| `expiresAt` | Date | MongoDB TTL index `{ expireAfterSeconds: 0 }` |
| `createdAt` | Date | Timestamp |

### 3.3 `CloudConnections` (`cloudconnections`)
| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `_id` | ObjectId | Primary key |
| `userId` | ObjectId | Ref `User`, compound indexed `{ userId: 1, provider: 1, providerAccountId: 1 }` (unique) |
| `provider` | String | Enum: `['google_drive', 'onedrive', 'dropbox']` |
| `providerAccountId` | String | Provider account unique ID (`sub` / `id` / `account_id`) |
| `providerAccountEmail` | String | Display email for UI disambiguation |
| `encryptedAccessToken` | String | AES-256-GCM ciphertext (`iv:tag:ciphertext`), `select: false` |
| `encryptedRefreshToken` | String | AES-256-GCM ciphertext (`iv:tag:ciphertext`), `select: false` |
| `scopes` | [String] | Least-privilege granted OAuth scopes |
| `tokenExpiry` | Date | Access token expiry timestamp |
| `connectionStatus` | String | Enum: `['connected', 'expired', 'revoked', 'error']` |
| `lastErrorCode` | String | Nullable sanitized provider error code |
| `quota` | Object | `{ usedBytes, totalBytes, isEstimated, reportingStatus, syncedAt }` |
| `connectedAt` / `updatedAt` | Date | Timestamps |

### 3.4 `Files` (`files`)
| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `_id` | ObjectId | Primary key |
| `userId` | ObjectId | Ref `User`, indexed |
| `providerConnectionId` | ObjectId | Ref `CloudConnection`, indexed |
| `provider` | String | Denormalized provider key for fast filtering |
| `providerFileId` | String | Provider native file/folder ID; unique per `(providerConnectionId, providerFileId)` |
| `name` | String | File/folder name; text/prefix indexed |
| `mimeType` | String | Normalized MIME type |
| `isFolder` | Boolean | Default `false` |
| `size` | Number | File size in bytes (0 for virtual folders) |
| `parentFolderId` | String | Native provider parent folder ID |
| `checksumWhenAvailable` | String | Provider checksum (`md5` / `sha256` / `quickXorHash` / `content_hash`) when exposed |
| `checksumAlgorithm` | String | Algorithm identifier so cross-provider comparison knows hash semantics |
| `aiCategory` | String | Enum: `['education', 'finance', 'work', 'personal', 'other', 'unclassified']` |
| `providerPermissions` | Object | `{ isPublic, canShare, sharedExternally }` |
| `modifiedAt` | Date | Provider last modified timestamp |
| `metadata` | Object | `{ extension, webViewUrl, revisionId, deletedAt }` |
| `createdAt` / `updatedAt` | Date | Metadata cache sync timestamps |

### 3.5 `AIIndex` (`aiindexes`)
| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `_id` | ObjectId | Primary key |
| `userId` | ObjectId | Ref `User`, indexed (mandatory vector pre-filter) |
| `fileId` | ObjectId | Ref `File`, unique per file |
| `providerConnectionId` | ObjectId | Ref `CloudConnection` |
| `status` | String | Enum: `['pending', 'indexed', 'failed', 'skipped']` |
| `chunkReferences` | [Object] | `[{ chunkIndex, pageNumber, charStart, charEnd, contentHash }]` |
| `embeddingReferences` | [Object] | `[{ chunkIndex, vectorId, model, dimensions }]` (plus Atlas Vector Search vectors in dedicated vector collection `ai_chunks`) |
| `summaryCache` | String | Opt-in concise document summary (no raw full document dump) |
| `indexedAt` | Date | Timestamp |

### 3.6 `ShareLinks` (`sharelinks`)
| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `_id` | ObjectId | Primary key |
| `userId` | ObjectId | Owner ref `User` |
| `fileId` | ObjectId | Ref `File` |
| `tokenHash` | String | SHA-256 hash of share token, unique |
| `accessLevel` | String | Enum: `['view', 'download']` |
| `allowedEmails` | [String] | Optional restricted recipients |
| `expiresAt` | Date | Mandatory expiration timestamp |
| `revokedAt` | Date | Null if active |
| `providerVisibilityWarning` | Boolean | True if underlying provider permission is already public |
| `accessCount` | Number | Default `0` |
| `createdAt` | Date | Timestamp |

### 3.7 `ActivityLogs` (`activitylogs`)
| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `_id` | ObjectId | Primary key |
| `userId` | ObjectId | Ref `User`, indexed `{ userId: 1, timestamp: -1 }` |
| `action` | String | e.g., `AUTH_LOGIN`, `CLOUD_CONNECT`, `FILE_UPLOAD`, `FILE_DELETE`, `SHARE_CREATE`, `AI_QUERY` |
| `provider` | String | Optional provider identifier |
| `fileId` | ObjectId | Optional ref `File` |
| `status` | String | Enum: `['success', 'failure', 'pending']` |
| `details` | Object | Sanitized structured audit metadata (IP, errorCode, byteCount) |
| `timestamp` | Date | Indexed timestamp |

### 3.8 `BackgroundJobs` (`backgroundjobs`)
| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `_id` | ObjectId | Primary key |
| `userId` | ObjectId | Ref `User`, indexed |
| `queueJobId` | String | BullMQ job identifier |
| `jobType` | String | Enum: `['file_upload', 'provider_sync', 'ai_index', 'duplicate_scan', 'quota_refresh']` |
| `status` | String | Enum: `['queued', 'active', 'completed', 'failed', 'retrying']` |
| `progress` | Number | `0..100` |
| `retryCount` | Number | Default `0` |
| `errorMessage` | String | Sanitized error details |
| `payloadMeta` | Object | Non-secret target metadata (`connectionId`, `fileId`) |
| `createdAt` / `updatedAt` | Date | Timestamps |

---

## 4. REST API Endpoint List (`/api/v1`)

| Domain | Method | Endpoint | Auth / Role | Description |
| --- | --- | --- | --- | --- |
| **System** | `GET` | `/api/v1/health` | Public | Process liveness probe (uptime, version) |
| | `GET` | `/api/v1/health/ready` | Public | Dependency readiness probe (MongoDB, Redis) |
| | `GET` | `/api/v1/system/info` | Public | Platform metadata & registered provider contracts |
| | `GET` | `/api/docs` | Public | Swagger/OpenAPI interactive UI |
| **Auth** | `POST` | `/api/v1/auth/register` | Public | Register user & send verification email |
| | `POST` | `/api/v1/auth/verify-email` | Public | Verify email token |
| | `POST` | `/api/v1/auth/login` | Public | Issue JWT access token + HttpOnly refresh cookie |
| | `POST` | `/api/v1/auth/refresh` | Refresh Cookie | Rotate refresh token & issue new access JWT |
| | `POST` | `/api/v1/auth/logout` | Auth | Revoke current session refresh token |
| | `POST` | `/api/v1/auth/forgot-password` | Public | Dispatch password reset link |
| | `POST` | `/api/v1/auth/reset-password` | Public | Reset password with expiring token |
| | `GET` | `/api/v1/auth/google` | Public | Optional Google Sign-In initiation |
| | `GET` | `/api/v1/auth/google/callback` | Public | Optional Google Sign-In callback |
| | `GET` | `/api/v1/auth/sessions` | Auth | List active user sessions |
| | `DELETE` | `/api/v1/auth/sessions/:sessionId` | Auth | Revoke a specific session |
| **Users** | `GET` | `/api/v1/users/me` | Auth | Get current user profile & preferences |
| | `PATCH` | `/api/v1/users/me` | Auth | Update profile / theme / default provider |
| **Clouds** | `GET` | `/api/v1/clouds` | Auth | List connected accounts, status, & quota details |
| | `GET` | `/api/v1/clouds/:provider/connect` | Auth | Generate OAuth 2.0 URL + PKCE + signed `state` |
| | `GET` | `/api/v1/clouds/:provider/callback` | Signed State | Exchange code, encrypt tokens, store connection |
| | `POST` | `/api/v1/clouds/:connectionId/refresh` | Auth | Manually refresh provider token & quota |
| | `POST` | `/api/v1/clouds/:connectionId/sync` | Auth | Trigger background metadata sync job |
| | `DELETE` | `/api/v1/clouds/:connectionId` | Auth | Revoke provider access (best-effort) & disconnect |
| **Files** | `GET` | `/api/v1/files` | Auth | Unified paginated file list (filter, search, sort) |
| | `GET` | `/api/v1/files/:fileId` | Auth | Inspect file metadata & provider capabilities |
| | `GET` | `/api/v1/files/:fileId/preview` | Auth | Stream or authorized preview metadata |
| | `GET` | `/api/v1/files/:fileId/download` | Auth | Stream download via authorized provider adapter |
| | `POST` | `/api/v1/files/upload` | Auth | Smart upload to chosen provider (progress/job) |
| | `POST` | `/api/v1/files/folders` | Auth | Create folder in specified provider connection |
| | `PATCH` | `/api/v1/files/:fileId/rename` | Auth | Rename file where supported by provider |
| | `DELETE` | `/api/v1/files/:fileId` | Auth | Delete file in provider after user confirmation |
| **Analytics** | `GET` | `/api/v1/analytics/overview` | Auth | Per-provider & total reported vs unavailable quotas |
| | `GET` | `/api/v1/analytics/distribution` | Auth | File types, largest files, trends, recent uploads |
| | `GET` | `/api/v1/analytics/duplicates` | Auth | Same-provider & cross-provider duplicate candidates |
| | `GET` | `/api/v1/analytics/recommendations` | Auth | Smart storage placement & cleanup advisories |
| **Sharing** | `GET` | `/api/v1/shares` | Auth | List user-created application share links |
| | `POST` | `/api/v1/shares` | Auth | Create expiring share link (checks provider visibility) |
| | `DELETE` | `/api/v1/shares/:shareId` | Auth | Revoke share link |
| | `GET` | `/api/v1/shares/access/:token` | Public/Token | Access shared file subject to expiry & provider ACL |
| **AI Assistant** | `POST` | `/api/v1/ai/search` | Auth | Natural-language semantic file search |
| | `POST` | `/api/v1/ai/summarize/:fileId` | Auth | Summarize authorized document |
| | `POST` | `/api/v1/ai/qa` | Auth | RAG Q&A with explicit source document citations |
| | `POST` | `/api/v1/ai/categorize/:fileId` | Auth | Categorize file (education/finance/work/personal/other) |
| | `POST` | `/api/v1/ai/index/:fileId` | Auth | Enqueue document text extraction & embedding job |
| **Jobs & Audit** | `GET` | `/api/v1/jobs` | Auth | List user background jobs & retry status |
| | `POST` | `/api/v1/jobs/:jobId/retry` | Auth | Retry failed background operation |
| | `GET` | `/api/v1/activity` | Auth | Paginated audit & activity timeline |
| **Admin** | `GET` | `/api/v1/admin/health/providers` | Admin | Provider error rates & API latency overview |
| | `GET` | `/api/v1/admin/users` | Admin | Organization / user administration |
| | `GET` | `/api/v1/admin/audit-logs` | Admin | System-wide security audit log viewer |

---

## 5. OAuth 2.0 Integration Flow

All cloud connections (**Google Drive**, **Microsoft OneDrive**, **Dropbox**) follow RFC 6749 Authorization Code Flow with **PKCE (`S256`)** and cryptographic `state` protection:

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant FE as React Frontend
    participant API as Express Backend
    participant Redis as Redis (TTL 10m)
    participant IdP as Provider OAuth Server
    participant DB as MongoDB (CloudConnections)

    User->>FE: Click "Connect Google Drive / OneDrive / Dropbox"
    FE->>API: GET /api/v1/clouds/:provider/connect (Bearer JWT)
    API->>API: Generate random state, PKCE code_verifier & code_challenge
    API->>Redis: SET oauth:state:<state> = {userId, provider, codeVerifier} EX 600
    API-->>FE: { authorizationUrl }
    FE->>IdP: Redirect user to provider consent screen (least-privilege scopes)
    User->>IdP: Authenticate & grant consent (never shares password with CloudX)
    IdP-->>API: GET /api/v1/clouds/:provider/callback?code=...&state=...
    API->>Redis: GETDEL oauth:state:<state> (single-use CSRF check)
    API->>IdP: POST token endpoint (code + client_secret + code_verifier)
    IdP-->>API: { access_token, refresh_token, expires_in, scope }
    API->>IdP: Fetch provider account ID/email & initial storage quota
    API->>API: Encrypt access_token & refresh_token (AES-256-GCM)
    API->>DB: Upsert CloudConnection (status: 'connected') + ActivityLog
    API-->>FE: 302 Redirect to /clouds?status=connected&provider=...
```

### Provider Scope Policy (Least Privilege)
- **Google Drive:** `https://www.googleapis.com/auth/drive.file` (or explicit user-approved read scope `drive.readonly` when indexing existing Drive files) + `userinfo.email`.
- **Microsoft OneDrive:** `Files.ReadWrite` (or `Files.Read`), `User.Read`, `offline_access`.
- **Dropbox:** `files.metadata.read`, `files.content.read`, `files.content.write`, `account_info.read` (`token_access_type=offline`).

### Token Refresh & Failure Handling
- Before any provider API call, the adapter checks `tokenExpiry - 120s`.
- Refresh locks via Redis (`lock:refresh:<connectionId>`) prevent concurrent token-rotation races (critical for Dropbox & OAuth refresh token rotation).
- Invalid/revoked refresh tokens (`invalid_grant`) immediately transition `connectionStatus` to `'revoked'`, halt retries, log `ActivityLogs`, and alert the user to reconnect.

---

## 6. Docker Architecture

```mermaid
flowchart LR
    Internet((HTTPS)) --> Nginx["nginx (80/443)"]
    Nginx --> Frontend["frontend\n(Static Vite Build)"]
    Nginx --> Backend["backend\n(Express API :5000)"]
    Backend --> Redis[("redis\n(6379, persistent AOF)")]
    Backend --> Mongo[("mongodb\n(27017, persistent volume)")]
    Backend --> AI["ai-service\n(FastAPI :8000)"]
    Worker["worker\n(Node BullMQ Consumer)"] --> Redis
    Worker --> Mongo
    Worker --> AI
    Prom["prometheus (:9090)"] --> Backend
    Prom --> AI
    Grafana["grafana (:3000)"] --> Prom
```

- **Development (`docker-compose.yml`):** Hot-reload bind mounts for `frontend`, `backend`, `worker`, and `ai-service`, local MongoDB & Redis containers with named volumes (`mongo_data`, `redis_data`).
- **Production (`docker-compose.prod.yml`):** Multi-stage hardened non-root images (`node:24-alpine`, `python:3.13-slim`, `nginx:alpine`), isolated `frontend_net` & `internal_net` Docker bridge networks (MongoDB, Redis, Worker, and AI service unreachable directly from the public internet), healthchecks with `depends_on: condition: service_healthy`, and read-only root filesystems where possible.

---

## 7. 15-Phase Development Roadmap

| Phase | Scope | Key Deliverables |
| --- | --- | --- |
| **1** | **Project Initialization & Architecture** *(Current)* | Git repo, system architecture spec, Express MVC & adapter contract foundation, React + Vite + Tailwind app shell, live health/Swagger/tests |
| **2** | MERN Authentication & Dashboard | User model, Argon2id/bcrypt, JWT + rotating refresh sessions, RBAC, email verification/reset, Google OAuth, protected dashboard |
| **3** | Google Drive OAuth Integration | AES-256-GCM token vault, `GoogleDriveProvider` OAuth + PKCE + refresh lock + quota retrieval, Connections UI |
| **4** | Google Drive File Management | List/search/sort/filter/pagination, preview, upload/download streaming, rename, delete confirmation, folder creation |
| **5** | OneDrive Integration | `OneDriveProvider` (Microsoft Graph), delta/folder listing, quota (`total`/`used`/`remaining`), upload sessions |
| **6** | Dropbox Integration | `DropboxProvider` (Dropbox API v2), cursor pagination, `content_hash`, chunked upload sessions, offline refresh |
| **7** | Unified File Manager & Analytics | Cross-provider unified explorer, BullMQ upload/sync worker, Recharts storage analytics (reported vs unavailable quota) |
| **8** | Python AI Microservice & RAG | FastAPI service, authenticated internal bridge, document parsers, chunking, embeddings, vector index |
| **9** | Smart Search & Document Intelligence | Natural-language search, summarization, RAG Q&A with citations, categorization, checksum duplicate detection, smart recommendations |
| **10** | Docker & Docker Compose | Multi-stage Dockerfiles (FE, BE, Worker, AI), Nginx gateway, dev & prod Compose stacks with volumes |
| **11** | GitHub Actions CI/CD | Lint, unit/integration tests (FE/BE/AI), Docker build, Trivy/npm audit scanning, approval-gated deploy |
| **12** | AWS Deployment | ECS/EC2 deployment specs, S3 optional app assets, MongoDB Atlas, CloudWatch, least-privilege IAM |
| **13** | Prometheus & Grafana Monitoring | Custom Express & FastAPI metrics, job queue & provider error-rate alerts, pre-built Grafana dashboards |
| **14** | Kubernetes & Terraform | K8s Deployments/Services/Ingress/HPA/Probes + Terraform VPC/ECS/EKS/S3 modules with remote state |
| **15** | Security, Performance & Final Docs | OWASP audit, rate/CSRF/XSS/tenant-isolation tests, k6 load testing, final runbooks & production sign-off |
