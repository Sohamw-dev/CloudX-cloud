# User Preference Model

<cite>
**Referenced Files in This Document**
- [UserPreference.model.ts](file://backend/src/models/UserPreference.model.ts)
- [User.model.ts](file://backend/src/models/User.model.ts)
- [auth.service.ts](file://backend/src/services/auth.service.ts)
- [auth.controller.ts](file://backend/src/controllers/auth.controller.ts)
- [auth.validator.ts](file://backend/src/validators/auth.validator.ts)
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
This document explains the UserPreference model schema, its fields and defaults, how it stores per-user configuration, and how it relates to the User model via a foreign key reference. It also covers validation rules, data integrity constraints, example update and retrieval patterns, and how preferences influence application behavior.

## Project Structure
The UserPreference model is defined as a Mongoose schema under backend models and is consumed by authentication services and controllers for profile retrieval and preference updates.

```mermaid
graph TB
subgraph "Backend Models"
UM["User.model.ts"]
UP["UserPreference.model.ts"]
end
subgraph "Backend Services"
AS["auth.service.ts"]
end
subgraph "Backend Controllers"
AC["auth.controller.ts"]
end
subgraph "Validation"
AV["auth.validator.ts"]
end
AC --> AS
AS --> UP
AS --> UM
AC --> AV
```

**Diagram sources**
- [UserPreference.model.ts:1-57](file://backend/src/models/UserPreference.model.ts#L1-L57)
- [User.model.ts:1-60](file://backend/src/models/User.model.ts#L1-L60)
- [auth.service.ts:1-221](file://backend/src/services/auth.service.ts#L1-L221)
- [auth.controller.ts:1-121](file://backend/src/controllers/auth.controller.ts#L1-L121)
- [auth.validator.ts:1-30](file://backend/src/validators/auth.validator.ts#L1-L30)

**Section sources**
- [UserPreference.model.ts:1-57](file://backend/src/models/UserPreference.model.ts#L1-L57)
- [User.model.ts:1-60](file://backend/src/models/User.model.ts#L1-L60)
- [auth.service.ts:1-221](file://backend/src/services/auth.service.ts#L1-L221)
- [auth.controller.ts:1-121](file://backend/src/controllers/auth.controller.ts#L1-L121)
- [auth.validator.ts:1-30](file://backend/src/validators/auth.validator.ts#L1-L30)

## Core Components
- UserPreference model defines user-specific settings such as theme, default view mode, default cloud provider, AI processing consent, and duplicate auto-scan toggles.
- The model enforces field types, allowed values (enums), required constraints, uniqueness, and timestamps.
- A one-to-one relationship with User is established through a unique ObjectId reference to the User collection.

Key responsibilities:
- Store per-user configuration in a dedicated collection.
- Enforce data integrity at the schema level.
- Provide a stable interface for reading and updating preferences.

**Section sources**
- [UserPreference.model.ts:1-57](file://backend/src/models/UserPreference.model.ts#L1-L57)

## Architecture Overview
The UserPreference model integrates into the authentication flow:
- On registration, a default preference record is created for the new user.
- Profile retrieval returns both user info and associated preferences.
- An authenticated endpoint allows partial updates to preferences.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Controller as "AuthController"
participant Service as "AuthService"
participant PrefModel as "UserPreferenceModel"
participant UserModel as "UserModel"
Client->>Controller : POST /register
Controller->>Service : register(input)
Service->>UserModel : create(user)
Service->>PrefModel : create({userId, theme, defaultViewMode})
Service-->>Controller : {user, tokens}
Controller-->>Client : 201 Created
Client->>Controller : GET /me
Controller->>Service : getCurrentProfile(userId)
Service->>UserModel : findById(userId)
Service->>PrefModel : findOne({userId})
PrefModel-->>Service : preferences or null
Service-->>Controller : {user, preferences}
Controller-->>Client : 200 OK
Client->>Controller : PATCH /preferences
Controller->>Service : updatePreferences(userId, updates)
Service->>PrefModel : findOneAndUpdate({userId}, $set : updates, upsert : true)
PrefModel-->>Service : updated preferences
Service-->>Controller : updated preferences
Controller-->>Client : 200 OK
```

**Diagram sources**
- [auth.controller.ts:13-94](file://backend/src/controllers/auth.controller.ts#L13-L94)
- [auth.service.ts:57-98](file://backend/src/services/auth.service.ts#L57-L98)
- [auth.service.ts:167-199](file://backend/src/services/auth.service.ts#L167-L199)
- [UserPreference.model.ts:15-52](file://backend/src/models/UserPreference.model.ts#L15-L52)

## Detailed Component Analysis

### Schema Fields and Defaults
- userId: ObjectId reference to User; required, unique, indexed.
- theme: string enum 'dark' | 'light'; default 'dark'.
- defaultViewMode: string enum 'grid' | 'list'; default 'grid'.
- defaultProvider: string enum 'google_drive' | 'onedrive' | 'dropbox' | 'icloud'; default null.
- aiProcessingConsent: boolean; default false.
- duplicateAutoScan: boolean; default false.
- createdAt/updatedAt: managed automatically by timestamps.

These constraints ensure consistent, predictable user settings across sessions and devices.

**Section sources**
- [UserPreference.model.ts:4-52](file://backend/src/models/UserPreference.model.ts#L4-L52)

### Relationship with User Model
- Foreign key reference: userId points to the User collection via ref 'User'.
- Uniqueness on userId ensures exactly one preference record per user.
- Indexing on userId optimizes lookups during profile retrieval and updates.

```mermaid
erDiagram
USER {
uuid _id PK
string name
string email UK
string passwordHash
enum role
boolean isEmailVerified
datetime lastLoginAt
datetime createdAt
datetime updatedAt
}
USER_PREFERENCES {
uuid _id PK
uuid userId FK UK
enum theme
enum defaultViewMode
enum defaultProvider
boolean aiProcessingConsent
boolean duplicateAutoScan
datetime createdAt
datetime updatedAt
}
USER ||--o| USER_PREFERENCES : "has one"
```

**Diagram sources**
- [User.model.ts:16-56](file://backend/src/models/User.model.ts#L16-L56)
- [UserPreference.model.ts:15-52](file://backend/src/models/UserPreference.model.ts#L15-L52)

### Validation Rules and Data Integrity Constraints
- Field-level enums restrict values to predefined sets.
- Required and unique constraints on userId enforce referential integrity and one-to-one mapping.
- Timestamps are enabled to track creation and modification times.
- Request-level validation for updates requires at least one preference field and validates each field’s type and enum.

```mermaid
flowchart TD
Start(["Update Preferences Request"]) --> Validate["Validate request body<br/>- At least one field provided<br/>- theme: 'dark'|'light'<br/>- defaultViewMode: 'grid'|'list'<br/>- aiProcessingConsent: boolean<br/>- duplicateAutoScan: boolean"]
Validate --> Valid{"Valid?"}
Valid --> |No| Reject["Reject with validation error"]
Valid --> |Yes| Upsert["findOneAndUpdate with upsert"]
Upsert --> Persist["Persist changes to user_preferences"]
Persist --> Return["Return updated preferences"]
Reject --> End(["End"])
Return --> End
```

**Diagram sources**
- [auth.validator.ts:20-29](file://backend/src/validators/auth.validator.ts#L20-L29)
- [auth.service.ts:182-199](file://backend/src/services/auth.service.ts#L182-L199)
- [UserPreference.model.ts:15-52](file://backend/src/models/UserPreference.model.ts#L15-L52)

**Section sources**
- [auth.validator.ts:20-29](file://backend/src/validators/auth.validator.ts#L20-L29)
- [UserPreference.model.ts:15-52](file://backend/src/models/UserPreference.model.ts#L15-L52)

### Example Update Patterns
- Partial updates: send only the fields you want to change; missing fields remain unchanged.
- Upsert behavior: if no preference exists for the user, a new record is created with provided fields and defaults applied to omitted ones.
- Typical fields to update: theme, defaultViewMode, aiProcessingConsent, duplicateAutoScan.

Example flows:
- Update theme and view mode together.
- Toggle AI processing consent without changing other fields.
- Set default cloud provider when available.

**Section sources**
- [auth.service.ts:182-199](file://backend/src/services/auth.service.ts#L182-L199)
- [auth.controller.ts:85-94](file://backend/src/controllers/auth.controller.ts#L85-L94)

### Retrieval Patterns
- Retrieve current profile including preferences in a single call.
- If no preference record exists, the service returns null for preferences.
- Prefer fetching via the profile endpoint rather than querying the preferences collection directly.

**Section sources**
- [auth.service.ts:167-179](file://backend/src/services/auth.service.ts#L167-L179)
- [auth.controller.ts:74-83](file://backend/src/controllers/auth.controller.ts#L74-L83)

### How Preferences Affect Application Behavior
- Theme: controls UI appearance (e.g., dark/light).
- Default view mode: determines initial file listing layout (grid/list).
- Default provider: selects a preferred cloud provider for quick actions.
- AI processing consent: gates AI-driven features based on user permission.
- Duplicate auto-scan: enables automatic duplicate detection workflows.

These behaviors are driven by reading the stored preferences and applying them in the frontend or downstream services.

[No sources needed since this section describes conceptual behavior]

## Dependency Analysis
- UserPreference depends on the User model via a reference and uses mongoose timestamps.
- Auth service composes UserModel and UserPreferenceModel to manage lifecycle and profile operations.
- Controller exposes endpoints that delegate to the service layer.
- Validator enforces input constraints before persistence.

```mermaid
graph LR
AV["auth.validator.ts"] --> AC["auth.controller.ts"]
AC --> AS["auth.service.ts"]
AS --> UM["User.model.ts"]
AS --> UP["UserPreference.model.ts"]
```

**Diagram sources**
- [auth.validator.ts:1-30](file://backend/src/validators/auth.validator.ts#L1-L30)
- [auth.controller.ts:1-121](file://backend/src/controllers/auth.controller.ts#L1-L121)
- [auth.service.ts:1-221](file://backend/src/services/auth.service.ts#L1-L221)
- [User.model.ts:1-60](file://backend/src/models/User.model.ts#L1-L60)
- [UserPreference.model.ts:1-57](file://backend/src/models/UserPreference.model.ts#L1-L57)

**Section sources**
- [auth.validator.ts:1-30](file://backend/src/validators/auth.validator.ts#L1-L30)
- [auth.controller.ts:1-121](file://backend/src/controllers/auth.controller.ts#L1-L121)
- [auth.service.ts:1-221](file://backend/src/services/auth.service.ts#L1-L221)
- [User.model.ts:1-60](file://backend/src/models/User.model.ts#L1-L60)
- [UserPreference.model.ts:1-57](file://backend/src/models/UserPreference.model.ts#L1-L57)

## Performance Considerations
- Index on userId accelerates profile retrieval and updates.
- Unique constraint prevents duplicate records and avoids unnecessary scans.
- Using findOneAndUpdate with upsert reduces round-trips for first-time updates.
- Keep payload minimal by sending only changed fields to reduce write size.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Validation errors on update: ensure at least one preference field is included and values match allowed enums.
- Missing preferences on profile: service returns null if no record exists; consider creating a default record during registration or on first access.
- Database connection errors: service checks DB readiness and throws a clear error if not connected.

**Section sources**
- [auth.validator.ts:20-29](file://backend/src/validators/auth.validator.ts#L20-L29)
- [auth.service.ts:49-55](file://backend/src/services/auth.service.ts#L49-L55)
- [auth.service.ts:167-179](file://backend/src/services/auth.service.ts#L167-L179)

## Conclusion
The UserPreference model provides a robust, validated, and indexed storage mechanism for per-user configuration. Its tight integration with the User model and authentication flow ensures consistent defaults, reliable retrieval, and safe updates. By adhering to the defined constraints and using the provided service methods, applications can reliably apply user preferences to shape behavior across the platform.