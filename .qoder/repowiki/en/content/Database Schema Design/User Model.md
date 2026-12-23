# User Model

<cite>
**Referenced Files in This Document**
- [User.model.ts](file://backend/src/models/User.model.ts)
- [auth.controller.ts](file://backend/src/controllers/auth.controller.ts)
- [auth.service.ts](file://backend/src/services/auth.service.ts)
- [auth.routes.ts](file://backend/src/routes/auth.routes.ts)
- [auth.ts](file://backend/src/middleware/auth.ts)
- [token.service.ts](file://backend/src/services/token.service.ts)
- [encryption.ts](file://backend/src/utils/encryption.ts)
- [index.ts](file://backend/src/models/index.ts)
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
This document provides detailed documentation for the User model schema and its role in authentication, profile management, and security. It explains all fields, Mongoose validation rules, unique constraints, indexes, and how the user lifecycle flows from registration to account management. It also includes sample documents, query patterns used by authentication and profile operations, and security considerations for sensitive data handling.

## Project Structure
The User model is defined under backend/src/models and consumed by authentication services, controllers, routes, and middleware. The following diagram shows how the User model integrates with related components.

```mermaid
graph TB
subgraph "Models"
UM["User.model.ts"]
MI["models/index.ts"]
end
subgraph "Services"
AS["auth.service.ts"]
TS["token.service.ts"]
end
subgraph "Controllers"
AC["auth.controller.ts"]
end
subgraph "Routes"
AR["auth.routes.ts"]
end
subgraph "Middleware"
AM["middleware/auth.ts"]
end
subgraph "Utils"
ENC["utils/encryption.ts"]
end
UM --> MI
MI --> AS
AS --> TS
AC --> AS
AR --> AC
AM --> TS
AS --> UM
ENC -.-> AS
```

**Diagram sources**
- [User.model.ts:1-60](file://backend/src/models/User.model.ts#L1-L60)
- [index.ts:1-17](file://backend/src/models/index.ts#L1-L17)
- [auth.service.ts:1-221](file://backend/src/services/auth.service.ts#L1-L221)
- [token.service.ts:1-92](file://backend/src/services/token.service.ts#L1-L92)
- [auth.controller.ts:1-121](file://backend/src/controllers/auth.controller.ts#L1-L121)
- [auth.routes.ts:1-132](file://backend/src/routes/auth.routes.ts#L1-L132)
- [auth.ts:1-69](file://backend/src/middleware/auth.ts#L1-L69)
- [encryption.ts:1-53](file://backend/src/utils/encryption.ts#L1-L53)

**Section sources**
- [User.model.ts:1-60](file://backend/src/models/User.model.ts#L1-L60)
- [index.ts:1-17](file://backend/src/models/index.ts#L1-L17)

## Core Components
- User model schema defines core identity fields, roles, verification status, timestamps, and indexes.
- Authentication service orchestrates registration, login, token issuance, refresh, profile retrieval, preferences update, and activity logging.
- Controller exposes HTTP endpoints for auth and profile operations.
- Middleware validates access tokens and enforces optional or required authentication.
- Token service issues and verifies JWTs and manages refresh cookies.
- Encryption utility secures provider tokens (not password hashes).

Key responsibilities:
- User model: schema definition, validation, uniqueness, indexing, default values, timestamps.
- Auth service: business logic for user lifecycle and token pairing.
- Controller: request/response mapping and cookie handling.
- Routes: endpoint definitions and validation schemas.
- Middleware: bearer token verification and role checks.
- Token service: JWT signing/verification and secure cookie options.
- Encryption: AES-256-GCM encryption for provider tokens.

**Section sources**
- [User.model.ts:1-60](file://backend/src/models/User.model.ts#L1-L60)
- [auth.service.ts:1-221](file://backend/src/services/auth.service.ts#L1-L221)
- [auth.controller.ts:1-121](file://backend/src/controllers/auth.controller.ts#L1-L121)
- [auth.routes.ts:1-132](file://backend/src/routes/auth.routes.ts#L1-L132)
- [auth.ts:1-69](file://backend/src/middleware/auth.ts#L1-L69)
- [token.service.ts:1-92](file://backend/src/services/token.service.ts#L1-L92)
- [encryption.ts:1-53](file://backend/src/utils/encryption.ts#L1-L53)

## Architecture Overview
The authentication flow uses a layered architecture:
- Routes validate input and delegate to controller actions.
- Controllers call service methods that interact with the User model and other models.
- Services handle hashing, token issuance, and audit logging.
- Middleware verifies JWTs on protected routes.
- Token service manages JWT secrets and refresh cookies.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Routes as "auth.routes.ts"
participant Controller as "auth.controller.ts"
participant Service as "auth.service.ts"
participant Model as "User.model.ts"
participant Tokens as "token.service.ts"
Client->>Routes : POST /auth/register
Routes->>Controller : register(req.body)
Controller->>Service : register(input, auditMeta)
Service->>Model : findOne({email})
Model-->>Service : existing?
Service->>Model : create({name,email,passwordHash,role})
Service->>Tokens : issueTokenPair(user)
Tokens-->>Service : {accessToken, refreshToken}
Service-->>Controller : {user, accessToken, refreshToken}
Controller-->>Client : 201 + user + accessToken + refresh cookie
```

**Diagram sources**
- [auth.routes.ts:33-33](file://backend/src/routes/auth.routes.ts#L33-L33)
- [auth.controller.ts:13-29](file://backend/src/controllers/auth.controller.ts#L13-L29)
- [auth.service.ts:57-98](file://backend/src/services/auth.service.ts#L57-L98)
- [User.model.ts:16-56](file://backend/src/models/User.model.ts#L16-L56)
- [token.service.ts:28-53](file://backend/src/services/token.service.ts#L28-L53)

## Detailed Component Analysis

### User Model Schema
The User model defines the following fields and behaviors:
- name: string, required, trimmed, min length 2, max length 120.
- email: string, required, unique, lowercase, trimmed, indexed.
- passwordHash: string, required, not selected by default.
- role: enum ['user', 'org_admin', 'admin'], default 'user'.
- isEmailVerified: boolean, default false.
- lastLoginAt: Date, default null.
- createdAt, updatedAt: automatically managed via timestamps option.

Validation and constraints:
- Required fields enforce presence at insert/update time.
- Unique constraint on email prevents duplicate accounts.
- Index on email improves lookup performance for authentication queries.
- Default values ensure consistent state for role, verification flag, and timestamps.
- Select false on passwordHash ensures it is excluded from default queries unless explicitly requested.

Indexes and collection:
- Collection name is 'users'.
- Email index supports efficient lookups during login and profile operations.

Sample user document structure:
- id: string (MongoDB ObjectId)
- name: string
- email: string (lowercase)
- passwordHash: string (hashed)
- role: 'user' | 'org_admin' | 'admin'
- isEmailVerified: boolean
- lastLoginAt: Date or null
- createdAt: Date
- updatedAt: Date

Query patterns used by authentication and profile operations:
- Find by email for login: findOne({ email }).select('+passwordHash')
- Find by ID for profile: findById(userId)
- Create new user: create({ name, email, passwordHash, role })
- Update last login: set lastLoginAt and save()

Security considerations:
- passwordHash is never included in default responses due to select false.
- Public user DTO excludes sensitive fields like passwordHash.
- Role-based authorization is enforced by middleware for protected endpoints.

```mermaid
classDiagram
class IUser {
+string name
+string email
+string passwordHash
+UserRole role
+boolean isEmailVerified
+Date lastLoginAt
+Date createdAt
+Date updatedAt
}
class UserModel {
+findOne(query)
+findById(id)
+create(doc)
+save()
}
class UserRole {
<<enum>>
"user"
"org_admin"
"admin"
}
IUser --> UserRole : "uses"
UserModel ..> IUser : "manages"
```

**Diagram sources**
- [User.model.ts:3-14](file://backend/src/models/User.model.ts#L3-L14)
- [User.model.ts:16-56](file://backend/src/models/User.model.ts#L16-L56)

**Section sources**
- [User.model.ts:1-60](file://backend/src/models/User.model.ts#L1-L60)

### Authentication Lifecycle
Registration:
- Validate input via route-level schema.
- Check for existing email; throw conflict if found.
- Hash password using bcrypt with a cost factor.
- Create user record with default role 'user'.
- Create initial user preferences.
- Log registration activity.
- Issue access and refresh tokens.
- Set HttpOnly refresh cookie and return public user plus access token.

Login:
- Find user by email and include passwordHash.
- Compare provided password with stored hash.
- On failure, log failed attempt and return unauthorized.
- On success, update lastLoginAt, log successful login, issue tokens, set refresh cookie.

Refresh:
- Verify refresh token payload and extract subject.
- Find user by ID; if missing, return unauthorized.
- Issue new token pair and set refresh cookie.

Profile:
- Retrieve user by ID and map to public DTO.
- Fetch associated preferences; combine into response.

Preferences update:
- Upsert preferences for the authenticated user.

Activity logs:
- Query recent activity sorted by timestamp with limit enforcement.

```mermaid
flowchart TD
Start([Start]) --> Register["Register: validate, check email, hash password, create user, create preferences, log activity, issue tokens"]
Register --> Login["Login: find user, compare password, update lastLoginAt, log activity, issue tokens"]
Login --> Refresh["Refresh: verify refresh token, find user, issue tokens"]
Refresh --> Profile["Profile: find user, map to public DTO, fetch preferences"]
Profile --> Preferences["Update Preferences: upsert preferences"]
Preferences --> Activity["Get Recent Activity: query logs with limit"]
Activity --> End([End])
```

**Diagram sources**
- [auth.service.ts:57-98](file://backend/src/services/auth.service.ts#L57-L98)
- [auth.service.ts:100-143](file://backend/src/services/auth.service.ts#L100-L143)
- [auth.service.ts:145-165](file://backend/src/services/auth.service.ts#L145-L165)
- [auth.service.ts:167-180](file://backend/src/services/auth.service.ts#L167-L180)
- [auth.service.ts:182-199](file://backend/src/services/auth.service.ts#L182-L199)
- [auth.service.ts:201-210](file://backend/src/services/auth.service.ts#L201-L210)

**Section sources**
- [auth.controller.ts:13-121](file://backend/src/controllers/auth.controller.ts#L13-L121)
- [auth.service.ts:1-221](file://backend/src/services/auth.service.ts#L1-L221)
- [auth.routes.ts:33-128](file://backend/src/routes/auth.routes.ts#L33-L128)

### Security Considerations
- Password hashing:
  - Use bcrypt with an appropriate cost factor when creating users.
  - Never store plaintext passwords; only store passwordHash.
- Token handling:
  - Access tokens are short-lived; refresh tokens are long-lived and stored in HttpOnly cookies.
  - JWT secrets must be configured; otherwise, issuing tokens fails safely.
  - Refresh cookie options include httpOnly, secure, sameSite, path scoping, and maxAge.
- Sensitive data exposure:
  - passwordHash is excluded from default queries via select false.
  - Public user DTO excludes sensitive fields.
- Provider token encryption:
  - OAuth tokens are encrypted using AES-256-GCM with a valid hex key.
  - Decryption validates ciphertext format and throws errors for malformed payloads.

```mermaid
flowchart TD
A["Input Data"] --> B["Validate & Sanitize"]
B --> C{"Sensitive Field?"}
C --> |Yes| D["Hash or Encrypt"]
C --> |No| E["Store Directly"]
D --> F["Persist Securely"]
E --> F
F --> G["Return Public DTO"]
```

[No sources needed since this diagram shows conceptual workflow, not actual code structure]

**Section sources**
- [auth.service.ts:68-74](file://backend/src/services/auth.service.ts#L68-L74)
- [token.service.ts:16-26](file://backend/src/services/token.service.ts#L16-L26)
- [token.service.ts:83-91](file://backend/src/services/token.service.ts#L83-L91)
- [encryption.ts:19-47](file://backend/src/utils/encryption.ts#L19-L47)

## Dependency Analysis
The User model depends on Mongoose and is exported through the models index. Authentication services depend on the User model, preference model, and activity model. Controllers depend on services and utilities. Routes depend on controllers and validators. Middleware depends on token service and environment configuration.

```mermaid
graph LR
UM["User.model.ts"] --> MI["models/index.ts"]
MI --> AS["auth.service.ts"]
AS --> TS["token.service.ts"]
AC["auth.controller.ts"] --> AS
AR["auth.routes.ts"] --> AC
AM["middleware/auth.ts"] --> TS
ENC["utils/encryption.ts"] --> AS
```

**Diagram sources**
- [User.model.ts:1-60](file://backend/src/models/User.model.ts#L1-L60)
- [index.ts:1-17](file://backend/src/models/index.ts#L1-L17)
- [auth.service.ts:1-221](file://backend/src/services/auth.service.ts#L1-L221)
- [token.service.ts:1-92](file://backend/src/services/token.service.ts#L1-L92)
- [auth.controller.ts:1-121](file://backend/src/controllers/auth.controller.ts#L1-L121)
- [auth.routes.ts:1-132](file://backend/src/routes/auth.routes.ts#L1-L132)
- [auth.ts:1-69](file://backend/src/middleware/auth.ts#L1-L69)
- [encryption.ts:1-53](file://backend/src/utils/encryption.ts#L1-L53)

**Section sources**
- [index.ts:1-17](file://backend/src/models/index.ts#L1-L17)
- [auth.service.ts:1-221](file://backend/src/services/auth.service.ts#L1-L221)
- [auth.controller.ts:1-121](file://backend/src/controllers/auth.controller.ts#L1-L121)
- [auth.routes.ts:1-132](file://backend/src/routes/auth.routes.ts#L1-L132)
- [auth.ts:1-69](file://backend/src/middleware/auth.ts#L1-L69)
- [token.service.ts:1-92](file://backend/src/services/token.service.ts#L1-L92)
- [encryption.ts:1-53](file://backend/src/utils/encryption.ts#L1-L53)

## Performance Considerations
- Indexing:
  - Email index accelerates login and profile lookups by email.
- Query selection:
  - Using select false on passwordHash reduces payload size and avoids accidental exposure.
- Token operations:
  - Short-lived access tokens minimize server-side session storage needs.
  - Refresh tokens are validated against JWT signatures without DB calls except for user existence checks.
- Database readiness:
  - Services check database connection before performing operations to fail fast and avoid unnecessary work.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Invalid credentials:
  - Ensure email exists and password matches the stored hash.
  - Failed attempts are logged for auditing.
- Missing refresh token:
  - Ensure refresh cookie is present and correctly scoped.
  - Verify JWT_REFRESH_SECRET is configured.
- Database unavailable:
  - Ensure MONGO_URI is set and MongoDB is running.
  - Services throw service unavailable errors when DB is not ready.
- Malformed encrypted payload:
  - Ensure TOKEN_ENCRYPTION_KEY is a valid 64-char hex string.
  - Encrypted payloads must follow iv:tag:ciphertext format.

**Section sources**
- [auth.service.ts:100-143](file://backend/src/services/auth.service.ts#L100-L143)
- [auth.service.ts:145-165](file://backend/src/services/auth.service.ts#L145-L165)
- [auth.service.ts:49-55](file://backend/src/services/auth.service.ts#L49-L55)
- [encryption.ts:7-14](file://backend/src/utils/encryption.ts#L7-L14)
- [encryption.ts:32-47](file://backend/src/utils/encryption.ts#L32-L47)

## Conclusion
The User model provides a robust foundation for identity and authentication within the application. Its schema enforces validation, uniqueness, and indexing for performance. The authentication lifecycle is well-structured across routes, controllers, services, and middleware, ensuring secure handling of credentials and tokens. Sensitive data is protected via selective field inclusion and encryption utilities. Following these patterns helps maintain security, reliability, and scalability for user account management.

[No sources needed since this section summarizes without analyzing specific files]