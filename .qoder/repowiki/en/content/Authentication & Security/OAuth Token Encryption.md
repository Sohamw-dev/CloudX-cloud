# OAuth Token Encryption

<cite>
**Referenced Files in This Document**
- [encryption.ts](file://backend/src/utils/encryption.ts)
- [cloudOAuth.service.ts](file://backend/src/services/cloudOAuth.service.ts)
- [ConnectedCloudAccount.model.ts](file://backend/src/models/ConnectedCloudAccount.model.ts)
- [env.ts](file://backend/src/config/env.ts)
- [encryption.test.ts](file://backend/tests/unit/encryption.test.ts)
- [BaseCloudProvider.ts](file://backend/src/providers/BaseCloudProvider.ts)
- [GoogleDriveProvider.ts](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts)
- [DropboxProvider.ts](file://backend/src/providers/dropbox/DropboxProvider.ts)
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
This document explains how CloudX securely stores and uses provider OAuth tokens using AES-256-GCM encryption. It covers the encryption implementation, key management via environment variables, token storage format, decryption during provider operations, and integration with the ConnectedCloudAccount model and cloudOAuth service for secure token lifecycle management. The goal is to ensure that sensitive access and refresh tokens are never stored or transmitted in plaintext.

## Project Structure
The OAuth token encryption logic spans a small set of focused modules:
- Encryption utilities provide symmetric AES-256-GCM functions for encrypting and decrypting tokens.
- The cloudOAuth service orchestrates OAuth flows, persists encrypted tokens, and decrypts them when calling provider APIs.
- The ConnectedCloudAccount Mongoose model defines the database schema where encrypted tokens are stored.
- Environment configuration validates and exposes the encryption key.
- Provider adapters receive decrypted access tokens from the service layer and use them to call provider APIs.

```mermaid
graph TB
subgraph "Backend"
A["encryption.ts<br/>AES-256-GCM helpers"]
B["cloudOAuth.service.ts<br/>OAuth flow + token persistence"]
C["ConnectedCloudAccount.model.ts<br/>Mongoose schema"]
D["env.ts<br/>Environment validation"]
E["BaseCloudProvider.ts<br/>Provider contract"]
F["GoogleDriveProvider.ts<br/>Provider adapter"]
G["DropboxProvider.ts<br/>Provider adapter"]
end
D --> B
A --> B
B --> C
B --> E
E --> F
E --> G
```

**Diagram sources**
- [encryption.ts:1-53](file://backend/src/utils/encryption.ts#L1-L53)
- [cloudOAuth.service.ts:1-795](file://backend/src/services/cloudOAuth.service.ts#L1-L795)
- [ConnectedCloudAccount.model.ts:1-105](file://backend/src/models/ConnectedCloudAccount.model.ts#L1-L105)
- [env.ts:1-102](file://backend/src/config/env.ts#L1-L102)
- [BaseCloudProvider.ts:1-190](file://backend/src/providers/BaseCloudProvider.ts#L1-L190)
- [GoogleDriveProvider.ts:1-325](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L1-L325)
- [DropboxProvider.ts:1-349](file://backend/src/providers/dropbox/DropboxProvider.ts#L1-L349)

**Section sources**
- [encryption.ts:1-53](file://backend/src/utils/encryption.ts#L1-L53)
- [cloudOAuth.service.ts:1-795](file://backend/src/services/cloudOAuth.service.ts#L1-L795)
- [ConnectedCloudAccount.model.ts:1-105](file://backend/src/models/ConnectedCloudAccount.model.ts#L1-L105)
- [env.ts:1-102](file://backend/src/config/env.ts#L1-L102)

## Core Components
- AES-256-GCM encryption utility:
  - Provides encryptSecret and decryptSecret using a 64-character hex key (32 bytes).
  - Produces a deterministic ciphertext format: iv:authTag:ciphertext.
  - Validates key format and throws descriptive errors on invalid input.
- cloudOAuth service:
  - Manages PKCE-based OAuth authorization URLs and callbacks.
  - Encrypts access and refresh tokens before persisting them.
  - Decrypts tokens when refreshing or accessing provider APIs.
  - Maintains an in-memory cache of active connections and persists records to MongoDB.
- ConnectedCloudAccount model:
  - Stores encryptedAccessToken and encryptedRefreshToken as strings.
  - Tracks scopes, expiry, connection status, quota, and timestamps.
- Environment configuration:
  - Validates TOKEN_ENCRYPTION_KEY as an optional 64-char hex string.
  - Exposes env.TOKEN_ENCRYPTION_KEY to services.

**Section sources**
- [encryption.ts:1-53](file://backend/src/utils/encryption.ts#L1-L53)
- [cloudOAuth.service.ts:1-795](file://backend/src/services/cloudOAuth.service.ts#L1-L795)
- [ConnectedCloudAccount.model.ts:1-105](file://backend/src/models/ConnectedCloudAccount.model.ts#L1-L105)
- [env.ts:1-102](file://backend/src/config/env.ts#L1-L102)

## Architecture Overview
The token lifecycle involves these steps:
1. Authorization URL creation with PKCE state.
2. Callback exchange for tokens.
3. Encryption of access and refresh tokens.
4. Persistence of encrypted tokens in MongoDB.
5. Decryption when refreshing or calling provider APIs.
6. Provider adapters receive decrypted access tokens to make API calls.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Service as "cloudOAuth.service.ts"
participant Crypto as "encryption.ts"
participant DB as "ConnectedCloudAccount.model.ts"
participant Provider as "ProviderAdapter"
Client->>Service : createOAuthAuthorizationUrl()
Service-->>Client : authUrl + state
Client->>Service : completeOAuthCallback(code, state)
Service->>Service : validate PKCE state
Service->>Service : exchange code for tokens
Service->>Crypto : encryptSecret(access_token)
Service->>Crypto : encryptSecret(refresh_token?)
Service->>DB : persist encrypted tokens
Service-->>Client : setup metadata
Client->>Service : getProviderAccessToken()
Service->>DB : read encrypted tokens
Service->>Crypto : decryptSecret(encryptedAccessToken)
Service-->>Client : access_token
Client->>Service : syncProviderQuota()
Service->>Provider : getStorageQuota({ accessToken })
Provider-->>Service : quota report
```

**Diagram sources**
- [cloudOAuth.service.ts:319-392](file://backend/src/services/cloudOAuth.service.ts#L319-L392)
- [cloudOAuth.service.ts:461-582](file://backend/src/services/cloudOAuth.service.ts#L461-L582)
- [cloudOAuth.service.ts:584-664](file://backend/src/services/cloudOAuth.service.ts#L584-L664)
- [cloudOAuth.service.ts:666-708](file://backend/src/services/cloudOAuth.service.ts#L666-L708)
- [encryption.ts:19-48](file://backend/src/utils/encryption.ts#L19-L48)
- [ConnectedCloudAccount.model.ts:52-61](file://backend/src/models/ConnectedCloudAccount.model.ts#L52-L61)

## Detailed Component Analysis

### AES-256-GCM Encryption Utility
- Algorithm: AES-256-GCM with a 12-byte IV.
- Key parsing:
  - Requires a 64-character hexadecimal string representing 32 bytes.
  - Throws a service unavailable error if the key is missing or malformed.
- Encryption:
  - Generates a random IV per encryption.
  - Concatenates IV, authentication tag, and ciphertext into a colon-separated string.
- Decryption:
  - Splits payload into three parts; validates structure.
  - Sets the authentication tag and decrypts the ciphertext.
  - Throws on malformed payloads or tampered data.

```mermaid
flowchart TD
Start(["encryptSecret"]) --> ParseKey["Parse 64-char hex key"]
ParseKey --> GenIV["Generate 12-byte IV"]
GenIV --> Cipher["AES-256-GCM encrypt"]
Cipher --> AuthTag["Get auth tag"]
AuthTag --> Format["Format iv:tag:cipher"]
Format --> End(["Return ciphertext"])
StartD(["decryptSecret"]) --> Split["Split payload by ':'"]
Split --> Validate{"Parts == 3?"}
Validate --> |No| Error["Throw INVALID_CIPHERTEXT"]
Validate --> |Yes| SetTag["Set auth tag"]
SetTag --> Decipher["AES-256-GCM decrypt"]
Decipher --> Plain["Return plaintext"]
```

**Diagram sources**
- [encryption.ts:7-48](file://backend/src/utils/encryption.ts#L7-L48)

**Section sources**
- [encryption.ts:1-53](file://backend/src/utils/encryption.ts#L1-L53)
- [encryption.test.ts:1-29](file://backend/tests/unit/encryption.test.ts#L1-L29)

### cloudOAuth Service Integration
- Authorization URL generation:
  - Builds provider-specific OAuth URLs with PKCE challenge and state.
  - Validates provider credentials and throws descriptive errors if missing.
- Callback handling:
  - Validates PKCE state and exchanges authorization code for tokens.
  - Encrypts access and refresh tokens using the configured key.
  - Persists encrypted tokens and related metadata to MongoDB.
- Token refresh:
  - Retrieves encrypted refresh token, decrypts it, and calls provider token endpoint.
  - Updates encrypted access and refresh tokens upon success.
- Access token retrieval:
  - Checks for expiration and auto-refreshes if a refresh token exists.
  - Decrypts the access token before returning it to callers.

```mermaid
sequenceDiagram
participant Svc as "cloudOAuth.service.ts"
participant Enc as "encryption.ts"
participant DB as "ConnectedCloudAccount.model.ts"
Svc->>Enc : encryptSecret(access_token, key)
Svc->>Enc : encryptSecret(refresh_token?, key)
Svc->>DB : upsert { encryptedAccessToken, encryptedRefreshToken }
Svc->>DB : findOne(+encryptedAccessToken, +encryptedRefreshToken)
Svc->>Enc : decryptSecret(encryptedRefreshToken, key)
Svc->>Enc : decryptSecret(encryptedAccessToken, key)
```

**Diagram sources**
- [cloudOAuth.service.ts:461-582](file://backend/src/services/cloudOAuth.service.ts#L461-L582)
- [cloudOAuth.service.ts:584-664](file://backend/src/services/cloudOAuth.service.ts#L584-L664)
- [cloudOAuth.service.ts:666-708](file://backend/src/services/cloudOAuth.service.ts#L666-L708)
- [encryption.ts:19-48](file://backend/src/utils/encryption.ts#L19-L48)
- [ConnectedCloudAccount.model.ts:52-61](file://backend/src/models/ConnectedCloudAccount.model.ts#L52-L61)

**Section sources**
- [cloudOAuth.service.ts:319-392](file://backend/src/services/cloudOAuth.service.ts#L319-L392)
- [cloudOAuth.service.ts:461-582](file://backend/src/services/cloudOAuth.service.ts#L461-L582)
- [cloudOAuth.service.ts:584-664](file://backend/src/services/cloudOAuth.service.ts#L584-L664)
- [cloudOAuth.service.ts:666-708](file://backend/src/services/cloudOAuth.service.ts#L666-L708)

### ConnectedCloudAccount Model
- Fields relevant to token security:
  - encryptedAccessToken: required string, excluded by default in queries.
  - encryptedRefreshToken: optional string, excluded by default in queries.
  - scopes, tokenExpiry, connectionStatus, lastErrorCode, quota, connectedAt.
- Indexes:
  - Unique index on userId, provider, providerAccountId.

```mermaid
erDiagram
CONNECTED_CLOUD_ACCOUNT {
objectId userId PK
string provider
string providerAccountId
string providerAccountEmail
string encryptedAccessToken
string encryptedRefreshToken
array scopes
date tokenExpiry
enum connectionStatus
string lastErrorCode
object quota
date connectedAt
date updatedAt
}
```

**Diagram sources**
- [ConnectedCloudAccount.model.ts:6-26](file://backend/src/models/ConnectedCloudAccount.model.ts#L6-L26)
- [ConnectedCloudAccount.model.ts:28-105](file://backend/src/models/ConnectedCloudAccount.model.ts#L28-L105)

**Section sources**
- [ConnectedCloudAccount.model.ts:1-105](file://backend/src/models/ConnectedCloudAccount.model.ts#L1-L105)

### Environment Configuration and Key Management
- TOKEN_ENCRYPTION_KEY:
  - Optional but strongly recommended; must be a 64-character hex string when set.
  - Validated at startup via Zod schema; invalid values cause startup failure.
- Usage:
  - Services check for presence before encrypting or decrypting tokens.
  - Missing key results in service unavailable errors.

Best practices:
- Generate a strong 32-byte key and store it as a 64-char hex string.
- Use environment variables or secret managers; never hardcode keys.
- Rotate keys periodically and re-encrypt existing tokens with the new key.
- Ensure all deployments share the same key unless performing a coordinated rotation.

**Section sources**
- [env.ts:52-59](file://backend/src/config/env.ts#L52-L59)
- [env.ts:79-102](file://backend/src/config/env.ts#L79-L102)
- [cloudOAuth.service.ts:466-470](file://backend/src/services/cloudOAuth.service.ts#L466-L470)
- [cloudOAuth.service.ts:589-591](file://backend/src/services/cloudOAuth.service.ts#L589-L591)
- [cloudOAuth.service.ts:693-695](file://backend/src/services/cloudOAuth.service.ts#L693-L695)

### Provider Adapters and Token Usage
- Providers receive a ProviderContext containing a decrypted accessToken.
- They attach the token to HTTP requests using Authorization headers.
- Examples include Google Drive and Dropbox providers making authenticated API calls.

```mermaid
classDiagram
class BaseCloudProvider {
+providerKey
+displayName
+authProtocol
+capabilities
+getAccountProfile(context)
+listFiles(context, options)
+uploadFile(context, fileInput)
+downloadFile(context, fileId)
+deleteFile(context, fileId)
+renameFile(context, fileId, newName)
+createFolder(context, folderInput)
+getStorageQuota(context)
+searchFiles(context, queryOptions)
}
class GoogleDriveProvider {
+getAccountProfile(context)
+getStorageQuota(context)
+listFiles(context, options)
+uploadFile(context, fileInput)
+downloadFile(context, fileId)
+deleteFile(context, fileId)
+renameFile(context, fileId, newName)
}
class DropboxProvider {
+getAccountProfile(context)
+getStorageQuota(context)
+listFiles(context, options)
+uploadFile(context, fileInput)
+downloadFile(context, fileIdOrPath)
+deleteFile(context, fileIdOrPath)
+renameFile(context, fileIdOrPath, newName)
}
BaseCloudProvider <|-- GoogleDriveProvider
BaseCloudProvider <|-- DropboxProvider
```

**Diagram sources**
- [BaseCloudProvider.ts:81-189](file://backend/src/providers/BaseCloudProvider.ts#L81-L189)
- [GoogleDriveProvider.ts:36-325](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L36-L325)
- [DropboxProvider.ts:41-349](file://backend/src/providers/dropbox/DropboxProvider.ts#L41-L349)

**Section sources**
- [BaseCloudProvider.ts:1-190](file://backend/src/providers/BaseCloudProvider.ts#L1-L190)
- [GoogleDriveProvider.ts:1-325](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L1-L325)
- [DropboxProvider.ts:1-349](file://backend/src/providers/dropbox/DropboxProvider.ts#L1-L349)

## Dependency Analysis
- Encryption utility depends on Node crypto and ApiError for structured errors.
- cloudOAuth service depends on:
  - env for TOKEN_ENCRYPTION_KEY and provider credentials.
  - encryption for encrypting and decrypting tokens.
  - ConnectedCloudAccount model for persistence.
  - ProviderRegistry and provider adapters for profile/quota operations.
- Models define strict schemas and indexes ensuring unique connections per user/provider.

```mermaid
graph LR
Env["env.ts"] --> OAuth["cloudOAuth.service.ts"]
Crypto["encryption.ts"] --> OAuth
OAuth --> Model["ConnectedCloudAccount.model.ts"]
OAuth --> Providers["BaseCloudProvider.ts"]
Providers --> GDrive["GoogleDriveProvider.ts"]
Providers --> Dropbox["DropboxProvider.ts"]
```

**Diagram sources**
- [env.ts:1-102](file://backend/src/config/env.ts#L1-L102)
- [encryption.ts:1-53](file://backend/src/utils/encryption.ts#L1-L53)
- [cloudOAuth.service.ts:1-795](file://backend/src/services/cloudOAuth.service.ts#L1-L795)
- [ConnectedCloudAccount.model.ts:1-105](file://backend/src/models/ConnectedCloudAccount.model.ts#L1-L105)
- [BaseCloudProvider.ts:1-190](file://backend/src/providers/BaseCloudProvider.ts#L1-L190)
- [GoogleDriveProvider.ts:1-325](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L1-L325)
- [DropboxProvider.ts:1-349](file://backend/src/providers/dropbox/DropboxProvider.ts#L1-L349)

**Section sources**
- [cloudOAuth.service.ts:1-795](file://backend/src/services/cloudOAuth.service.ts#L1-L795)
- [encryption.ts:1-53](file://backend/src/utils/encryption.ts#L1-L53)
- [ConnectedCloudAccount.model.ts:1-105](file://backend/src/models/ConnectedCloudAccount.model.ts#L1-L105)
- [env.ts:1-102](file://backend/src/config/env.ts#L1-L102)

## Performance Considerations
- Encryption overhead:
  - AES-256-GCM is efficient; IV generation and tag computation add minimal latency.
  - Avoid unnecessary re-encryption; cache decrypted tokens only within request scope.
- Database queries:
  - Select only necessary fields; encrypted fields are excluded by default.
  - Use indexes on userId, provider, providerAccountId for fast lookups.
- Auto-refresh:
  - Proactively refresh tokens near expiry to avoid failures during provider calls.
- In-memory cache:
  - activeConnections reduces repeated DB reads within process lifetime.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Missing or invalid TOKEN_ENCRYPTION_KEY:
  - Symptom: Service unavailable errors during OAuth callback or token refresh.
  - Resolution: Provide a valid 64-character hex key in environment configuration.
- Malformed ciphertext:
  - Symptom: Invalid ciphertext error during decryption.
  - Resolution: Ensure stored payloads follow the iv:tag:cipher format; do not truncate or modify.
- Tampered tokens:
  - Symptom: Decryption fails due to authentication tag mismatch.
  - Resolution: Verify integrity of stored ciphertext; investigate potential corruption or injection.
- Provider credentials missing:
  - Symptom: Bad request indicating missing client ID/secret/redirect URI.
  - Resolution: Configure provider-specific environment variables.

**Section sources**
- [encryption.ts:7-14](file://backend/src/utils/encryption.ts#L7-L14)
- [encryption.ts:32-48](file://backend/src/utils/encryption.ts#L32-L48)
- [env.ts:52-59](file://backend/src/config/env.ts#L52-L59)
- [cloudOAuth.service.ts:466-470](file://backend/src/services/cloudOAuth.service.ts#L466-L470)
- [cloudOAuth.service.ts:589-591](file://backend/src/services/cloudOAuth.service.ts#L589-L591)
- [cloudOAuth.service.ts:693-695](file://backend/src/services/cloudOAuth.service.ts#L693-L695)

## Conclusion
CloudX implements robust AES-256-GCM encryption for storing provider OAuth tokens. The encryption utility ensures strong confidentiality and integrity, while the cloudOAuth service manages the full token lifecycle with secure persistence and controlled decryption. Environment validation enforces correct key formats, and the ConnectedCloudAccount model provides a clear schema for encrypted token storage. Following the outlined best practices for key management and rotation will maintain strong security posture across environments.

[No sources needed since this section summarizes without analyzing specific files]