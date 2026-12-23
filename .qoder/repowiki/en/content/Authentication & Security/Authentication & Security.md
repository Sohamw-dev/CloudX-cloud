# Authentication & Security

<cite>
**Referenced Files in This Document**
- [app.ts](file://backend/src/app.ts)
- [env.ts](file://backend/src/config/env.ts)
- [auth.controller.ts](file://backend/src/controllers/auth.controller.ts)
- [auth.service.ts](file://backend/src/services/auth.service.ts)
- [token.service.ts](file://backend/src/services/token.service.ts)
- [auth.ts](file://backend/src/middleware/auth.ts)
- [security.ts](file://backend/src/middleware/security.ts)
- [User.model.ts](file://backend/src/models/User.model.ts)
- [UserPreference.model.ts](file://backend/src/models/UserPreference.model.ts)
- [encryption.ts](file://backend/src/utils/encryption.ts)
- [auth.routes.ts](file://backend/src/routes/auth.routes.ts)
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
This document explains CloudX’s authentication and security implementation. It covers the complete authentication flow, including user registration, login with JWT access tokens, HttpOnly refresh cookies, token refresh, logout, profile management, and preferences. It also documents role-based access control guards, bcrypt password hashing, AES-256-GCM encryption for stored provider OAuth tokens, security headers configuration, CORS allowlist, rate limiting strategies, and middleware for authentication validation, token extraction, and authorization.

## Project Structure
CloudX organizes authentication logic across controllers, services, models, middleware, routes, and utilities:
- Controllers handle HTTP requests and responses for auth endpoints.
- Services implement business logic for registration, login, refresh, profile, and preferences.
- Models define users and preferences in MongoDB.
- Middleware enforces authentication, optional authentication, and role-based access control.
- Token service issues and verifies JWTs and manages refresh cookie options.
- Encryption utility secures sensitive provider tokens using AES-256-GCM.
- Security middleware configures helmet, CORS, compression, and rate limiting.
- App wiring applies global middleware and mounts API routes.

```mermaid
graph TB
Client["Client"] --> App["Express App<br/>createApp()"]
App --> Security["Security Middleware<br/>helmet, cors, compression, rateLimit"]
App --> CookieParser["Cookie Parser"]
App --> AuthRoutes["Auth Routes<br/>/api/v1/auth/*"]
AuthRoutes --> AuthController["Auth Controller"]
AuthController --> AuthService["Auth Service"]
AuthService --> UserModel["User Model"]
AuthService --> PreferenceModel["UserPreference Model"]
AuthService --> TokenService["Token Service"]
AuthService --> Encryption["Encryption Utility"]
```

**Diagram sources**
- [app.ts:25-65](file://backend/src/app.ts#L25-L65)
- [security.ts:12-64](file://backend/src/middleware/security.ts#L12-L64)
- [auth.routes.ts:13-131](file://backend/src/routes/auth.routes.ts#L13-L131)
- [auth.controller.ts:9-120](file://backend/src/controllers/auth.controller.ts#L9-L120)
- [auth.service.ts:42-220](file://backend/src/services/auth.service.ts#L42-L220)
- [token.service.ts:28-91](file://backend/src/services/token.service.ts#L28-L91)
- [encryption.ts:19-48](file://backend/src/utils/encryption.ts#L19-L48)

**Section sources**
- [app.ts:25-65](file://backend/src/app.ts#L25-L65)
- [auth.routes.ts:13-131](file://backend/src/routes/auth.routes.ts#L13-L131)

## Core Components
- Authentication controller: exposes register, login, refresh, logout, me, updatePreferences, getActivity.
- Authentication service: implements registration, login, refresh, profile retrieval, preference updates, and activity logs.
- Token service: issues access and refresh JWTs, verifies tokens, and provides refresh cookie options.
- Auth middleware: validates Bearer tokens, supports optional auth, and enforces roles via authorizeRoles.
- User model: stores hashed passwords, roles, and timestamps.
- User preference model: stores theme, view mode, default provider, AI consent, duplicate scan settings.
- Encryption utility: encrypts and decrypts sensitive provider tokens using AES-256-GCM.
- Security middleware: configures helmet, CORS allowlist, compression, and rate limiting.
- Environment configuration: validates secrets, JWT expiry, cookie security, and allowed origins.

Key responsibilities:
- Registration hashes passwords with bcrypt and creates a default preference record.
- Login verifies credentials, updates lastLoginAt, logs activity, and issues token pair.
- Refresh validates refresh token, reissues tokens, and rotates refresh cookie.
- Logout clears refresh cookie.
- Profile returns public user data and preferences.
- Preferences update is upserted per user.
- Activity log records authentication events.

**Section sources**
- [auth.controller.ts:9-120](file://backend/src/controllers/auth.controller.ts#L9-L120)
- [auth.service.ts:42-220](file://backend/src/services/auth.service.ts#L42-L220)
- [token.service.ts:28-91](file://backend/src/services/token.service.ts#L28-L91)
- [auth.ts:14-68](file://backend/src/middleware/auth.ts#L14-L68)
- [User.model.ts:1-60](file://backend/src/models/User.model.ts#L1-L60)
- [UserPreference.model.ts:1-57](file://backend/src/models/UserPreference.model.ts#L1-L57)
- [encryption.ts:19-48](file://backend/src/utils/encryption.ts#L19-L48)
- [security.ts:12-64](file://backend/src/middleware/security.ts#L12-L64)
- [env.ts:26-101](file://backend/src/config/env.ts#L26-L101)

## Architecture Overview
The authentication architecture uses short-lived access tokens (JWT) and long-lived refresh tokens stored in HttpOnly cookies. Access tokens are validated by middleware on protected routes; refresh tokens are used to obtain new access tokens without re-prompting credentials. Role-based access control restricts endpoints based on user roles. Sensitive provider tokens are encrypted at rest using AES-256-GCM. Global security middleware hardens headers, restricts CORS, compresses payloads, and limits request rates.

```mermaid
sequenceDiagram
participant Client as "Client"
participant App as "Express App"
participant Security as "Security Middleware"
participant Router as "Auth Routes"
participant Controller as "Auth Controller"
participant Service as "Auth Service"
participant Tokens as "Token Service"
participant DB as "MongoDB"
Client->>App : POST /api/v1/auth/register
App->>Security : Apply helmet, cors, compression, rateLimit
Security-->>App : Continue
App->>Router : Route to /register
Router->>Controller : register(req,res)
Controller->>Service : register(input, auditMeta)
Service->>DB : Create user + preference + activity
Service->>Tokens : issueTokenPair(user, config)
Tokens-->>Service : {accessToken, refreshToken}
Service-->>Controller : {user, accessToken, refreshToken}
Controller-->>Client : Set HttpOnly refresh cookie + 201 JSON
Client->>App : POST /api/v1/auth/login
App->>Router : Route to /login
Router->>Controller : login(req,res)
Controller->>Service : login(input, auditMeta)
Service->>DB : Find user, compare passwordHash
Service->>Tokens : issueTokenPair(user, config)
Controller-->>Client : Set HttpOnly refresh cookie + 200 JSON
Client->>App : GET /api/v1/auth/me (Bearer token)
App->>Router : Route to /me
Router->>Controller : me(req,res)
Controller->>Service : getCurrentProfile(userId)
Service->>DB : Fetch user + preferences
Service-->>Controller : {user, preferences}
Controller-->>Client : 200 JSON
Client->>App : POST /api/v1/auth/refresh
App->>Router : Route to /refresh
Router->>Controller : refresh(req,res)
Controller->>Service : refresh(refreshToken from cookie)
Service->>Tokens : verifyRefreshToken(refreshToken, config)
Tokens-->>Service : payload
Service->>Tokens : issueTokenPair(user, config)
Controller-->>Client : Set refreshed refresh cookie + 200 JSON
Client->>App : POST /api/v1/auth/logout
App->>Router : Route to /logout
Router->>Controller : logout(req,res)
Controller-->>Client : Clear refresh cookie + 200 JSON
```

**Diagram sources**
- [auth.routes.ts:33-128](file://backend/src/routes/auth.routes.ts#L33-L128)
- [auth.controller.ts:13-72](file://backend/src/controllers/auth.controller.ts#L13-L72)
- [auth.service.ts:57-165](file://backend/src/services/auth.service.ts#L57-L165)
- [token.service.ts:28-91](file://backend/src/services/token.service.ts#L28-L91)

## Detailed Component Analysis

### Authentication Flow
- Registration:
  - Validates input, checks email uniqueness, hashes password with bcrypt, creates user with default role, creates default preferences, logs activity, and issues token pair.
  - Sets HttpOnly refresh cookie and returns access token plus public user data.
- Login:
  - Finds user by email, compares password hash, updates lastLoginAt, logs successful login, issues token pair, sets refresh cookie, and returns access token plus public user data.
  - On failure, logs failed attempt and returns unauthorized error.
- Refresh:
  - Reads refresh token from HttpOnly cookie, verifies it, fetches user, reissues token pair, rotates refresh cookie, and returns new access token plus public user data.
- Logout:
  - Clears refresh cookie and returns success response.
- Profile:
  - Requires valid Bearer token, retrieves public user data and preferences.
- Preferences:
  - Requires valid Bearer token, upserts user preferences fields.
- Activity:
  - Requires valid Bearer token, returns recent activity logs limited to a safe range.

```mermaid
flowchart TD
Start(["Request Entry"]) --> ValidateInput["Validate Input Schema"]
ValidateInput --> CheckDB{"Database Ready?"}
CheckDB --> |No| ErrDB["Return 503 Service Unavailable"]
CheckDB --> |Yes| RegisterOrLogin{"Register or Login?"}
RegisterOrLogin --> |Register| HashPassword["Hash Password with bcrypt"]
HashPassword --> CreateUser["Create User + Default Preference + Activity Log"]
CreateUser --> IssueTokens["Issue Access + Refresh Tokens"]
RegisterOrLogin --> |Login| ComparePassword["Compare Password Hash"]
ComparePassword --> |Mismatch| LogFailure["Log Failed Attempt"]
LogFailure --> ErrAuth["Return 401 Unauthorized"]
ComparePassword --> |Match| UpdateLastLogin["Update lastLoginAt"]
UpdateLastLogin --> LogSuccess["Log Successful Login"]
LogSuccess --> IssueTokens
IssueTokens --> SetRefreshCookie["Set HttpOnly Refresh Cookie"]
SetRefreshCookie --> ReturnOK["Return Success Response"]
ReturnOK --> End(["Response Sent"])
```

**Diagram sources**
- [auth.controller.ts:13-72](file://backend/src/controllers/auth.controller.ts#L13-L72)
- [auth.service.ts:57-165](file://backend/src/services/auth.service.ts#L57-L165)
- [token.service.ts:28-91](file://backend/src/services/token.service.ts#L28-L91)

**Section sources**
- [auth.controller.ts:13-72](file://backend/src/controllers/auth.controller.ts#L13-L72)
- [auth.service.ts:57-165](file://backend/src/services/auth.service.ts#L57-L165)
- [token.service.ts:28-91](file://backend/src/services/token.service.ts#L28-L91)

### JWT Access Tokens and Refresh Cookies
- Access tokens:
  - Short-lived JWT signed with access secret, includes subject (user id), email, role, and type.
  - Verified by createAuthMiddleware on protected routes.
- Refresh tokens:
  - Longer-lived JWT signed with refresh secret, includes same payload structure but type 'refresh'.
  - Stored in HttpOnly cookie with secure flag based on environment, SameSite lax, scoped path under API version, and max age.
- Rotation:
  - Refresh endpoint verifies refresh token, reissues both tokens, and rotates refresh cookie.

```mermaid
classDiagram
class AuthTokenPayload {
+string sub
+string email
+UserRole role
+string type
}
class TokenService {
+issueTokenPair(user, config)
+verifyAccessToken(token, config)
+verifyRefreshToken(token, config)
+getRefreshCookieOptions(config)
}
class AuthController {
+register(req, res)
+login(req, res)
+refresh(req, res)
+logout(req, res)
}
class AuthMiddleware {
+createAuthMiddleware(config)
+createOptionalAuthMiddleware(config)
+authorizeRoles(...roles)
}
TokenService --> AuthTokenPayload : "creates/verifies"
AuthController --> TokenService : "uses"
AuthMiddleware --> TokenService : "verifies access token"
```

**Diagram sources**
- [token.service.ts:7-91](file://backend/src/services/token.service.ts#L7-L91)
- [auth.controller.ts:9-120](file://backend/src/controllers/auth.controller.ts#L9-L120)
- [auth.ts:14-68](file://backend/src/middleware/auth.ts#L14-L68)

**Section sources**
- [token.service.ts:28-91](file://backend/src/services/token.service.ts#L28-L91)
- [auth.ts:14-68](file://backend/src/middleware/auth.ts#L14-L68)

### RBAC Guards and authorizeRoles Middleware
- createAuthMiddleware extracts and verifies Bearer token, attaching req.user.
- createOptionalAuthMiddleware attaches req.user when present but does not block anonymous access.
- authorizeRoles enforces that req.user exists and has one of the allowed roles; otherwise returns unauthorized or forbidden.

```mermaid
flowchart TD
Req(["Incoming Request"]) --> HasHeader{"Has Authorization header?"}
HasHeader --> |No| NextErr["Pass ApiError to next()"]
HasHeader --> |Yes| ExtractToken["Extract Bearer token"]
ExtractToken --> VerifyToken{"Valid access token?"}
VerifyToken --> |No| NextErr
VerifyToken --> |Yes| AttachUser["Attach req.user"]
AttachUser --> RolesAllowed{"Role in allowed list?"}
RolesAllowed --> |No| Forbidden["Pass forbidden error to next()"]
RolesAllowed --> |Yes| Proceed["Call next()"]
```

**Diagram sources**
- [auth.ts:14-68](file://backend/src/middleware/auth.ts#L14-L68)

**Section sources**
- [auth.ts:14-68](file://backend/src/middleware/auth.ts#L14-L68)

### Password Hashing with bcrypt
- Registration hashes password with bcrypt before persisting.
- Login compares provided password against stored hash.
- Password field is excluded from default queries and selected explicitly during login.

**Section sources**
- [auth.service.ts:68-122](file://backend/src/services/auth.service.ts#L68-L122)
- [User.model.ts:33-37](file://backend/src/models/User.model.ts#L33-L37)

### Session Management and Refresh Strategy
- Refresh endpoint reads refresh token from HttpOnly cookie, verifies it, ensures associated user still exists, and reissues token pair.
- Refresh cookie options include httpOnly, secure (based on env or production), sameSite lax, scoped path, and maxAge.
- Logout clears refresh cookie by removing maxAge and clearing the cookie.

**Section sources**
- [auth.controller.ts:48-72](file://backend/src/controllers/auth.controller.ts#L48-L72)
- [auth.service.ts:145-165](file://backend/src/services/auth.service.ts#L145-L165)
- [token.service.ts:83-91](file://backend/src/services/token.service.ts#L83-L91)

### Profile Management and Preferences
- Profile endpoint returns public user data and preferences.
- Preferences update performs upsert for userId, allowing partial updates.
- Default preferences include theme, view mode, and flags for AI processing and duplicate scanning.

**Section sources**
- [auth.controller.ts:74-94](file://backend/src/controllers/auth.controller.ts#L74-L94)
- [auth.service.ts:167-199](file://backend/src/services/auth.service.ts#L167-L199)
- [UserPreference.model.ts:1-57](file://backend/src/models/UserPreference.model.ts#L1-L57)

### AES-256-GCM Encryption for Provider OAuth Tokens
- EncryptSecret generates random IV, encrypts plaintext with AES-256-GCM, and concatenates IV, auth tag, and ciphertext.
- DecryptSecret parses stored payload, validates format, and decrypts with matching key and tag.
- Key must be a 64-character hex string; otherwise, service unavailable error is thrown.

**Section sources**
- [encryption.ts:19-48](file://backend/src/utils/encryption.ts#L19-L48)

### Security Headers, CORS Allowlist, and Rate Limiting
- Helmet configures security headers; content security policy disabled for Swagger UI.
- CORS allows configured origins, enables credentials, restricts methods and headers, and exposes specific headers.
- Compression reduces payload size.
- Rate limiter applies per API route with configurable window and limit; development mode increases limit; too many requests returns standardized error.

**Section sources**
- [security.ts:12-64](file://backend/src/middleware/security.ts#L12-L64)
- [env.ts:38-40](file://backend/src/config/env.ts#L38-L40)

### Middleware Implementation Summary
- createAuthMiddleware:
  - Validates Authorization header format, extracts token, verifies access token, attaches req.user, and passes errors to next().
- createOptionalAuthMiddleware:
  - Optionally attaches req.user if valid token present; ignores invalid tokens on public endpoints.
- authorizeRoles:
  - Ensures authenticated user and role membership; returns unauthorized or forbidden accordingly.

**Section sources**
- [auth.ts:14-68](file://backend/src/middleware/auth.ts#L14-L68)

## Dependency Analysis
Authentication components depend on environment configuration, token service, models, and encryption utility. Security middleware depends on helmet, cors, compression, and express-rate-limit. The app wires these together and mounts routes under the API version prefix.

```mermaid
graph LR
Env["Environment Config<br/>env.ts"] --> TokenSvc["Token Service<br/>token.service.ts"]
Env --> Sec["Security Middleware<br/>security.ts"]
TokenSvc --> AuthCtrl["Auth Controller<br/>auth.controller.ts"]
AuthCtrl --> AuthSrv["Auth Service<br/>auth.service.ts"]
AuthSrv --> UserModel["User Model<br/>User.model.ts"]
AuthSrv --> PrefModel["UserPreference Model<br/>UserPreference.model.ts"]
AuthSrv --> Enc["Encryption Utility<br/>encryption.ts"]
Sec --> App["Express App<br/>app.ts"]
AuthCtrl --> Routes["Auth Routes<br/>auth.routes.ts"]
```

**Diagram sources**
- [env.ts:26-101](file://backend/src/config/env.ts#L26-L101)
- [token.service.ts:28-91](file://backend/src/services/token.service.ts#L28-L91)
- [security.ts:12-64](file://backend/src/middleware/security.ts#L12-L64)
- [auth.controller.ts:9-120](file://backend/src/controllers/auth.controller.ts#L9-L120)
- [auth.service.ts:42-220](file://backend/src/services/auth.service.ts#L42-L220)
- [User.model.ts:1-60](file://backend/src/models/User.model.ts#L1-L60)
- [UserPreference.model.ts:1-57](file://backend/src/models/UserPreference.model.ts#L1-L57)
- [encryption.ts:19-48](file://backend/src/utils/encryption.ts#L19-L48)
- [auth.routes.ts:13-131](file://backend/src/routes/auth.routes.ts#L13-L131)
- [app.ts:25-65](file://backend/src/app.ts#L25-L65)

**Section sources**
- [app.ts:25-65](file://backend/src/app.ts#L25-L65)
- [auth.routes.ts:13-131](file://backend/src/routes/auth.routes.ts#L13-L131)

## Performance Considerations
- Use short-lived access tokens to reduce exposure window.
- Rotate refresh tokens on each refresh to minimize reuse risk.
- Enforce database readiness checks to avoid unnecessary latency on missing connections.
- Limit activity query results to prevent large payloads.
- Enable compression for reduced bandwidth usage.
- Configure rate limits appropriate to environment to protect resources.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Missing or invalid Authorization header:
  - Ensure clients send Bearer tokens on protected routes.
- Invalid or expired token:
  - Verify JWT secrets are configured and tokens are within expiry.
- Database connection required:
  - Ensure MONGO_URI is set and MongoDB is running; service throws 503 if not ready.
- JWT secrets not configured:
  - Provide JWT_ACCESS_SECRET and JWT_REFRESH_SECRET; service throws 503 if missing.
- Malformed encrypted token payload:
  - Ensure TOKEN_ENCRYPTION_KEY is a 64-character hex string and stored ciphertext format is preserved.
- CORS origin blocked:
  - Add client origin to CORS_ORIGIN allowlist in environment configuration.
- Too many requests:
  - Adjust RATE_LIMIT_WINDOW_MS and RATE_LIMIT_MAX; ensure clients respect retry-after behavior.

**Section sources**
- [auth.ts:14-68](file://backend/src/middleware/auth.ts#L14-L68)
- [token.service.ts:16-26](file://backend/src/services/token.service.ts#L16-L26)
- [auth.service.ts:49-55](file://backend/src/services/auth.service.ts#L49-L55)
- [encryption.ts:7-14](file://backend/src/utils/encryption.ts#L7-L14)
- [security.ts:23-64](file://backend/src/middleware/security.ts#L23-L64)
- [env.ts:38-59](file://backend/src/config/env.ts#L38-L59)

## Conclusion
CloudX implements a robust authentication and security posture:
- JWT access tokens with HttpOnly refresh cookies provide secure session management.
- Role-based access control restricts sensitive operations.
- bcrypt hashing protects stored credentials.
- AES-256-GCM encrypts sensitive provider tokens at rest.
- Security middleware hardens headers, restricts CORS, compresses payloads, and limits request rates.
- Environment validation ensures critical secrets and configurations are correct at startup.

Adhering to these patterns helps mitigate common threats such as token theft, CSRF, brute force, and misconfiguration risks in multi-cloud applications.

[No sources needed since this section summarizes without analyzing specific files]