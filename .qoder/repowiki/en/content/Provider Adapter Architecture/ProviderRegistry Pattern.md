# ProviderRegistry Pattern

<cite>
**Referenced Files in This Document**
- [ProviderRegistry.ts](file://backend/src/providers/ProviderRegistry.ts)
- [BaseCloudProvider.ts](file://backend/src/providers/BaseCloudProvider.ts)
- [GoogleDriveProvider.ts](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts)
- [OneDriveProvider.ts](file://backend/src/providers/oneDrive/OneDriveProvider.ts)
- [DropboxProvider.ts](file://backend/src/providers/dropbox/DropboxProvider.ts)
- [ICloudProvider.ts](file://backend/src/providers/icloud/ICloudProvider.ts)
- [googleDrive/index.ts](file://backend/src/providers/googleDrive/index.ts)
- [oneDrive/index.ts](file://backend/src/providers/oneDrive/index.ts)
- [dropbox/index.ts](file://backend/src/providers/dropbox/index.ts)
- [icloud/index.ts](file://backend/src/providers/icloud/index.ts)
- [system.controller.ts](file://backend/src/controllers/system.controller.ts)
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
This document explains the ProviderRegistry pattern used to manage dynamic cloud provider discovery and configuration reporting. It covers how providers are registered, resolved by key, listed as descriptors with integration status, and how capability checks are enforced. It also provides guidance for registering new providers, testing registry behavior, and handling errors for unregistered or unsupported capabilities.

## Project Structure
The ProviderRegistry is implemented in the backend under the providers directory. Each cloud provider has its own folder containing:
- A provider class extending a common base contract
- An index module that reports configuration status based on environment variables
- The registry imports these modules and registers provider instances at startup

```mermaid
graph TB
subgraph "Providers"
G["GoogleDriveProvider"]
O["OneDriveProvider"]
D["DropboxProvider"]
I["ICloudProvider"]
end
subgraph "Registry"
R["ProviderRegistry"]
end
subgraph "Config Status"
GConf["getGoogleDriveConfigStatus"]
OConf["getOneDriveConfigStatus"]
DConf["getDropboxConfigStatus"]
IConf["getICloudConfigStatus"]
end
subgraph "Consumer"
Sys["SystemController.getSystemInfo"]
end
R --> G
R --> O
R --> D
R --> I
R --> GConf
R --> OConf
R --> DConf
R --> IConf
Sys --> R
```

**Diagram sources**
- [ProviderRegistry.ts:31-94](file://backend/src/providers/ProviderRegistry.ts#L31-L94)
- [googleDrive/index.ts:1-20](file://backend/src/providers/googleDrive/index.ts#L1-L20)
- [oneDrive/index.ts:1-20](file://backend/src/providers/oneDrive/index.ts#L1-L20)
- [dropbox/index.ts:1-20](file://backend/src/providers/dropbox/index.ts#L1-L20)
- [icloud/index.ts:1-22](file://backend/src/providers/icloud/index.ts#L1-L22)
- [system.controller.ts:78-105](file://backend/src/controllers/system.controller.ts#L78-L105)

**Section sources**
- [ProviderRegistry.ts:1-95](file://backend/src/providers/ProviderRegistry.ts#L1-L95)
- [system.controller.ts:1-112](file://backend/src/controllers/system.controller.ts#L1-L112)

## Core Components
- BaseCloudProvider defines the abstract contract for all cloud providers, including metadata (providerKey, displayName, authProtocol), capabilities, and default method behaviors.
- ProviderRegistry maintains a map of provider instances keyed by providerKey, supports registration, resolution, existence checks, descriptor listing, and clearing.
- Per-provider index modules compute configuration status from environment variables and return a descriptor-like object used by the registry to report integration status.
- SystemController consumes the registry to expose provider information via system info endpoints.

Key responsibilities:
- Registration: register(adapter) enforces type constraints and stores adapters by key.
- Resolution: get(providerKey) returns an adapter or throws a not-implemented error if missing.
- Descriptor listing: listDescriptors(config) merges per-provider config status with adapter metadata and computes integrationStatus.
- Capability checking: assertCapability(capabilityName) on BaseCloudProvider throws when a feature is not supported.

**Section sources**
- [BaseCloudProvider.ts:1-190](file://backend/src/providers/BaseCloudProvider.ts#L1-L190)
- [ProviderRegistry.ts:31-94](file://backend/src/providers/ProviderRegistry.ts#L31-L94)
- [googleDrive/index.ts:1-20](file://backend/src/providers/googleDrive/index.ts#L1-L20)
- [oneDrive/index.ts:1-20](file://backend/src/providers/oneDrive/index.ts#L1-L20)
- [dropbox/index.ts:1-20](file://backend/src/providers/dropbox/index.ts#L1-L20)
- [icloud/index.ts:1-22](file://backend/src/providers/icloud/index.ts#L1-L22)
- [system.controller.ts:78-105](file://backend/src/controllers/system.controller.ts#L78-L105)

## Architecture Overview
The registry acts as a central facade over multiple provider implementations. At application startup, each provider instance is registered into the registry. Consumers can resolve a provider by key, check availability, and retrieve a merged descriptor that includes both configuration status and provider capabilities.

```mermaid
classDiagram
class BaseCloudProvider {
+providerKey
+displayName
+authProtocol
+capabilities
+getProviderInfo()
+assertCapability(name)
+listFiles(context, options)
+uploadFile(context, fileInput)
+downloadFile(context, fileId)
+deleteFile(context, fileId)
+renameFile(context, fileId, newName)
+createFolder(context, folderInput)
+getStorageQuota(context)
}
class GoogleDriveProvider
class OneDriveProvider
class DropboxProvider
class ICloudProvider
class ProviderRegistry {
-adapters : Map
+register(adapter)
+get(providerKey)
+has(providerKey)
+listDescriptors(config)
+clear()
}
BaseCloudProvider <|-- GoogleDriveProvider
BaseCloudProvider <|-- OneDriveProvider
BaseCloudProvider <|-- DropboxProvider
BaseCloudProvider <|-- ICloudProvider
ProviderRegistry --> BaseCloudProvider : "stores and resolves"
```

**Diagram sources**
- [BaseCloudProvider.ts:77-190](file://backend/src/providers/BaseCloudProvider.ts#L77-L190)
- [ProviderRegistry.ts:31-94](file://backend/src/providers/ProviderRegistry.ts#L31-L94)
- [GoogleDriveProvider.ts:36-51](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L36-L51)
- [OneDriveProvider.ts:38-53](file://backend/src/providers/oneDrive/OneDriveProvider.ts#L38-L53)
- [DropboxProvider.ts:41-56](file://backend/src/providers/dropbox/DropboxProvider.ts#L41-L56)
- [ICloudProvider.ts:12-27](file://backend/src/providers/icloud/ICloudProvider.ts#L12-L27)

## Detailed Component Analysis

### ProviderRegistry
Responsibilities:
- Register provider instances and enforce they extend BaseCloudProvider.
- Resolve providers by key; throw a specific error when a provider is not registered.
- List descriptors by merging per-provider configuration status with adapter metadata and computing integrationStatus.
- Provide utility methods like has and clear for testing and lifecycle management.

Registration process:
- Adapters are instantiated and registered during module load.
- Each provider declares its providerKey, displayName, authProtocol, and capabilities.

Descriptor retrieval:
- listDescriptors calls per-provider status functions to determine credentialsConfigured and oauthImplemented.
- If an adapter is registered, it merges adapter.getProviderInfo() and sets status to 'registered'.
- integrationStatus is computed as:
  - 'ready_to_connect' when credentials are configured and OAuth is implemented
  - 'connected_ready' when credentials are configured but OAuth is not implemented
  - 'missing_credentials' otherwise
- If no adapter is registered, status becomes 'planned'.

Resolution example:
- Use get(providerKey) to obtain the adapter instance.
- Use has(providerKey) to check availability without throwing.

Capability checking:
- Call assertCapability(capabilityName) on the resolved adapter before invoking optional features.

Error handling:
- get(providerKey) throws a not-implemented error with code PROVIDER_NOT_REGISTERED when the key is unknown.
- assertCapability throws PROVIDER_CAPABILITY_UNSUPPORTED when a capability is not enabled.

Testing tips:
- Use clear() to reset state between tests.
- Inject a test registry instance where possible.
- Validate both successful resolution and error paths for unregistered keys.

**Section sources**
- [ProviderRegistry.ts:31-94](file://backend/src/providers/ProviderRegistry.ts#L31-L94)

### BaseCloudProvider
Responsibilities:
- Define provider metadata and capabilities.
- Provide default method stubs that throw not-implemented errors unless overridden.
- Enforce capability checks via assertCapability.

Capabilities:
- Boolean flags such as supportsQuotaReporting, supportsResumableUpload, supportsChecksums, supportsRename, supportsFolderCreation, supportsSearch.

Metadata:
- providerKey, displayName, authProtocol.

Methods:
- getProviderInfo returns a descriptor with metadata and capabilities.
- File operations: listFiles, uploadFile, downloadFile, deleteFile, renameFile, createFolder.
- Quota: getStorageQuota.

Error handling:
- Methods throw not-implemented errors by default.
- assertCapability throws when a required capability is missing.

**Section sources**
- [BaseCloudProvider.ts:1-190](file://backend/src/providers/BaseCloudProvider.ts#L1-L190)

### Provider Implementations
Each provider extends BaseCloudProvider and declares capabilities appropriate to the service.

- GoogleDriveProvider
  - Declares full capabilities.
  - Implements account profile, quota, listing, search, folder creation, upload/download, rename, delete.
- OneDriveProvider
  - Declares full capabilities.
  - Implements similar operations against Microsoft Graph.
- DropboxProvider
  - Declares full capabilities.
  - Implements operations against Dropbox API.
- ICloudProvider
  - Declares minimal capabilities; most operations throw restricted errors.
  - Provides quota reporting marked as unavailable.

These classes do not directly interact with the registry; they are discovered through it.

**Section sources**
- [GoogleDriveProvider.ts:36-325](file://backend/src/providers/googleDrive/GoogleDriveProvider.ts#L36-L325)
- [OneDriveProvider.ts:38-307](file://backend/src/providers/oneDrive/OneDriveProvider.ts#L38-L307)
- [DropboxProvider.ts:41-349](file://backend/src/providers/dropbox/DropboxProvider.ts#L41-L349)
- [ICloudProvider.ts:12-66](file://backend/src/providers/icloud/ICloudProvider.ts#L12-L66)

### Configuration Status Modules
Per-provider index modules compute configuration status using environment variables:
- Check presence of required client IDs, secrets, redirect URIs, or container tokens.
- Return a descriptor-like object with providerKey, displayName, authProtocol, plannedPhase, credentialsConfigured, oauthImplemented, limitationsNote (optional), and integrationStatus.

Integration status logic:
- For OAuth-based providers:
  - credentialsConfigured = true and oauthImplemented = true => 'ready_to_connect'
  - credentialsConfigured = false => 'missing_credentials'
- For iCloud:
  - oauthImplemented = false => 'awaiting_oauth_implementation' when credentials are configured
  - Otherwise 'missing_credentials'

These descriptors are merged by the registry to produce final output.

**Section sources**
- [googleDrive/index.ts:1-20](file://backend/src/providers/googleDrive/index.ts#L1-L20)
- [oneDrive/index.ts:1-20](file://backend/src/providers/oneDrive/index.ts#L1-L20)
- [dropbox/index.ts:1-20](file://backend/src/providers/dropbox/index.ts#L1-L20)
- [icloud/index.ts:1-22](file://backend/src/providers/icloud/index.ts#L1-L22)

### Consumer Integration
SystemController uses the registry to include provider descriptors in system info responses.

Flow:
- Controller calls registry.listDescriptors(config).
- Response includes platform metadata and providers array.

**Section sources**
- [system.controller.ts:78-105](file://backend/src/controllers/system.controller.ts#L78-L105)

## Dependency Analysis
The registry depends on:
- Environment configuration for credential checks
- Per-provider status modules for integration status
- Provider classes for metadata and capabilities

Consumers depend on:
- Registry singleton for resolution and descriptor listing
- BaseCloudProvider interface for capability assertions

```mermaid
graph LR
Env["AppEnv"] --> GConf["getGoogleDriveConfigStatus"]
Env --> OConf["getOneDriveConfigStatus"]
Env --> DConf["getDropboxConfigStatus"]
Env --> IConf["getICloudConfigStatus"]
GConf --> Reg["ProviderRegistry.listDescriptors"]
OConf --> Reg
DConf --> Reg
IConf --> Reg
GProv["GoogleDriveProvider"] --> Reg
OProv["OneDriveProvider"] --> Reg
DProv["DropboxProvider"] --> Reg
IProv["ICloudProvider"] --> Reg
Sys["SystemController"] --> Reg
```

**Diagram sources**
- [ProviderRegistry.ts:56-83](file://backend/src/providers/ProviderRegistry.ts#L56-L83)
- [googleDrive/index.ts:1-20](file://backend/src/providers/googleDrive/index.ts#L1-L20)
- [oneDrive/index.ts:1-20](file://backend/src/providers/oneDrive/index.ts#L1-L20)
- [dropbox/index.ts:1-20](file://backend/src/providers/dropbox/index.ts#L1-L20)
- [icloud/index.ts:1-22](file://backend/src/providers/icloud/index.ts#L1-L22)
- [system.controller.ts:78-105](file://backend/src/controllers/system.controller.ts#L78-L105)

**Section sources**
- [ProviderRegistry.ts:1-95](file://backend/src/providers/ProviderRegistry.ts#L1-L95)
- [system.controller.ts:1-112](file://backend/src/controllers/system.controller.ts#L1-L112)

## Performance Considerations
- Registry operations are O(1) for registration, resolution, and existence checks due to Map storage.
- Descriptor listing iterates over a fixed set of providers and performs lightweight merges; complexity is linear in the number of providers.
- Avoid repeated instantiation of providers; rely on singletons registered at startup.
- Capability checks are constant-time boolean lookups.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Unregistered provider key:
  - Symptom: Error thrown when calling get(providerKey) with an unknown key.
  - Cause: Provider not registered or wrong key.
  - Resolution: Ensure the provider is registered and use the correct CloudProviderKey.
- Unsupported capability:
  - Symptom: Error thrown when calling assertCapability or invoking a method requiring a capability.
  - Cause: Provider does not declare the capability.
  - Resolution: Check capabilities in the provider constructor and implement or gate functionality accordingly.
- Missing credentials:
  - Symptom: integrationStatus shows 'missing_credentials'.
  - Cause: Required environment variables are not set.
  - Resolution: Configure client ID, secret, redirect URI, or container token as required by the provider.
- iCloud restrictions:
  - Symptom: Operations throw restricted errors.
  - Cause: Apple does not expose personal iCloud Drive files via third-party web OAuth.
  - Resolution: Use Authorized Destination Folder mode or iCloud.com as documented.

Error codes to watch:
- PROVIDER_NOT_REGISTERED: thrown by registry when a provider key is not found.
- PROVIDER_CAPABILITY_UNSUPPORTED: thrown by BaseCloudProvider when a capability is missing.
- PROVIDER_TOKEN_EXPIRED: thrown by provider implementations when authentication fails due to expired tokens.
- ICLOUD_API_RESTRICTED: thrown by iCloud provider for unsupported operations.

Testing guidance:
- Reset registry state with clear() between tests.
- Verify listDescriptors returns expected integrationStatus values for different environment configurations.
- Assert error paths for unregistered keys and unsupported capabilities.
- Mock environment variables to simulate configured vs missing credentials.

**Section sources**
- [ProviderRegistry.ts:41-54](file://backend/src/providers/ProviderRegistry.ts#L41-L54)
- [BaseCloudProvider.ts:128-135](file://backend/src/providers/BaseCloudProvider.ts#L128-L135)
- [ICloudProvider.ts:29-34](file://backend/src/providers/icloud/ICloudProvider.ts#L29-L34)
- [googleDrive/index.ts:1-20](file://backend/src/providers/googleDrive/index.ts#L1-L20)
- [oneDrive/index.ts:1-20](file://backend/src/providers/oneDrive/index.ts#L1-L20)
- [dropbox/index.ts:1-20](file://backend/src/providers/dropbox/index.ts#L1-L20)
- [icloud/index.ts:1-22](file://backend/src/providers/icloud/index.ts#L1-L22)

## Conclusion
The ProviderRegistry pattern centralizes provider discovery and configuration reporting. It ensures consistent registration, safe resolution, and rich descriptor output that reflects both environment configuration and provider capabilities. By following the registration steps, using capability checks, and leveraging the provided error handling, teams can extend the system with new providers while maintaining predictable behavior and robust diagnostics.

[No sources needed since this section summarizes without analyzing specific files]