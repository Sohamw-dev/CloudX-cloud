# JWT Authentication Flow

<cite>
**Referenced Files in This Document**
- [auth.controller.ts](file://backend/src/controllers/auth.controller.ts)
- [auth.service.ts](file://backend/src/services/auth.service.ts)
- [token.service.ts](file://backend/src/services/token.service.ts)
- [auth.ts](file://backend/src/middleware/auth.ts)
- [auth.routes.ts](file://backend/src/routes/auth.routes.ts)
- [User.model.ts](file://backend/src/models/User.model.ts)
- [auth.validator.ts](file://backend/src/validators/auth.validator.ts)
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
This document explains CloudX’s JWT authentication flow, including user registration with email validation and password hashing, login with credential verification, access token issuance, HttpOnly refresh cookie handling, token refresh, logout, and profile retrieval. It also documents the middleware that extracts and validates Bearer tokens from Authorization headers, along with request/response examples, error handling patterns, and security considerations for token management.

## Project Structure
The authentication feature is implemented across controllers, services, middleware, routes, validators, models, and configuration:

- Routes define HTTP endpoints and apply validation and auth middleware.
- Controllers handle HTTP concerns and delegate to services.
- Services implement business logic: registration, login, refresh, profile, preferences, activity.
- Token service issues and verifies JWTs and configures refresh cookies.
- Middleware validates Bearer tokens and enforces roles.
- Validators enforce input schemas.
- Models define user schema and fields.
- Environment configuration defines JWT secrets, expiry, and cookie behavior.

```mermaid
graph TB
Client["Client"] --> Routes["Auth Routes<br/>/auth/*"]
Routes --> Controller["Auth Controller"]
Controller --> Service["Auth Service"]
Service --> TokenService["Token Service"]
Service --> UserDB["User Model (MongoDB)"]
Controller --> Cookie["HttpOnly Refresh Cookie"]
Middleware["Auth Middleware"] --> Controller
Validator["Input Validators"] --> Routes
Env["Environment Config"] --> TokenService
```

**Diagram sources**
- [auth.routes.ts:13-130](file://backend/src/routes/auth.routes.ts#L13-L130)
- [auth.controller.ts:9-120](file://backend/src/controllers/auth.controller.ts#L9-L120)
- [auth.service.ts:42-220](file://backend/src/services/auth.service.ts#L42-L220)
- [token.service.ts:14-91](file://backend/src/services/token.service.ts#L14-L91)
- [auth.ts:14-68](file://backend/src/middleware/auth.ts#L14-L68)
- [auth.validator.ts:1-30](file://backend/src/validators/auth.validator.ts#L1-L30)
- [env.ts:26-101](file://backend/src/config/env.ts#L26-L101)

**Section sources**
- [auth.routes.ts:1-132](file://backend/src/routes/auth.routes.ts#L1-L132)
- [auth.controller.ts:1-121](file://backend/src/controllers/auth.controller.ts#L1-L121)
- [auth.service.ts:1-221](file://backend/src/services/auth.service.ts#L1-L221)
- [token.service.ts:1-92](file://backend/src/services/token.service.ts#L1-L92)
- [auth.ts:1-69](file://backend/src/middleware/auth.ts#L1-L69)
- [auth.validator.ts:1-30](file://backend/src/validators/auth.validator.ts#L1-L30)
- [User.model.ts:1-60](file://backend/src/models/User.model.ts#L1-L60)
- [env.ts:1-102](file://backend/src/config/env.ts#L1-L102)

## Core Components
- Auth controller: Maps HTTP requests to service methods, sets refresh cookies, returns standardized responses.
- Auth service: Implements registration, login, refresh, profile retrieval, preference updates, and activity listing. Uses bcrypt for password hashing and calls token service for JWTs.
- Token service: Issues access and refresh JWTs, verifies them, and provides cookie options for refresh tokens.
- Auth middleware: Validates Bearer tokens from Authorization header and injects decoded payload into req.user.
- Validators: Enforce input schemas for register, login, and preferences update.
- User model: Defines user fields, including hashed password and role.
- Environment config: Provides JWT secrets, expiry times, cookie secure flag, and API version used in cookie path.

Key responsibilities:
- Registration: Validate input, check uniqueness, hash password, create user and preferences, log activity, issue tokens.
- Login: Find user by email, compare password, update last login, log activity, issue tokens.
- Refresh: Verify refresh token, fetch user, issue new token pair, rotate refresh cookie.
- Logout: Clear refresh cookie.
- Profile: Return public user data and preferences.

**Section sources**
- [auth.controller.ts:13-119](file://backend/src/controllers/auth.controller.ts#L13-L119)
- [auth.service.ts:57-210](file://backend/src/services/auth.service.ts#L57-L210)
- [token.service.ts:28-91](file://backend/src/services/token.service.ts#L28-L91)
- [auth.ts:14-68](file://backend/src/middleware/auth.ts#L14-L68)
- [auth.validator.ts:3-30](file://backend/src/validators/auth.validator.ts#L3-L30)
- [User.model.ts:16-59](file://backend/src/models/User.model.ts#L16-L59)
- [env.ts:26-101](file://backend/src/config/env.ts#L26-L101)

## Architecture Overview
The authentication flow uses a layered architecture:

- Routes layer applies validation and optional or required auth middleware.
- Controllers translate HTTP I/O to service calls and manage cookies.
- Services encapsulate business logic and interact with MongoDB via Mongoose models.
- Token service handles JWT signing and verification and cookie configuration.
- Middleware ensures protected routes receive valid Bearer tokens.

```mermaid
sequenceDiagram
participant C as "Client"
participant R as "Auth Routes"
participant V as "Validators"
participant M as "Auth Middleware"
participant CT as "Auth Controller"
participant S as "Auth Service"
participant T as "Token Service"
participant DB as "User Model"
Note over C,R : Register/Login/Refresh/Logout/Profile flows
C->>R : POST /auth/register
R->>V : validate body
V-->>R : validated input
R->>CT : register(req.body)
CT->>S : register(input, auditMeta)
S->>DB : find by email
DB-->>S : existing?
S->>DB : create user + preferences + activity
S->>T : issueTokenPair(user, config)
T-->>S : {accessToken, refreshToken}
S-->>CT : {user, accessToken, refreshToken}
CT->>C : Set-Cookie refresh, 201 JSON
C->>R : POST /auth/login
R->>V : validate body
R->>CT : login(req.body)
CT->>S : login(input, auditMeta)
S->>DB : findOne(+passwordHash)
S->>S : bcrypt.compare
S->>DB : save lastLoginAt
S->>DB : create activity
S->>T : issueTokenPair(user, config)
T-->>S : {accessToken, refreshToken}
S-->>CT : {user, accessToken, refreshToken}
CT->>C : Set-Cookie refresh, 200 JSON
C->>R : POST /auth/refresh
R->>CT : refresh()
CT->>S : refresh(refreshCookie)
S->>T : verifyRefreshToken(token, config)
T-->>S : payload
S->>DB : findById(payload.sub)
DB-->>S : user
S->>T : issueTokenPair(user, config)
T-->>S : {accessToken, refreshToken}
S-->>CT : {user, accessToken, refreshToken}
CT->>C : Set-Cookie refresh, 200 JSON
C->>R : POST /auth/logout
R->>CT : logout()
CT->>C : Clear-Cookie refresh, 200 JSON
C->>R : GET /auth/me
R->>M : requireAuth (Bearer)
M->>T : verifyAccessToken(token, config)
T-->>M : payload
M-->>R : req.user set
R->>CT : me()
CT->>S : getCurrentProfile(userId)
S->>DB : findById + preferences
DB-->>S : user + preferences
S-->>CT : profile
CT->>C : 200 JSON
```

**Diagram sources**
- [auth.routes.ts:33-128](file://backend/src/routes/auth.routes.ts#L33-L128)
- [auth.controller.ts:13-119](file://backend/src/controllers/auth.controller.ts#L13-L119)
- [auth.service.ts:57-210](file://backend/src/services/auth.service.ts#L57-L210)
- [token.service.ts:28-91](file://backend/src/services/token.service.ts#L28-L91)
- [auth.ts:14-68](file://backend/src/middleware/auth.ts#L14-L68)

## Detailed Component Analysis

### Registration Flow
- Input validation: name, email, password rules enforced by validator.
- Uniqueness: email checked against existing users.
- Password hashing: bcrypt with salt rounds configured in service.
- Account creation: user record created with default role; preferences initialized; activity logged.
- Tokens: access and refresh JWTs issued; refresh token stored in HttpOnly cookie.

Request example
- Method: POST
- Path: /api/v1/auth/register
- Body:
  - name: string
  - email: string
  - password: string

Response examples
- Success: 201 with user object and accessToken; refresh cookie set.
- Conflict: 409 if email already exists.
- Validation error: 422 with field-level messages.

Security notes
- Password never returned; only public user fields are included.
- Refresh cookie is HttpOnly, scoped to API versioned path.

**Section sources**
- [auth.validator.ts:3-13](file://backend/src/validators/auth.validator.ts#L3-L13)
- [auth.controller.ts:13-29](file://backend/src/controllers/auth.controller.ts#L13-L29)
- [auth.service.ts:57-98](file://backend/src/services/auth.service.ts#L57-L98)
- [token.service.ts:28-53](file://backend/src/services/token.service.ts#L28-L53)
- [User.model.ts:16-59](file://backend/src/models/User.model.ts#L16-L59)

### Login Flow
- Input validation: email and password required.
- Credential verification: user lookup by email with passwordHash selected; bcrypt.compare.
- Activity logging: successful and failed attempts recorded.
- Last login timestamp updated on success.
- Tokens: access and refresh JWTs issued; refresh cookie set.

Request example
- Method: POST
- Path: /api/v1/auth/login
- Body:
  - email: string
  - password: string

Response examples
- Success: 200 with user object and accessToken; refresh cookie set.
- Unauthorized: 401 for invalid credentials.

Security notes
- Failed attempts are audited without revealing which field was incorrect.

**Section sources**
- [auth.validator.ts:15-18](file://backend/src/validators/auth.validator.ts#L15-L18)
- [auth.controller.ts:31-46](file://backend/src/controllers/auth.controller.ts#L31-L46)
- [auth.service.ts:100-143](file://backend/src/services/auth.service.ts#L100-L143)
- [token.service.ts:28-53](file://backend/src/services/token.service.ts#L28-L53)

### Token Refresh Flow
- Reads refresh token from HttpOnly cookie.
- Verifies refresh token using dedicated secret and expected type.
- Fetches user by subject; issues new token pair; rotates refresh cookie.

Request example
- Method: POST
- Path: /api/v1/auth/refresh
- Cookies: cloudx_refresh_token

Response examples
- Success: 200 with user object and accessToken; refresh cookie rotated.
- Unauthorized: 401 if refresh token missing or invalid.

Security notes
- Refresh token is short-lived relative to session but longer than access token.
- Rotation occurs on each refresh.

**Section sources**
- [auth.controller.ts:48-61](file://backend/src/controllers/auth.controller.ts#L48-L61)
- [auth.service.ts:145-165](file://backend/src/services/auth.service.ts#L145-L165)
- [token.service.ts:78-91](file://backend/src/services/token.service.ts#L78-L91)

### Logout Flow
- Clears the refresh cookie using matching options minus maxAge.
- Returns success response.

Request example
- Method: POST
- Path: /api/v1/auth/logout
- Cookies: cloudx_refresh_token

Response examples
- Success: 200 with signedOut flag.

Security notes
- Ensure client clears any in-memory tokens after logout.

**Section sources**
- [auth.controller.ts:63-72](file://backend/src/controllers/auth.controller.ts#L63-L72)
- [token.service.ts:83-91](file://backend/src/services/token.service.ts#L83-L91)

### Profile Retrieval
- Requires valid Bearer token via auth middleware.
- Returns public user data and associated preferences.

Request example
- Method: GET
- Path: /api/v1/auth/me
- Headers: Authorization: Bearer <accessToken>

Response examples
- Success: 200 with user and preferences.
- Unauthorized: 401 if token missing or invalid.

**Section sources**
- [auth.controller.ts:74-83](file://backend/src/controllers/auth.controller.ts#L74-L83)
- [auth.service.ts:167-180](file://backend/src/services/auth.service.ts#L167-L180)
- [auth.ts:14-33](file://backend/src/middleware/auth.ts#L14-L33)

### Preferences Update
- Requires valid Bearer token.
- Validates partial update fields.
- Upserts preferences for user.

Request example
- Method: PATCH
- Path: /api/v1/auth/preferences
- Headers: Authorization: Bearer <accessToken>
- Body:
  - theme?: 'dark' | 'light'
  - defaultViewMode?: 'grid' | 'list'
  - aiProcessingConsent?: boolean
  - duplicateAutoScan?: boolean

Response examples
- Success: 200 with updated preferences.
- Validation error: 422 if no fields provided.

**Section sources**
- [auth.controller.ts:85-94](file://backend/src/controllers/auth.controller.ts#L85-L94)
- [auth.validator.ts:20-30](file://backend/src/validators/auth.validator.ts#L20-L30)
- [auth.service.ts:182-199](file://backend/src/services/auth.service.ts#L182-L199)

### Activity Listing
- Requires valid Bearer token.
- Returns recent activity logs limited and sorted.

Request example
- Method: GET
- Path: /api/v1/auth/activity?limit=10
- Headers: Authorization: Bearer <accessToken>

Response examples
- Success: 200 with activities array.

**Section sources**
- [auth.controller.ts:96-109](file://backend/src/controllers/auth.controller.ts#L96-L109)
- [auth.service.ts:201-210](file://backend/src/services/auth.service.ts#L201-L210)

### Middleware Implementation
- Extracts Authorization header, checks Bearer prefix, trims token.
- Verifies access token using dedicated secret and expected type.
- Injects decoded payload into req.user for downstream handlers.
- Optional variant allows anonymous access when token is absent or invalid.
- Role-based authorization helper enforces allowed roles.

```mermaid
flowchart TD
Start(["Request"]) --> CheckHeader["Check Authorization header"]
CheckHeader --> HasBearer{"Starts with 'Bearer '?"}
HasBearer --> |No| ErrorMissing["Return unauthorized"]
HasBearer --> |Yes| ExtractToken["Extract token"]
ExtractToken --> ValidToken{"Token present?"}
ValidToken --> |No| ErrorEmpty["Return unauthorized"]
ValidToken --> |Yes| Verify["verifyAccessToken(token, config)"]
Verify --> Ok{"Valid?"}
Ok --> |Yes| Next["Set req.user and continue"]
Ok --> |No| ErrorInvalid["Return unauthorized"]
```

**Diagram sources**
- [auth.ts:14-33](file://backend/src/middleware/auth.ts#L14-L33)
- [token.service.ts:73-81](file://backend/src/services/token.service.ts#L73-L81)

**Section sources**
- [auth.ts:1-69](file://backend/src/middleware/auth.ts#L1-L69)
- [token.service.ts:55-81](file://backend/src/services/token.service.ts#L55-L81)

## Dependency Analysis
- Routes depend on validators and controller factory.
- Controller depends on service factory and token cookie options.
- Service depends on models, bcrypt, and token service.
- Token service depends on environment config and jsonwebtoken.
- Middleware depends on token service for verification.

```mermaid
graph LR
Routes["auth.routes.ts"] --> Controller["auth.controller.ts"]
Routes --> Validator["auth.validator.ts"]
Controller --> Service["auth.service.ts"]
Controller --> TokenCookie["token.service.ts (cookie options)"]
Service --> UserModel["User.model.ts"]
Service --> TokenSvc["token.service.ts (issue/verify)"]
Middleware["auth.ts"] --> TokenSvc
TokenSvc --> Env["config/env.ts"]
```

**Diagram sources**
- [auth.routes.ts:1-132](file://backend/src/routes/auth.routes.ts#L1-L132)
- [auth.controller.ts:1-121](file://backend/src/controllers/auth.controller.ts#L1-L121)
- [auth.service.ts:1-221](file://backend/src/services/auth.service.ts#L1-L221)
- [token.service.ts:1-92](file://backend/src/services/token.service.ts#L1-L92)
- [auth.ts:1-69](file://backend/src/middleware/auth.ts#L1-L69)
- [User.model.ts:1-60](file://backend/src/models/User.model.ts#L1-L60)
- [env.ts:1-102](file://backend/src/config/env.ts#L1-L102)

**Section sources**
- [auth.routes.ts:1-132](file://backend/src/routes/auth.routes.ts#L1-L132)
- [auth.controller.ts:1-121](file://backend/src/controllers/auth.controller.ts#L1-L121)
- [auth.service.ts:1-221](file://backend/src/services/auth.service.ts#L1-L221)
- [token.service.ts:1-92](file://backend/src/services/token.service.ts#L1-L92)
- [auth.ts:1-69](file://backend/src/middleware/auth.ts#L1-L69)
- [User.model.ts:1-60](file://backend/src/models/User.model.ts#L1-L60)
- [env.ts:1-102](file://backend/src/config/env.ts#L1-L102)

## Performance Considerations
- bcrypt cost factor: The service uses a fixed salt rounds value during hashing. Adjusting this impacts CPU usage and latency; balance security vs performance based on deployment scale.
- Database queries: Registration and login perform single lookups and writes; ensure indexes exist on email and userId fields to minimize query time.
- Token operations: JWT sign/verify are lightweight; avoid unnecessary re-signing by rotating refresh tokens only on refresh.
- Cookie path scoping: Restricting refresh cookie to API version path reduces exposure and improves cache efficiency.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common errors and resolutions:
- Missing or invalid Authorization header: Ensure clients send Authorization: Bearer <accessToken>.
- Invalid or expired token: Access tokens expire per configuration; use refresh endpoint to obtain a new access token.
- Missing refresh cookie: Ensure the client sends the HttpOnly refresh cookie on refresh and logout requests.
- Database unavailable: Registration, login, refresh, profile, preferences, and activity all require database connectivity; verify MONGO_URI and MongoDB status.
- JWT secrets not configured: Both access and refresh secrets must be set before issuing tokens.

Error patterns:
- Unauthorized: Returned for invalid credentials, missing/invalid tokens, or missing refresh cookie.
- Conflict: Returned when registering with an existing email.
- Not found: Returned when fetching profile for a non-existent user.
- Service unavailable: Returned when database or JWT secrets are misconfigured.

**Section sources**
- [auth.controller.ts:13-119](file://backend/src/controllers/auth.controller.ts#L13-L119)
- [auth.service.ts:49-210](file://backend/src/services/auth.service.ts#L49-L210)
- [token.service.ts:16-26](file://backend/src/services/token.service.ts#L16-L26)
- [auth.ts:14-33](file://backend/src/middleware/auth.ts#L14-L33)

## Conclusion
CloudX’s authentication system combines strict input validation, secure password hashing, dual JWT strategy with separate access and refresh tokens, and HttpOnly refresh cookies scoped to the API version. Protected endpoints rely on middleware that validates Bearer tokens and injects user context. The design supports rotation of refresh tokens, auditing of authentication events, and clear error signaling for common failure modes. Proper configuration of JWT secrets, cookie security flags, and database connectivity is essential for reliable operation.