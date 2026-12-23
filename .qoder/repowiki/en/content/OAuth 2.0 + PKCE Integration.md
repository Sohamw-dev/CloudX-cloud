# OAuth 2.0 + PKCE Integration

<cite>
**Referenced Files in This Document**
- [cloudOAuth.service.ts](file://backend/src/services/cloudOAuth.service.ts)
- [clouds.routes.ts](file://backend/src/routes/clouds.routes.ts)
- [encryption.ts](file://backend/src/utils/encryption.ts)
- [BaseCloudProvider.ts](file://backend/src/providers/BaseCloudProvider.ts)
- [ConnectedCloudAccount.model.ts](file://backend/src/models/ConnectedCloudAccount.model.ts)
- [GoogleDriveProvider.ts](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts)
- [DropboxProvider.ts](file://backend/src/providers/dropbox/DropboxProvider.ts)
- [OneDriveProvider.ts](file://backend/src/providers/oneDrive/OneDriveProvider.ts)
- [ICloudProvider.ts](file://backend/src/providers/icloud/ICloudProvider.ts)
- [env.ts](file://backend/src/config/env.ts)
- [cloudService.ts](file://frontend/src/services/cloudService.ts)
- [cloudx.ts](file://frontend/src/types/cloudx.ts)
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
This document explains CloudX’s secure OAuth 2.0 with PKCE integration for Google Drive, Dropbox, and OneDrive, plus the special iCloud handling. It covers the complete authorization flow from PKCE state generation to callback handling, token exchange, encrypted token storage, provider token refresh, connection listing, quota synchronization, and account disconnection. It also documents backend routes, error handling strategies, provider-specific configuration, and frontend service usage.

## Project Structure
The OAuth integration spans:
- Backend service layer for OAuth orchestration and token lifecycle management
- Express routes exposing OAuth endpoints
- Provider adapters implementing file operations and quota reporting
- MongoDB model storing encrypted tokens and connection metadata
- Encryption utilities using AES-256-GCM
- Frontend service calling backend OAuth endpoints

```mermaid
graph TB
FE["Frontend<br/>cloudService.ts"] --> BE_ROUTES["Backend Routes<br/>clouds.routes.ts"]
BE_ROUTES --> SERVICE["OAuth Service<br/>cloudOAuth.service.ts"]
SERVICE --> ENCRYPTION["Encryption Utils<br/>encryption.ts"]
SERVICE --> MODEL["MongoDB Model<br/>ConnectedCloudAccount.model.ts"]
SERVICE --> REGISTRY["Provider Registry"]
REGISTRY --> GOOGLE["GoogleDriveProvider.ts"]
REGISTRY --> DROPBOX["DropboxProvider.ts"]
REGISTRY --> ONEDRIVE["OneDriveProvider.ts"]
REGISTRY --> ICLOUD["ICloudProvider.ts"]
SERVICE --> ENV["Environment Config<br/>env.ts"]
```

**Diagram sources**
- [clouds.routes.ts:1-296](file://backend/src/routes/clouds.routes.ts#L1-L296)
- [cloudOAuth.service.ts:1-795](file://backend/src/services/cloudOAuth.service.ts#L1-L795)
- [encryption.ts:1-53](file://backend/src/utils/encryption.ts#L1-L53)
- [ConnectedCloudAccount.model.ts:1-105](file://backend/src/models/ConnectedCloudAccount.model.ts#L1-L105)
- [GoogleDriveProvider.ts:1-325](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L1-L325)
- [DropboxProvider.ts:1-349](file://backend/src/providers/dropbox/DropboxProvider.ts#L1-L349)
- [OneDriveProvider.ts:1-307](file://backend/src/providers/oneDrive/OneDriveProvider.ts#L1-L307)
- [ICloudProvider.ts:1-66](file://backend/src/providers/icloud/ICloudProvider.ts#L1-L66)
- [env.ts:1-102](file://backend/src/config/env.ts#L1-L102)

**Section sources**
- [clouds.routes.ts:1-296](file://backend/src/routes/clouds.routes.ts#L1-L296)
- [cloudOAuth.service.ts:1-795](file://backend/src/services/cloudOAuth.service.ts#L1-L795)

## Core Components
- OAuth service: Generates PKCE URLs, validates callbacks, exchanges codes, stores encrypted tokens, refreshes tokens, lists connections, syncs quotas, and disconnects accounts.
- Routes: Expose GET/POST/DELETE endpoints for OAuth URL generation, callback handling, token refresh, connection listing, quota sync, and disconnection.
- Encryption: AES-256-GCM encryption for access and refresh tokens stored in MongoDB.
- Providers: Implement profile retrieval, quota reporting, file operations, and capability flags.
- Model: Stores user-provider connection records, encrypted tokens, scopes, expiry, status, and quota summaries.
- Environment: Validates required client IDs, secrets, redirect URIs, and optional encryption key.

Key responsibilities:
- PKCE state and verifier generation with SHA-256 code challenge
- Secure token persistence and auto-refresh on expiry
- Provider-specific OAuth URL construction and token endpoint calls
- Quota synchronization per provider
- Clean disconnection and audit logging

**Section sources**
- [cloudOAuth.service.ts:1-795](file://backend/src/services/cloudOAuth.service.ts#L1-L795)
- [clouds.routes.ts:1-296](file://backend/src/routes/clouds.routes.ts#L1-L296)
- [encryption.ts:1-53](file://backend/src/utils/encryption.ts#L1-L53)
- [BaseCloudProvider.ts:1-190](file://backend/src/providers/BaseCloudProvider.ts#L1-L190)
- [ConnectedCloudAccount.model.ts:1-105](file://backend/src/models/ConnectedCloudAccount.model.ts#L1-L105)
- [env.ts:1-102](file://backend/src/config/env.ts#L1-L102)

## Architecture Overview
The OAuth flow uses PKCE to protect authorization code exchange. The frontend requests an authorization URL, redirects the user to the provider, receives a callback with code and state, and the backend completes the exchange, stores tokens securely, and returns connection metadata.

```mermaid
sequenceDiagram
participant FE as "Frontend"
participant API as "Backend Routes"
participant SVC as "OAuth Service"
participant PROV as "Provider Token Endpoint"
participant DB as "MongoDB"
participant ENC as "Encryption Utils"
FE->>API : GET /clouds/{provider}/oauth/url
API->>SVC : createOAuthAuthorizationUrl(provider, config, ownerKey)
SVC-->>API : { authUrl, state }
API-->>FE : { authUrl, state }
FE->>PROV : Redirect user to authUrl (PKCE S256)
PROV-->>API : GET /clouds/{provider}/callback?code&state
API->>SVC : completeOAuthCallback(provider, { code, state })
SVC->>ENC : encryptSecret(access_token, refresh_token)
SVC->>DB : persistRecordToDb(encrypted tokens, scopes, expiry, quota)
SVC-->>API : ProviderSetupMetadata
API-->>FE : Redirect to frontend with connected flag
```

**Diagram sources**
- [clouds.routes.ts:117-171](file://backend/src/routes/clouds.routes.ts#L117-L171)
- [cloudOAuth.service.ts:319-582](file://backend/src/services/cloudOAuth.service.ts#L319-L582)
- [encryption.ts:19-47](file://backend/src/utils/encryption.ts#L19-L47)
- [ConnectedCloudAccount.model.ts:28-105](file://backend/src/models/ConnectedCloudAccount.model.ts#L28-L105)

## Detailed Component Analysis

### OAuth Authorization URL Generation and PKCE Flow
- State and verifier: A random state is generated and stored in memory with a TTL. A code verifier is generated and hashed with SHA-256 to produce the code challenge.
- Provider URL construction: For Google Drive, Dropbox, and OneDrive, the service builds the correct authorize URL with response_type=code, offline access where applicable, scopes, code_challenge, and code_challenge_method=S256.
- iCloud restriction: iCloud does not support consumer web OAuth; attempting to generate an OAuth URL throws a bad request with a limitation note.

```mermaid
flowchart TD
Start(["createOAuthAuthorizationUrl"]) --> CheckIcloud{"Provider is iCloud?"}
CheckIcloud --> |Yes| ThrowIcloud["Throw ICLOUD_OAUTH_UNSUPPORTED"]
CheckIcloud --> |No| CheckCreds{"Credentials configured?"}
CheckCreds --> |No| ThrowMissing["Throw PROVIDER_CREDENTIALS_MISSING"]
CheckCreds --> |Yes| GenState["Generate state and codeVerifier"]
GenState --> HashChallenge["Compute SHA-256 codeChallenge"]
HashChallenge --> StoreState["Store state record with TTL"]
StoreState --> BuildUrl["Build provider authorize URL with PKCE params"]
BuildUrl --> ReturnUrl["Return { authUrl, state }"]
```

**Diagram sources**
- [cloudOAuth.service.ts:319-392](file://backend/src/services/cloudOAuth.service.ts#L319-L392)

**Section sources**
- [cloudOAuth.service.ts:319-392](file://backend/src/services/cloudOAuth.service.ts#L319-L392)

### Callback Handling and Token Exchange
- State validation: The callback validates that the state exists and matches the provider; otherwise it rejects with INVALID_OAUTH_STATE.
- Token exchange: The service POSTs to the provider’s token endpoint with grant_type=authorization_code, code, and code_verifier. On success, it extracts access_token, optional refresh_token, expires_in, and scope.
- Profile and quota: It attempts to fetch account profile and initial quota via the provider adapter; failures are non-fatal or tracked as unavailable.
- Persistence: Tokens are encrypted with AES-256-GCM and persisted to MongoDB along with scopes, expiry, and quota summary. Activity is logged.

```mermaid
sequenceDiagram
participant API as "Routes"
participant SVC as "OAuth Service"
participant PROV as "Provider Token Endpoint"
participant ADAPTER as "Provider Adapter"
participant ENC as "Encryption Utils"
participant DB as "MongoDB"
API->>SVC : completeOAuthCallback(provider, { code, state })
SVC->>SVC : Validate state and prune expired states
SVC->>PROV : POST token exchange (code + code_verifier)
PROV-->>SVC : { access_token, refresh_token?, expires_in, scope }
SVC->>ADAPTER : getAccountProfile(tempCtx)
SVC->>ADAPTER : getStorageQuota(tempCtx)
SVC->>ENC : encryptSecret(access_token, refresh_token)
SVC->>DB : upsert connection record with encrypted tokens and quota
SVC-->>API : ProviderSetupMetadata
```

**Diagram sources**
- [cloudOAuth.service.ts:461-582](file://backend/src/services/cloudOAuth.service.ts#L461-L582)
- [encryption.ts:19-47](file://backend/src/utils/encryption.ts#L19-L47)
- [GoogleDriveProvider.ts:68-119](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L68-L119)
- [DropboxProvider.ts:73-122](file://backend/src/providers/dropbox/DropboxProvider.ts#L73-L122)
- [OneDriveProvider.ts:70-126](file://backend/src/providers/oneDrive/OneDriveProvider.ts#L70-L126)

**Section sources**
- [cloudOAuth.service.ts:461-582](file://backend/src/services/cloudOAuth.service.ts#L461-L582)

### Token Refresh and Auto-Renewal
- Manual refresh: The refresh endpoint decrypts the stored refresh token and calls the provider’s refresh endpoint. On failure, it marks the connection as expired and throws an unauthorized error. On success, it updates access and optional refresh tokens, expiry, and status.
- Auto-refresh: When retrieving an access token, if the token is near expiry and a refresh token exists, the service automatically refreshes before returning the decrypted access token.

```mermaid
flowchart TD
Start(["refreshProviderToken"]) --> HasRefresh{"Has encrypted refresh token?"}
HasRefresh --> |No| ThrowNoRefresh["Throw REFRESH_TOKEN_UNAVAILABLE"]
HasRefresh --> |Yes| Decrypt["Decrypt refresh token"]
Decrypt --> CallProvider["POST refresh_token to provider"]
CallProvider --> Ok{"Response ok?"}
Ok --> |No| MarkExpired["Mark connection expired and throw PROVIDER_REFRESH_FAILED"]
Ok --> |Yes| UpdateTokens["Encrypt new access/refresh tokens and update expiry"]
UpdateTokens --> Persist["Persist updated record"]
Persist --> ReturnMeta["Return updated ProviderSetupMetadata"]
```

**Diagram sources**
- [cloudOAuth.service.ts:584-664](file://backend/src/services/cloudOAuth.service.ts#L584-L664)

**Section sources**
- [cloudOAuth.service.ts:584-664](file://backend/src/services/cloudOAuth.service.ts#L584-L664)

### Connection Listing and Quota Sync
- List connections: Returns setup metadata for all providers including credentials status, connection status, scopes, expiry, and quota summary.
- Sync quotas: For each provider, it obtains a valid access token (auto-refreshing if needed), calls the provider’s quota endpoint, and persists the latest quota summary. iCloud returns an unavailable quota with a note.

```mermaid
sequenceDiagram
participant API as "Routes"
participant SVC as "OAuth Service"
participant ADAPTER as "Provider Adapter"
API->>SVC : listAllCloudConnections()
SVC-->>API : ProviderSetupMetadata[]
API->>SVC : listAllCloudQuotas()
loop For each provider
SVC->>SVC : getProviderAccessToken()
SVC->>ADAPTER : getStorageQuota(context)
ADAPTER-->>SVC : CloudQuotaReport
SVC->>SVC : persistRecordToDb(quota)
end
SVC-->>API : CloudQuotaReport[]
```

**Diagram sources**
- [cloudOAuth.service.ts:306-317](file://backend/src/services/cloudOAuth.service.ts#L306-L317)
- [cloudOAuth.service.ts:710-769](file://backend/src/services/cloudOAuth.service.ts#L710-L769)
- [GoogleDriveProvider.ts:86-119](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L86-L119)
- [DropboxProvider.ts:93-122](file://backend/src/providers/dropbox/DropboxProvider.ts#L93-L122)
- [OneDriveProvider.ts:91-126](file://backend/src/providers/oneDrive/OneDriveProvider.ts#L91-L126)
- [ICloudProvider.ts:52-65](file://backend/src/providers/icloud/ICloudProvider.ts#L52-L65)

**Section sources**
- [cloudOAuth.service.ts:306-317](file://backend/src/services/cloudOAuth.service.ts#L306-L317)
- [cloudOAuth.service.ts:710-769](file://backend/src/services/cloudOAuth.service.ts#L710-L769)

### Disconnection
- Disconnect removes the in-memory connection and updates the database to mark the connection as revoked, clearing sensitive fields. An activity log entry is recorded.

```mermaid
flowchart TD
Start(["disconnectCloudProvider"]) --> ClearMem["Remove in-memory connection"]
ClearMem --> UpdateDb["Update connectionStatus to revoked and clear tokens"]
UpdateDb --> LogActivity["Record cloud.oauth.disconnected"]
LogActivity --> End(["Done"])
```

**Diagram sources**
- [cloudOAuth.service.ts:771-789](file://backend/src/services/cloudOAuth.service.ts#L771-L789)

**Section sources**
- [cloudOAuth.service.ts:771-789](file://backend/src/services/cloudOAuth.service.ts#L771-L789)

### AES-256-GCM Encrypted Token Storage
- Encryption format: IV (hex) : AuthTag (hex) : Ciphertext (hex).
- Validation: The hex key must be exactly 64 hex characters. Malformed ciphertext raises an invalid payload error.
- Usage: Access and refresh tokens are encrypted before persistence and decrypted when needed for provider calls.

```mermaid
classDiagram
class EncryptionUtils {
+encryptSecret(plaintext, hexKey) string
+decryptSecret(payload, hexKey) string
+sha256Hex(value) string
}
class ConnectedCloudAccountModel {
+encryptedAccessToken string
+encryptedRefreshToken string | null
+scopes string[]
+tokenExpiry Date | null
+connectionStatus enum
+quota object
}
EncryptionUtils --> ConnectedCloudAccountModel : "encrypts tokens before persistence"
```

**Diagram sources**
- [encryption.ts:1-53](file://backend/src/utils/encryption.ts#L1-L53)
- [ConnectedCloudAccount.model.ts:28-105](file://backend/src/models/ConnectedCloudAccount.model.ts#L28-L105)

**Section sources**
- [encryption.ts:1-53](file://backend/src/utils/encryption.ts#L1-L53)
- [cloudOAuth.service.ts:428-459](file://backend/src/services/cloudOAuth.service.ts#L428-L459)

### Provider-Specific OAuth Configuration and Capabilities
- Google Drive: OAuth2, supports quota reporting, resumable upload, checksums, rename, folder creation, search. Scopes include drive.file, drive.metadata.readonly, userinfo.email.
- Dropbox: OAuth2, supports quota reporting, resumable upload, checksums, rename, folder creation, search. Uses offline token_access_type.
- OneDrive: OAuth2, supports quota reporting, resumable upload, checksums, rename, folder creation, search. Scopes include Files.ReadWrite, User.Read, offline_access.
- iCloud: CloudKit protocol, no web OAuth upload; quota unavailable; restricted API methods throw not implemented errors.

```mermaid
classDiagram
class BaseCloudProvider {
+providerKey string
+displayName string
+authProtocol enum
+capabilities object
+getAccountProfile(context) CloudAccountProfile
+getStorageQuota(context) CloudQuotaReport
+listFiles(context, options) CloudListResult
+uploadFile(context, fileInput) CloudFileEntry
+downloadFile(context, fileId) DownloadFileResult
+deleteFile(context, fileId) { deleted, id }
+renameFile(context, fileId, newName) CloudFileEntry
+createFolder(context, folderInput) CloudFileEntry
+searchFiles(context, queryOptions) CloudListResult
}
class GoogleDriveProvider
class DropboxProvider
class OneDriveProvider
class ICloudProvider
BaseCloudProvider <|-- GoogleDriveProvider
BaseCloudProvider <|-- DropboxProvider
BaseCloudProvider <|-- OneDriveProvider
BaseCloudProvider <|-- ICloudProvider
```

**Diagram sources**
- [BaseCloudProvider.ts:1-190](file://backend/src/providers/BaseCloudProvider.ts#L1-L190)
- [GoogleDriveProvider.ts:36-51](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L36-L51)
- [DropboxProvider.ts:41-56](file://backend/src/providers/dropbox/DropboxProvider.ts#L41-L56)
- [OneDriveProvider.ts:38-53](file://backend/src/providers/oneDrive/OneDriveProvider.ts#L38-L53)
- [ICloudProvider.ts:12-27](file://backend/src/providers/icloud/ICloudProvider.ts#L12-L27)

**Section sources**
- [BaseCloudProvider.ts:1-190](file://backend/src/providers/BaseCloudProvider.ts#L1-L190)
- [GoogleDriveProvider.ts:1-325](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L1-L325)
- [DropboxProvider.ts:1-349](file://backend/src/providers/dropbox/DropboxProvider.ts#L1-L349)
- [OneDriveProvider.ts:1-307](file://backend/src/providers/oneDrive/OneDriveProvider.ts#L1-L307)
- [ICloudProvider.ts:1-66](file://backend/src/providers/icloud/ICloudProvider.ts#L1-L66)

### Frontend Integration
- The frontend service calls backend endpoints to:
  - Get provider connection statuses
  - Retrieve per-provider quotas
  - Generate OAuth URLs
  - Refresh tokens
  - Disconnect providers
  - List/search files and perform uploads/downloads

```mermaid
sequenceDiagram
participant UI as "CloudsPage UI"
participant FE as "cloudService.ts"
participant API as "Backend Routes"
UI->>FE : getOAuthUrl(provider)
FE->>API : GET /clouds/{provider}/oauth/url
API-->>FE : { authUrl, state }
FE-->>UI : Open browser to authUrl
UI->>FE : getConnections()
FE->>API : GET /clouds/connections
API-->>FE : providers[]
FE-->>UI : Render connection cards
UI->>FE : syncProviderQuota(provider)
FE->>API : GET /clouds/{provider}/quota
API-->>FE : CloudQuotaReport
FE-->>UI : Update quota display
```

**Diagram sources**
- [cloudService.ts:22-61](file://frontend/src/services/cloudService.ts#L22-L61)
- [clouds.routes.ts:49-193](file://backend/src/routes/clouds.routes.ts#L49-L193)

**Section sources**
- [cloudService.ts:22-61](file://frontend/src/services/cloudService.ts#L22-L61)
- [cloudx.ts:28-81](file://frontend/src/types/cloudx.ts#L28-L81)

## Dependency Analysis
- Routes depend on the OAuth service for all cloud-related operations.
- OAuth service depends on:
  - Environment configuration for client IDs, secrets, redirect URIs, and encryption key
  - Encryption utilities for token persistence
  - MongoDB model for connection records and quota summaries
  - Provider registry and adapters for profile and quota operations
- Providers implement capabilities and error mapping for provider-specific responses.

```mermaid
graph LR
ROUTES["clouds.routes.ts"] --> SERVICE["cloudOAuth.service.ts"]
SERVICE --> ENV["env.ts"]
SERVICE --> ENC["encryption.ts"]
SERVICE --> MODEL["ConnectedCloudAccount.model.ts"]
SERVICE --> REG["ProviderRegistry"]
REG --> G["GoogleDriveProvider.ts"]
REG --> D["DropboxProvider.ts"]
REG --> O["OneDriveProvider.ts"]
REG --> I["ICloudProvider.ts"]
```

**Diagram sources**
- [clouds.routes.ts:1-296](file://backend/src/routes/clouds.routes.ts#L1-L296)
- [cloudOAuth.service.ts:1-795](file://backend/src/services/cloudOAuth.service.ts#L1-L795)
- [env.ts:1-102](file://backend/src/config/env.ts#L1-L102)
- [encryption.ts:1-53](file://backend/src/utils/encryption.ts#L1-L53)
- [ConnectedCloudAccount.model.ts:1-105](file://backend/src/models/ConnectedCloudAccount.model.ts#L1-L105)
- [GoogleDriveProvider.ts:1-325](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L1-L325)
- [DropboxProvider.ts:1-349](file://backend/src/providers/dropbox/DropboxProvider.ts#L1-L349)
- [OneDriveProvider.ts:1-307](file://backend/src/providers/oneDrive/OneDriveProvider.ts#L1-L307)
- [ICloudProvider.ts:1-66](file://backend/src/providers/icloud/ICloudProvider.ts#L1-L66)

**Section sources**
- [clouds.routes.ts:1-296](file://backend/src/routes/clouds.routes.ts#L1-L296)
- [cloudOAuth.service.ts:1-795](file://backend/src/services/cloudOAuth.service.ts#L1-L795)

## Performance Considerations
- In-memory caches: PKCE states and active connections use Map-based caches with TTL pruning to avoid excessive DB reads during flows.
- DB writes: Connection records are upserted once per successful callback or refresh; quota sync updates only changed fields.
- Network calls: Token exchange and refresh call provider endpoints directly; ensure timeouts and retries are handled at the application level if needed.
- Quota reporting: Per-provider quota calls are independent and can be parallelized across providers.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Missing provider credentials: Ensure GOOGLE_CLIENT_ID/SECRET/REDIRECT_URI, DROPBOX_CLIENT_ID/SECRET/REDIRECT_URI, and ONEDRIVE_CLIENT_ID/SECRET/REDIRECT_URI are set in environment variables. The service reports missing keys in setup metadata.
- Invalid or expired state: The callback requires a valid state matching the provider; ensure the frontend passes the same state returned by the OAuth URL endpoint.
- Token exchange failures: Inspect provider error text returned during exchange; verify redirect URI matches the registered app and scopes are granted.
- Refresh token unavailable: If no refresh token was obtained, reconnect via OAuth to obtain offline access.
- iCloud restrictions: iCloud does not support web OAuth upload; use Authorized Destination Folder mode or iCloud.com.
- Encryption key misconfiguration: TOKEN_ENCRYPTION_KEY must be a 64-character hex string; otherwise encryption/decryption will fail.

Error codes observed:
- ICLOUD_OAUTH_UNSUPPORTED
- PROVIDER_CREDENTIALS_MISSING
- INVALID_OAUTH_STATE
- OAUTH_EXCHANGE_FAILED
- PROVIDER_REFRESH_FAILED
- REFRESH_TOKEN_UNAVAILABLE
- ICLOUD_API_RESTRICTED

**Section sources**
- [cloudOAuth.service.ts:319-392](file://backend/src/services/cloudOAuth.service.ts#L319-L392)
- [cloudOAuth.service.ts:461-582](file://backend/src/services/cloudOAuth.service.ts#L461-L582)
- [cloudOAuth.service.ts:584-664](file://backend/src/services/cloudOAuth.service.ts#L584-L664)
- [encryption.ts:1-53](file://backend/src/utils/encryption.ts#L1-L53)
- [ICloudProvider.ts:29-65](file://backend/src/providers/icloud/ICloudProvider.ts#L29-L65)

## Conclusion
CloudX implements a robust OAuth 2.0 + PKCE integration with secure token storage, automatic token refresh, per-provider quota synchronization, and clean disconnection. Provider adapters expose consistent interfaces for file operations and quota reporting, while the encryption layer ensures sensitive tokens are protected at rest. Proper environment configuration and adherence to provider-specific constraints (notably iCloud) are essential for a smooth integration.

[No sources needed since this section summarizes without analyzing specific files]