# Getting Started

<cite>
**Referenced Files in This Document**
- [README.md](file://README.md)
- [backend/package.json](file://backend/package.json)
- [frontend/package.json](file://frontend/package.json)
- [backend/src/config/env.ts](file://backend/src/config/env.ts)
- [backend/src/server.ts](file://backend/src/server.ts)
- [backend/src/config/database.ts](file://backend/src/config/database.ts)
- [backend/src/config/redis.ts](file://backend/src/config/redis.ts)
- [frontend/vite.config.ts](file://frontend/vite.config.ts)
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
CloudX is a multi-cloud storage management platform with a TypeScript Express backend and a React frontend. This guide helps you set up the development environment, configure environment variables, start both servers, and run typecheck, lint, test, and build commands for each side. It also explains optional dependencies like MongoDB and Redis and provides troubleshooting tips for common setup issues.

## Project Structure
The repository contains two main applications:
- Backend under `backend/`: Node.js + Express + TypeScript REST API with OpenAPI/Swagger documentation.
- Frontend under `frontend/`: React + TypeScript + Vite application that proxies `/api` requests to the backend.

```mermaid
graph TB
subgraph "Backend"
BServer["Express Server<br/>src/server.ts"]
BEnv["Environment Validation<br/>src/config/env.ts"]
BDB["MongoDB Connector<br/>src/config/database.ts"]
BRDS["Redis Connector<br/>src/config/redis.ts"]
end
subgraph "Frontend"
FDev["Vite Dev Server<br/>vite.config.ts"]
end
FDev --> |Proxy /api| BServer
BServer --> BEnv
BServer --> BDB
BServer --> BRDS
```

**Diagram sources**
- [backend/src/server.ts:1-75](file://backend/src/server.ts#L1-L75)
- [backend/src/config/env.ts:1-102](file://backend/src/config/env.ts#L1-L102)
- [backend/src/config/database.ts:1-64](file://backend/src/config/database.ts#L1-L64)
- [backend/src/config/redis.ts:1-60](file://backend/src/config/redis.ts#L1-L60)
- [frontend/vite.config.ts:1-24](file://frontend/vite.config.ts#L1-L24)

**Section sources**
- [README.md:41-74](file://README.md#L41-L74)
- [backend/package.json:1-60](file://backend/package.json#L1-L60)
- [frontend/package.json:1-45](file://frontend/package.json#L1-L45)

## Core Components
- Backend server boots by connecting to optional MongoDB and Redis, then starts an Express app on port 5001 and exposes Swagger docs at `/api/docs`.
- Environment configuration is validated at startup using strict Zod schemas. Missing or invalid values cause immediate startup errors with descriptive messages.
- The frontend dev server runs on port 5173 and proxies `/api` requests to the backend at `http://localhost:5001`.

Key URLs:
- API base URL: `http://localhost:5001/api/v1`
- Swagger UI: `http://localhost:5001/api/docs`
- Frontend dev server: `http://localhost:5173`

**Section sources**
- [backend/src/server.ts:1-75](file://backend/src/server.ts#L1-L75)
- [backend/src/config/env.ts:1-102](file://backend/src/config/env.ts#L1-L102)
- [frontend/vite.config.ts:1-24](file://frontend/vite.config.ts#L1-L24)

## Architecture Overview
This section shows how the backend initializes dependencies and serves the API, and how the frontend proxies API calls during development.

```mermaid
sequenceDiagram
participant Dev as "Developer"
participant FE as "Frontend Dev Server<br/>port 5173"
participant BE as "Backend Server<br/>port 5001"
participant DB as "MongoDB (optional)"
participant RD as "Redis (optional)"
Dev->>FE : npm run dev
Dev->>BE : npm run dev
BE->>DB : connectDatabase(MONGO_URI)
BE->>RD : connectRedis(REDIS_URL)
BE-->>BE : createApp(config)
BE-->>BE : listen(PORT)
FE->>BE : GET /api/* (proxied)
BE-->>FE : JSON response
```

**Diagram sources**
- [backend/src/server.ts:1-75](file://backend/src/server.ts#L1-L75)
- [backend/src/config/database.ts:1-64](file://backend/src/config/database.ts#L1-L64)
- [backend/src/config/redis.ts:1-60](file://backend/src/config/redis.ts#L1-L60)
- [frontend/vite.config.ts:1-24](file://frontend/vite.config.ts#L1-L24)

## Detailed Component Analysis

### Prerequisites
- Node.js >= 20
- npm >= 10

These requirements are enforced by the backend engine settings and documented in the project README.

**Section sources**
- [README.md:43-46](file://README.md#L43-L46)
- [backend/package.json:7-9](file://backend/package.json#L7-L9)

### Installation Steps

#### Backend
1. Navigate to the backend directory.
2. Copy the example environment file to `.env`.
3. Install dependencies.
4. Start the development server.

Commands:
- `cd backend`
- `cp .env.example .env`
- `npm install`
- `npm run dev`

Notes:
- The backend listens on port 5001 by default.
- Swagger documentation is available at `http://localhost:5001/api/docs`.

**Section sources**
- [README.md:48-56](file://README.md#L48-L56)
- [backend/package.json:10-19](file://backend/package.json#L10-L19)

#### Frontend
1. Navigate to the frontend directory.
2. Copy the example environment file to `.env`.
3. Install dependencies.
4. Start the development server.

Commands:
- `cd frontend`
- `cp .env.example .env`
- `npm install`
- `npm run dev`

Notes:
- The frontend dev server runs on port 5173.
- Requests to `/api` are proxied to `http://localhost:5001`.

**Section sources**
- [README.md:58-65](file://README.md#L58-L65)
- [frontend/vite.config.ts:7-15](file://frontend/vite.config.ts#L7-L15)

### Environment Configuration (.env)
The backend validates all environment variables at startup. If any required value is missing or malformed, the server will fail fast with a clear error message.

Important variables include:
- `NODE_ENV`, `PORT`, `APP_NAME`, `API_VERSION`, `LOG_LEVEL`
- `CORS_ORIGIN` (default allows the frontend dev server)
- `MONGO_URI` (optional; supports `mongodb://` or `mongodb+srv://`)
- `REDIS_URL` (optional; supports `redis://` or `rediss://`)
- `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` (minimum length when set)
- Provider OAuth keys (`GOOGLE_*`, `ONEDRIVE_*`, `DROPBOX_*`, `ICLOUD_*`)

When `MONGO_URI` or `REDIS_URL` are not provided, the backend runs in standalone mode without those services.

**Section sources**
- [backend/src/config/env.ts:26-71](file://backend/src/config/env.ts#L26-L71)
- [backend/src/config/env.ts:79-101](file://backend/src/config/env.ts#L79-L101)
- [backend/src/config/database.ts:18-43](file://backend/src/config/database.ts#L18-L43)
- [backend/src/config/redis.ts:9-36](file://backend/src/config/redis.ts#L9-L36)

### Initial Development Server Startup
After installing dependencies and setting up `.env`, start both servers:
- Backend: `npm run dev` in `backend/`
- Frontend: `npm run dev` in `frontend/`

Once running:
- Open the frontend at `http://localhost:5173`
- Access the API base at `http://localhost:5001/api/v1`
- View Swagger docs at `http://localhost:5001/api/docs`

**Section sources**
- [backend/src/server.ts:7-22](file://backend/src/server.ts#L7-L22)
- [frontend/vite.config.ts:7-15](file://frontend/vite.config.ts#L7-L15)

### Typecheck, Lint, Test, and Build Commands

Backend:
- Typecheck: `npm run typecheck`
- Lint: `npm run lint`
- Test: `npm run test`
- Build: `npm run build`

Frontend:
- Typecheck: `npm run typecheck`
- Lint: `npm run lint`
- Test: `npm run test`
- Build: `npm run build`

These scripts are defined in each package’s `package.json`.

**Section sources**
- [backend/package.json:10-19](file://backend/package.json#L10-L19)
- [frontend/package.json:7-14](file://frontend/package.json#L7-L14)

### Optional Dependencies: MongoDB and Redis
- MongoDB:
  - Set `MONGO_URI` to enable persistence.
  - If unset, the backend logs that it is running in standalone mode without MongoDB.
- Redis:
  - Set `REDIS_URL` to enable caching/rate limiting features.
  - If unset, the backend logs that it is running in standalone mode without Redis.

Both connectors provide status helpers and graceful disconnects.

**Section sources**
- [backend/src/config/database.ts:18-64](file://backend/src/config/database.ts#L18-L64)
- [backend/src/config/redis.ts:9-60](file://backend/src/config/redis.ts#L9-L60)

## Dependency Analysis
The backend depends on environment validation, optional database and cache connections, and Express middleware. The frontend depends on Vite and proxies API calls to the backend.

```mermaid
graph LR
Env["env.ts"] --> Server["server.ts"]
DB["database.ts"] --> Server
Redis["redis.ts"] --> Server
Server --> API["Express Routes"]
FE["vite.config.ts"] --> |Proxy /api| Server
```

**Diagram sources**
- [backend/src/config/env.ts:1-102](file://backend/src/config/env.ts#L1-L102)
- [backend/src/server.ts:1-75](file://backend/src/server.ts#L1-L75)
- [backend/src/config/database.ts:1-64](file://backend/src/config/database.ts#L1-L64)
- [backend/src/config/redis.ts:1-60](file://backend/src/config/redis.ts#L1-L60)
- [frontend/vite.config.ts:1-24](file://frontend/vite.config.ts#L1-L24)

**Section sources**
- [backend/package.json:21-38](file://backend/package.json#L21-L38)
- [frontend/package.json:16-25](file://frontend/package.json#L16-L25)

## Performance Considerations
- Use the backend’s rate limiting defaults for development; adjust `RATE_LIMIT_WINDOW_MS` and `RATE_LIMIT_MAX` in `.env` if needed.
- Keep MongoDB connection pool size reasonable; the connector sets a sensible default pool size.
- Avoid unnecessary logging in production by setting `LOG_LEVEL` appropriately.
- For large file uploads, ensure the backend’s request body limits align with your needs.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:

- Port conflicts:
  - Backend uses port 5001; frontend uses port 5173. If either is busy, change `PORT` in `.env` (backend) or the server port in `vite.config.ts` (frontend).
- CORS errors from the frontend:
  - Ensure `CORS_ORIGIN` includes the frontend origin (default is `http://localhost:5173`).
- MongoDB not connected:
  - If `MONGO_URI` is empty, the backend runs without MongoDB. Provide a valid URI to enable persistence.
- Redis not connected:
  - If `REDIS_URL` is empty, the backend runs without Redis. Provide a valid URI to enable caching/rate limiting.
- Invalid environment variables:
  - The backend validates all env vars at startup. Fix the reported schema errors before starting.
- API proxy not working:
  - Confirm the frontend dev server proxies `/api` to `http://localhost:5001` and that the backend is running.

**Section sources**
- [backend/src/config/env.ts:79-101](file://backend/src/config/env.ts#L79-L101)
- [backend/src/config/database.ts:18-43](file://backend/src/config/database.ts#L18-L43)
- [backend/src/config/redis.ts:9-36](file://backend/src/config/redis.ts#L9-L36)
- [frontend/vite.config.ts:7-15](file://frontend/vite.config.ts#L7-L15)

## Conclusion
You now have the prerequisites, installation steps, environment configuration guidance, and commands to run typecheck, lint, test, and build for both backend and frontend. You can access the API base URL and Swagger documentation, and understand how optional dependencies like MongoDB and Redis integrate into the system. Use the troubleshooting section to resolve common setup issues quickly.