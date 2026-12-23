# Authentication API

<cite>
**Referenced Files in This Document**
- [auth.routes.ts](file://backend/src/routes/auth.routes.ts)
- [auth.controller.ts](file://backend/src/controllers/auth.controller.ts)
- [auth.service.ts](file://backend/src/services/auth.service.ts)
- [token.service.ts](file://backend/src/services/token.service.ts)
- [auth.ts](file://backend/src/middleware/auth.ts)
- [auth.validator.ts](file://backend/src/validators/auth.validator.ts)
- [User.model.ts](file://backend/src/models/User.model.ts)
- [UserPreference.model.ts](file://backend/src/models/UserPreference.model.ts)
- [ActivityLog.model.ts](file://backend/src/models/ActivityLog.model.ts)
- [ApiError.ts](file://backend/src/utils/ApiError.ts)
- [env.ts](file://backend/src/config/env.ts)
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
This document provides comprehensive API documentation for CloudX authentication endpoints. It covers user registration, sign-in, token refresh using HttpOnly cookies, logout, profile retrieval, preference updates, and audit log viewing. Each endpoint includes request/response schemas, validation rules, JWT handling, cookie specifications, error codes, and security considerations.

## Project Structure
Authentication is implemented with a layered structure:
- Routes define HTTP endpoints and apply middleware such as validation and bearer authentication.
- Controllers handle HTTP concerns and delegate business logic to services.
- Services implement core authentication logic, including password hashing, token issuance, and database operations.
- Models define Mongoose schemas for users, preferences, and activity logs.
- Token service manages JWT signing/verification and cookie options.
- Middleware validates Bearer tokens and enforces authentication.
- Validators enforce input schemas using Zod.
- Environment configuration defines JWT secrets, expiry, and cookie behavior.

```mermaid
graph TB
Client["Client"] --> Routes["Auth Routes<br/>/api/v1/auth/*"]
Routes --> Controller["Auth Controller"]
Controller --> Service["Auth Service"]
Service --> DB["MongoDB<br/>Users / Preferences / Activity"]
Controller --> TokenSvc["Token Service<br/>JWT + Cookies"]
Routes --> Validate["Validation Middleware"]
Routes --> AuthMW["Bearer Auth Middleware"]
```

**Diagram sources**
- [auth.routes.ts:13-130](file://backend/src/routes/auth.routes.ts#L13-L130)
- [auth.controller.ts:9-120](file://backend/src/controllers/auth.controller.ts#L9-L120)
- [auth.service.ts:42-219](file://backend/src/services/auth.service.ts#L42-L219)
- [token.service.ts:28-91](file://backend/src/services/token.service.ts#L28-L91)
- [auth.ts:14-33](file://backend/src/middleware/auth.ts#L14-L33)

**Section sources**
- [auth.routes.ts:1-132](file://backend/src/routes/auth.routes.ts#L1-L132)
- [auth.controller.ts:1-121](file://backend/src/controllers/auth.controller.ts#L1-L121)
- [auth.service.ts:1-221](file://backend/src/services/auth.service.ts#L1-L221)
- [token.service.ts:1-92](file://backend/src/services/token.service.ts#L1-L92)
- [auth.ts:1-69](file://backend/src/middleware/auth.ts#L1-L69)
- [auth.validator.ts:1-30](file://backend/src/validators/auth.validator.ts#L1-L30)
- [User.model.ts:1-60](file://backend/src/models/User.model.ts#L1-L60)
- [UserPreference.model.ts:1-57](file://backend/src/models/UserPreference.model.ts#L1-L57)
- [ActivityLog.model.ts:1-73](file://backend/src/models/ActivityLog.model.ts#L1-L73)
- [ApiError.ts:1-62](file://backend/src/utils/ApiError.ts#L1-L62)
- [env.ts:1-102](file://backend/src/config/env.ts#L1-L102)

## Core Components
- Routes: Define endpoints under /api/v1/auth with OpenAPI annotations, validation, and bearer auth where required.
- Controller: Orchestrates requests, sets cookies, calls services, and returns standardized responses.
- Service: Implements registration, login, refresh, profile retrieval, preference updates, and activity queries; ensures database readiness and issues tokens.
- Token Service: Issues access and refresh JWTs, verifies them, and provides secure cookie options.
- Middleware: Validates Bearer tokens and injects user context into requests.
- Validators: Enforce input schemas for register, login, and preferences update.
- Models: Define data structures for users, preferences, and activity logs.
- Error Handling: Centralized ApiError types map to HTTP status codes and machine-readable codes.

**Section sources**
- [auth.routes.ts:13-130](file://backend/src/routes/auth.routes.ts#L13-L130)
- [auth.controller.ts:9-120](file://backend/src/controllers/auth.controller.ts#L9-L120)
- [auth.service.ts:42-219](file://backend/src/services/auth.service.ts#L42-L219)
- [token.service.ts:28-91](file://backend/src/services/token.service.ts#L28-L91)
- [auth.ts:14-33](file://backend/src/middleware/auth.ts#L14-L33)
- [auth.validator.ts:3-30](file://backend/src/validators/auth.validator.ts#L3-L30)
- [User.model.ts:16-59](file://backend/src/models/User.model.ts#L16-L59)
- [UserPreference.model.ts:15-56](file://backend/src/models/UserPreference.model.ts#L15-L56)
- [ActivityLog.model.ts:18-72](file://backend/src/models/ActivityLog.model.ts#L18-L72)
- [ApiError.ts:10-61](file://backend/src/utils/ApiError.ts#L10-L61)

## Architecture Overview
The authentication flow uses short-lived access tokens (JWT) and long-lived refresh tokens stored in HttpOnly cookies. Protected endpoints require a Bearer token in the Authorization header. The refresh endpoint reissues tokens based on the refresh cookie without requiring an Authorization header.

```mermaid
sequenceDiagram
participant C as "Client"
participant R as "Auth Routes"
participant V as "Validate Middleware"
participant A as "Auth Middleware"
participant CT as "Auth Controller"
participant S as "Auth Service"
participant T as "Token Service"
participant D as "Database"
C->>R : POST /api/v1/auth/register
R->>V : validate body
V-->>R : pass or 400
R->>CT : register(req)
CT->>S : register(body, meta)
S->>D : check email, create user, preferences, activity
S->>T : issueTokenPair(user, config)
T-->>S : {accessToken, refreshToken}
S-->>CT : {user, accessToken, refreshToken}
CT->>T : getRefreshCookieOptions(config)
CT-->>C : 201 + accessToken + refresh cookie
C->>R : POST /api/v1/auth/login
R->>V : validate body
R->>CT : login(req)
CT->>S : login(body, meta)
S->>D : find user, compare password
S->>T : issueTokenPair(user, config)
CT-->>C : 200 + accessToken + refresh cookie
C->>R : POST /api/v1/auth/refresh
R->>CT : refresh(req)
CT->>S : refresh(refreshCookie)
S->>T : verifyRefreshToken(refreshToken, config)
S->>D : find user by sub
S->>T : issueTokenPair(user, config)
CT-->>C : 200 + new accessToken + refreshed cookie
C->>R : GET /api/v1/auth/me
R->>A : requireAuth
A->>T : verifyAccessToken(Bearer)
T-->>A : payload
A-->>R : req.user set
R->>CT : me(req)
CT->>S : getCurrentProfile(userId)
S->>D : fetch user + preferences
S-->>CT : profile
CT-->>C : 200 + profile
```

**Diagram sources**
- [auth.routes.ts:33-128](file://backend/src/routes/auth.routes.ts#L33-L128)
- [auth.controller.ts:13-109](file://backend/src/controllers/auth.controller.ts#L13-L109)
- [auth.service.ts:57-210](file://backend/src/services/auth.service.ts#L57-L210)
- [token.service.ts:28-91](file://backend/src/services/token.service.ts#L28-L91)
- [auth.ts:14-33](file://backend/src/middleware/auth.ts#L14-L33)

## Detailed Component Analysis

### POST /api/v1/auth/register
Registers a new account, validates input, hashes the password, creates default preferences, records an audit log, and issues JWTs. A refresh token is set in an HttpOnly cookie.

- Path: /api/v1/auth/register
- Method: POST
- Headers: Content-Type: application/json
- Body schema:
  - name: string, trimmed, min 2, max 120
  - email: string, trimmed, valid email, lowercased
  - password: string, min 8, max 128, must include uppercase, lowercase, and digit
- Success response: 201
  - message: Account registered successfully
  - data:
    - user: object with id, name, email, role, isEmailVerified, createdAt
    - accessToken: string
- Cookie:
  - Name: cloudx_refresh_token
  - Options: httpOnly=true, secure=(COOKIE_SECURE or production), sameSite=lax, path=/api/{API_VERSION}/auth, maxAge=7 days
- Errors:
  - 400: Validation errors from body schema
  - 409: Email already registered
  - 503: Database not connected or JWT secrets missing

Security considerations:
- Passwords are hashed before storage.
- Refresh token is HttpOnly and scoped to the API path.
- Audit log records registration with IP and User-Agent.

**Section sources**
- [auth.routes.ts:18-33](file://backend/src/routes/auth.routes.ts#L18-L33)
- [auth.controller.ts:13-29](file://backend/src/controllers/auth.controller.ts#L13-L29)
- [auth.service.ts:57-98](file://backend/src/services/auth.service.ts#L57-L98)
- [token.service.ts:83-91](file://backend/src/services/token.service.ts#L83-L91)
- [auth.validator.ts:3-13](file://backend/src/validators/auth.validator.ts#L3-L13)
- [User.model.ts:16-59](file://backend/src/models/User.model.ts#L16-L59)
- [UserPreference.model.ts:15-56](file://backend/src/models/UserPreference.model.ts#L15-L56)
- [ActivityLog.model.ts:18-72](file://backend/src/models/ActivityLog.model.ts#L18-L72)
- [ApiError.ts:46-60](file://backend/src/utils/ApiError.ts#L46-L60)
- [env.ts:43-46](file://backend/src/config/env.ts#L43-L46)

### POST /api/v1/auth/login
Signs in a user with email and password, verifies credentials, updates last login timestamp, records audit log, and issues JWTs. A refresh token is set in an HttpOnly cookie.

- Path: /api/v1/auth/login
- Method: POST
- Headers: Content-Type: application/json
- Body schema:
  - email: string, trimmed, valid email, lowercased
  - password: string, min 1
- Success response: 200
  - message: Signed in successfully
  - data:
    - user: object with id, name, email, role, isEmailVerified, createdAt
    - accessToken: string
- Cookie: Same as register
- Errors:
  - 400: Validation errors from body schema
  - 401: Invalid email or password
  - 503: Database not connected or JWT secrets missing

Security considerations:
- Failed attempts record an audit log entry.
- Refresh token is HttpOnly and scoped to the API path.

**Section sources**
- [auth.routes.ts:35-48](file://backend/src/routes/auth.routes.ts#L35-L48)
- [auth.controller.ts:31-46](file://backend/src/controllers/auth.controller.ts#L31-L46)
- [auth.service.ts:100-143](file://backend/src/services/auth.service.ts#L100-L143)
- [token.service.ts:83-91](file://backend/src/services/token.service.ts#L83-L91)
- [auth.validator.ts:15-18](file://backend/src/validators/auth.validator.ts#L15-L18)
- [User.model.ts:16-59](file://backend/src/models/User.model.ts#L16-L59)
- [ActivityLog.model.ts:18-72](file://backend/src/models/ActivityLog.model.ts#L18-L72)
- [ApiError.ts:34-36](file://backend/src/utils/ApiError.ts#L34-L36)

### POST /api/v1/auth/refresh
Reissues access and refresh tokens using the HttpOnly refresh cookie. No Authorization header is required.

- Path: /api/v1/auth/refresh
- Method: POST
- Headers: None required
- Cookie:
  - Name: cloudx_refresh_token
  - Must be present and valid
- Success response: 200
  - message: Session refreshed
  - data:
    - user: object with id, name, email, role, isEmailVerified, createdAt
    - accessToken: string
- Cookie: Refreshed with updated expiration
- Errors:
  - 401: Missing or invalid refresh cookie
  - 503: Database not connected or JWT secrets missing

Security considerations:
- Refresh token verification enforces type 'refresh' and checks subject, email, and role.
- New refresh token is issued and replaces the existing one.

**Section sources**
- [auth.routes.ts:50-63](file://backend/src/routes/auth.routes.ts#L50-L63)
- [auth.controller.ts:48-61](file://backend/src/controllers/auth.controller.ts#L48-L61)
- [auth.service.ts:145-165](file://backend/src/services/auth.service.ts#L145-L165)
- [token.service.ts:55-81](file://backend/src/services/token.service.ts#L55-L81)
- [token.service.ts:83-91](file://backend/src/services/token.service.ts#L83-L91)
- [ApiError.ts:34-36](file://backend/src/utils/ApiError.ts#L34-L36)

### POST /api/v1/auth/logout
Clears the HttpOnly refresh session cookie to terminate the session.

- Path: /api/v1/auth/logout
- Method: POST
- Headers: None required
- Cookie:
  - Name: cloudx_refresh_token
  - Cleared with matching path and options
- Success response: 200
  - message: Signed out successfully
  - data:
    - signedOut: true
- Errors:
  - None expected; always clears cookie

Security considerations:
- Cookie clearing removes the refresh token from the client.
- Path and options match those used when setting the cookie.

**Section sources**
- [auth.routes.ts:65-76](file://backend/src/routes/auth.routes.ts#L65-L76)
- [auth.controller.ts:63-72](file://backend/src/controllers/auth.controller.ts#L63-L72)
- [token.service.ts:83-91](file://backend/src/services/token.service.ts#L83-L91)

### GET /api/v1/auth/me
Retrieves the authenticated user’s profile and preferences. Requires a valid Bearer token.

- Path: /api/v1/auth/me
- Method: GET
- Headers:
  - Authorization: Bearer <access_token>
- Success response: 200
  - message: User profile retrieved
  - data:
    - user: object with id, name, email, role, isEmailVerified, createdAt
    - preferences: object with theme, defaultViewMode, aiProcessingConsent, duplicateAutoScan, updatedAt, createdAt
- Errors:
  - 401: Unauthorized if Authorization header is missing or invalid

Security considerations:
- Access token is verified and decoded to extract user identity.
- Profile excludes sensitive fields like passwordHash.

**Section sources**
- [auth.routes.ts:78-93](file://backend/src/routes/auth.routes.ts#L78-L93)
- [auth.controller.ts:74-83](file://backend/src/controllers/auth.controller.ts#L74-L83)
- [auth.service.ts:167-180](file://backend/src/services/auth.service.ts#L167-L180)
- [auth.ts:14-33](file://backend/src/middleware/auth.ts#L14-L33)
- [User.model.ts:16-59](file://backend/src/models/User.model.ts#L16-L59)
- [UserPreference.model.ts:15-56](file://backend/src/models/UserPreference.model.ts#L15-L56)
- [ApiError.ts:34-36](file://backend/src/utils/ApiError.ts#L34-L36)

### PATCH /api/v1/auth/preferences
Updates authenticated user preferences. Requires a valid Bearer token and validated body.

- Path: /api/v1/auth/preferences
- Method: PATCH
- Headers:
  - Authorization: Bearer <access_token>
  - Content-Type: application/json
- Body schema:
  - theme: enum 'dark' | 'light', optional
  - defaultViewMode: enum 'grid' | 'list', optional
  - aiProcessingConsent: boolean, optional
  - duplicateAutoScan: boolean, optional
  - At least one field must be provided
- Success response: 200
  - message: User preferences updated
  - data:
    - preferences: object with theme, defaultViewMode, aiProcessingConsent, duplicateAutoScan, updatedAt, createdAt
- Errors:
  - 400: Validation errors from body schema
  - 401: Unauthorized if Authorization header is missing or invalid

Security considerations:
- Only authenticated users can update their own preferences.
- Upsert ensures preferences exist even if not previously created.

**Section sources**
- [auth.routes.ts:95-113](file://backend/src/routes/auth.routes.ts#L95-L113)
- [auth.controller.ts:85-94](file://backend/src/controllers/auth.controller.ts#L85-L94)
- [auth.service.ts:182-199](file://backend/src/services/auth.service.ts#L182-L199)
- [auth.validator.ts:20-30](file://backend/src/validators/auth.validator.ts#L20-L30)
- [UserPreference.model.ts:15-56](file://backend/src/models/UserPreference.model.ts#L15-L56)
- [ApiError.ts:34-36](file://backend/src/utils/ApiError.ts#L34-L36)

### GET /api/v1/auth/activity
Lists recent audit activity logs for the authenticated user. Requires a valid Bearer token. Supports optional limit parameter.

- Path: /api/v1/auth/activity
- Method: GET
- Headers:
  - Authorization: Bearer <access_token>
- Query parameters:
  - limit: number, defaults to 10, clamped between 1 and 50
- Success response: 200
  - message: Recent activity retrieved
  - data:
    - activities: array of activity log entries with userId, action, provider, fileId, status, ipAddress, userAgent, metadata, timestamp
- Errors:
  - 401: Unauthorized if Authorization header is missing or invalid

Security considerations:
- Activity logs are filtered by the authenticated user’s ID.
- Limit is bounded to prevent excessive queries.

**Section sources**
- [auth.routes.ts:115-128](file://backend/src/routes/auth.routes.ts#L115-L128)
- [auth.controller.ts:96-109](file://backend/src/controllers/auth.controller.ts#L96-L109)
- [auth.service.ts:201-210](file://backend/src/services/auth.service.ts#L201-L210)
- [ActivityLog.model.ts:18-72](file://backend/src/models/ActivityLog.model.ts#L18-L72)
- [ApiError.ts:34-36](file://backend/src/utils/ApiError.ts#L34-L36)

## Dependency Analysis
The authentication subsystem depends on environment configuration for JWT secrets and expiry, Mongoose models for persistence, and centralized error handling.

```mermaid
graph LR
Env["Environment Config<br/>JWT secrets, expiry, cookie flags"] --> TokenSvc["Token Service"]
TokenSvc --> Routes["Auth Routes"]
Routes --> Controller["Auth Controller"]
Controller --> Service["Auth Service"]
Service --> UserModel["User Model"]
Service --> PrefModel["User Preference Model"]
Service --> ActModel["Activity Log Model"]
Controller --> ApiErr["ApiError"]
Service --> ApiErr
```

**Diagram sources**
- [env.ts:26-71](file://backend/src/config/env.ts#L26-L71)
- [token.service.ts:28-91](file://backend/src/services/token.service.ts#L28-L91)
- [auth.routes.ts:13-130](file://backend/src/routes/auth.routes.ts#L13-L130)
- [auth.controller.ts:9-120](file://backend/src/controllers/auth.controller.ts#L9-L120)
- [auth.service.ts:42-219](file://backend/src/services/auth.service.ts#L42-L219)
- [User.model.ts:16-59](file://backend/src/models/User.model.ts#L16-L59)
- [UserPreference.model.ts:15-56](file://backend/src/models/UserPreference.model.ts#L15-L56)
- [ActivityLog.model.ts:18-72](file://backend/src/models/ActivityLog.model.ts#L18-L72)
- [ApiError.ts:10-61](file://backend/src/utils/ApiError.ts#L10-L61)

**Section sources**
- [env.ts:26-71](file://backend/src/config/env.ts#L26-L71)
- [token.service.ts:28-91](file://backend/src/services/token.service.ts#L28-L91)
- [auth.routes.ts:13-130](file://backend/src/routes/auth.routes.ts#L13-L130)
- [auth.controller.ts:9-120](file://backend/src/controllers/auth.controller.ts#L9-L120)
- [auth.service.ts:42-219](file://backend/src/services/auth.service.ts#L42-L219)
- [User.model.ts:16-59](file://backend/src/models/User.model.ts#L16-L59)
- [UserPreference.model.ts:15-56](file://backend/src/models/UserPreference.model.ts#L15-L56)
- [ActivityLog.model.ts:18-72](file://backend/src/models/ActivityLog.model.ts#L18-L72)
- [ApiError.ts:10-61](file://backend/src/utils/ApiError.ts#L10-L61)

## Performance Considerations
- Use short-lived access tokens to reduce risk exposure and minimize server-side state.
- Refresh tokens are long-lived but stored securely in HttpOnly cookies scoped to the API path.
- Clamp activity query limits to prevent large result sets.
- Ensure MongoDB connection readiness before processing authentication requests to avoid unnecessary latency.
- Hash passwords with appropriate cost factor; current implementation uses a secure default.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- 401 Unauthorized:
  - Missing or malformed Authorization header for protected endpoints.
  - Expired or invalid access token.
  - Missing or invalid refresh cookie for refresh endpoint.
- 409 Conflict:
  - Email already registered during signup.
- 503 Service Unavailable:
  - Database connection not established.
  - JWT secrets not configured.
- Validation failures:
  - Incorrect email format, insufficient password complexity, or missing preference fields.

Debugging tips:
- Verify environment variables for JWT_ACCESS_SECRET, JWT_REFRESH_SECRET, and COOKIE_SECURE.
- Check that the refresh cookie path matches the API version prefix.
- Inspect audit logs for failed login attempts and registration events.

**Section sources**
- [auth.ts:14-33](file://backend/src/middleware/auth.ts#L14-L33)
- [token.service.ts:16-26](file://backend/src/services/token.service.ts#L16-L26)
- [token.service.ts:55-81](file://backend/src/services/token.service.ts#L55-L81)
- [token.service.ts:83-91](file://backend/src/services/token.service.ts#L83-L91)
- [auth.service.ts:49-55](file://backend/src/services/auth.service.ts#L49-L55)
- [auth.service.ts:63-66](file://backend/src/services/auth.service.ts#L63-L66)
- [auth.service.ts:107-122](file://backend/src/services/auth.service.ts#L107-L122)
- [auth.service.ts:148-156](file://backend/src/services/auth.service.ts#L148-L156)
- [auth.validator.ts:3-30](file://backend/src/validators/auth.validator.ts#L3-L30)
- [ApiError.ts:34-60](file://backend/src/utils/ApiError.ts#L34-L60)
- [env.ts:43-51](file://backend/src/config/env.ts#L43-L51)

## Conclusion
CloudX authentication endpoints provide secure user registration, sign-in, token refresh via HttpOnly cookies, logout, profile retrieval, preference updates, and audit log viewing. Input validation, JWT-based authorization, and centralized error handling ensure robust and predictable behavior. Proper configuration of JWT secrets, cookie settings, and database connectivity is essential for reliable operation.

[No sources needed since this section summarizes without analyzing specific files]