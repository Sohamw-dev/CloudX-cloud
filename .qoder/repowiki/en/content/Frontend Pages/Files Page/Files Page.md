# Files Page

<cite>
**Referenced Files in This Document**
- [FilesPage.tsx](file://frontend/src/pages/FilesPage.tsx)
- [CloudUploadDock.tsx](file://frontend/src/components/files/CloudUploadDock.tsx)
- [FileActionModals.tsx](file://frontend/src/components/files/FileActionModals.tsx)
- [cloudService.ts](file://frontend/src/services/cloudService.ts)
- [unifiedFiles.service.ts](file://backend/src/services/unifiedFiles.service.ts)
- [cloudx.ts](file://frontend/src/types/cloudx.ts)
- [folderAccess.ts](file://frontend/src/utils/folderAccess.ts)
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
The Files Page is the unified file explorer interface for CloudX. It combines live cloud files from connected providers with a local folder workspace, provides filtering by provider and type, sorting by name, size, or modification date, pagination, search, and file operations including upload, download, rename, and delete. It integrates with CloudUploadDock for smart multi-cloud uploads, FileActionModals for confirmation dialogs, and a backend unified file service layer that normalizes provider data into a single list.

## Project Structure
The Files Page is implemented as a React component that composes:
- A filter/search/sort toolbar
- A unified cloud file section with grid/list views and pagination
- A local folder browser with selection, preview, and drag-and-drop support
- A right-hand Smart Upload Dock for provider selection, duplicate warnings, queue progress, and activity logs
- Modal components for rename, delete confirmation, and file preview/details

```mermaid
graph TB
subgraph "Frontend"
FP["FilesPage.tsx"]
CUD["CloudUploadDock.tsx"]
FAM["FileActionModals.tsx"]
CS["cloudService.ts"]
FA["folderAccess.ts"]
end
subgraph "Backend"
UFS["unifiedFiles.service.ts"]
end
FP --> CS
FP --> CUD
FP --> FAM
FP --> FA
CS --> UFS
```

**Diagram sources**
- [FilesPage.tsx:1-1458](file://frontend/src/pages/FilesPage.tsx#L1-L1458)
- [CloudUploadDock.tsx:1-389](file://frontend/src/components/files/CloudUploadDock.tsx#L1-L389)
- [FileActionModals.tsx:1-281](file://frontend/src/components/files/FileActionModals.tsx#L1-L281)
- [cloudService.ts:1-215](file://frontend/src/services/cloudService.ts#L1-L215)
- [unifiedFiles.service.ts:1-351](file://backend/src/services/unifiedFiles.service.ts#L1-L351)
- [folderAccess.ts:1-181](file://frontend/src/utils/folderAccess.ts#L1-L181)

**Section sources**
- [FilesPage.tsx:1-1458](file://frontend/src/pages/FilesPage.tsx#L1-L1458)
- [cloudService.ts:1-215](file://frontend/src/services/cloudService.ts#L1-L215)
- [unifiedFiles.service.ts:1-351](file://backend/src/services/unifiedFiles.service.ts#L1-L351)

## Core Components
- FilesPage orchestrates state for filters, sort options, pagination, local selections, upload jobs, and modals. It renders the unified cloud explorer, local folder browser, and delegates upload UI to CloudUploadDock.
- CloudUploadDock displays provider cards, OAuth status, destination path input, duplicate warning, upload queue, authorized sync folder bridge, and recent activity log.
- FileActionModals provides RenameFileModal, DeleteConfirmModal, and FilePreviewDetailsModal with accessible dialog semantics.
- cloudService centralizes API calls for connections, unified listing, upload, rename, delete, download, duplicate check, and activity retrieval.
- unifiedFiles.service implements server-side classification, filtering, sorting, pagination, metadata sync, and duplicate checking across providers.
- folderAccess handles directory picker, file normalization, category classification, and write-to-authorized-folder copy flow.

**Section sources**
- [FilesPage.tsx:122-1458](file://frontend/src/pages/FilesPage.tsx#L122-L1458)
- [CloudUploadDock.tsx:20-389](file://frontend/src/components/files/CloudUploadDock.tsx#L20-L389)
- [FileActionModals.tsx:8-281](file://frontend/src/components/files/FileActionModals.tsx#L8-L281)
- [cloudService.ts:22-215](file://frontend/src/services/cloudService.ts#L22-L215)
- [unifiedFiles.service.ts:13-351](file://backend/src/services/unifiedFiles.service.ts#L13-L351)
- [folderAccess.ts:1-181](file://frontend/src/utils/folderAccess.ts#L1-L181)

## Architecture Overview
The page uses a layered architecture:
- Presentation layer (React components) manages user interactions and local state.
- Service layer (cloudService) abstracts HTTP requests and response envelopes.
- Backend unified service aggregates provider results, classifies items, applies filters/sort/pagination, and records activity.

```mermaid
sequenceDiagram
participant User as "User"
participant FP as "FilesPage"
participant CS as "cloudService"
participant BE as "unifiedFiles.service"
participant Provider as "Cloud Providers"
User->>FP : Open Files Page
FP->>CS : getConnections()
CS-->>FP : Connections[]
FP->>CS : listUnifiedFiles(params)
CS->>BE : listUnifiedCloudFiles(ownerKey, params)
BE->>Provider : listFiles/searchFiles per provider
Provider-->>BE : entries[]
BE-->>CS : UnifiedFilesResult
CS-->>FP : UnifiedFilesResponse
FP->>FP : Render filtered/sorted/paginated view
```

**Diagram sources**
- [FilesPage.tsx:211-284](file://frontend/src/pages/FilesPage.tsx#L211-L284)
- [cloudService.ts:63-76](file://frontend/src/services/cloudService.ts#L63-L76)
- [unifiedFiles.service.ts:182-290](file://backend/src/services/unifiedFiles.service.ts#L182-L290)

## Detailed Component Analysis

### FilesPage State Management
FilesPage maintains:
- View mode: grid or list
- Filters: providerFilter, categoryFilter, searchQuery
- Sort: sortBy, sortOrder
- Pagination: page, totalPages
- Unified cloud state: unifiedItems, totalUnifiedItems, providerErrors, loading
- Local folder state: folderRootName, currentSubfolder, localItems, selectedIds
- Upload state: uploadJobs, uploadStatus, duplicateWarning, remotePathInput, authorizedTargetDir
- Modals: previewTarget, renameTarget, deleteTarget, modalBusy

State changes trigger refreshUnifiedFiles when filters, sort, or pagination change. The component also synchronizes URL query parameters for provider, category, and search.

```mermaid
flowchart TD
Start(["Mount FilesPage"]) --> Init["Initialize URL-based filters<br/>and default sort"]
Init --> LoadData["Load connections + activity"]
LoadData --> AnyConnected{"Any connected?"}
AnyConnected --> |No| EmptyList["Clear unified list"]
AnyConnected --> |Yes| FetchUnified["Call listUnifiedFiles(params)"]
FetchUnified --> SetState["Set items, totals, pages, errors"]
SetState --> Render["Render toolbar, cloud section, local section, dock"]
Render --> FilterChange{"Filter/Sort/Page changed?"}
FilterChange --> |Yes| Refresh["refreshUnifiedFiles()"]
FilterChange --> |No| Idle["Idle"]
Refresh --> Render
```

**Diagram sources**
- [FilesPage.tsx:122-284](file://frontend/src/pages/FilesPage.tsx#L122-L284)
- [FilesPage.tsx:808-932](file://frontend/src/pages/FilesPage.tsx#L808-L932)

**Section sources**
- [FilesPage.tsx:122-284](file://frontend/src/pages/FilesPage.tsx#L122-L284)
- [FilesPage.tsx:808-932](file://frontend/src/pages/FilesPage.tsx#L808-L932)

### File Listing, Filtering, Sorting, and Pagination
- Provider filter buttons set providerFilter and reset cloud folder stack and page.
- Category filter buttons set categoryFilter and reset page.
- Search input updates searchQuery and resets page.
- Sort controls update sortBy and sortOrder; order toggle flips asc/desc.
- Unified listing fetches paginated results with pageSize 15 and computes totalPages.
- Pagination buttons adjust page with bounds checks.

```mermaid
flowchart TD
Toolbar["Toolbar Inputs"] --> Params["Build query params"]
Params --> API["cloudService.listUnifiedFiles(params)"]
API --> Result["UnifiedFilesResponse"]
Result --> Apply["Apply client-side filters only if needed"]
Apply --> Render["Render table/grid"]
Render --> Pagination["Pagination controls"]
Pagination --> Params
```

**Diagram sources**
- [FilesPage.tsx:808-932](file://frontend/src/pages/FilesPage.tsx#L808-L932)
- [FilesPage.tsx:1153-1178](file://frontend/src/pages/FilesPage.tsx#L1153-L1178)
- [cloudService.ts:63-76](file://frontend/src/services/cloudService.ts#L63-L76)
- [unifiedFiles.service.ts:182-290](file://backend/src/services/unifiedFiles.service.ts#L182-L290)

**Section sources**
- [FilesPage.tsx:808-932](file://frontend/src/pages/FilesPage.tsx#L808-L932)
- [FilesPage.tsx:1153-1178](file://frontend/src/pages/FilesPage.tsx#L1153-L1178)
- [cloudService.ts:63-76](file://frontend/src/services/cloudService.ts#L63-L76)
- [unifiedFiles.service.ts:182-290](file://backend/src/services/unifiedFiles.service.ts#L182-L290)

### File Operations: Upload, Download, Rename, Delete
- Upload: Validates oversized files, creates upload job entries, streams via cloudService.uploadFileToCloud with onProgress, retries once for transient errors, updates jobs and overall progress, then refreshes unified files and activity.
- Download: Calls cloudService.downloadCloudFileBlob, creates object URL, triggers anchor click, revokes URL, and refreshes activity.
- Rename: Opens RenameFileModal, calls cloudService.renameCloudFile, closes modal, refreshes list and activity.
- Delete: Opens DeleteConfirmModal, calls cloudService.deleteCloudFile, closes modal, refreshes list and activity.

```mermaid
sequenceDiagram
participant FP as "FilesPage"
participant CS as "cloudService"
participant BE as "unifiedFiles.service"
FP->>CS : uploadFileToCloud({provider,file,folderId,folderPath,onProgress})
CS->>BE : POST /files/upload
BE-->>CS : CloudFileEntry
CS-->>FP : CloudFileEntry + progress events
FP->>FP : Update uploadJobs & uploadStatus
FP->>CS : listUnifiedFiles()
CS->>BE : listUnifiedCloudFiles(...)
BE-->>CS : UnifiedFilesResult
CS-->>FP : UnifiedFilesResponse
FP->>CS : getFileActivity(limit)
CS-->>FP : FileActivityRecord[]
```

**Diagram sources**
- [FilesPage.tsx:492-598](file://frontend/src/pages/FilesPage.tsx#L492-L598)
- [cloudService.ts:130-160](file://frontend/src/services/cloudService.ts#L130-L160)
- [cloudService.ts:78-84](file://frontend/src/services/cloudService.ts#L78-L84)

**Section sources**
- [FilesPage.tsx:492-598](file://frontend/src/pages/FilesPage.tsx#L492-L598)
- [FilesPage.tsx:634-691](file://frontend/src/pages/FilesPage.tsx#L634-L691)
- [FilesPage.tsx:1403-1454](file://frontend/src/pages/FilesPage.tsx#L1403-L1454)
- [cloudService.ts:130-186](file://frontend/src/services/cloudService.ts#L130-L186)

### Integration with CloudUploadDock
CloudUploadDock receives:
- connections, targetProvider, activeConnection
- remotePathInput and onChangeRemotePath
- selectedFiles, authorizedTargetDir
- onSelectTargetFolderWrite, onSaveToAuthorizedFolder
- onAuthorizeProvider, onStartUpload, onRetryFailed
- uploadJobs, uploadStatus, duplicateWarning, activityLogs

It renders provider selector cards, OAuth status badge, duplicate warning banner, upload button, destination path input, queue progress bars, retry failed link, authorized sync folder bridge, and collapsible activity feed.

```mermaid
classDiagram
class CloudUploadDock {
+connections
+targetProvider
+activeConnection
+remotePathInput
+selectedFiles
+authorizedTargetDir
+uploadJobs
+uploadStatus
+duplicateWarning
+activityLogs
+onSelectProvider(key)
+onChangeRemotePath(val)
+onSelectTargetFolderWrite()
+onSaveToAuthorizedFolder()
+onAuthorizeProvider()
+onStartUpload()
+onRetryFailed()
}
class FilesPage {
+setTargetProvider(key)
+setRemotePathInput(val)
+handleSelectTargetFolderWrite()
+handleSaveToAuthorizedFolder()
+handleAuthorizeProvider()
+handleUploadToCloud()
+handleRetryFailed()
}
FilesPage --> CloudUploadDock : "props and callbacks"
```

**Diagram sources**
- [CloudUploadDock.tsx:20-389](file://frontend/src/components/files/CloudUploadDock.tsx#L20-L389)
- [FilesPage.tsx:1374-1394](file://frontend/src/pages/FilesPage.tsx#L1374-L1394)

**Section sources**
- [CloudUploadDock.tsx:20-389](file://frontend/src/components/files/CloudUploadDock.tsx#L20-L389)
- [FilesPage.tsx:1374-1394](file://frontend/src/pages/FilesPage.tsx#L1374-L1394)

### Integration with FileActionModals
- RenameFileModal: Dialog with input, validation, busy state, and async confirm callback.
- DeleteConfirmModal: Warning dialog with provider label and async confirm callback.
- FilePreviewDetailsModal: Shows image preview, text snippet, metadata, optional open-in-cloud link, and download action.

```mermaid
flowchart TD
Action["User clicks Rename/Delete/Info"] --> Modal["Open appropriate modal"]
Modal --> Confirm{"User confirms?"}
Confirm --> |Yes| API["Call cloudService operation"]
API --> Close["Close modal and refresh"]
Confirm --> |No| Close["Close modal without changes"]
```

**Diagram sources**
- [FileActionModals.tsx:21-169](file://frontend/src/components/files/FileActionModals.tsx#L21-L169)
- [FileActionModals.tsx:171-281](file://frontend/src/components/files/FileActionModals.tsx#L171-L281)
- [FilesPage.tsx:1403-1454](file://frontend/src/pages/FilesPage.tsx#L1403-L1454)

**Section sources**
- [FileActionModals.tsx:21-169](file://frontend/src/components/files/FileActionModals.tsx#L21-L169)
- [FileActionModals.tsx:171-281](file://frontend/src/components/files/FileActionModals.tsx#L171-L281)
- [FilesPage.tsx:1403-1454](file://frontend/src/pages/FilesPage.tsx#L1403-L1454)

### Unified File Service Layer
The backend service:
- Classifies items into folders, images, video, audio, apps, docs based on MIME and extension.
- Lists all connected providers, fetches files or search results per provider, and merges them.
- Applies type and search filters, sorts by name/size/modifiedAt with folder-first behavior for name sort, and paginates safely.
- Syncs metadata to MongoDB when connected and valid owner key.
- Provides duplicate check by scanning target provider’s list for matching names.

```mermaid
flowchart TD
Input["UnifiedFilesQuery"] --> Connect["listAllCloudConnections()"]
Connect --> Parallel["Promise.all per provider"]
Parallel --> Fetch["adapter.listFiles/searchFiles"]
Fetch --> Classify["classifyUnifiedCategory()"]
Classify --> Merge["Merge into allItems[]"]
Merge --> Filter["Filter by type and search"]
Filter --> Sort["Sort by name/size/modifiedAt"]
Sort --> Paginate["Slice by page/pageSize"]
Paginate --> Output["UnifiedFilesResult"]
```

**Diagram sources**
- [unifiedFiles.service.ts:66-88](file://backend/src/services/unifiedFiles.service.ts#L66-L88)
- [unifiedFiles.service.ts:182-290](file://backend/src/services/unifiedFiles.service.ts#L182-L290)
- [unifiedFiles.service.ts:292-346](file://backend/src/services/unifiedFiles.service.ts#L292-L346)

**Section sources**
- [unifiedFiles.service.ts:66-88](file://backend/src/services/unifiedFiles.service.ts#L66-L88)
- [unifiedFiles.service.ts:182-290](file://backend/src/services/unifiedFiles.service.ts#L182-L290)
- [unifiedFiles.service.ts:292-346](file://backend/src/services/unifiedFiles.service.ts#L292-L346)

### Local Folder Browser and Selection
- Uses File System Access API where available; falls back to hidden file input.
- Normalizes file lists, detects root folder, builds relative paths, and classifies categories.
- Supports subfolder navigation, child folder chips, search within local items, and bulk select toggle.
- Selected files drive upload actions and duplicate checks.

```mermaid
flowchart TD
Pick["Pick Folder or Files"] --> Normalize["normalizeFileList()"]
Normalize --> Store["Store localItems + rootName"]
Store --> Browse["Navigate subfolders"]
Browse --> FilterLocal["Filter by category and search"]
FilterLocal --> Select["Checkbox selection"]
Select --> Upload["Execute upload batch"]
```

**Diagram sources**
- [folderAccess.ts:41-181](file://frontend/src/utils/folderAccess.ts#L41-L181)
- [FilesPage.tsx:385-418](file://frontend/src/pages/FilesPage.tsx#L385-L418)
- [FilesPage.tsx:1182-1371](file://frontend/src/pages/FilesPage.tsx#L1182-L1371)

**Section sources**
- [folderAccess.ts:41-181](file://frontend/src/utils/folderAccess.ts#L41-L181)
- [FilesPage.tsx:385-418](file://frontend/src/pages/FilesPage.tsx#L385-L418)
- [FilesPage.tsx:1182-1371](file://frontend/src/pages/FilesPage.tsx#L1182-L1371)

## Dependency Analysis
- FilesPage depends on cloudService for all network operations and on folderAccess utilities for local browsing.
- CloudUploadDock depends on connection status, provider labels, and free tier info for UI hints.
- FileActionModals depend on format utilities and provider icons.
- Backend unified service depends on provider registry, OAuth token retrieval, and MongoDB models for metadata sync.

```mermaid
graph LR
FP["FilesPage.tsx"] --> CS["cloudService.ts"]
FP --> FA["folderAccess.ts"]
FP --> CUD["CloudUploadDock.tsx"]
FP --> FAM["FileActionModals.tsx"]
CS --> Types["cloudx.ts"]
CUD --> Types
FAM --> Types
CS --> BE["unifiedFiles.service.ts"]
```

**Diagram sources**
- [FilesPage.tsx:1-46](file://frontend/src/pages/FilesPage.tsx#L1-L46)
- [cloudService.ts:1-14](file://frontend/src/services/cloudService.ts#L1-L14)
- [cloudx.ts:1-256](file://frontend/src/types/cloudx.ts#L1-L256)
- [unifiedFiles.service.ts:1-12](file://backend/src/services/unifiedFiles.service.ts#L1-L12)

**Section sources**
- [FilesPage.tsx:1-46](file://frontend/src/pages/FilesPage.tsx#L1-L46)
- [cloudService.ts:1-14](file://frontend/src/services/cloudService.ts#L1-L14)
- [cloudx.ts:1-256](file://frontend/src/types/cloudx.ts#L1-L256)
- [unifiedFiles.service.ts:1-12](file://backend/src/services/unifiedFiles.service.ts#L1-L12)

## Performance Considerations
- Server-side pagination limits results to a safe page size and computes total pages to avoid large payloads.
- Client-side filtering for local items is computed with useMemo to minimize re-renders.
- Upload batching includes one retry for transient errors and updates progress incrementally.
- Duplicate check runs asynchronously and can be skipped when no files are staged or provider is not connected.
- Large file previews are limited to small text snippets and images under a size threshold to prevent memory spikes.
- Object URLs are revoked when previews close or change to free memory.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- No connected clouds: Unified list clears and shows empty state; ensure OAuth flows complete and connections refresh.
- Provider errors: Displayed in a banner; each entry includes provider label and message.
- Upload failures: Queue marks failed jobs with retry count; use Retry Failed to reattempt. Missing environment keys are shown when OAuth setup is incomplete.
- Download issues: Errors surface in uploadStatus; verify provider connectivity and file permissions.
- Rename/Delete: Modals show busy states; ensure successful API responses before refreshing.

**Section sources**
- [FilesPage.tsx:239-284](file://frontend/src/pages/FilesPage.tsx#L239-L284)
- [FilesPage.tsx:492-598](file://frontend/src/pages/FilesPage.tsx#L492-L598)
- [FilesPage.tsx:634-691](file://frontend/src/pages/FilesPage.tsx#L634-L691)
- [CloudUploadDock.tsx:146-188](file://frontend/src/components/files/CloudUploadDock.tsx#L146-L188)
- [CloudUploadDock.tsx:201-333](file://frontend/src/components/files/CloudUploadDock.tsx#L201-L333)

## Conclusion
The Files Page delivers a cohesive, responsive file explorer that unifies multiple cloud providers and local folders. It supports robust filtering, sorting, pagination, search, and essential file operations while integrating upload workflows and confirmation dialogs through dedicated components. The backend unified service ensures consistent classification, filtering, and pagination across providers, and the frontend service layer abstracts API details cleanly. For large datasets, server-side pagination and careful client-side memoization help maintain performance. Accessibility features include semantic roles, aria-labels, and keyboard-friendly controls.

[No sources needed since this section summarizes without analyzing specific files]