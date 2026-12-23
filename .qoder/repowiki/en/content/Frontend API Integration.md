# Frontend API Integration

<cite>
**Referenced Files in This Document**
- [apiClient.ts](file://frontend/src/services/apiClient.ts)
- [authService.ts](file://frontend/src/services/authService.ts)
- [cloudService.ts](file://frontend/src/services/cloudService.ts)
- [systemService.ts](file://frontend/src/services/systemService.ts)
- [cloudx.ts](file://frontend/src/types/cloudx.ts)
- [AuthContext.tsx](file://frontend/src/context/AuthContext.tsx)
- [useAuth.ts](file://frontend/src/hooks/useAuth.ts)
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
This document explains CloudX’s frontend API integration layer. It covers the Axios-based HTTP client configuration, domain services for authentication, cloud providers, and system endpoints, TypeScript type definitions used across the application, and patterns for authentication flow, token refresh, error normalization, and data transformation. It also provides guidance on making authenticated requests, handling different response types, and implementing retry logic for failed requests.

## Project Structure
The frontend API integration is organized into:
- A shared HTTP client with request/response interceptors and error normalization
- Domain services that encapsulate API calls and transform responses
- Shared TypeScript types ensuring consistent data contracts
- React context and hooks to manage authentication state and integrate with services

```mermaid
graph TB
subgraph "Frontend"
AC["apiClient<br/>Axios instance + interceptors"]
AS["authService<br/>Authentication endpoints"]
CS["cloudService<br/>Cloud provider endpoints"]
SS["systemService<br/>System health & info"]
TYPES["cloudx.ts<br/>Shared types"]
AUTH_CTX["AuthContext<br/>Session & UI state"]
USE_AUTH["useAuth<br/>Hook to access context"]
end
AS --> AC
CS --> AC
SS --> AC
AUTH_CTX --> AS
USE_AUTH --> AUTH_CTX
AS --> TYPES
CS --> TYPES
SS --> TYPES
```

**Diagram sources**
- [apiClient.ts:1-72](file://frontend/src/services/apiClient.ts#L1-L72)
- [authService.ts:1-50](file://frontend/src/services/authService.ts#L1-L50)
- [cloudService.ts:1-215](file://frontend/src/services/cloudService.ts#L1-L215)
- [systemService.ts:1-43](file://frontend/src/services/systemService.ts#L1-L43)
- [cloudx.ts:1-256](file://frontend/src/types/cloudx.ts#L1-L256)
- [AuthContext.tsx:1-116](file://frontend/src/context/AuthContext.tsx#L1-L116)
- [useAuth.ts:1-11](file://frontend/src/hooks/useAuth.ts#L1-L11)

**Section sources**
- [apiClient.ts:1-72](file://frontend/src/services/apiClient.ts#L1-L72)
- [authService.ts:1-50](file://frontend/src/services/authService.ts#L1-L50)
- [cloudService.ts:1-215](file://frontend/src/services/cloudService.ts#L1-L215)
- [systemService.ts:1-43](file://frontend/src/services/systemService.ts#L1-L43)
- [cloudx.ts:1-256](file://frontend/src/types/cloudx.ts#L1-L256)
- [AuthContext.tsx:1-116](file://frontend/src/context/AuthContext.tsx#L1-L116)
- [useAuth.ts:1-11](file://frontend/src/hooks/useAuth.ts#L1-L11)

## Core Components
- apiClient: Centralized Axios instance with base URL, timeout, credentials, Authorization header injection via interceptor, and normalized error rejection.
- authService: Encapsulates authentication endpoints (register, login, refresh, logout, getMe, activity). Sets and clears access tokens through apiClient.
- cloudService: Encapsulates cloud provider operations including connection status, quotas, OAuth URLs, file listing/search/upload/rename/delete/download, and analytics.
- systemService: Provides health, readiness, and system info endpoints; aggregates a platform snapshot using parallel calls.
- Types (cloudx.ts): Shared interfaces for users, preferences, activities, cloud connections, files, analytics, assistant capabilities, and normalized errors.

Key responsibilities:
- Normalize all API errors into a consistent shape for UI consumption.
- Inject Bearer tokens automatically for authenticated requests.
- Transform server envelopes into typed payloads consumed by components.
- Provide clear method signatures and return types for each service.

**Section sources**
- [apiClient.ts:1-72](file://frontend/src/services/apiClient.ts#L1-L72)
- [authService.ts:1-50](file://frontend/src/services/authService.ts#L1-L50)
- [cloudService.ts:1-215](file://frontend/src/services/cloudService.ts#L1-L215)
- [systemService.ts:1-43](file://frontend/src/services/systemService.ts#L1-L43)
- [cloudx.ts:1-256](file://frontend/src/types/cloudx.ts#L1-L256)

## Architecture Overview
The integration follows a layered approach:
- HTTP Layer: apiClient configures Axios, injects tokens, normalizes errors, and returns raw or transformed responses.
- Service Layer: authService, cloudService, and systemService wrap HTTP calls, map responses to typed models, and handle domain-specific logic.
- State Layer: AuthContext manages session persistence hints, user profile, and activity list, integrating with authService for lifecycle events.

```mermaid
sequenceDiagram
participant UI as "UI Components"
participant Ctx as "AuthContext"
participant Svc as "authService"
participant HTTP as "apiClient"
participant BE as "Backend API"
UI->>Ctx : signIn(email, password)
Ctx->>Svc : login(input)
Svc->>HTTP : POST /auth/login
HTTP->>BE : Request with Bearer token if present
BE-->>HTTP : { data : { accessToken, user } }
HTTP-->>Svc : Normalized envelope
Svc->>HTTP : setAccessToken(accessToken)
Svc-->>Ctx : { user, accessToken }
Ctx->>Ctx : Persist session hint, load activities
Ctx-->>UI : Success state
```

**Diagram sources**
- [AuthContext.tsx:40-61](file://frontend/src/context/AuthContext.tsx#L40-L61)
- [authService.ts:16-20](file://frontend/src/services/authService.ts#L16-L20)
- [apiClient.ts:25-30](file://frontend/src/services/apiClient.ts#L25-L30)

## Detailed Component Analysis

### apiClient: Axios Configuration and Interceptors
- Base URL: Configured from environment variable or defaults to a versioned path.
- Timeout: Set to a short default to fail fast on slow networks.
- Credentials: Enabled for cookie-based flows where applicable.
- Headers: Default JSON content type; Authorization header injected when an access token is available.
- Token management: In-memory access token holder with setters/getters exported for services to update.
- Error normalization: Converts Axios errors into a uniform structure with statusCode, code, message, and details. Network and client errors are handled distinctly.

```mermaid
flowchart TD
Start(["Request"]) --> CheckToken{"Access token present?"}
CheckToken --> |Yes| AddHeader["Add Authorization header"]
CheckToken --> |No| SkipHeader["Skip header"]
AddHeader --> Send["Send HTTP request"]
SkipHeader --> Send
Send --> Response{"Response status"}
Response --> |Success| ReturnOK["Return response"]
Response --> |Error| Normalize["Normalize error to standard shape"]
Normalize --> Reject["Reject promise with NormalizedApiError"]
```

**Diagram sources**
- [apiClient.ts:16-30](file://frontend/src/services/apiClient.ts#L16-L30)
- [apiClient.ts:40-71](file://frontend/src/services/apiClient.ts#L40-L71)

**Section sources**
- [apiClient.ts:1-72](file://frontend/src/services/apiClient.ts#L1-L72)

### authService: Authentication Endpoints and Token Handling
- Methods:
  - register(input): Creates a user and sets the access token.
  - login(input): Authenticates and sets the access token.
  - refresh(): Refreshes the token and updates it.
  - logout(): Calls backend logout and clears the token.
  - getMe(): Retrieves current user and preferences.
  - getActivity(limit): Fetches recent activity items.
- Data transformation: Extracts nested data fields from server envelopes and returns typed results.
- Error handling: Errors are normalized by apiClient; services propagate them up for UI handling.

```mermaid
classDiagram
class AuthService {
+register(input) Promise~AuthPayload~
+login(input) Promise~AuthPayload~
+refresh() Promise~AuthPayload~
+logout() Promise~void~
+getMe() Promise~{user, preferences}~
+getActivity(limit) Promise~ActivityItem[]~
}
class ApiClient {
+post(url, payload)
+get(url, options)
+setAccessToken(token)
}
AuthService --> ApiClient : "uses"
```

**Diagram sources**
- [authService.ts:1-50](file://frontend/src/services/authService.ts#L1-L50)
- [apiClient.ts:1-72](file://frontend/src/services/apiClient.ts#L1-L72)

**Section sources**
- [authService.ts:1-50](file://frontend/src/services/authService.ts#L1-L50)

### cloudService: Cloud Provider Operations
- Connection and quota:
  - getConnections(): Lists provider connection statuses.
  - getQuotas(): Aggregates quota reports.
  - syncProviderQuota(provider): Refreshes quota for a specific provider.
- OAuth and connection lifecycle:
  - getOAuthUrl(provider): Returns OAuth URL and state.
  - refreshConnection(provider): Refreshes provider connection.
  - disconnect(provider): Disconnects a provider.
- Unified files and search:
  - listUnifiedFiles(params): Paginated, filterable, sortable unified file listing.
  - getFileActivity(limit): Recent file activity records.
  - checkDuplicate(payload): Duplicate detection result.
- Provider-specific file operations:
  - listCloudFiles(provider, options): List files within a provider.
  - searchCloudFiles(provider, q): Search files within a provider.
  - createCloudFolder(provider, payload): Create folder.
  - uploadFileToCloud({provider, file, folderId, folderPath, onProgress}): Upload with progress callback.
  - renameCloudFile(provider, fileId, name): Rename a file.
  - deleteCloudFile(provider, fileId): Delete a file.
  - downloadCloudFileBlob(provider, fileId, fallbackName): Download as Blob with headers resolution.
  - getDownloadUrl(provider, fileId): Build direct download URL.

```mermaid
sequenceDiagram
participant UI as "UI"
participant CS as "cloudService"
participant HTTP as "apiClient"
participant BE as "Backend API"
UI->>CS : uploadFileToCloud({provider, file, onProgress})
CS->>HTTP : POST /files/upload with binary payload and headers
HTTP->>BE : Stream upload with timeout
BE-->>HTTP : Progress events and final response
HTTP-->>CS : Typed response envelope
CS-->>UI : Uploaded file entry
```

**Diagram sources**
- [cloudService.ts:130-160](file://frontend/src/services/cloudService.ts#L130-L160)
- [apiClient.ts:16-30](file://frontend/src/services/apiClient.ts#L16-L30)

**Section sources**
- [cloudService.ts:1-215](file://frontend/src/services/cloudService.ts#L1-L215)

### systemService: Health, Readiness, and System Info
- getHealth(): Returns basic health information.
- getReadiness(): Returns readiness with dependency states; includes special handling for 503 responses to extract details.
- getSystemInfo(): Returns platform and security configuration metadata.
- getPlatformSnapshot(): Aggregates health, readiness, and info in parallel for efficient loading.

```mermaid
flowchart TD
Start(["getPlatformSnapshot"]) --> Parallel["Parallel calls:<br/>getHealth(), getReadiness(), getSystemInfo()"]
Parallel --> Combine["Combine results into PlatformSnapshot"]
Combine --> End(["Return snapshot"])
```

**Diagram sources**
- [systemService.ts:34-41](file://frontend/src/services/systemService.ts#L34-L41)

**Section sources**
- [systemService.ts:1-43](file://frontend/src/services/systemService.ts#L1-L43)

### TypeScript Types: cloudx.ts
- Core entities:
  - AuthUser, UserPreference, ActivityItem
  - CloudConnectionStatus, CloudQuotaReport, CloudFileEntry
  - UnifiedFileItem, UnifiedFilesResponse, FileActivityRecord
  - StorageAnalyticsSummary, TypeBreakdownItem, DuplicateCheckResult
  - SystemInfoData, ReadinessData, HealthData
  - AssistantCitation, AssistantAnswer, AssistantCapabilities
- Error model:
  - NormalizedApiError: statusCode, code, message, details

These types ensure consistent contracts between services and UI components.

**Section sources**
- [cloudx.ts:1-256](file://frontend/src/types/cloudx.ts#L1-L256)

### Authentication Flow Integration and Session Management
- On app start, AuthContext checks a session hint in localStorage and attempts to refresh the token. If successful, it loads the user and activity list; otherwise, it clears the hint.
- Sign-in and sign-up set the access token via authService, persist the session hint, and refresh activities.
- Sign-out calls backend logout and clears local state and hints.

```mermaid
sequenceDiagram
participant App as "App Bootstrap"
participant Ctx as "AuthContext"
participant Svc as "authService"
participant HTTP as "apiClient"
participant BE as "Backend API"
App->>Ctx : Mount AuthProvider
Ctx->>Ctx : Check session hint
alt Hint present
Ctx->>Svc : refresh()
Svc->>HTTP : POST /auth/refresh
HTTP->>BE : Request
BE-->>HTTP : New token + user
HTTP-->>Svc : Envelope
Svc->>HTTP : setAccessToken(newToken)
Svc-->>Ctx : { user, accessToken }
Ctx->>Svc : getActivity(10)
Svc-->>Ctx : Activities
else No hint
Ctx->>Ctx : Idle
end
```

**Diagram sources**
- [AuthContext.tsx:25-38](file://frontend/src/context/AuthContext.tsx#L25-L38)
- [authService.ts:22-26](file://frontend/src/services/authService.ts#L22-L26)
- [apiClient.ts:25-30](file://frontend/src/services/apiClient.ts#L25-L30)

**Section sources**
- [AuthContext.tsx:1-116](file://frontend/src/context/AuthContext.tsx#L1-L116)
- [authService.ts:1-50](file://frontend/src/services/authService.ts#L1-L50)
- [apiClient.ts:1-72](file://frontend/src/services/apiClient.ts#L1-L72)

## Dependency Analysis
- Services depend on apiClient for HTTP transport and error normalization.
- AuthContext depends on authService for authentication operations and uses NormalizedApiError for error display.
- cloudService and systemService depend on apiClient and use types from cloudx.ts for response mapping.

```mermaid
graph LR
AC["apiClient"] --> AS["authService"]
AC --> CS["cloudService"]
AC --> SS["systemService"]
TYPES["cloudx.ts"] --> AS
TYPES --> CS
TYPES --> SS
AUTH_CTX["AuthContext"] --> AS
```

**Diagram sources**
- [apiClient.ts:1-72](file://frontend/src/services/apiClient.ts#L1-L72)
- [authService.ts:1-50](file://frontend/src/services/authService.ts#L1-L50)
- [cloudService.ts:1-215](file://frontend/src/services/cloudService.ts#L1-L215)
- [systemService.ts:1-43](file://frontend/src/services/systemService.ts#L1-L43)
- [cloudx.ts:1-256](file://frontend/src/types/cloudx.ts#L1-L256)
- [AuthContext.tsx:1-116](file://frontend/src/context/AuthContext.tsx#L1-L116)

**Section sources**
- [apiClient.ts:1-72](file://frontend/src/services/apiClient.ts#L1-L72)
- [authService.ts:1-50](file://frontend/src/services/authService.ts#L1-L50)
- [cloudService.ts:1-215](file://frontend/src/services/cloudService.ts#L1-L215)
- [systemService.ts:1-43](file://frontend/src/services/systemService.ts#L1-L43)
- [cloudx.ts:1-256](file://frontend/src/types/cloudx.ts#L1-L256)
- [AuthContext.tsx:1-116](file://frontend/src/context/AuthContext.tsx#L1-L116)

## Performance Considerations
- Timeouts:
  - Global default timeout is short to avoid long hangs.
  - Long-running operations like uploads and downloads override timeouts explicitly.
- Parallelism:
  - System snapshot fetches multiple endpoints concurrently to reduce total latency.
- Streaming and progress:
  - Uploads expose progress callbacks for better UX and responsiveness.
- Header optimization:
  - Authorization header is only added when a token exists, avoiding unnecessary work.
- Caching strategies:
  - The current implementation does not include in-memory or network-level caching. Consider adding:
    - In-memory cache for read-only endpoints (e.g., system info, provider descriptors).
    - Stale-while-revalidate pattern for frequently accessed lists (e.g., quotas, connections).
    - Cache invalidation on mutations (upload, rename, delete).
- Retry logic:
  - Not implemented at the client level. Recommended approach:
    - Identify idempotent GET requests suitable for retry.
    - Implement exponential backoff with jitter.
    - Limit retries for non-idempotent operations; prefer explicit retry controls in UI.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Network errors:
  - Normalized error code NETWORK_ERROR indicates unreachable backend. Verify environment variables and backend availability.
- Server errors:
  - Normalized error code HTTP_ERROR includes statusCode and message from the server envelope. Inspect details for additional context.
- Client errors:
  - Normalized error code CLIENT_ERROR indicates issues before sending the request (e.g., malformed request).
- Authentication failures:
  - Ensure setAccessToken is called after successful login/register/refresh.
  - Confirm Authorization header injection occurs when a token is present.
- Readiness endpoint behavior:
  - A 503 response may contain details; systemService extracts these details to provide richer diagnostics.

**Section sources**
- [apiClient.ts:40-71](file://frontend/src/services/apiClient.ts#L40-L71)
- [systemService.ts:16-27](file://frontend/src/services/systemService.ts#L16-L27)

## Conclusion
CloudX’s frontend API integration centers around a robust Axios client with token injection and normalized errors, complemented by domain services that encapsulate authentication, cloud provider operations, and system endpoints. Shared TypeScript types enforce consistent contracts across the application. The authentication flow integrates seamlessly with React context to manage sessions and UI state. For production-grade resilience, consider adding caching and retry strategies tailored to endpoint semantics.

[No sources needed since this section summarizes without analyzing specific files]