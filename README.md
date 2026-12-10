# CloudX – Multi-Cloud Platform

**One Platform. All Your Clouds.**

**CloudX** is a unified multi-cloud storage management platform built on TypeScript MERN (MongoDB, Express.js, React 19, Node.js), **Tailwind CSS v4**, **Recharts**, and modular provider adapters.

Users connect their own **Google Drive**, **Microsoft OneDrive**, **Dropbox**, and **iCloud** (via CloudKit / macOS authorized Finder sync folder) accounts through **OAuth 2.0 + PKCE** without sharing cloud passwords or pooling separate provider storage limits into fake combined pools.

> **Current Status:** **Phases 1–4 Implemented** (Foundation & Auth, OAuth 2.0 + PKCE Provider Integrations, Unified File Explorer & Smart Upload, Storage Analytics & Cross-Provider Duplicate Audit)

---

## Implemented Architecture & Capabilities

### Backend (`backend/` — Node.js + Express + TypeScript)
- **Strict TypeScript, Validation & Logging:** `tsc --noEmit`, Zod env validation (`src/config/env.ts`), request validation middleware (`src/middleware/validate.ts`), and Pino logging with automatic secret redaction.
- **Security & Auth (`/api/v1/auth`):**
  - Helmet headers, strict CORS allowlist, rate limiting (`RATE_LIMIT_MAX` enforced in test/production; higher dev headroom), `bcryptjs` password hashing, JWT access tokens, HttpOnly refresh cookies, RBAC guards (`authorizeRoles`), and **AES-256-GCM** encryption for stored provider OAuth tokens (`src/utils/encryption.ts`).
- **MongoDB Mongoose Schemas (`src/models/`):**
  - `Users`, `ConnectedCloudAccounts`, `FileMetadata`, `ActivityLogs`, `AIProcessingJobs`, and `UserPreferences`.
- **Provider Adapter Architecture (`src/providers/`):**
  - Abstract contract `BaseCloudProvider` + `ProviderRegistry` with `GoogleDriveProvider`, `DropboxProvider`, `OneDriveProvider`, and honest restriction reporting in `ICloudProvider`.
  - Standardized operations: `getAccountProfile`, `getStorageQuota`, `listFiles` (paginated), `searchFiles`, `createFolder`, `uploadFile`, `downloadFile`, `renameFile`, and `deleteFile`.
- **OAuth 2.0 + PKCE, Unified Files & Analytics Endpoints:**
  - `GET /api/v1/clouds/connections`, `GET /api/v1/clouds/quotas`, `GET /api/v1/clouds/:provider/quota`
  - `GET /api/v1/clouds/:provider/oauth/url`, `GET /api/v1/clouds/:provider/callback`, `POST /api/v1/clouds/:provider/refresh`, `DELETE /api/v1/clouds/:provider/connection`
  - `GET /api/v1/clouds/:provider/files`, `GET /api/v1/clouds/:provider/search`, `POST /api/v1/clouds/:provider/folders`
  - `GET /api/v1/files` (unified cross-provider browse/search/filter/sort/pagination), `GET /api/v1/files/activity`, `POST /api/v1/files/check-duplicate`, `POST /api/v1/files/upload` (50 MB binary stream), `GET /api/v1/files/:provider/:fileId/download`, `PATCH /api/v1/files/:provider/:fileId/rename`, `DELETE /api/v1/files/:provider/:fileId`
  - `GET /api/v1/analytics/summary` (live per-provider quotas, type breakdown, largest files, cross-provider duplicate groups, recent activity)
  - OpenAPI 3.0 documentation at `GET /api/docs` and `GET /api/docs.json`.

### Frontend (`frontend/` — React + TypeScript + Vite + Tailwind CSS + Recharts)
- **Google Drive–Inspired Pure White Workspace (with Dark Mode Toggle):** Clean `#ffffff` canvas, collapsible `My Files` & `Connected Clouds` sidebar groups, `+ New` action menu, `SplashLoader`, crisp macOS-inspired multi-hue icon tiles (`AppIcons.tsx`), and authentic provider emblems (`ProviderIcons.tsx`).
- **Personal Clouds Overview (`/`):** Provider storage cards with **Go to Folder** shortcuts, interactive file category strip, **Cloud Workload** table, and live Recharts **Storage** donut cluster.
- **Unified File Explorer & Local Folder Access (`/files`):** Cross-provider file explorer, type/provider filters, name/size/date sorting, pagination, inline preview & details modal, rename & delete confirmation modals, plus local folder granting (`window.showDirectoryPicker` / `webkitdirectory`), duplicate pre-check, queue progress + retry, and macOS synced folder bridge.
- **Connected Clouds (`/clouds`):** Honest `.env` configuration checks, OAuth 2.0 + PKCE authorize/callback handling, live quota sync, refresh-token renewal, and account disconnect.
- **Storage Analytics (`/analytics`):** Interactive Recharts consumption chart, quota integrity breakdown (reported vs. unavailable), file-type distribution, largest files, safe cross-provider duplicate report (manual review only), and activity feed.

---

## Setup & Installation

### Prerequisites
- Node.js `>= 20`
- npm `>= 10`
- Optional in standalone dev mode: MongoDB & Redis (`MONGO_URI`, `REDIS_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` in `backend/.env` enable user auth & MongoDB persistence; `GOOGLE_*`, `DROPBOX_*`, `ONEDRIVE_*` enable live OAuth).

### 1. Backend
```bash
cd backend
cp .env.example .env
npm install
npm run dev
```
- API Base: `http://localhost:5001/api/v1` *(port 5001 avoids macOS AirPlay Receiver on 5000)*
- Swagger Docs: `http://localhost:5001/api/docs`

### 2. Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
- Web App: `http://localhost:5173`

### 3. Typecheck, Lint, Test & Build
```bash
# Backend
cd backend && npm run typecheck && npm run lint && npm test && npm run build

# Frontend
cd frontend && npm run typecheck && npm run lint && npm test && npm run build
```

---

## Development Roadmap
1. **Phase 1 (Done):** Project foundation (TypeScript MERN, UI design, schemas, health checks, auth foundation)
2. **Phase 2 (Done):** Cloud provider architecture & OAuth 2.0 + PKCE (Google Drive, OneDrive, Dropbox, CloudKit restrictions)
3. **Phase 3 (Done):** Unified file management (Explorer, upload/download, duplicate check, retry queue, search, rename, delete, folders)
4. **Phase 4 (Done):** Storage analytics (Per-provider quotas, Recharts visualizations, largest files, duplicate review, activity timeline)
5. **Phase 5 (Planned):** CloudX AI Intelligence (Python FastAPI microservice, document extraction, embeddings, RAG & semantic search)
6. **Phase 6 (Planned):** Extended security hardening & RBAC organization isolation
7. **Phase 7 (Planned):** DevOps (Docker Compose, GitHub Actions CI/CD, AWS deployment, Kubernetes & Terraform, Prometheus + Grafana)
