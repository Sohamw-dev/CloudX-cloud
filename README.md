# CloudX – Multi-Cloud Platform

**One Platform. All Your Clouds.**

**CloudX** is a unified, AI-powered multi-cloud storage management platform built on the MERN stack (**TypeScript**, MongoDB, Express, React, Node.js), **Redis + BullMQ**, **Recharts**, and **CloudX Intelligence** (RAG & semantic search).

Users connect existing cloud accounts (**Google Drive**, **Microsoft OneDrive**, and **Dropbox**) via OAuth 2.0 + PKCE to manage files, storage analytics, and document intelligence from one centralized dark SaaS dashboard—without pooling separate provider quotas or copying files out of their original providers.

> **Current Status:** **Phase 1 — Project Foundation** (TypeScript MERN + Auth Foundation + 6 MongoDB Schemas + Provider Adapter Contracts + Dark Bento Dashboard + Architecture Registry)

---

## Key Features Implemented in Phase 1

### Backend (`backend/` — Node.js + Express + TypeScript)
- **Strict TypeScript & Environment Validation:** `tsc --noEmit`, Zod schema parsing (`src/config/env.ts`), and structured Pino logging with automatic secret redaction.
- **Security & Middleware:** Helmet headers, CORS origin allowlist, `express-rate-limit`, `cookie-parser`, request correlation IDs (`X-Request-Id`), Zod request validation, and normalized error handling.
- **MongoDB Mongoose Schemas (`src/models/`):**
  - `Users` (`User.model.ts`)
  - `ConnectedCloudAccounts` (`ConnectedCloudAccount.model.ts`)
  - `FileMetadata` (`FileMetadata.model.ts`)
  - `ActivityLogs` (`ActivityLog.model.ts`)
  - `AIProcessingJobs` (`AIProcessingJob.model.ts`)
  - `UserPreferences` (`UserPreference.model.ts`)
- **Authentication Foundation (`/api/v1/auth`):**
  - `POST /register`, `POST /login`, `POST /refresh`, `POST /logout`, `GET /me`
  - `bcryptjs` password hashing, `jsonwebtoken` access tokens, HttpOnly refresh cookies, RBAC middleware (`authorizeRoles`), and AES-256-GCM encryption helper (`src/utils/encryption.ts`).
  - Returns honest `503 SERVICE_UNAVAILABLE` if `MONGO_URI` / JWT secrets are not configured rather than faking persistence.
- **Provider Adapter Architecture (`src/providers/`):**
  - `BaseCloudProvider` abstract contract + `ProviderRegistry` + modular folders (`googleDrive/`, `oneDrive/`, `dropbox/`) reporting real environment credential status (`missing_credentials` / `awaiting_oauth_implementation`).
- **System & Swagger Endpoints:**
  - `GET /api/v1/health`, `GET /api/v1/health/ready`, `GET /api/v1/system/info`, `GET /api/docs`, `GET /api/docs.json`.

### Frontend (`frontend/` — React + TypeScript + Vite + Tailwind CSS + Recharts)
- **CloudX Dark SaaS UI:** Left workspace rail, top 7-item navigation (`Overview`, `My Files`, `Connected Clouds`, `Storage Analytics`, `AI Assistant`, `Architecture & Status`, `API Documentation`), Light/Dark theme toggle, and Sign In / Register modal wired to `/api/v1/auth/*`.
- **Overview Dashboard (`/`):** Hero section (`Unified, Intelligent Multi-Cloud Storage Management`), 5 honest summary stats, and the `Personal Clouds` Bento grid (`ProviderCard` x4, colored `CategoryCard` x4, Recharts `StorageStatisticCard`, `CloudWorkloadCard`, and live backend health widgets). Sample preview numbers are explicitly labeled `Dev Sample Preview` in development and toggleable to `Live Phase 1 Only`.
- **Architecture & Status (`/architecture`):** Four architecture cards (`User-Authorized OAuth 2.0`, `Provider Adapter Architecture`, `CloudX Intelligence`, `Tenant & Permission Integrity`), live backend & provider configuration registry, Swagger link, and 7-phase roadmap.

---

## Setup & Installation

### Prerequisites
- Node.js `>= 20`
- npm `>= 10`
- Optional in Phase 1 standalone mode: MongoDB & Redis (configure `MONGO_URI`, `REDIS_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` in `backend/.env` when enabling DB persistence & JWT authentication).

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
cd backend
npm run typecheck
npm run lint
npm test
npm run build

# Frontend
cd frontend
npm run typecheck
npm run lint
npm test
npm run build
```

---

## Development Roadmap
1. **Phase 1 (Completed):** Project foundation (TypeScript MERN, UI design, schemas, health checks, auth foundation)
2. **Phase 2:** Cloud provider architecture & OAuth 2.0 + PKCE (Google Drive, OneDrive, Dropbox)
3. **Phase 3:** Unified file management (Explorer, upload/download, search, rename, delete, folders)
4. **Phase 4:** Storage analytics (Provider quotas, Recharts visualizations, activity dashboard)
5. **Phase 5:** AI intelligence (Document processing, semantic search, RAG, summarization, duplicate review)
6. **Phase 6:** Security (Authorization, tenant isolation, audit logging, security testing)
7. **Phase 7:** DevOps (Docker Compose, GitHub Actions CI/CD, AWS deployment, Prometheus & Grafana)
