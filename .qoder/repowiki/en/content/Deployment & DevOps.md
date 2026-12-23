# Deployment & DevOps

<cite>
**Referenced Files in This Document**
- [README.md](file://README.md)
- [backend/package.json](file://backend/package.json)
- [frontend/package.json](file://frontend/package.json)
- [backend/src/config/env.ts](file://backend/src/config/env.ts)
- [backend/src/server.ts](file://backend/src/server.ts)
- [backend/src/config/logger.ts](file://backend/src/config/logger.ts)
- [backend/src/middleware/errorHandler.ts](file://backend/src/middleware/errorHandler.ts)
- [backend/src/controllers/system.controller.ts](file://backend/src/controllers/system.controller.ts)
- [backend/src/routes/system.routes.ts](file://backend/src/routes/system.routes.ts)
- [backend/tests/integration/system.test.ts](file://backend/tests/integration/system.test.ts)
- [docs/architecture/SYSTEM_ARCHITECTURE.md](file://docs/architecture/SYSTEM_ARCHITECTURE.md)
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
10. [Appendices](#appendices)

## Introduction
This document provides deployment and DevOps guidance for CloudX, a multi-cloud storage management platform built with TypeScript, Express, React, MongoDB, and Redis. It explains the current deployment status, environment configuration, containerization strategy, health checks, graceful shutdown, logging, error handling, monitoring plans, security considerations, and future infrastructure targets including Docker Compose, GitHub Actions CI/CD, AWS deployment, Kubernetes orchestration, Terraform, and Prometheus/Grafana integration.

CloudX is currently at Phase 4: Unified Explorer, Storage Analytics & Duplicate Audit. The repository includes strong foundations for production readiness, including strict environment validation, structured logging, standardized error responses, and explicit liveness/readiness endpoints.

**Section sources**
- [README.md:1-86](file://README.md#L1-L86)
- [docs/architecture/SYSTEM_ARCHITECTURE.md:459-478](file://docs/architecture/SYSTEM_ARCHITECTURE.md#L459-L478)

## Project Structure
The project is organized into two primary application layers:
- Backend: Node.js + Express + TypeScript API under `backend/`
- Frontend: React + Vite + TypeScript SPA under `frontend/`

Key operational artifacts relevant to deployment:
- Environment schema and runtime configuration are validated at startup.
- Health and readiness endpoints are exposed for orchestrators.
- Structured logging and centralized error handling are implemented.
- Build scripts and test commands are defined for both frontend and backend.

```mermaid
graph TB
subgraph "Backend"
BE_Server["Express Server<br/>bootstrap, graceful shutdown"]
BE_Routes["System Routes<br/>/health, /health/ready, /system/info"]
BE_Controller["System Controller<br/>liveness, readiness, metadata"]
BE_Env["Environment Schema<br/>Zod validation"]
BE_Logger["Structured Logger<br/>Pino redaction"]
BE_Error["Error Handler<br/>standardized errors"]
end
subgraph "Frontend"
FE_Build["Vite Build<br/>TypeScript + Tailwind"]
FE_Scripts["npm Scripts<br/>dev, build, test"]
end
BE_Server --> BE_Routes
BE_Routes --> BE_Controller
BE_Server --> BE_Env
BE_Server --> BE_Logger
BE_Server --> BE_Error
FE_Build --> FE_Scripts
```

**Diagram sources**
- [backend/src/server.ts:1-75](file://backend/src/server.ts#L1-L75)
- [backend/src/routes/system.routes.ts:1-53](file://backend/src/routes/system.routes.ts#L1-L53)
- [backend/src/controllers/system.controller.ts:1-112](file://backend/src/controllers/system.controller.ts#L1-L112)
- [backend/src/config/env.ts:1-102](file://backend/src/config/env.ts#L1-L102)
- [backend/src/config/logger.ts:1-25](file://backend/src/config/logger.ts#L1-L25)
- [backend/src/middleware/errorHandler.ts:1-63](file://backend/src/middleware/errorHandler.ts#L1-L63)
- [frontend/package.json:1-45](file://frontend/package.json#L1-L45)
- [backend/package.json:1-60](file://backend/package.json#L1-L60)

**Section sources**
- [backend/package.json:1-60](file://backend/package.json#L1-L60)
- [frontend/package.json:1-45](file://frontend/package.json#L1-L45)

## Core Components
- Environment Configuration: Strict Zod-based validation ensures required secrets and connection strings are correct before startup. Production flags and CORS origins are derived from parsed config.
- Logging: Pino logger configured with ISO timestamps and automatic redaction of sensitive headers and tokens.
- Error Handling: Centralized error handler standardizes error payloads, logs appropriately by severity, and supports request IDs.
- Health Endpoints: Liveness returns process-level status; readiness checks MongoDB and Redis connectivity and reports dependency state.
- Graceful Shutdown: HTTP server closes connections, disconnects database and Redis, and enforces a timeout to avoid hanging processes.

These components form the foundation for reliable container orchestration, autoscaling, and observability.

**Section sources**
- [backend/src/config/env.ts:1-102](file://backend/src/config/env.ts#L1-L102)
- [backend/src/config/logger.ts:1-25](file://backend/src/config/logger.ts#L1-L25)
- [backend/src/middleware/errorHandler.ts:1-63](file://backend/src/middleware/errorHandler.ts#L1-L63)
- [backend/src/controllers/system.controller.ts:1-112](file://backend/src/controllers/system.controller.ts#L1-L112)
- [backend/src/server.ts:1-75](file://backend/src/server.ts#L1-L75)

## Architecture Overview
At runtime, the Express server bootstraps dependencies (MongoDB, Redis), creates the app, listens on the configured port, and registers graceful shutdown handlers. System routes expose health and readiness endpoints that orchestrators can poll. Structured logs include request context and redacted secrets. Errors are normalized and logged with appropriate severity.

```mermaid
sequenceDiagram
participant Orchestrator as "Orchestrator"
participant Server as "Express Server"
participant DB as "MongoDB"
participant Cache as "Redis"
participant Logger as "Pino Logger"
Orchestrator->>Server : GET /api/v1/health
Server-->>Orchestrator : 200 {status : ok, uptime, timestamp}
Orchestrator->>Server : GET /api/v1/health/ready
Server->>DB : Check Connection
Server->>Cache : Check Connection
DB-->>Server : Status
Cache-->>Server : Status
Server-->>Orchestrator : 200 or 503 {dependencies, status}
Note over Server,Logger : All requests logged with redacted secrets
```

**Diagram sources**
- [backend/src/routes/system.routes.ts:1-53](file://backend/src/routes/system.routes.ts#L1-L53)
- [backend/src/controllers/system.controller.ts:1-112](file://backend/src/controllers/system.controller.ts#L1-L112)
- [backend/src/server.ts:1-75](file://backend/src/server.ts#L1-L75)
- [backend/src/config/logger.ts:1-25](file://backend/src/config/logger.ts#L1-L25)

## Detailed Component Analysis

### Environment Configuration Management
- Validation: A strict schema validates types, ranges, prefixes, and minimum lengths for secrets. Optional fields like MongoDB and Redis URIs are allowed but must conform to expected prefixes when set.
- Production Flags: Derived flags indicate production/test environments and compute allowed CORS origins.
- Secrets: JWT access/refresh secrets and token encryption key are validated for length/format when present.

Operational implications:
- Fail-fast startup on invalid configuration prevents partially initialized services.
- Centralized parsing simplifies secret injection via environment variables or orchestrator secret stores.

```mermaid
flowchart TD
Start(["Process Start"]) --> LoadEnv["Load .env / Environment Variables"]
LoadEnv --> Validate["Validate with Zod Schema"]
Validate --> Valid{"Valid?"}
Valid --> |No| ThrowError["Throw Invalid Environment Error"]
Valid --> |Yes| DeriveFlags["Derive Production/Test Flags<br/>Allowed Origins"]
DeriveFlags --> Ready(["App Config Ready"])
```

**Diagram sources**
- [backend/src/config/env.ts:1-102](file://backend/src/config/env.ts#L1-L102)

**Section sources**
- [backend/src/config/env.ts:1-102](file://backend/src/config/env.ts#L1-L102)

### Health Check Endpoints
- Liveness (`/health`): Confirms the HTTP process is responsive and returns service metadata such as uptime and timestamp.
- Readiness (`/health/ready`): Checks configured dependencies (MongoDB, Redis). Returns 200 when ready, 503 when degraded, and indicates standalone mode when no external dependencies are configured.
- System Info (`/system/info`): Provides non-sensitive platform metadata, security configuration status, and provider descriptors.

These endpoints enable orchestrators to manage rolling updates, scaling, and failover safely.

```mermaid
flowchart TD
Request(["Health Request"]) --> Type{"Endpoint Type"}
Type --> |/health| Liveness["Return Process Liveness"]
Type --> |/health/ready| Readiness["Check Dependencies"]
Type --> |/system/info| Metadata["Return Platform Metadata"]
Readiness --> DepOK{"Dependencies OK?"}
DepOK --> |Yes| Ready200["200 OK"]
DepOK --> |No| Degraded503["503 Service Unavailable"]
```

**Diagram sources**
- [backend/src/routes/system.routes.ts:1-53](file://backend/src/routes/system.routes.ts#L1-L53)
- [backend/src/controllers/system.controller.ts:1-112](file://backend/src/controllers/system.controller.ts#L1-L112)

**Section sources**
- [backend/src/routes/system.routes.ts:1-53](file://backend/src/routes/system.routes.ts#L1-L53)
- [backend/src/controllers/system.controller.ts:1-112](file://backend/src/controllers/system.controller.ts#L1-L112)
- [backend/tests/integration/system.test.ts:1-35](file://backend/tests/integration/system.test.ts#L1-L35)

### Graceful Shutdown Procedures
- Signal Handling: Listens for SIGINT and SIGTERM, preventing duplicate shutdowns.
- Server Closure: Stops accepting new connections and waits for in-flight requests to complete.
- Dependency Teardown: Disconnects MongoDB and Redis concurrently using settled promises.
- Timeout Enforcement: Forces exit after a fixed timeout to avoid indefinite hangs.
- Exception Safety: Logs unhandled rejections and uncaught exceptions, then initiates shutdown.

This ensures zero-downtime deployments and safe resource cleanup during restarts or scale-down events.

```mermaid
sequenceDiagram
participant OS as "Operating System"
participant Server as "Express Server"
participant DB as "MongoDB"
participant Cache as "Redis"
OS->>Server : SIGTERM
Server->>Server : Mark shuttingDown = true
Server->>Server : Close HTTP Server
Server->>DB : Disconnect Database
Server->>Cache : Disconnect Redis
Server-->>OS : Exit Code (0 or 1)
```

**Diagram sources**
- [backend/src/server.ts:1-75](file://backend/src/server.ts#L1-L75)

**Section sources**
- [backend/src/server.ts:1-75](file://backend/src/server.ts#L1-L75)

### Logging Strategy
- Structured Logging: Pino logger configured with ISO timestamps and a consistent name.
- Secret Redaction: Automatic redaction of authorization headers, cookies, password fields, and token fields.
- Test Mode: Silent logging in tests unless explicitly overridden.

Logs should be forwarded to a centralized log aggregator (e.g., CloudWatch, ELK, Loki) for production analysis and alerting.

**Section sources**
- [backend/src/config/logger.ts:1-25](file://backend/src/config/logger.ts#L1-L25)

### Error Handling Strategy
- Standardized Responses: All errors return a consistent JSON structure with success flag, error code, message, and optional details.
- Classification: Distinguishes between application errors, validation errors, malformed JSON, and unexpected server errors.
- Production Behavior: Hides internal stack traces in production while still logging them securely.
- Request Context: Includes request ID where available for traceability.

This approach improves debugging and enables automated error classification and alerting.

**Section sources**
- [backend/src/middleware/errorHandler.ts:1-63](file://backend/src/middleware/errorHandler.ts#L1-L63)

### Containerization Strategy
Current repository does not include Dockerfiles or docker-compose files. Recommended containerization strategy:
- Multi-stage builds:
  - Backend: Install dependencies, typecheck, lint, run tests, then build dist and run node dist/server.js.
  - Frontend: Install dependencies, typecheck, lint, run tests, then build static assets with Vite.
- Minimal runtime images: Use slim Node.js and Alpine-based images for reduced attack surface.
- Entrypoint: Run the compiled server with proper signal handling already implemented.
- Health probes: Configure liveness probe against `/api/v1/health` and readiness probe against `/api/v1/health/ready`.

Future roadmap items include Docker Compose stacks and multi-stage Dockerfiles.

**Section sources**
- [backend/package.json:1-60](file://backend/package.json#L1-L60)
- [frontend/package.json:1-45](file://frontend/package.json#L1-L45)
- [docs/architecture/SYSTEM_ARCHITECTURE.md:459-478](file://docs/architecture/SYSTEM_ARCHITECTURE.md#L459-L478)

### CI/CD Pipelines with GitHub Actions
Current repository does not include GitHub Actions workflows. Recommended pipeline stages:
- Lint and typecheck for both frontend and backend.
- Unit and integration tests with coverage.
- Security scans: npm audit, Trivy for container images.
- Build artifacts: Backend dist, Frontend static assets.
- Approval-gated deploy to staging and production.
- Post-deploy smoke tests against health endpoints.

Future roadmap items include GitHub Actions CI/CD and approval gates.

**Section sources**
- [docs/architecture/SYSTEM_ARCHITECTURE.md:459-478](file://docs/architecture/SYSTEM_ARCHITECTURE.md#L459-L478)

### AWS Deployment Strategies
Current repository does not include AWS-specific configurations. Recommended strategies:
- ECS Fargate or EC2 tasks for backend services.
- S3 for static frontend assets and optional shared resources.
- MongoDB Atlas for managed database.
- IAM least-privilege roles for service accounts.
- CloudWatch for logs and metrics.
- Secrets Manager or Parameter Store for environment variables and secrets.

Future roadmap items include AWS deployment specs and least-privilege IAM.

**Section sources**
- [docs/architecture/SYSTEM_ARCHITECTURE.md:459-478](file://docs/architecture/SYSTEM_ARCHITECTURE.md#L459-L478)

### Kubernetes Orchestration
Current repository does not include Kubernetes manifests. Recommended resources:
- Deployments for backend and frontend.
- Services and Ingress for routing and TLS termination.
- HorizontalPodAutoscaler based on CPU/memory and custom metrics.
- Probes mapped to health endpoints.
- ConfigMaps and Secrets for configuration and credentials.
- NetworkPolicies to restrict inter-service traffic.

Future roadmap items include K8s Deployments/Services/Ingress/HPA/Probes.

**Section sources**
- [docs/architecture/SYSTEM_ARCHITECTURE.md:459-478](file://docs/architecture/SYSTEM_ARCHITECTURE.md#L459-L478)

### Terraform Infrastructure as Code
Current repository does not include Terraform modules. Recommended modules:
- Networking: VPC, subnets, route tables, NAT gateways.
- Compute: ECS/EKS clusters, task definitions, node groups.
- Storage: S3 buckets, RDS/MongoDB Atlas integrations.
- Secrets: Remote state backend and encrypted secret management.
- Policies: Least-privilege IAM policies and role bindings.

Future roadmap items include Terraform VPC/ECS/EKS/S3 modules with remote state.

**Section sources**
- [docs/architecture/SYSTEM_ARCHITECTURE.md:459-478](file://docs/architecture/SYSTEM_ARCHITECTURE.md#L459-L478)

### Monitoring and Observability Plans
Current repository does not include Prometheus exporters or Grafana dashboards. Recommended plan:
- Exporters: Custom Express metrics for request rate, latency, error rates, queue depth, and provider error rates.
- Scraping: Prometheus scrapes application metrics and system metrics.
- Dashboards: Grafana dashboards for API performance, dependency health, and business KPIs.
- Alerts: Threshold-based alerts for error spikes, latency degradation, and dependency failures.
- Logs: Centralized log aggregation with correlation IDs from request context.

Future roadmap items include Prometheus and Grafana monitoring with pre-built dashboards.

**Section sources**
- [docs/architecture/SYSTEM_ARCHITECTURE.md:459-478](file://docs/architecture/SYSTEM_ARCHITECTURE.md#L459-L478)

### Scaling Considerations
- Stateless Backend: Ensure backend remains stateless by externalizing sessions to Redis and storing data in MongoDB.
- Horizontal Scaling: Scale replicas behind a load balancer; use readiness probes to prevent traffic to unhealthy instances.
- Queue Workers: Offload long-running tasks (upload processing, analytics) to worker processes or queues.
- Caching: Use Redis for caching frequently accessed metadata and session data.
- Autoscaling: Configure HPA based on CPU/memory and custom metrics once Prometheus is integrated.

[No sources needed since this section provides general guidance]

### Backup and Disaster Recovery
- Database Backups: Schedule regular snapshots for MongoDB (Atlas backups or self-managed backups).
- Object Storage: Versioning and lifecycle policies for S3 if used for assets.
- Secrets Rotation: Rotate JWT secrets and encryption keys with zero downtime using dual-key support.
- DR Plan: Define RPO/RTO targets, cross-region replication, and failover procedures.
- Testing: Regularly test restore procedures and validate data integrity.

[No sources needed since this section provides general guidance]

### Performance Monitoring Approaches
- Metrics: Track request latency percentiles, error rates, throughput, and dependency response times.
- Tracing: Add distributed tracing for cross-provider operations and upload pipelines.
- Profiling: Periodic profiling of hot paths in file upload and analytics endpoints.
- Capacity Planning: Monitor resource utilization and adjust instance sizes or replica counts.

[No sources needed since this section provides general guidance]

### Security Considerations for Production
- HTTPS/TLS: Terminate TLS at ingress/load balancer; enforce secure cookies in production.
- CORS: Restrict allowed origins to known domains.
- Rate Limiting: Enforce per-client limits to mitigate abuse.
- Headers: Helmet headers applied to reduce XSS and clickjacking risks.
- Secrets: Inject secrets via orchestrator secret stores; never commit to repository.
- Encryption: AES-256-GCM for stored provider OAuth tokens; validate encryption key format.

**Section sources**
- [backend/src/config/env.ts:1-102](file://backend/src/config/env.ts#L1-L102)
- [backend/src/config/logger.ts:1-25](file://backend/src/config/logger.ts#L1-L25)

### Network Security Policies
- Ingress Rules: Restrict inbound traffic to necessary ports and CIDR ranges.
- Egress Rules: Allow outbound only to required services (MongoDB, Redis, cloud providers).
- Internal Traffic: Use private subnets and service meshes or network policies for inter-service communication.
- Scanning: Regular vulnerability scanning for base images and dependencies.

[No sources needed since this section provides general guidance]

## Dependency Analysis
The backend depends on:
- Express for HTTP server and middleware.
- Mongoose for MongoDB interaction.
- ioredis for Redis client.
- Pino for structured logging.
- Zod for environment validation.
- Helmet, CORS, compression, cookie-parser, rate limiting, JWT, bcryptjs for security and utilities.

The frontend depends on:
- React, Redux Toolkit, React Router, Recharts.
- Axios for API calls.
- Vite for build tooling.

```mermaid
graph TB
Client["Client Browser"] --> FE["Frontend SPA"]
FE --> BE["Backend API"]
BE --> DB["MongoDB"]
BE --> Cache["Redis"]
BE --> Providers["Cloud Provider APIs"]
```

**Diagram sources**
- [backend/package.json:1-60](file://backend/package.json#L1-L60)
- [frontend/package.json:1-45](file://frontend/package.json#L1-L45)

**Section sources**
- [backend/package.json:1-60](file://backend/package.json#L1-L60)
- [frontend/package.json:1-45](file://frontend/package.json#L1-L45)

## Performance Considerations
- Connection Pooling: Tune MongoDB and Redis connection pools for expected concurrency.
- Compression: Enable response compression for large payloads.
- Pagination: Use pagination for file listings and analytics endpoints.
- Streaming: Stream uploads/downloads to reduce memory pressure.
- Caching: Cache read-heavy metadata in Redis where appropriate.
- Worker Queues: Offload heavy tasks to background workers to keep API responsive.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Startup Failure Due to Invalid Environment: Review environment variables against the schema; ensure required secrets meet length/format constraints.
- Readiness Failures: Verify MongoDB and Redis connectivity; check URIs and network policies.
- Graceful Shutdown Hangs: Inspect logs for dependency teardown errors; ensure in-flight requests complete within timeout.
- High Error Rates: Correlate request IDs with logs; check validation errors and malformed JSON payloads.
- Secret Leakage in Logs: Confirm Pino redaction rules are active and sensitive headers are not logged.

**Section sources**
- [backend/src/config/env.ts:1-102](file://backend/src/config/env.ts#L1-L102)
- [backend/src/server.ts:1-75](file://backend/src/server.ts#L1-L75)
- [backend/src/middleware/errorHandler.ts:1-63](file://backend/src/middleware/errorHandler.ts#L1-L63)
- [backend/src/config/logger.ts:1-25](file://backend/src/config/logger.ts#L1-L25)

## Conclusion
CloudX has a solid foundation for production deployment with strict environment validation, structured logging, standardized error handling, and explicit health endpoints. While Docker Compose, GitHub Actions, AWS, Kubernetes, Terraform, and Prometheus/Grafana are planned for future phases, the current implementation provides clear extension points for containerization, orchestration, and observability. Adopting the recommended strategies will enable scalable, secure, and observable deployments aligned with the project’s roadmap.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Current Deployment Status Summary
- Phases 1–4 Implemented: Foundation, Auth, Provider Integrations, Unified File Explorer & Analytics.
- Planned Phase 7: DevOps including Docker Compose, GitHub Actions CI/CD, AWS deployment, Kubernetes & Terraform, Prometheus + Grafana.

**Section sources**
- [README.md:1-86](file://README.md#L1-L86)
- [docs/architecture/SYSTEM_ARCHITECTURE.md:459-478](file://docs/architecture/SYSTEM_ARCHITECTURE.md#L459-L478)