# Database Schema Design

<cite>
**Referenced Files in This Document**
- [User.model.ts](file://backend/src/models/User.model.ts)
- [UserPreference.model.ts](file://backend/src/models/UserPreference.model.ts)
- [ConnectedCloudAccount.model.ts](file://backend/src/models/ConnectedCloudAccount.model.ts)
- [FileMetadata.model.ts](file://backend/src/models/FileMetadata.model.ts)
- [ActivityLog.model.ts](file://backend/src/models/ActivityLog.model.ts)
- [AIProcessingJob.model.ts](file://backend/src/models/AIProcessingJob.model.ts)
- [encryption.ts](file://backend/src/utils/encryption.ts)
- [database.ts](file://backend/src/config/database.ts)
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
This document describes CloudX’s MongoDB data model, focusing on the core schemas: Users, UserPreferences, ConnectedCloudAccounts, FileMetadata, ActivityLogs, and AIProcessingJobs. It explains entity relationships, field definitions, data types, indexes, constraints, validation rules, primary and foreign key semantics, business logic constraints, lifecycle management, retention policies, indexing strategies, and security considerations for sensitive fields and access control patterns.

## Project Structure
The database schemas are defined as Mongoose models under backend/src/models. Each schema defines a collection with typed fields, validators, default values, timestamps, and indexes. Sensitive tokens are encrypted using AES-256-GCM before persistence. The application connects to MongoDB via a configuration module that supports standalone mode when no URI is provided.

```mermaid
graph TB
subgraph "Backend Models"
U["User"]
UP["UserPreference"]
CCA["ConnectedCloudAccount"]
FM["FileMetadata"]
AL["ActivityLog"]
AJ["AIProcessingJob"]
end
subgraph "Utilities"
ENC["Encryption (AES-256-GCM)"]
end
subgraph "Config"
DB["MongoDB Connection"]
end
U --> UP
U --> CCA
U --> FM
U --> AL
U --> AJ
CCA --> FM
FM --> AL
FM --> AJ
CCA -.-> ENC
DB -.-> U
DB -.-> UP
DB -.-> CCA
DB -.-> FM
DB -.-> AL
DB -.-> AJ
```

**Diagram sources**
- [User.model.ts:16-59](file://backend/src/models/User.model.ts#L16-L59)
- [UserPreference.model.ts:15-56](file://backend/src/models/UserPreference.model.ts#L15-L56)
- [ConnectedCloudAccount.model.ts:28-104](file://backend/src/models/ConnectedCloudAccount.model.ts#L28-L104)
- [FileMetadata.model.ts:36-122](file://backend/src/models/FileMetadata.model.ts#L36-L122)
- [ActivityLog.model.ts:18-72](file://backend/src/models/ActivityLog.model.ts#L18-L72)
- [AIProcessingJob.model.ts:19-70](file://backend/src/models/AIProcessingJob.model.ts#L19-L70)
- [encryption.ts:1-53](file://backend/src/utils/encryption.ts#L1-L53)
- [database.ts:22-43](file://backend/src/config/database.ts#L22-L43)

**Section sources**
- [User.model.ts:1-60](file://backend/src/models/User.model.ts#L1-L60)
- [UserPreference.model.ts:1-57](file://backend/src/models/UserPreference.model.ts#L1-L57)
- [ConnectedCloudAccount.model.ts:1-105](file://backend/src/models/ConnectedCloudAccount.model.ts#L1-L105)
- [FileMetadata.model.ts:1-123](file://backend/src/models/FileMetadata.model.ts#L1-L123)
- [ActivityLog.model.ts:1-73](file://backend/src/models/ActivityLog.model.ts#L1-L73)
- [AIProcessingJob.model.ts:1-71](file://backend/src/models/AIProcessingJob.model.ts#L1-L71)
- [encryption.ts:1-53](file://backend/src/utils/encryption.ts#L1-L53)
- [database.ts:1-64](file://backend/src/config/database.ts#L1-L64)

## Core Components
- User: Identity and authentication anchor; includes role, verification status, last login, and timestamps.
- UserPreference: Per-user UI and feature preferences including theme, view mode, default provider, and consent flags.
- ConnectedCloudAccount: OAuth connections to external cloud providers with encrypted tokens, scopes, expiry, connection status, and quota metadata.
- FileMetadata: Canonical file records across providers, including checksums, permissions, AI category, and hierarchical folder references.
- ActivityLog: Audit trail of user actions, provider interactions, and system events with optional file linkage.
- AIProcessingJob: Queued and processed AI tasks tied to users and files, with retry tracking and result summaries.

Key relationships:
- One-to-one between User and UserPreference (userId unique).
- One-to-many from User to ConnectedCloudAccount (multiple provider accounts per user).
- One-to-many from ConnectedCloudAccount to FileMetadata (files belong to an account).
- One-to-many from User to FileMetadata (files owned by user).
- One-to-many from User to ActivityLog and AIProcessingJob.
- Optional link from ActivityLog and AIProcessingJob to FileMetadata.

Indexes:
- Email index on User.
- userId indices on UserPreference, ConnectedCloudAccount, FileMetadata, ActivityLog, AIProcessingJob.
- Unique composite index on ConnectedCloudAccount(userId, provider, providerAccountId).
- Unique composite index on FileMetadata(connectedAccountId, providerFileId).
- Additional FileMetadata indexes for query performance (user+modifiedAt, user+checksum).
- ActivityLog index on (userId, timestamp desc).
- AIProcessingJob index on (userId, createdAt desc).

Validation and constraints:
- Required fields enforced at schema level.
- Enumerated fields restrict allowed values.
- Min/max numeric constraints where applicable.
- Trim/lowercase normalization for text fields.
- Select:false hides sensitive token fields by default.

Security:
- Access and refresh tokens stored encrypted using AES-256-GCM.
- Token payload format includes IV, auth tag, and ciphertext.
- Encryption key validation ensures correct length and hex encoding.

Lifecycle:
- Timestamps automatically managed for most collections.
- ActivityLog uses explicit timestamp field without mongoose timestamps.
- Quota reporting status tracks freshness of storage metrics.

**Section sources**
- [User.model.ts:16-59](file://backend/src/models/User.model.ts#L16-L59)
- [UserPreference.model.ts:15-56](file://backend/src/models/UserPreference.model.ts#L15-L56)
- [ConnectedCloudAccount.model.ts:28-104](file://backend/src/models/ConnectedCloudAccount.model.ts#L28-L104)
- [FileMetadata.model.ts:36-122](file://backend/src/models/FileMetadata.model.ts#L36-L122)
- [ActivityLog.model.ts:18-72](file://backend/src/models/ActivityLog.model.ts#L18-L72)
- [AIProcessingJob.model.ts:19-70](file://backend/src/models/AIProcessingJob.model.ts#L19-L70)
- [encryption.ts:1-53](file://backend/src/utils/encryption.ts#L1-L53)

## Architecture Overview
The data layer centers around Mongoose schemas that enforce type safety, validation, and indexing. Sensitive credentials are encrypted before being persisted. The application can run in standalone mode without MongoDB, logging the absence of a configured URI.

```mermaid
classDiagram
class User {
+string name
+string email
+string passwordHash
+string role
+boolean isEmailVerified
+Date lastLoginAt
+Date createdAt
+Date updatedAt
}
class UserPreference {
+ObjectId userId
+string theme
+string defaultViewMode
+string defaultProvider
+boolean aiProcessingConsent
+boolean duplicateAutoScan
+Date createdAt
+Date updatedAt
}
class ConnectedCloudAccount {
+ObjectId userId
+string provider
+string providerAccountId
+string providerAccountEmail
+string encryptedAccessToken
+string encryptedRefreshToken
+string[] scopes
+Date tokenExpiry
+string connectionStatus
+string lastErrorCode
+object quota
+Date connectedAt
+Date updatedAt
}
class FileMetadata {
+ObjectId userId
+ObjectId connectedAccountId
+string provider
+string providerFileId
+string name
+string mimeType
+boolean isFolder
+number size
+string parentFolderId
+string checksum
+string checksumAlgorithm
+string aiCategory
+object providerPermissions
+Date modifiedAt
+object metadata
+Date createdAt
+Date updatedAt
}
class ActivityLog {
+ObjectId userId
+string action
+string provider
+ObjectId fileId
+string status
+string ipAddress
+string userAgent
+object metadata
+Date timestamp
}
class AIProcessingJob {
+ObjectId userId
+ObjectId fileId
+string jobType
+string status
+number retryCount
+string errorMessage
+string resultSummary
+Date consentGrantedAt
+Date createdAt
+Date updatedAt
}
User "1" --> "1" UserPreference : "userId (unique)"
User "1" --> "many" ConnectedCloudAccount : "userId"
ConnectedCloudAccount "1" --> "many" FileMetadata : "connectedAccountId"
User "1" --> "many" FileMetadata : "userId"
User "1" --> "many" ActivityLog : "userId"
User "1" --> "many" AIProcessingJob : "userId"
FileMetadata "1" --> "many" ActivityLog : "fileId (optional)"
FileMetadata "1" --> "many" AIProcessingJob : "fileId (optional)"
```

**Diagram sources**
- [User.model.ts:16-59](file://backend/src/models/User.model.ts#L16-L59)
- [UserPreference.model.ts:15-56](file://backend/src/models/UserPreference.model.ts#L15-L56)
- [ConnectedCloudAccount.model.ts:28-104](file://backend/src/models/ConnectedCloudAccount.model.ts#L28-L104)
- [FileMetadata.model.ts:36-122](file://backend/src/models/FileMetadata.model.ts#L36-L122)
- [ActivityLog.model.ts:18-72](file://backend/src/models/ActivityLog.model.ts#L18-L72)
- [AIProcessingJob.model.ts:19-70](file://backend/src/models/AIProcessingJob.model.ts#L19-L70)

## Detailed Component Analysis

### User
- Purpose: Core identity record for authentication and authorization.
- Fields:
  - name: string, required, trimmed, min 2, max 120.
  - email: string, required, unique, lowercase, trimmed, indexed.
  - passwordHash: string, required, hidden by default (select:false).
  - role: enum ['user','org_admin','admin'], default 'user'.
  - isEmailVerified: boolean, default false.
  - lastLoginAt: date, nullable.
  - createdAt/updatedAt: auto-managed timestamps.
- Indexes:
  - email (ascending).
- Constraints:
  - Uniqueness on email.
  - Role restricted to predefined enums.
- Security:
  - passwordHash not returned by default queries.

Sample structure (conceptual):
- _id: ObjectId
- name: string
- email: string
- passwordHash: string (not selected)
- role: string
- isEmailVerified: boolean
- lastLoginAt: Date|null
- createdAt: Date
- updatedAt: Date

**Section sources**
- [User.model.ts:16-59](file://backend/src/models/User.model.ts#L16-L59)

### UserPreference
- Purpose: Per-user settings controlling UI behavior and feature toggles.
- Fields:
  - userId: ObjectId ref 'User', required, unique, indexed.
  - theme: enum ['dark','light'], default 'dark'.
  - defaultViewMode: enum ['grid','list'], default 'grid'.
  - defaultProvider: enum ['google_drive','onedrive','dropbox','icloud'] or null.
  - aiProcessingConsent: boolean, default false.
  - duplicateAutoScan: boolean, default false.
  - createdAt/updatedAt: auto-managed timestamps.
- Indexes:
  - userId (unique, ascending).
- Constraints:
  - One preference per user enforced by unique constraint on userId.
  - Provider value must match known provider keys.

Sample structure (conceptual):
- _id: ObjectId
- userId: ObjectId
- theme: string
- defaultViewMode: string
- defaultProvider: string|null
- aiProcessingConsent: boolean
- duplicateAutoScan: boolean
- createdAt: Date
- updatedAt: Date

**Section sources**
- [UserPreference.model.ts:15-56](file://backend/src/models/UserPreference.model.ts#L15-L56)

### ConnectedCloudAccount
- Purpose: Stores OAuth connections to external cloud providers with secure token handling and quota metadata.
- Fields:
  - userId: ObjectId ref 'User', required, indexed.
  - provider: enum ['google_drive','onedrive','dropbox','icloud'], required.
  - providerAccountId: string, required, trimmed.
  - providerAccountEmail: string, required, trimmed, lowercase.
  - encryptedAccessToken: string, required, hidden by default.
  - encryptedRefreshToken: string|null, hidden by default.
  - scopes: array of strings, default [].
  - tokenExpiry: date|null.
  - connectionStatus: enum ['connected','expired','revoked','error'], default 'connected'.
  - lastErrorCode: string|null.
  - quota: object with usedBytes, totalBytes, isEstimated, reportingStatus, syncedAt.
  - connectedAt/updatedAt: timestamps mapped explicitly.
- Indexes:
  - Composite unique index on (userId, provider, providerAccountId).
- Constraints:
  - Ensures one connection per provider account per user.
  - Quota reportingStatus restricted to enumerated values.
- Security:
  - Tokens stored encrypted; select:false prevents accidental exposure.

Sample structure (conceptual):
- _id: ObjectId
- userId: ObjectId
- provider: string
- providerAccountId: string
- providerAccountEmail: string
- encryptedAccessToken: string
- encryptedRefreshToken: string|null
- scopes: string[]
- tokenExpiry: Date|null
- connectionStatus: string
- lastErrorCode: string|null
- quota: object
- connectedAt: Date
- updatedAt: Date

**Section sources**
- [ConnectedCloudAccount.model.ts:28-104](file://backend/src/models/ConnectedCloudAccount.model.ts#L28-L104)

### FileMetadata
- Purpose: Canonical representation of files across providers, enabling search, deduplication, and AI processing.
- Fields:
  - userId: ObjectId ref 'User', required, indexed.
  - connectedAccountId: ObjectId ref 'ConnectedCloudAccount', required, indexed.
  - provider: enum ['google_drive','onedrive','dropbox','icloud'], required, indexed.
  - providerFileId: string, required, trimmed.
  - name: string, required, trimmed.
  - mimeType: string, default 'application/octet-stream'.
  - isFolder: boolean, default false.
  - size: number, default 0, min 0.
  - parentFolderId: string|null.
  - checksum: string|null.
  - checksumAlgorithm: string|null.
  - aiCategory: enum ['education','finance','work','personal','other','unclassified'], default 'unclassified'.
  - providerPermissions: object with isPublic, canShare, sharedExternally booleans.
  - modifiedAt: date|null.
  - metadata: mixed object, default {}.
  - createdAt/updatedAt: auto-managed timestamps.
- Indexes:
  - Unique composite on (connectedAccountId, providerFileId).
  - Compound on (userId, modifiedAt desc).
  - Compound on (userId, checksum).
- Constraints:
  - Size non-negative.
  - Category restricted to enumerated values.
  - Permissions flags default to false.

Sample structure (conceptual):
- _id: ObjectId
- userId: ObjectId
- connectedAccountId: ObjectId
- provider: string
- providerFileId: string
- name: string
- mimeType: string
- isFolder: boolean
- size: number
- parentFolderId: string|null
- checksum: string|null
- checksumAlgorithm: string|null
- aiCategory: string
- providerPermissions: object
- modifiedAt: Date|null
- metadata: object
- createdAt: Date
- updatedAt: Date

**Section sources**
- [FileMetadata.model.ts:36-122](file://backend/src/models/FileMetadata.model.ts#L36-L122)

### ActivityLog
- Purpose: Audit trail capturing user actions, provider interactions, and system events.
- Fields:
  - userId: ObjectId ref 'User', required, indexed.
  - action: string, required, trimmed.
  - provider: enum ['google_drive','onedrive','dropbox','icloud','system'], default null.
  - fileId: ObjectId ref 'FileMetadata', default null.
  - status: enum ['success','failure','pending'], default 'success'.
  - ipAddress: string|null.
  - userAgent: string|null.
  - metadata: mixed object, default {}.
  - timestamp: date, default now.
- Indexes:
  - Compound on (userId, timestamp desc).
- Notes:
  - Uses explicit timestamp field rather than mongoose timestamps.

Sample structure (conceptual):
- _id: ObjectId
- userId: ObjectId
- action: string
- provider: string|null
- fileId: ObjectId|null
- status: string
- ipAddress: string|null
- userAgent: string|null
- metadata: object
- timestamp: Date

**Section sources**
- [ActivityLog.model.ts:18-72](file://backend/src/models/ActivityLog.model.ts#L18-L72)

### AIProcessingJob
- Purpose: Tracks AI-related jobs such as extraction, summarization, categorization, duplicate scanning, and RAG QA.
- Fields:
  - userId: ObjectId ref 'User', required, indexed.
  - fileId: ObjectId ref 'FileMetadata', default null.
  - jobType: enum ['extract_index','summarize','categorize','duplicate_scan','rag_qa'], required.
  - status: enum ['queued','processing','completed','failed'], default 'queued'.
  - retryCount: number, default 0, min 0.
  - errorMessage: string|null.
  - resultSummary: string|null.
  - consentGrantedAt: date, required.
  - createdAt/updatedAt: auto-managed timestamps.
- Indexes:
  - Compound on (userId, createdAt desc).
- Constraints:
  - Retry count non-negative.
  - Consent timestamp required to ensure compliance.

Sample structure (conceptual):
- _id: ObjectId
- userId: ObjectId
- fileId: ObjectId|null
- jobType: string
- status: string
- retryCount: number
- errorMessage: string|null
- resultSummary: string|null
- consentGrantedAt: Date
- createdAt: Date
- updatedAt: Date

**Section sources**
- [AIProcessingJob.model.ts:19-70](file://backend/src/models/AIProcessingJob.model.ts#L19-L70)

## Dependency Analysis
Relationships and referential integrity are modeled through Mongoose refs and application-level constraints:
- UserPreference.userId -> User._id (unique)
- ConnectedCloudAccount.userId -> User._id
- FileMetadata.userId -> User._id
- FileMetadata.connectedAccountId -> ConnectedCloudAccount._id
- ActivityLog.userId -> User._id
- ActivityLog.fileId -> FileMetadata._id (optional)
- AIProcessingJob.userId -> User._id
- AIProcessingJob.fileId -> FileMetadata._id (optional)

```mermaid
erDiagram
USER {
uuid _id PK
string name
string email UK
string passwordHash
string role
boolean isEmailVerified
datetime lastLoginAt
datetime createdAt
datetime updatedAt
}
USER_PREFERENCE {
uuid _id PK
uuid userId FK
string theme
string defaultViewMode
string defaultProvider
boolean aiProcessingConsent
boolean duplicateAutoScan
datetime createdAt
datetime updatedAt
}
CONNECTED_CLOUD_ACCOUNT {
uuid _id PK
uuid userId FK
string provider
string providerAccountId
string providerAccountEmail
string encryptedAccessToken
string encryptedRefreshToken
string[] scopes
datetime tokenExpiry
string connectionStatus
string lastErrorCode
object quota
datetime connectedAt
datetime updatedAt
}
FILE_METADATA {
uuid _id PK
uuid userId FK
uuid connectedAccountId FK
string provider
string providerFileId
string name
string mimeType
boolean isFolder
number size
string parentFolderId
string checksum
string checksumAlgorithm
string aiCategory
object providerPermissions
datetime modifiedAt
object metadata
datetime createdAt
datetime updatedAt
}
ACTIVITY_LOG {
uuid _id PK
uuid userId FK
string action
string provider
uuid fileId FK
string status
string ipAddress
string userAgent
object metadata
datetime timestamp
}
AI_PROCESSING_JOB {
uuid _id PK
uuid userId FK
uuid fileId FK
string jobType
string status
number retryCount
string errorMessage
string resultSummary
datetime consentGrantedAt
datetime createdAt
datetime updatedAt
}
USER ||--o| USER_PREFERENCE : "one-to-one via userId"
USER ||--o{ CONNECTED_CLOUD_ACCOUNT : "one-to-many"
USER ||--o{ FILE_METADATA : "one-to-many"
CONNECTED_CLOUD_ACCOUNT ||--o{ FILE_METADATA : "one-to-many"
USER ||--o{ ACTIVITY_LOG : "one-to-many"
USER ||--o{ AI_PROCESSING_JOB : "one-to-many"
FILE_METADATA ||--o{ ACTIVITY_LOG : "optional"
FILE_METADATA ||--o{ AI_PROCESSING_JOB : "optional"
```

**Diagram sources**
- [User.model.ts:16-59](file://backend/src/models/User.model.ts#L16-L59)
- [UserPreference.model.ts:15-56](file://backend/src/models/UserPreference.model.ts#L15-L56)
- [ConnectedCloudAccount.model.ts:28-104](file://backend/src/models/ConnectedCloudAccount.model.ts#L28-L104)
- [FileMetadata.model.ts:36-122](file://backend/src/models/FileMetadata.model.ts#L36-L122)
- [ActivityLog.model.ts:18-72](file://backend/src/models/ActivityLog.model.ts#L18-L72)
- [AIProcessingJob.model.ts:19-70](file://backend/src/models/AIProcessingJob.model.ts#L19-L70)

## Performance Considerations
Indexing strategy:
- User.email: fast lookups by email during authentication.
- UserPreference.userId (unique): enforces one preference per user and speeds up joins.
- ConnectedCloudAccount.userId: efficient retrieval of all accounts for a user.
- ConnectedCloudAccount(userId, provider, providerAccountId) unique: prevents duplicate connections and optimizes lookup by provider account.
- FileMetadata.connectedAccountId, providerFileId unique: ensures uniqueness per provider file within an account.
- FileMetadata(userId, modifiedAt desc): optimized listing by user with recency sorting.
- FileMetadata(userId, checksum): deduplication checks and integrity scans.
- ActivityLog(userId, timestamp desc): chronological audit trails per user.
- AIProcessingJob(userId, createdAt desc): recent job listings per user.

Query patterns:
- Retrieve user preferences: find by userId.
- List connected accounts: filter by userId.
- Fetch files for a user: filter by userId, optionally sort by modifiedAt.
- Deduplicate files: query by userId and checksum.
- Audit logs: range queries on timestamp for a user.
- Job queues: scan by status and userId for processing workers.

Retention and lifecycle:
- ActivityLog entries should be purged periodically based on retention policy (e.g., archive older logs).
- AIProcessingJob completed/failed jobs can be archived after a grace period.
- FileMetadata remains long-term; consider soft deletes if needed.
- ConnectedCloudAccount tokens refreshed and updated; expired/revoked statuses guide cleanup.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Missing MongoDB URI: Application runs in standalone mode; verify environment configuration and set MONGO_URI for production.
- Malformed encrypted token payload: Ensure encryption utilities produce valid payloads with IV, auth tag, and ciphertext segments.
- Duplicate connection errors: Check unique composite index on (userId, provider, providerAccountId); ensure providerAccountId uniqueness per user.
- Slow queries: Confirm appropriate indexes exist for frequent filters and sorts (e.g., userId+timestamp, userId+modifiedAt).
- Validation failures: Validate enum values and required fields; ensure trim/lowercase normalization applied to inputs.

Security checklist:
- Verify TOKEN_ENCRYPTION_KEY is present and matches expected hex format.
- Confirm select:false on sensitive fields to avoid accidental exposure.
- Enforce access control at service layer to ensure only authorized users can read/write their own records.

**Section sources**
- [encryption.ts:1-53](file://backend/src/utils/encryption.ts#L1-L53)
- [database.ts:22-43](file://backend/src/config/database.ts#L22-L43)

## Conclusion
CloudX’s MongoDB schemas provide a robust foundation for identity, preferences, cloud integrations, file metadata, auditing, and AI processing. Strong validation, selective indexing, and encryption of sensitive tokens support both correctness and security. Proper retention policies and index usage will maintain performance as data grows.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Data Lifecycle Management
- Creation:
  - User created first; UserPreference created alongside or lazily.
  - ConnectedCloudAccount created upon OAuth flow completion.
  - FileMetadata created during sync/import operations.
  - ActivityLog entries written on significant actions.
  - AIProcessingJob queued when AI features are triggered.
- Updates:
  - Timestamps updated automatically except for ActivityLog.
  - Token expiry and connection status updated on provider responses.
  - Quota reporting updated periodically.
- Deletion:
  - Soft delete recommended for FileMetadata; hard delete requires cascading cleanup of related logs and jobs.
  - Archive ActivityLog and AIProcessingJob according to retention policy.

**Section sources**
- [User.model.ts:16-59](file://backend/src/models/User.model.ts#L16-L59)
- [UserPreference.model.ts:15-56](file://backend/src/models/UserPreference.model.ts#L15-L56)
- [ConnectedCloudAccount.model.ts:28-104](file://backend/src/models/ConnectedCloudAccount.model.ts#L28-L104)
- [FileMetadata.model.ts:36-122](file://backend/src/models/FileMetadata.model.ts#L36-L122)
- [ActivityLog.model.ts:18-72](file://backend/src/models/ActivityLog.model.ts#L18-L72)
- [AIProcessingJob.model.ts:19-70](file://backend/src/models/AIProcessingJob.model.ts#L19-L70)

### Sample Data Structures
Conceptual examples:
- User:
  - { name: "Alice", email: "alice@example.com", role: "user", isEmailVerified: true, lastLoginAt: Date }
- UserPreference:
  - { userId: ObjectId, theme: "dark", defaultViewMode: "grid", defaultProvider: "google_drive", aiProcessingConsent: true, duplicateAutoScan: false }
- ConnectedCloudAccount:
  - { userId: ObjectId, provider: "google_drive", providerAccountId: "g123", providerAccountEmail: "alice@google.com", scopes: ["drive.readonly"], connectionStatus: "connected", quota: { usedBytes: 1024, totalBytes: 15000, isEstimated: false, reportingStatus: "reported", syncedAt: Date } }
- FileMetadata:
  - { userId: ObjectId, connectedAccountId: ObjectId, provider: "google_drive", providerFileId: "f987", name: "report.pdf", mimeType: "application/pdf", size: 204800, checksum: "abc123", aiCategory: "finance", providerPermissions: { isPublic: false, canShare: true, sharedExternally: false }, modifiedAt: Date }
- ActivityLog:
  - { userId: ObjectId, action: "upload", provider: "google_drive", fileId: ObjectId, status: "success", timestamp: Date }
- AIProcessingJob:
  - { userId: ObjectId, fileId: ObjectId, jobType: "categorize", status: "completed", retryCount: 0, resultSummary: "Categorized as finance", consentGrantedAt: Date }

[No sources needed since this section provides conceptual examples]

### Query Patterns
- Find user by email:
  - Filter by email field; use index for performance.
- Get user preferences:
  - Find by userId; unique constraint ensures single record.
- List connected accounts:
  - Filter by userId; consider sorting by connectedAt.
- List files for user:
  - Filter by userId; sort by modifiedAt desc; paginate results.
- Deduplicate files:
  - Group by userId and checksum; identify duplicates.
- Audit logs for user:
  - Filter by userId and timestamp range; sort desc.
- Process pending AI jobs:
  - Scan by status 'queued' and userId; increment retryCount on failure.

[No sources needed since this section provides general guidance]

### Security Considerations
- Sensitive field encryption:
  - Use AES-256-GCM to encrypt access and refresh tokens.
  - Validate encryption key format and throw clear errors if invalid.
- Access control patterns:
  - Enforce ownership checks at service layer for all CRUD operations.
  - Avoid returning passwordHash or encrypted tokens in API responses.
- Compliance:
  - Require consent timestamp for AI jobs.
  - Track provider permissions and sharing flags to prevent unintended exposure.

**Section sources**
- [encryption.ts:1-53](file://backend/src/utils/encryption.ts#L1-L53)
- [ConnectedCloudAccount.model.ts:28-104](file://backend/src/models/ConnectedCloudAccount.model.ts#L28-L104)
- [AIProcessingJob.model.ts:19-70](file://backend/src/models/AIProcessingJob.model.ts#L19-L70)