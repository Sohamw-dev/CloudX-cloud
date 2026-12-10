import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AppIconTile,
  TileAppsGridIcon,
  TileAudioWaveIcon,
  TileDocsNoteIcon,
  TileFolderIcon,
  TileGridIcon,
  TileImagesPetalIcon,
  TileListIcon,
  TileRefreshIcon,
  TileSearchLensIcon,
  TileUploadIcon,
  TileVideoDisplayIcon,
} from '../components/common/AppIcons';
import { ProviderBrandIcon } from '../components/common/ProviderIcons';
import { CloudUploadDock, type UploadJobStatus } from '../components/files/CloudUploadDock';
import {
  DeleteConfirmModal,
  FilePreviewDetailsModal,
  RenameFileModal,
  type PreviewTarget,
} from '../components/files/FileActionModals';
import { cloudService } from '../services/cloudService';
import type {
  CloudConnectionStatus,
  CloudProviderKey,
  FileActivityRecord,
  NormalizedApiError,
  UnifiedFileCategory,
  UnifiedFileItem,
  UnifiedSortBy,
  UnifiedSortOrder,
} from '../types/cloudx';
import {
  copyFilesToAuthorizedDirectory,
  normalizeFileList,
  requestDestinationDirectory,
  requestReadDirectory,
  supportsDirectoryPicker,
  type DirectoryHandleLike,
  type LocalFolderItem,
} from '../utils/folderAccess';
import { formatBytes, getProviderLabel } from '../utils/format';

const TAB_TITLES: Record<string, string> = {
  shared: 'Shared with me',
  recent: 'Recent Files',
  starred: 'Starred Files',
};

const MAX_UPLOAD_BYTES = 50 * 1024 * 1024; // 50 MB limit matching backend express.raw

const FALLBACK_PROVIDERS: CloudConnectionStatus[] = [
  {
    providerKey: 'google_drive',
    displayName: 'Google Drive',
    authProtocol: 'oauth2',
    credentialsConfigured: false,
    connected: false,
    missingEnvKeys: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GOOGLE_REDIRECT_URI'],
    developerConsoleUrl: 'https://console.cloud.google.com/apis/credentials',
    webPortalUrl: 'https://drive.google.com/drive/my-drive',
    supportsDirectOAuthUpload: true,
  },
  {
    providerKey: 'dropbox',
    displayName: 'Dropbox',
    authProtocol: 'oauth2',
    credentialsConfigured: false,
    connected: false,
    missingEnvKeys: ['DROPBOX_CLIENT_ID', 'DROPBOX_CLIENT_SECRET', 'DROPBOX_REDIRECT_URI'],
    developerConsoleUrl: 'https://www.dropbox.com/developers/apps',
    webPortalUrl: 'https://www.dropbox.com/home',
    supportsDirectOAuthUpload: true,
  },
  {
    providerKey: 'icloud',
    displayName: 'iCloud',
    authProtocol: 'cloudkit',
    credentialsConfigured: false,
    connected: false,
    missingEnvKeys: ['ICLOUD_CONTAINER_ID', 'ICLOUD_API_TOKEN'],
    developerConsoleUrl: 'https://developer.apple.com/icloud/cloudkit/',
    webPortalUrl: 'https://www.icloud.com/iclouddrive/',
    supportsDirectOAuthUpload: false,
    limitationsNote:
      'Apple does not offer a public third-party web OAuth upload API for personal iCloud Drive. Use Authorized Destination Folder below to save straight into your synced macOS iCloud Drive folder.',
  },
  {
    providerKey: 'onedrive',
    displayName: 'Microsoft OneDrive',
    authProtocol: 'oauth2',
    credentialsConfigured: false,
    connected: false,
    missingEnvKeys: ['ONEDRIVE_CLIENT_ID', 'ONEDRIVE_CLIENT_SECRET', 'ONEDRIVE_REDIRECT_URI'],
    developerConsoleUrl:
      'https://portal.azure.com/#view/Microsoft_AAD_RegisteredApps/ApplicationsListBlade',
    webPortalUrl: 'https://onedrive.live.com/',
    supportsDirectOAuthUpload: true,
  },
];

function renderCategoryIcon(category: UnifiedFileCategory | LocalFolderItem['category']) {
  switch (category) {
    case 'folders':
      return <TileFolderIcon className="h-4 w-4" />;
    case 'images':
      return <TileImagesPetalIcon className="h-4 w-4" />;
    case 'video':
      return <TileVideoDisplayIcon className="h-4 w-4" />;
    case 'audio':
      return <TileAudioWaveIcon className="h-4 w-4" />;
    case 'apps':
      return <TileAppsGridIcon className="h-4 w-4" />;
    default:
      return <TileDocsNoteIcon className="h-4 w-4" />;
  }
}

export function FilesPage() {
  const [searchParams] = useSearchParams();
  const activeTab = searchParams.get('tab');
  const paramProvider = (searchParams.get('provider') || 'all') as CloudProviderKey | 'all';
  const paramCategory = (searchParams.get('category') || 'all') as UnifiedFileCategory | 'all';
  const paramQuery = searchParams.get('q') || '';
  const connectedNotice = searchParams.get('connected');
  const oauthErrorNotice = searchParams.get('oauth_error');

  const folderInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [providerFilter, setProviderFilter] = useState<CloudProviderKey | 'all'>(paramProvider);
  const [targetProvider, setTargetProvider] = useState<CloudProviderKey>(
    paramProvider !== 'all' ? paramProvider : 'google_drive'
  );
  const [categoryFilter, setCategoryFilter] = useState<UnifiedFileCategory | 'all'>(paramCategory);
  const [searchQuery, setSearchQuery] = useState(paramQuery);
  const [sortBy, setSortBy] = useState<UnifiedSortBy>('modifiedAt');
  const [sortOrder, setSortOrder] = useState<UnifiedSortOrder>('desc');
  const [page, setPage] = useState(1);

  // Unified Cloud Files state
  const [connections, setConnections] = useState<CloudConnectionStatus[]>(FALLBACK_PROVIDERS);
  const [unifiedItems, setUnifiedItems] = useState<UnifiedFileItem[]>([]);
  const [totalUnifiedItems, setTotalUnifiedItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [unifiedLoading, setUnifiedLoading] = useState(false);
  const [providerErrors, setProviderErrors] = useState<
    Array<{ providerKey: CloudProviderKey; message: string }>
  >([]);
  const [cloudFolderStack, setCloudFolderStack] = useState<Array<{ id: string; name: string }>>([]);
  const [newCloudFolderName, setNewCloudFolderName] = useState('');

  // Local folder workspace state
  const [folderRootName, setFolderRootName] = useState<string | null>(null);
  const [currentSubfolder, setCurrentSubfolder] = useState<string>('');
  const [localItems, setLocalItems] = useState<LocalFolderItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});

  // Smart Upload & Activity state
  const [remotePathInput, setRemotePathInput] = useState<string>('');
  const [authorizedTargetDir, setAuthorizedTargetDir] = useState<DirectoryHandleLike | null>(null);
  const [uploadJobs, setUploadJobs] = useState<UploadJobStatus[]>([]);
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);
  const [activityLogs, setActivityLogs] = useState<FileActivityRecord[]>([]);
  const [uploadStatus, setUploadStatus] = useState<{
    busy: boolean;
    progress: number;
    message?: string;
    error?: string;
    missingKeys?: string[];
  }>({ busy: false, progress: 0 });

  // Clean Modals (Preview/Details, Rename, Delete Confirmation)
  const [previewTarget, setPreviewTarget] = useState<PreviewTarget | null>(null);
  const [renameTarget, setRenameTarget] = useState<UnifiedFileItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UnifiedFileItem | null>(null);
  const [modalBusy, setModalBusy] = useState(false);

  useEffect(() => {
    setProviderFilter(paramProvider);
    if (paramProvider !== 'all') {
      setTargetProvider(paramProvider);
    }
    setCloudFolderStack([]);
    setPage(1);
  }, [paramProvider]);

  useEffect(() => {
    setCategoryFilter(paramCategory);
    setPage(1);
  }, [paramCategory]);

  useEffect(() => {
    setSearchQuery(paramQuery);
    setPage(1);
  }, [paramQuery]);

  useEffect(() => {
    if (activeTab === 'recent') {
      setSortBy('modifiedAt');
      setSortOrder('desc');
    }
  }, [activeTab]);

  const currentCloudFolder = cloudFolderStack[cloudFolderStack.length - 1];

  const loadConnectionsAndActivity = useCallback(async () => {
    try {
      const [providers, activity] = await Promise.all([
        cloudService.getConnections(),
        cloudService.getFileActivity(20),
      ]);
      if (providers.length > 0) setConnections(providers);
      setActivityLogs(activity);
    } catch {
      // Ignore offline API errors cleanly; system banners handle connectivity
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      cloudService.getConnections().catch(() => [] as CloudConnectionStatus[]),
      cloudService.getFileActivity(20).catch(() => [] as FileActivityRecord[]),
    ]).then(([providers, activity]) => {
      if (!active) return;
      if (providers.length > 0) setConnections(providers);
      setActivityLogs(activity);
    });
    return () => {
      active = false;
    };
  }, []);

  const refreshUnifiedFiles = useCallback(async () => {
    const anyConnected = connections.some((c) => c.connected);
    if (!anyConnected) {
      setUnifiedItems([]);
      setTotalUnifiedItems(0);
      setTotalPages(1);
      setProviderErrors([]);
      return;
    }

    setUnifiedLoading(true);
    try {
      const res = await cloudService.listUnifiedFiles({
        provider: providerFilter,
        q: searchQuery.trim() || undefined,
        type: categoryFilter,
        sortBy,
        sortOrder,
        page,
        pageSize: 15,
        folderId: providerFilter !== 'dropbox' ? currentCloudFolder?.id : undefined,
        folderPath: providerFilter === 'dropbox' ? currentCloudFolder?.id : undefined,
      });
      setUnifiedItems(res.items);
      setTotalUnifiedItems(res.totalItems);
      setTotalPages(res.totalPages);
      setProviderErrors(res.providerErrors);
    } catch {
      setUnifiedItems([]);
    } finally {
      setUnifiedLoading(false);
    }
  }, [
    connections,
    providerFilter,
    searchQuery,
    categoryFilter,
    sortBy,
    sortOrder,
    page,
    currentCloudFolder?.id,
  ]);

  useEffect(() => {
    void refreshUnifiedFiles();
  }, [refreshUnifiedFiles]);

  // Clean up object URLs on preview close/change
  useEffect(() => {
    return () => {
      if (previewTarget?.objectUrl) {
        URL.revokeObjectURL(previewTarget.objectUrl);
      }
    };
  }, [previewTarget]);

  const activeConnection = useMemo(
    () => connections.find((c) => c.providerKey === targetProvider) || FALLBACK_PROVIDERS[0],
    [connections, targetProvider]
  );

  const hasAnyConnectedCloud = useMemo(() => connections.some((c) => c.connected), [connections]);

  const selectedFiles = useMemo(
    () => localItems.filter((item) => selectedIds[item.id]),
    [localItems, selectedIds]
  );

  // Automatic pre-upload duplicate check when staged files + connected target provider exist
  useEffect(() => {
    let active = true;
    if (!activeConnection.connected || selectedFiles.length === 0) {
      setDuplicateWarning(null);
      return () => {
        active = false;
      };
    }

    const sampleFile = selectedFiles[0];
    cloudService
      .checkDuplicate({
        provider: targetProvider,
        fileName: sampleFile.name,
        size: sampleFile.size,
        folderPath: targetProvider === 'dropbox' ? remotePathInput || undefined : undefined,
      })
      .then((res) => {
        if (!active) return;
        if (res.isDuplicate) {
          setDuplicateWarning(
            `Duplicate notice: '${sampleFile.name}' already exists in ${activeConnection.displayName}.`
          );
        } else {
          setDuplicateWarning(null);
        }
      })
      .catch(() => {
        if (active) setDuplicateWarning(null);
      });

    return () => {
      active = false;
    };
  }, [activeConnection.connected, activeConnection.displayName, targetProvider, selectedFiles, remotePathInput]);

  // Local folder hierarchy
  const childSubfolders = useMemo(() => {
    const names = new Set<string>();
    const prefix = currentSubfolder ? `${currentSubfolder}/` : '';
    for (const item of localItems) {
      if (!item.folderPath) continue;
      if (currentSubfolder === '') {
        const first = item.folderPath.split('/')[0];
        if (first) names.add(first);
      } else if (item.folderPath.startsWith(prefix)) {
        const rest = item.folderPath.slice(prefix.length);
        const nextSeg = rest.split('/')[0];
        if (nextSeg) names.add(nextSeg);
      }
    }
    return Array.from(names).sort();
  }, [localItems, currentSubfolder]);

  const visibleLocalItems = useMemo(() => {
    const filtered = localItems.filter((item) => {
      const inFolder = searchQuery.trim() ? true : item.folderPath === currentSubfolder;
      const matchesCat = categoryFilter === 'all' || item.category === categoryFilter;
      const matchesQuery =
        !searchQuery.trim() ||
        item.relativePath.toLowerCase().includes(searchQuery.trim().toLowerCase());
      return inFolder && matchesCat && matchesQuery;
    });

    filtered.sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'name') cmp = a.name.localeCompare(b.name);
      else if (sortBy === 'size') cmp = a.size - b.size;
      else cmp = a.lastModified - b.lastModified;
      return sortOrder === 'asc' ? cmp : -cmp;
    });

    return filtered;
  }, [localItems, currentSubfolder, categoryFilter, searchQuery, sortBy, sortOrder]);

  const pageTitle = (activeTab && TAB_TITLES[activeTab]) || 'My Files';

  const applyLocalFolderData = (rootName: string, items: LocalFolderItem[]) => {
    setFolderRootName(rootName);
    setCurrentSubfolder('');
    setLocalItems(items);
    const initialSel: Record<string, boolean> = {};
    for (const item of items.slice(0, 100)) {
      initialSel[item.id] = true;
    }
    setSelectedIds(initialSel);
    setUploadStatus({
      busy: false,
      progress: 0,
      message: `Loaded folder '${rootName}' (${items.length} file${items.length === 1 ? '' : 's'})`,
    });
  };

  const handleOpenFolderAccess = async () => {
    try {
      if (supportsDirectoryPicker()) {
        const picked = await requestReadDirectory();
        if (picked) {
          applyLocalFolderData(picked.rootName, picked.items);
          return;
        }
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
    }
    folderInputRef.current?.click();
  };

  const handlePickFiles = () => {
    fileInputRef.current?.click();
  };

  const handleSelectTargetFolderWrite = async () => {
    try {
      if (!supportsDirectoryPicker()) {
        setUploadStatus({
          busy: false,
          progress: 0,
          error:
            'Your browser does not support File System Access write mode. Use Chrome, Arc, or Edge on localhost, or authorize OAuth 2.0 above.',
        });
        return;
      }
      const handle = await requestDestinationDirectory();
      if (handle) {
        setAuthorizedTargetDir(handle);
        setUploadStatus({
          busy: false,
          progress: 0,
          message: `Authorized write access to '${handle.name}'. Ready to copy selected files.`,
        });
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setUploadStatus({
        busy: false,
        progress: 0,
        error: err instanceof Error ? err.message : 'Unable to obtain folder write permission.',
      });
    }
  };

  const handleSaveToAuthorizedFolder = async () => {
    if (!authorizedTargetDir || selectedFiles.length === 0) return;
    setUploadStatus({ busy: true, progress: 25 });
    try {
      const copied = await copyFilesToAuthorizedDirectory(
        authorizedTargetDir,
        selectedFiles,
        remotePathInput
      );
      setUploadStatus({
        busy: false,
        progress: 100,
        message: `Saved ${copied} file${copied === 1 ? '' : 's'} into authorized folder '${
          authorizedTargetDir.name
        }${remotePathInput ? `/${remotePathInput}` : ''}'.`,
      });
    } catch (err) {
      setUploadStatus({
        busy: false,
        progress: 0,
        error: err instanceof Error ? err.message : 'Failed to save files to folder.',
      });
    }
  };

  const handleAuthorizeProvider = async () => {
    setUploadStatus({ busy: true, progress: 0 });
    try {
      const { authUrl } = await cloudService.getOAuthUrl(targetProvider);
      window.location.assign(authUrl);
    } catch (err) {
      const apiErr = err as NormalizedApiError;
      const details = apiErr.details as CloudConnectionStatus | null;
      setUploadStatus({
        busy: false,
        progress: 0,
        error: apiErr.message || `Cannot start OAuth flow for ${activeConnection.displayName}.`,
        missingKeys: details?.missingEnvKeys,
      });
    }
  };

  const executeUploadBatch = async (filesToProcess: LocalFolderItem[]) => {
    if (filesToProcess.length === 0) return;

    // File size validation before streaming
    const oversized = filesToProcess.filter((f) => f.size > MAX_UPLOAD_BYTES);
    if (oversized.length > 0) {
      setUploadStatus({
        busy: false,
        progress: 0,
        error: `'${oversized[0].name}' exceeds the 50 MB single-request limit. Use a smaller file or chunked Phase 6 transfer.`,
      });
      return;
    }

    setUploadJobs((prev) => {
      const byId = new Map(prev.map((j) => [j.fileId, j]));
      for (const f of filesToProcess) {
        const existing = byId.get(f.id);
        byId.set(f.id, {
          fileId: f.id,
          fileName: f.name,
          size: f.size,
          status: 'queued',
          progress: 0,
          retries: existing ? existing.retries : 0,
        });
      }
      return Array.from(byId.values());
    });

    setUploadStatus({ busy: true, progress: 5 });
    let successCount = 0;
    let firstError: NormalizedApiError | null = null;

    for (let i = 0; i < filesToProcess.length; i += 1) {
      const entry = filesToProcess[i];
      setUploadJobs((prev) =>
        prev.map((j) => (j.fileId === entry.id ? { ...j, status: 'uploading', progress: 10 } : j))
      );

      let uploaded = false;
      for (let attempt = 0; attempt < 2 && !uploaded; attempt += 1) {
        try {
          await cloudService.uploadFileToCloud({
            provider: targetProvider,
            file: entry.file,
            folderId:
              targetProvider !== 'dropbox' && providerFilter === targetProvider
                ? currentCloudFolder?.id
                : undefined,
            folderPath:
              targetProvider === 'dropbox'
                ? remotePathInput || currentCloudFolder?.id || undefined
                : undefined,
            onProgress: (filePct) => {
              const overall = Math.round(((i + filePct / 100) / filesToProcess.length) * 100);
              setUploadStatus({ busy: true, progress: overall });
              setUploadJobs((prev) =>
                prev.map((j) => (j.fileId === entry.id ? { ...j, progress: filePct } : j))
              );
            },
          });
          uploaded = true;
          successCount += 1;
          setUploadJobs((prev) =>
            prev.map((j) => (j.fileId === entry.id ? { ...j, status: 'completed', progress: 100 } : j))
          );
        } catch (err) {
          const apiErr = err as NormalizedApiError;
          // Auto-retry once only for transient network/5xx errors
          if (attempt === 0 && (apiErr.statusCode === 0 || apiErr.statusCode >= 500)) {
            continue;
          }
          firstError = apiErr;
          setUploadJobs((prev) =>
            prev.map((j) =>
              j.fileId === entry.id
                ? { ...j, status: 'failed', retries: j.retries + 1, error: apiErr.message }
                : j
            )
          );
        }
      }
    }

    await Promise.all([refreshUnifiedFiles(), loadConnectionsAndActivity()]);

    if (firstError) {
      const details = firstError.details as CloudConnectionStatus | null;
      setUploadStatus({
        busy: false,
        progress: 0,
        error:
          firstError.message || `Upload to ${activeConnection.displayName} failed.`,
        missingKeys: details?.missingEnvKeys,
      });
      return;
    }

    setUploadStatus({
      busy: false,
      progress: 100,
      message: `Uploaded ${successCount} file${successCount === 1 ? '' : 's'} to ${
        activeConnection.displayName
      }.`,
    });
  };

  const handleUploadToCloud = () => {
    if (selectedFiles.length === 0) {
      setUploadStatus({
        busy: false,
        progress: 0,
        error: 'Open a folder or select files first before uploading.',
      });
      return;
    }
    void executeUploadBatch(selectedFiles);
  };

  const handleRetryFailed = () => {
    const failedIds = new Set(uploadJobs.filter((j) => j.status === 'failed').map((j) => j.fileId));
    const retryFiles = localItems.filter((f) => failedIds.has(f.id));
    void executeUploadBatch(retryFiles);
  };

  const handleCreateRemoteFolder = async () => {
    if (!newCloudFolderName.trim() || providerFilter === 'all') return;
    try {
      await cloudService.createCloudFolder(providerFilter, {
        name: newCloudFolderName.trim(),
        parentId: providerFilter !== 'dropbox' ? currentCloudFolder?.id : undefined,
        parentPath: providerFilter === 'dropbox' ? currentCloudFolder?.id : undefined,
      });
      setNewCloudFolderName('');
      await Promise.all([refreshUnifiedFiles(), loadConnectionsAndActivity()]);
    } catch (err) {
      const apiErr = err as NormalizedApiError;
      setUploadStatus({ busy: false, progress: 0, error: apiErr.message });
    }
  };

  const handleDownloadCloudItem = async (item: UnifiedFileItem) => {
    try {
      const { blob, fileName } = await cloudService.downloadCloudFileBlob(
        item.providerKey,
        item.id,
        item.name
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      await loadConnectionsAndActivity();
    } catch (err) {
      const apiErr = err as NormalizedApiError;
      setUploadStatus({ busy: false, progress: 0, error: apiErr.message || 'Download failed.' });
    }
  };

  const handlePreviewCloudItem = async (item: UnifiedFileItem) => {
    if (previewTarget?.objectUrl) URL.revokeObjectURL(previewTarget.objectUrl);

    const isPreviewableImage = item.mimeType.startsWith('image/');
    const isPreviewableText =
      item.mimeType.startsWith('text/') ||
      item.mimeType === 'application/json' ||
      /\.(md|txt|json|csv|ts|tsx|js|py|log)$/i.test(item.name);

    if (!item.isFolder && (isPreviewableImage || isPreviewableText) && item.size < 5 * 1024 * 1024) {
      try {
        const { blob } = await cloudService.downloadCloudFileBlob(
          item.providerKey,
          item.id,
          item.name
        );
        if (isPreviewableImage) {
          setPreviewTarget({
            ...item,
            objectUrl: URL.createObjectURL(blob),
          });
          return;
        }
        const text = await blob.text();
        setPreviewTarget({
          ...item,
          textSnippet: text.slice(0, 4000),
        });
        return;
      } catch {
        // Fallback cleanly to metadata details modal if stream unavailable
      }
    }

    setPreviewTarget(item);
  };

  const handleOpenLocalPreview = async (item: LocalFolderItem) => {
    if (previewTarget?.objectUrl) URL.revokeObjectURL(previewTarget.objectUrl);
    const isText =
      item.mimeType.startsWith('text/') ||
      /\.(md|txt|json|csv|ts|tsx|js|py)$/i.test(item.name);
    let textSnippet: string | undefined;
    if (isText && item.size < 512 * 1024) {
      textSnippet = (await item.file.text()).slice(0, 4000);
    }
    setPreviewTarget({
      id: item.id,
      name: item.name,
      size: item.size,
      mimeType: item.mimeType,
      modifiedAt: new Date(item.lastModified).toISOString(),
      objectUrl: item.category === 'images' ? URL.createObjectURL(item.file) : undefined,
      textSnippet,
    });
  };

  return (
    <div className="space-y-5">
      {/* Hidden Folder & File Inputs */}
      <input
        ref={(el) => {
          folderInputRef.current = el;
          if (el) {
            el.setAttribute('webkitdirectory', '');
            el.setAttribute('directory', '');
          }
        }}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            const parsed = normalizeFileList(e.target.files);
            applyLocalFolderData(parsed.rootName, parsed.items);
          }
        }}
      />
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            const parsed = normalizeFileList(e.target.files);
            applyLocalFolderData(
              folderRootName || 'Selected Files',
              [...localItems, ...parsed.items]
            );
          }
        }}
      />

      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {pageTitle}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Unified file explorer across connected cloud providers and authorized local folders.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void handleOpenFolderAccess()}
            className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-xs transition hover:border-sky-400/50 hover:bg-slate-50 dark:border-white/10 dark:bg-[#14171d] dark:text-white dark:hover:bg-[#1c2029]"
          >
            <AppIconTile size="xs">
              <TileFolderIcon className="h-3.5 w-3.5" />
            </AppIconTile>
            <span>Open Local Folder</span>
          </button>

          <button
            type="button"
            onClick={handlePickFiles}
            className="inline-flex items-center gap-2 rounded-md bg-[#2563eb] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-blue-500"
          >
            <AppIconTile size="xs">
              <TileUploadIcon className="h-3.5 w-3.5" />
            </AppIconTile>
            <span>Select Files</span>
          </button>
        </div>
      </div>

      {connectedNotice && (
        <div className="rounded-md border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-700 dark:text-emerald-300">
          OAuth 2.0 connection completed for <strong>{getProviderLabel(targetProvider)}</strong>.
        </div>
      )}

      {oauthErrorNotice && (
        <div
          role="alert"
          className="rounded-md border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-300"
        >
          OAuth authorization returned: <strong>{oauthErrorNotice}</strong>
        </div>
      )}

      {(activeTab === 'shared' || activeTab === 'starred') && (
        <div className="rounded-md border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-300">
          Showing provider-scoped view for <strong>{pageTitle}</strong>. Permission metadata syncs
          live once cloud accounts are OAuth-authorized.
        </div>
      )}

      {/* Search, Provider Filter, Type Filter, Sort & View Controls */}
      <div className="space-y-3 rounded-md border border-slate-200 bg-white p-4 dark:border-white/[0.06] dark:bg-[#14171d]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-[220px] flex-1">
            <TileSearchLensIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
            <input
              type="text"
              role="searchbox"
              name="cloudx-files-filter"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search"
              aria-label="Search files"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              data-lpignore="true"
              data-form-type="other"
              className="w-full rounded-md border border-slate-200 bg-[#f1f3f4] py-2 pr-3 pl-9 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 dark:border-white/10 dark:bg-[#0b0d11] dark:text-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Sort files by"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as UnifiedSortBy)}
              className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:border-white/10 dark:bg-[#0b0d11] dark:text-slate-200"
            >
              <option value="modifiedAt">Sort: Modified</option>
              <option value="name">Sort: Name</option>
              <option value="size">Sort: Size</option>
            </select>

            <button
              type="button"
              onClick={() => setSortOrder((o) => (o === 'asc' ? 'desc' : 'asc'))}
              className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-[#0b0d11] dark:text-slate-200"
            >
              {sortOrder === 'asc' ? 'Asc ↑' : 'Desc ↓'}
            </button>

            <button
              type="button"
              onClick={() => void Promise.all([refreshUnifiedFiles(), loadConnectionsAndActivity()])}
              aria-label="Refresh files"
              className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-[#0b0d11]"
            >
              <TileRefreshIcon className={`h-4 w-4 ${unifiedLoading ? 'animate-spin' : ''}`} />
            </button>

            <div className="flex rounded-md border border-slate-200 p-0.5 dark:border-white/10">
              <button
                type="button"
                aria-label="Grid view"
                onClick={() => setViewMode('grid')}
                className={`rounded-sm p-1.5 ${
                  viewMode === 'grid' ? 'bg-sky-500/20 text-sky-500' : 'text-slate-400'
                }`}
              >
                <TileGridIcon className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="List view"
                onClick={() => setViewMode('list')}
                className={`rounded-sm p-1.5 ${
                  viewMode === 'list' ? 'bg-sky-500/20 text-sky-500' : 'text-slate-400'
                }`}
              >
                <TileListIcon className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 dark:border-white/[0.05]">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'google_drive', 'onedrive', 'dropbox', 'icloud'] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setProviderFilter(key);
                  if (key !== 'all') setTargetProvider(key);
                  setCloudFolderStack([]);
                  setPage(1);
                }}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                  providerFilter === key
                    ? 'bg-[#2563eb] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 dark:bg-white/5 dark:text-slate-300'
                }`}
              >
                {key !== 'all' && <ProviderBrandIcon providerKey={key} className="h-3.5 w-3.5" />}
                <span>{key === 'all' ? 'All Providers' : getProviderLabel(key)}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {(['all', 'folders', 'images', 'video', 'apps', 'audio', 'docs'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategoryFilter(cat);
                  setPage(1);
                }}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium capitalize transition ${
                  categoryFilter === cat
                    ? 'bg-sky-500/15 text-sky-700 dark:text-[#00B8F4]'
                    : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/5'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_390px]">
        <div className="space-y-5">
          {/* Section A: Unified Cloud Files (live when connected) */}
          {hasAnyConnectedCloud && (
            <section
              aria-label="Unified cloud files"
              className="rounded-md border border-slate-200 bg-white dark:border-white/[0.06] dark:bg-[#13161d]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 dark:border-white/[0.06]">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    Unified Cloud Explorer ({totalUnifiedItems})
                  </span>
                  {cloudFolderStack.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setCloudFolderStack((prev) => prev.slice(0, -1))}
                      className="rounded-sm border border-slate-200 px-2 py-0.5 text-[11px] font-medium text-sky-600 hover:bg-slate-50 dark:border-white/10 dark:text-[#00B8F4]"
                    >
                      ← Up ({cloudFolderStack[cloudFolderStack.length - 1]?.name})
                    </button>
                  )}
                </div>

                {providerFilter !== 'all' && providerFilter !== 'icloud' && (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={newCloudFolderName}
                      onChange={(e) => setNewCloudFolderName(e.target.value)}
                      placeholder="New folder name..."
                      autoComplete="off"
                      className="w-36 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs dark:border-white/10 dark:bg-[#0b0d11] dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => void handleCreateRemoteFolder()}
                      className="rounded-md bg-[#2563eb] px-2.5 py-1 text-xs font-semibold text-white hover:bg-blue-500"
                    >
                      New Folder
                    </button>
                  </div>
                )}
              </div>

              {providerErrors.length > 0 && (
                <div className="border-b border-amber-500/20 bg-amber-500/10 px-4 py-2 text-xs text-amber-800 dark:text-amber-300">
                  {providerErrors.map((pe) => `${getProviderLabel(pe.providerKey)}: ${pe.message}`).join(' · ')}
                </div>
              )}

              {unifiedLoading ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  Loading unified files from connected clouds...
                </div>
              ) : unifiedItems.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                  No cloud files match the current filter or folder.
                </div>
              ) : viewMode === 'list' ? (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-[11px] text-slate-500 dark:border-white/[0.06] dark:text-slate-400">
                        <th className="py-2.5 pr-3 pl-4 font-medium">Name</th>
                        <th className="px-3 py-2.5 font-medium">Cloud</th>
                        <th className="px-3 py-2.5 text-right font-medium">Size</th>
                        <th className="px-3 py-2.5 text-right font-medium">Modified</th>
                        <th className="py-2.5 pr-4 pl-3 text-right font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
                      {unifiedItems.map((item) => (
                        <tr
                          key={`${item.providerKey}:${item.id}`}
                          className="hover:bg-slate-50 dark:hover:bg-white/[0.02]"
                        >
                          <td className="py-2.5 pr-3 pl-4">
                            <div className="flex items-center gap-2.5">
                              <AppIconTile size="sm">{renderCategoryIcon(item.category)}</AppIconTile>
                              {item.isFolder ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setProviderFilter(item.providerKey);
                                    setCloudFolderStack((prev) => [
                                      ...prev,
                                      { id: item.id, name: item.name },
                                    ]);
                                    setPage(1);
                                  }}
                                  className="truncate font-semibold text-sky-600 hover:underline dark:text-[#00B8F4]"
                                >
                                  {item.name}
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => void handlePreviewCloudItem(item)}
                                  className="truncate text-left font-medium text-slate-900 hover:underline dark:text-slate-100"
                                >
                                  {item.name}
                                </button>
                              )}
                            </div>
                          </td>
                          <td className="px-3 py-2.5">
                            <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                              <ProviderBrandIcon providerKey={item.providerKey} className="h-3.5 w-3.5" />
                              <span>{item.providerLabel}</span>
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-right tabular-nums text-slate-600 dark:text-slate-400">
                            {item.isFolder ? '—' : formatBytes(item.size)}
                          </td>
                          <td className="px-3 py-2.5 text-right tabular-nums text-slate-500 dark:text-slate-400">
                            {new Date(item.modifiedAt).toLocaleDateString()}
                          </td>
                          <td className="py-2.5 pr-4 pl-3 text-right">
                            <div className="inline-flex items-center gap-2 text-[11px] font-medium">
                              <button
                                type="button"
                                onClick={() => void handlePreviewCloudItem(item)}
                                className="text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                              >
                                Info
                              </button>
                              {!item.isFolder && (
                                <button
                                  type="button"
                                  onClick={() => void handleDownloadCloudItem(item)}
                                  className="text-sky-600 hover:underline dark:text-[#00B8F4]"
                                >
                                  Download
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setRenameTarget(item)}
                                className="text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                              >
                                Rename
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(item)}
                                className="text-rose-600 hover:underline"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
                  {unifiedItems.map((item) => (
                    <div
                      key={`${item.providerKey}:${item.id}`}
                      className="rounded-md border border-slate-200 p-3 dark:border-white/[0.07]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <AppIconTile size="md">{renderCategoryIcon(item.category)}</AppIconTile>
                        <ProviderBrandIcon providerKey={item.providerKey} className="h-4 w-4" />
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          item.isFolder
                            ? (() => {
                                setProviderFilter(item.providerKey);
                                setCloudFolderStack((prev) => [
                                  ...prev,
                                  { id: item.id, name: item.name },
                                ]);
                              })()
                            : void handlePreviewCloudItem(item)
                        }
                        className="mt-2.5 block w-full truncate text-left text-xs font-semibold text-slate-900 hover:underline dark:text-white"
                      >
                        {item.name}
                      </button>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {item.providerLabel} · {item.isFolder ? 'Folder' : formatBytes(item.size)}
                      </p>
                      <div className="mt-2.5 flex items-center gap-2 border-t border-slate-100 pt-2 text-[11px] dark:border-white/5">
                        {!item.isFolder && (
                          <button
                            type="button"
                            onClick={() => void handleDownloadCloudItem(item)}
                            className="text-sky-600 hover:underline dark:text-[#00B8F4]"
                          >
                            Download
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setRenameTarget(item)}
                          className="text-slate-600 hover:underline dark:text-slate-300"
                        >
                          Rename
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          className="ml-auto text-rose-600 hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-slate-200 px-4 py-2.5 text-xs dark:border-white/[0.06]">
                  <span className="text-slate-500">
                    Page {page} of {totalPages}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="rounded-md border border-slate-200 px-2.5 py-1 disabled:opacity-40 dark:border-white/10"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={page >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="rounded-md border border-slate-200 px-2.5 py-1 disabled:opacity-40 dark:border-white/10"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Section B: Local Folder Browser & Drag/Drop Workspace */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                const parsed = normalizeFileList(e.dataTransfer.files);
                applyLocalFolderData(folderRootName || 'Dropped Files', [
                  ...localItems,
                  ...parsed.items,
                ]);
              }
            }}
            className="rounded-md border border-slate-200 bg-white dark:border-white/[0.06] dark:bg-[#13161d]"
          >
            {localItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-10 text-center">
                <AppIconTile size="lg">
                  <TileFolderIcon className="h-6 w-6" />
                </AppIconTile>
                <h2 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
                  Access a Folder or Drop Files Here
                </h2>
                <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  Grant CloudX read access to any folder on your Mac, browse subfolders, preview
                  documents/images, and upload selected files directly to Google Drive, Dropbox,
                  OneDrive, or your synced iCloud folder.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => void handleOpenFolderAccess()}
                    className="inline-flex items-center gap-2 rounded-md bg-[#2563eb] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
                  >
                    <TileFolderIcon className="h-4 w-4" />
                    Grant Folder Access
                  </button>
                  <button
                    type="button"
                    onClick={handlePickFiles}
                    className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-200"
                  >
                    Choose Individual Files
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 dark:border-white/[0.06]">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setCurrentSubfolder('')}
                      className="inline-flex items-center gap-1.5 rounded-sm bg-slate-100 px-2 py-1 font-semibold text-slate-800 hover:bg-slate-200 dark:bg-white/[0.06] dark:text-white"
                    >
                      <TileFolderIcon className="h-3.5 w-3.5" />
                      <span>{folderRootName}</span>
                    </button>
                    {currentSubfolder
                      .split('/')
                      .filter(Boolean)
                      .map((segment, idx, arr) => {
                        const pathUpToHere = arr.slice(0, idx + 1).join('/');
                        return (
                          <span key={pathUpToHere} className="inline-flex items-center gap-1.5">
                            <span className="text-slate-400">/</span>
                            <button
                              type="button"
                              onClick={() => setCurrentSubfolder(pathUpToHere)}
                              className="rounded-sm px-1.5 py-0.5 font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/10"
                            >
                              {segment}
                            </button>
                          </span>
                        );
                      })}
                  </div>

                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-500 dark:text-slate-400">
                      {selectedFiles.length} selected
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const allChecked = visibleLocalItems.every((i) => selectedIds[i.id]);
                        const next = { ...selectedIds };
                        for (const item of visibleLocalItems) {
                          next[item.id] = !allChecked;
                        }
                        setSelectedIds(next);
                      }}
                      className="rounded-sm border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:text-slate-200"
                    >
                      Toggle Visible
                    </button>
                  </div>
                </div>

                {childSubfolders.length > 0 && !searchQuery.trim() && (
                  <div className="border-b border-slate-200 px-4 py-3 dark:border-white/[0.06]">
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Folders
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {childSubfolders.map((sub) => {
                        const nextPath = currentSubfolder ? `${currentSubfolder}/${sub}` : sub;
                        return (
                          <button
                            key={nextPath}
                            type="button"
                            onClick={() => setCurrentSubfolder(nextPath)}
                            className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:border-sky-400/50 dark:border-white/10 dark:bg-[#0b0d11] dark:text-slate-200"
                          >
                            <TileFolderIcon className="h-4 w-4" />
                            <span>{sub}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {visibleLocalItems.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                    No local files match the current subfolder or filter.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-[11px] text-slate-500 dark:border-white/[0.06] dark:text-slate-400">
                          <th className="py-2.5 pr-2 pl-4">Select</th>
                          <th className="px-3 py-2.5">Name</th>
                          <th className="px-3 py-2.5 text-right">Size</th>
                          <th className="py-2.5 pr-4 pl-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
                        {visibleLocalItems.map((item) => (
                          <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                            <td className="py-2.5 pr-2 pl-4">
                              <input
                                type="checkbox"
                                checked={Boolean(selectedIds[item.id])}
                                onChange={(e) =>
                                  setSelectedIds((prev) => ({
                                    ...prev,
                                    [item.id]: e.target.checked,
                                  }))
                                }
                                aria-label={`Select ${item.name}`}
                              />
                            </td>
                            <td className="px-3 py-2.5">
                              <div className="flex items-center gap-2.5">
                                <AppIconTile size="sm">{renderCategoryIcon(item.category)}</AppIconTile>
                                <div className="min-w-0">
                                  <p className="truncate font-medium text-slate-900 dark:text-slate-100">
                                    {item.name}
                                  </p>
                                  {searchQuery.trim() && item.folderPath && (
                                    <p className="truncate text-[10px] text-slate-500">
                                      /{item.folderPath}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="px-3 py-2.5 text-right tabular-nums text-slate-600 dark:text-slate-400">
                              {formatBytes(item.size)}
                            </td>
                            <td className="py-2.5 pr-4 pl-3 text-right">
                              <button
                                type="button"
                                onClick={() => void handleOpenLocalPreview(item)}
                                className="rounded-sm border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/10"
                              >
                                Preview
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Smart Upload Dock + Activity Logs */}
        <div className="space-y-4">
          <CloudUploadDock
            connections={connections}
            targetProvider={targetProvider}
            onSelectProvider={setTargetProvider}
            activeConnection={activeConnection}
            remotePathInput={remotePathInput}
            onChangeRemotePath={setRemotePathInput}
            selectedFiles={selectedFiles}
            authorizedTargetDir={authorizedTargetDir}
            onSelectTargetFolderWrite={() => void handleSelectTargetFolderWrite()}
            onSaveToAuthorizedFolder={() => void handleSaveToAuthorizedFolder()}
            onAuthorizeProvider={() => void handleAuthorizeProvider()}
            onStartUpload={handleUploadToCloud}
            onRetryFailed={handleRetryFailed}
            uploadJobs={uploadJobs}
            uploadStatus={uploadStatus}
            duplicateWarning={duplicateWarning}
            activityLogs={activityLogs}
          />
          <div className="text-center">
            <Link to="/clouds" className="text-xs font-medium text-sky-600 hover:underline dark:text-[#00B8F4]">
              Manage Connected Cloud Accounts →
            </Link>
          </div>
        </div>
      </div>

      {/* Phase 3 Clean Modals */}
      <RenameFileModal
        isOpen={Boolean(renameTarget)}
        initialName={renameTarget?.name || ''}
        busy={modalBusy}
        onClose={() => setRenameTarget(null)}
        onConfirm={async (nextName) => {
          if (!renameTarget) return;
          setModalBusy(true);
          try {
            await cloudService.renameCloudFile(renameTarget.providerKey, renameTarget.id, nextName);
            setRenameTarget(null);
            await Promise.all([refreshUnifiedFiles(), loadConnectionsAndActivity()]);
          } finally {
            setModalBusy(false);
          }
        }}
      />

      <DeleteConfirmModal
        isOpen={Boolean(deleteTarget)}
        fileName={deleteTarget?.name || ''}
        providerKey={deleteTarget?.providerKey || 'google_drive'}
        busy={modalBusy}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          setModalBusy(true);
          try {
            await cloudService.deleteCloudFile(deleteTarget.providerKey, deleteTarget.id);
            setDeleteTarget(null);
            await Promise.all([refreshUnifiedFiles(), loadConnectionsAndActivity()]);
          } finally {
            setModalBusy(false);
          }
        }}
      />

      <FilePreviewDetailsModal
        target={previewTarget}
        onClose={() => setPreviewTarget(null)}
        onDownload={
          previewTarget?.providerKey
            ? () => {
                const match = unifiedItems.find(
                  (u) => u.id === previewTarget.id && u.providerKey === previewTarget.providerKey
                );
                if (match) void handleDownloadCloudItem(match);
              }
            : undefined
        }
      />
    </div>
  );
}
