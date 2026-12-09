# CloudX (CloudFusion AI) — Unified Intelligent Multi-Cloud Storage Platform

CloudX (**CloudFusion AI**) is a secure, scalable, AI-powered multi-cloud storage management platform built on the MERN stack, a Python FastAPI RAG microservice (**CloudFusion Intelligence**), and production DevOps tooling.

Users connect their existing cloud accounts (**Google Drive**, **Microsoft OneDrive**, and **Dropbox**) via OAuth 2.0 and manage files, analytics, and AI document intelligence from one unified dashboard—while files stay in their respective providers and provider quotas and permissions are strictly respected.

> **Current Implementation Status:** **Phase 1 — Project Initialization & Architecture**

---

## Architecture Overview

See [docs/architecture/SYSTEM_ARCHITECTURE.md](docs/architecture/SYSTEM_ARCHITECTURE.md) for the complete architecture specification:
1. High-level architecture diagram
2. Frontend, backend, AI microservice, and infrastructure folder structure
3. MongoDB schema design (`Users`, `Sessions`, `CloudConnections`, `Files`, `AIIndex`, `ShareLinks`, `ActivityLogs`, `BackgroundJobs`)
4. Full REST API endpoint catalog (`/api/v1`)
5. OAuth 2.0 + PKCE + AES-256-GCM token vault flow
6. Docker & Nginx reverse-proxy architecture
7. 15-phase incremental development roadmap

---

## Technology Stack (Target & Phase 1 Foundation)

- **Frontend (`frontend/`):** React, Vite, Tailwind CSS, React Router, Axios, Redux Toolkit, Lucide React *(Recharts integrated in Phase 7)*
- **Backend (`backend/`):** Node.js, Express.js (MVC + Provider Adapter pattern), Zod validation, Pino logging, Swagger/OpenAPI 3.0, Helmet, CORS, Rate Limiting, Mongoose & Redis lifecycle managers
- **Testing & Quality:** Vitest, Supertest, React Testing Library, ESLint, Prettier
- **Future Phases:** Python FastAPI AI microservice (Phase 8), Docker Compose (Phase 10), GitHub Actions (Phase 11), AWS (Phase 12), Prometheus/Grafana (Phase 13), Kubernetes & Terraform (Phase 14)

---

## Repository Structure (Phase 1)

```text
CloudX/
├── .editorconfig
├── .gitignore
├── .prettierrc
├── README.md
├── docs/
│   └── architecture/
│       └── SYSTEM_ARCHITECTURE.md
├── backend/
│   ├── .env.example
│   ├── eslint.config.js
│   ├── package.json
│   ├── vitest.config.js
│   ├── src/
│   │   ├── app.js
│   │   ├── server.js
│   │   ├── config/          # env, database, redis, logger, swagger
│   │   ├── controllers/     # system.controller.js
│   │   ├── integrations/    # (Phase 3+) external HTTP clients
│   │   ├── jobs/            # (Phase 7+) BullMQ workers
│   │   ├── middleware/      # requestId, security, validate, errorHandler
│   │   ├── models/          # (Phase 2+) Mongoose schemas
│   │   ├── providers/       # BaseCloudProvider contract & ProviderRegistry
│   │   ├── routes/          # versioned /api/v1 routes + system.routes.js
│   │   ├── services/        # (Phase 2+) domain services
│   │   ├── utils/           # ApiError, ApiResponse, asyncHandler
│   │   └── validators/      # common.validator.js
│   └── tests/
│       ├── unit/
│       └── integration/
└── frontend/
    ├── .env.example
    ├── eslint.config.js
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── api/             # axiosClient, systemApi
        ├── app/             # Redux store
        ├── components/      # common/, layout/
        ├── features/        # themeSlice
        ├── pages/           # LandingPage, ArchitecturePage, NotFoundPage
        ├── routes/          # AppRouter
        ├── styles/          # Tailwind CSS & design tokens
        └── tests/           # Component & routing tests
```

---

## Quick Start (Phase 1)

### Prerequisites
- Node.js `>= 20` (tested on Node `v24.16.0`)
- npm `>= 10`
- Optional in Phase 1: MongoDB & Redis (`MONGO_URI` and `REDIS_URL` are optional during Phase 1 bootstrap; `/api/v1/health/ready` reports exact live connection states).

### 1. Setup & Run Backend
```bash
cd backend
cp .env.example .env
npm install
npm run dev
```
- API Base: `http://localhost:5001/api/v1` *(port 5001 avoids macOS AirPlay Receiver on 5000)*
- Health Check: `http://localhost:5001/api/v1/health`
- Readiness Check: `http://localhost:5001/api/v1/health/ready`
- Swagger UI: `http://localhost:5001/api/docs`

### 2. Setup & Run Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
- Web App: `http://localhost:5173`

### 3. Run Linters, Tests, and Production Build
```bash
# Backend verification
cd backend
npm run lint
npm test

# Frontend verification
cd frontend
npm run lint
npm test
npm run build
```

---

## Important Implementation Decisions (Phase 1)

1. **Separated Packages:** `frontend/` and `backend/` have independent `package.json` and lockfiles so each tier can be containerized, linted, scaled, and deployed separately.
2. **Honest Dependency Readiness:** In Phase 1, MongoDB and Redis URLs are optional for standalone bootstrap (`not_configured`), while specifying `MONGO_URI` or `REDIS_URL` enforces live connectivity checks and returns HTTP `503` if a configured dependency is down. No fake "connected" status is ever returned.
3. **Provider Adapter Contract Up Front:** `BaseCloudProvider` and `ProviderRegistry` establish strict interface and capability boundaries before any Google Drive, OneDrive, or Dropbox code is written in Phases 3–6.
4. **Security by Default:** Helmet headers, strict CORS origin checking, rate limiting, correlation request IDs, sensitive log redaction, and centralized Zod validation are active from Phase 1.
