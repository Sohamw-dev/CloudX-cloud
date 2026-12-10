import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AppIconTile,
  TileAppsGridIcon,
  TileAudioWaveIcon,
  TileDocsNoteIcon,
  TileExternalLinkIcon,
  TileFolderIcon,
  TileGridIcon,
  TileImagesPetalIcon,
  TileKeyOAuthIcon,
  TileListIcon,
  TileRefreshIcon,
  TileSearchLensIcon,
  TileUploadIcon,
  TileVideoDisplayIcon,
} from '../components/common/AppIcons';
import { ProviderBrandIcon } from '../components/common/ProviderIcons';
import { StatusBadge } from '../components/common/StatusBadge';
import { PROVIDER_FREE_TIERS } from '../data/devPreviewData';
import { cloudService } from '../services/cloudService';
import type {
  CloudConnectionStatus,
  CloudFileEntry,
  CloudProviderKey,
  NormalizedApiError,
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

function renderItemIcon(category: LocalFolderItem['category']) {
  switch (category) {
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
  const paramProvider = searchParams.get('provider') as CloudProviderKey | 'all' | null;
  const paramCategory = searchParams.get('category') || 'all';
  const initialQuery = searchParams.get('q') || '';
  const connectedNotice = searchParams.get('connected');
  const oauthErrorNotice = searchParams.get('oauth_error');

  const folderInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [targetProvider, setTargetProvider] = useState<CloudProviderKey>(
    paramProvider && paramProvider !== 'all' ? paramProvider : 'google_drive'
  );
  const [categoryFilter, setCategoryFilter] = useState<string>(paramCategory);
  const [searchQuery, setSearchQuery] = useState(initialQuery);

  // Local folder workspace state
  const [folderRootName, setFolderRootName] = useState<string | null>(null);
  const [currentSubfolder, setCurrentSubfolder] = useState<string>('');
  const [localItems, setLocalItems] = useState<LocalFolderItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const [previewItem, setPreviewItem] = useState<{ item: LocalFolderItem; url: string } | null>(null);

  // Remote / OAuth / Destination Folder state
  const [connections, setConnections] = useState<CloudConnectionStatus[]>(FALLBACK_PROVIDERS);
  const [remoteItems, setRemoteItems] = useState<CloudFileEntry[]>([]);
  const [remoteLoading, setRemoteLoading] = useState(false);
  const [remoteFolderStack, setRemoteFolderStack] = useState<Array<{ id: string; name: string }>>([]);
  const [newRemoteFolderName, setNewRemoteFolderName] = useState('');
  const [remoteSearchTerm, setRemoteSearchTerm] = useState('');
  const [remotePathInput, setRemotePathInput] = useState<string>('');
  const [authorizedTargetDir, setAuthorizedTargetDir] = useState<DirectoryHandleLike | null>(null);
  const [uploadStatus, setUploadStatus] = useState<{
    busy: boolean;
    progress: number;
    message?: string;
    error?: string;
    missingKeys?: string[];
  }>({ busy: false, progress: 0 });

  useEffect(() => {
    if (paramProvider && paramProvider !== 'all') {
      setTargetProvider(paramProvider);
      setRemoteFolderStack([]);
    }
  }, [paramProvider]);

  useEffect(() => {
    if (paramCategory) {
      setCategoryFilter(paramCategory);
    }
  }, [paramCategory]);

  useEffect(() => {
    let active = true;
    cloudService
      .getConnections()
      .then((providers) => {
        if (active && providers.length > 0) {
          setConnections(providers);
        }
      })
      .catch(() => {
        // Fallback metadata already covers unreachable API cleanly
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (previewItem?.url) {
        URL.revokeObjectURL(previewItem.url);
      }
    };
  }, [previewItem]);

  const activeConnection = useMemo(
    () => connections.find((c) => c.providerKey === targetProvider) || FALLBACK_PROVIDERS[0],
    [connections, targetProvider]
  );

  const currentRemoteFolder = remoteFolderStack[remoteFolderStack.length - 1];

  const reloadRemoteItems = async (providerKey = targetProvider, q?: string) => {
    setRemoteLoading(true);
    try {
      const items = q?.trim()
        ? await cloudService.searchCloudFiles(providerKey, q.trim())
        : await cloudService.listCloudFiles(providerKey, {
            folderId: providerKey !== 'dropbox' ? currentRemoteFolder?.id : undefined,
            folderPath: providerKey === 'dropbox' ? currentRemoteFolder?.id || remotePathInput : undefined,
          });
      setRemoteItems(items);
    } catch {
      setRemoteItems([]);
    } finally {
      setRemoteLoading(false);
    }
  };

  // Load remote cloud folder list when selected provider is OAuth-connected
  useEffect(() => {
    let active = true;
    if (!activeConnection.connected) {
      setRemoteItems([]);
      return () => {
        active = false;
      };
    }

    setRemoteLoading(true);
    cloudService
      .listCloudFiles(targetProvider, {
        folderId: targetProvider !== 'dropbox' ? currentRemoteFolder?.id : undefined,
        folderPath: targetProvider === 'dropbox' ? currentRemoteFolder?.id || remotePathInput : undefined,
      })
      .then((items) => {
        if (active) setRemoteItems(items);
      })
      .catch(() => {
        if (active) setRemoteItems([]);
      })
      .finally(() => {
        if (active) setRemoteLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeConnection.connected, targetProvider, currentRemoteFolder?.id, remotePathInput]);

  // Subfolders directly beneath currentSubfolder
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
    return localItems.filter((item) => {
      const inFolder = searchQuery.trim()
        ? true
        : item.folderPath === currentSubfolder;
      const matchesCat = categoryFilter === 'all' || item.category === categoryFilter;
      const matchesQuery =
        !searchQuery.trim() ||
        item.relativePath.toLowerCase().includes(searchQuery.trim().toLowerCase());
      return inFolder && matchesCat && matchesQuery;
    });
  }, [localItems, currentSubfolder, categoryFilter, searchQuery]);

  const selectedFiles = useMemo(
    () => localItems.filter((item) => selectedIds[item.id]),
    [localItems, selectedIds]
  );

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
            'Your browser does not support File System Access write mode. Open CloudX in Chrome, Arc, or Edge on localhost to write straight to a chosen iCloud/Drive sync folder, or authorize OAuth 2.0 above.',
        });
        return;
      }
      const handle = await requestDestinationDirectory();
      if (handle) {
        setAuthorizedTargetDir(handle);
        setUploadStatus({
          busy: false,
          progress: 0,
          message: `Authorized write access to destination folder '${handle.name}'. You can now save selected files directly into it.`,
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
        error: err instanceof Error ? err.message : 'Failed to write files to folder.',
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

  const handleUploadToCloud = async () => {
    if (selectedFiles.length === 0) {
      setUploadStatus({
        busy: false,
        progress: 0,
        error: 'Open a folder or select files first before uploading.',
      });
      return;
    }

    setUploadStatus({ busy: true, progress: 5 });
    try {
      for (let i = 0; i < selectedFiles.length; i += 1) {
        const entry = selectedFiles[i];
        await cloudService.uploadFileToCloud({
          provider: targetProvider,
          file: entry.file,
          folderPath: remotePathInput || undefined,
          onProgress: (filePct) => {
            const overall = Math.round(((i + filePct / 100) / selectedFiles.length) * 100);
            setUploadStatus({ busy: true, progress: overall });
          },
        });
      }

      setUploadStatus({
        busy: false,
        progress: 100,
        message: `Uploaded ${selectedFiles.length} file${selectedFiles.length === 1 ? '' : 's'} to ${
          activeConnection.displayName
        }.`,
      });

      const refreshed = await cloudService.listCloudFiles(targetProvider, {
        folderId: targetProvider !== 'dropbox' ? currentRemoteFolder?.id : undefined,
        folderPath: targetProvider === 'dropbox' ? currentRemoteFolder?.id || remotePathInput : undefined,
      });
      setRemoteItems(refreshed);
    } catch (err) {
      const apiErr = err as NormalizedApiError;
      const details = apiErr.details as CloudConnectionStatus | null;
      setUploadStatus({
        busy: false,
        progress: 0,
        error:
          apiErr.message || `Upload to ${activeConnection.displayName} requires OAuth authorization.`,
        missingKeys: details?.missingEnvKeys,
      });
    }
  };

  const handleCreateRemoteFolder = async () => {
    if (!newRemoteFolderName.trim()) return;
    try {
      await cloudService.createCloudFolder(targetProvider, {
        name: newRemoteFolderName.trim(),
        parentId: targetProvider !== 'dropbox' ? currentRemoteFolder?.id : undefined,
        parentPath:
          targetProvider === 'dropbox' ? currentRemoteFolder?.id || remotePathInput : undefined,
      });
      setNewRemoteFolderName('');
      await reloadRemoteItems();
    } catch (err) {
      const apiErr = err as NormalizedApiError;
      setUploadStatus({ busy: false, progress: 0, error: apiErr.message });
    }
  };

  const handleRenameRemoteFile = async (entry: CloudFileEntry) => {
    const proposed = window.prompt(`Rename '${entry.name}' to:`, entry.name);
    if (!proposed || proposed.trim() === entry.name) return;
    try {
      await cloudService.renameCloudFile(targetProvider, entry.id, proposed.trim());
      await reloadRemoteItems(targetProvider, remoteSearchTerm);
    } catch (err) {
      const apiErr = err as NormalizedApiError;
      setUploadStatus({ busy: false, progress: 0, error: apiErr.message });
    }
  };

  const handleDeleteRemoteFile = async (entry: CloudFileEntry) => {
    if (!window.confirm(`Delete '${entry.name}' from ${activeConnection.displayName}?`)) return;
    try {
      await cloudService.deleteCloudFile(targetProvider, entry.id);
      await reloadRemoteItems(targetProvider, remoteSearchTerm);
    } catch (err) {
      const apiErr = err as NormalizedApiError;
      setUploadStatus({ busy: false, progress: 0, error: apiErr.message });
    }
  };

  const handleOpenPreview = (item: LocalFolderItem) => {
    if (previewItem?.url) {
      URL.revokeObjectURL(previewItem.url);
    }
    const url = URL.createObjectURL(item.file);
    setPreviewItem({ item, url });
  };

  return (
    <div className="space-y-5">
      {/* Hidden Folder & File Inputs (cross-browser guaranteed fallback) */}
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

      {/* Page Header + Direct Folder Access Triggers */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {pageTitle}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Grant access to a folder on your Mac and upload files to Google Drive, Dropbox, OneDrive, or iCloud.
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

      {/* Search, Category Filter & View Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-slate-200 bg-white p-3.5 dark:border-white/[0.06] dark:bg-[#14171d]">
        <div className="relative min-w-[220px] flex-1">
          <TileSearchLensIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
          <input
            type="text"
            role="searchbox"
            name="cloudx-files-filter"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search"
            aria-label="Search files"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            data-lpignore="true"
            data-form-type="other"
            className="w-full rounded-md border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 dark:border-white/10 dark:bg-[#0b0d11] dark:text-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'images', 'video', 'apps', 'audio', 'docs'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium capitalize transition ${
                categoryFilter === cat
                  ? 'bg-[#2563eb] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10'
              }`}
            >
              {cat}
            </button>
          ))}

          <div className="ml-2 flex rounded-md border border-slate-200 p-0.5 dark:border-white/10">
            <button
              type="button"
              aria-label="Grid view"
              onClick={() => setViewMode('grid')}
              className={`rounded-sm p-1.5 ${
                viewMode === 'grid' ? 'bg-sky-500/20 text-sky-400' : 'text-slate-400'
              }`}
            >
              <TileGridIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="List view"
              onClick={() => setViewMode('list')}
              className={`rounded-sm p-1.5 ${
                viewMode === 'list' ? 'bg-sky-500/20 text-sky-400' : 'text-slate-400'
              }`}
            >
              <TileListIcon className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Split Workspace: Left = Local Folder Explorer | Right = Multi-Cloud Upload Dock */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_390px]">
        {/* Left: Granted Folder Browser & Drop Zone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
          }}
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
                Click <strong>Open Local Folder</strong> to grant CloudX browser read permission to
                any folder on your Mac, browse subfolders, select items, and upload them directly to
                Google Drive, Dropbox, OneDrive, or your iCloud sync folder.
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
                  className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-200"
                >
                  Choose Individual Files
                </button>
              </div>
            </div>
          ) : (
            <div>
              {/* Folder Breadcrumb & Selection Bar */}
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

              {/* Subfolder Cards */}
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
                          className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 hover:border-sky-400/50 dark:border-white/10 dark:bg-[#0b0d11] dark:text-slate-200"
                        >
                          <TileFolderIcon className="h-4 w-4" />
                          <span>{sub}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Files Table / Grid */}
              {visibleLocalItems.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                  No files match the current subfolder or filter.
                </div>
              ) : viewMode === 'list' ? (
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
                              <AppIconTile size="sm">{renderItemIcon(item.category)}</AppIconTile>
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
                              onClick={() => handleOpenPreview(item)}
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
              ) : (
                <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
                  {visibleLocalItems.map((item) => (
                    <div
                      key={item.id}
                      className={`rounded-md border p-3 transition ${
                        selectedIds[item.id]
                          ? 'border-sky-500/50 bg-sky-500/5'
                          : 'border-slate-200 dark:border-white/[0.07]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <AppIconTile size="md">{renderItemIcon(item.category)}</AppIconTile>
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
                      </div>
                      <p className="mt-2.5 truncate text-xs font-semibold text-slate-900 dark:text-white">
                        {item.name}
                      </p>
                      <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                        <span>{formatBytes(item.size)}</span>
                        <button
                          type="button"
                          onClick={() => handleOpenPreview(item)}
                          className="text-sky-500 hover:underline"
                        >
                          Preview
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {previewItem && (
            <div className="border-t border-slate-200 bg-slate-50 p-4 dark:border-white/[0.06] dark:bg-[#0b0d11]">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-800 dark:text-white">
                  Preview: {previewItem.item.name} ({formatBytes(previewItem.item.size)})
                </p>
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  className="text-xs text-sky-500 hover:underline"
                >
                  Close preview
                </button>
              </div>
              {previewItem.item.category === 'images' ? (
                <img
                  src={previewItem.url}
                  alt={previewItem.item.name}
                  className="max-h-56 rounded-md border border-slate-200 object-contain dark:border-white/10"
                />
              ) : (
                <a
                  href={previewItem.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-500 hover:underline"
                >
                  Open file in browser tab
                  <TileExternalLinkIcon className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          )}
        </div>

        {/* Right: Cloud Target Selector & Direct Upload Controls */}
        <aside className="space-y-4">
          <div className="rounded-md border border-slate-200 bg-white p-5 dark:border-white/[0.06] dark:bg-[#13161d]">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Upload Destination Cloud
              </h2>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {selectedFiles.length} file{selectedFiles.length === 1 ? '' : 's'} ready
              </span>
            </div>

            {/* Provider Chooser Cards */}
            <div className="mt-3 grid grid-cols-2 gap-2">
              {connections.map((conn) => {
                const active = targetProvider === conn.providerKey;
                return (
                  <button
                    key={conn.providerKey}
                    type="button"
                    onClick={() => setTargetProvider(conn.providerKey)}
                    className={`flex items-center gap-2 rounded-md border p-2.5 text-left transition ${
                      active
                        ? 'border-[#00B8F4]/60 bg-sky-500/10 text-slate-900 dark:text-white'
                        : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-[#0b0d11] dark:text-slate-300'
                    }`}
                  >
                    <ProviderBrandIcon providerKey={conn.providerKey} className="h-5 w-5 shrink-0" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold">{conn.displayName}</p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">
                        {PROVIDER_FREE_TIERS[conn.providerKey]?.limitLabel}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Optional Subfolder Path Input */}
            <div className="mt-3">
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                Target Cloud Folder Name (optional)
              </label>
              <input
                type="text"
                value={remotePathInput}
                onChange={(e) => setRemotePathInput(e.target.value)}
                placeholder="e.g. CloudX Uploads"
                autoComplete="off"
                className="mt-1 w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 dark:border-white/10 dark:bg-[#0b0d11] dark:text-white"
              />
            </div>

            {/* Connection & Upload Action Section */}
            <div className="mt-4 space-y-2.5 rounded-md border border-slate-200 bg-slate-50/80 p-3.5 dark:border-white/[0.07] dark:bg-[#0b0d11]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800 dark:text-white">
                  {activeConnection.displayName} API
                </span>
                <StatusBadge
                  status={
                    activeConnection.connected
                      ? 'connected'
                      : activeConnection.credentialsConfigured
                        ? 'ready_to_connect'
                        : 'missing_credentials'
                  }
                />
              </div>

              {activeConnection.connected ? (
                <button
                  type="button"
                  disabled={uploadStatus.busy || selectedFiles.length === 0}
                  onClick={() => void handleUploadToCloud()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#2563eb] px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-500 disabled:opacity-50"
                >
                  <TileUploadIcon className="h-4 w-4" />
                  Upload Selected to {activeConnection.displayName}
                </button>
              ) : activeConnection.supportsDirectOAuthUpload ? (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => void handleAuthorizeProvider()}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#2563eb] px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-500"
                  >
                    <TileKeyOAuthIcon className="h-4 w-4" />
                    {activeConnection.credentialsConfigured
                      ? `Connect ${activeConnection.displayName} (OAuth 2.0)`
                      : `Check ${activeConnection.displayName} OAuth Setup`}
                  </button>
                  {!activeConnection.credentialsConfigured && (
                    <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                      Add{' '}
                      <code className="text-[10px] text-sky-600 dark:text-[#00B8F4]">
                        {activeConnection.missingEnvKeys.join(', ')}
                      </code>{' '}
                      in{' '}
                      <code className="text-[10px]">backend/.env</code> to enable live API uploads.
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                  {activeConnection.limitationsNote}
                </p>
              )}

              <a
                href={activeConnection.webPortalUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-[#14171d] dark:text-slate-200 dark:hover:bg-[#1c2029]"
              >
                <span>Open {activeConnection.displayName} Web Drive</span>
                <TileExternalLinkIcon className="h-3.5 w-3.5" />
              </a>
            </div>

            {/* macOS / Browser Sync Folder Write Bridge (works for iCloud Drive, GDrive Desktop, Dropbox) */}
            <div className="mt-4 space-y-2.5 rounded-md border border-slate-200 bg-slate-50/80 p-3.5 dark:border-white/[0.07] dark:bg-[#0b0d11]">
              <p className="text-xs font-semibold text-slate-800 dark:text-white">
                Direct Mac Sync Folder (iCloud / GDrive / Dropbox)
              </p>
              <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                Grant browser write access to your synced Finder cloud folder (e.g. iCloud Drive,
                Google Drive, or Dropbox folder) to copy selected files directly:
              </p>

              <button
                type="button"
                onClick={() => void handleSelectTargetFolderWrite()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-white/10 dark:bg-[#14171d] dark:text-white dark:hover:bg-[#1c2029]"
              >
                <TileFolderIcon className="h-4 w-4" />
                {authorizedTargetDir
                  ? `Target Folder: ${authorizedTargetDir.name}`
                  : 'Authorize Cloud Sync Folder'}
              </button>

              {authorizedTargetDir && (
                <button
                  type="button"
                  disabled={uploadStatus.busy || selectedFiles.length === 0}
                  onClick={() => void handleSaveToAuthorizedFolder()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                >
                  <TileUploadIcon className="h-4 w-4" />
                  Copy {selectedFiles.length} File{selectedFiles.length === 1 ? '' : 's'} to{' '}
                  {authorizedTargetDir.name}
                </button>
              )}
            </div>

            {/* Live Progress / Status / Honest Error Alert */}
            {uploadStatus.busy && (
              <div className="mt-3 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <TileRefreshIcon className="h-3.5 w-3.5 animate-spin" />
                    Transferring...
                  </span>
                  <span>{uploadStatus.progress}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-sm bg-slate-200 dark:bg-white/10">
                  <div
                    className="h-full bg-[#00B8F4] transition-all"
                    style={{ width: `${uploadStatus.progress}%` }}
                  />
                </div>
              </div>
            )}

            {uploadStatus.message && !uploadStatus.error && (
              <div className="mt-3 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-700 dark:text-emerald-300">
                {uploadStatus.message}
              </div>
            )}

            {uploadStatus.error && (
              <div
                role="alert"
                className="mt-3 rounded-md border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-800 dark:text-amber-300"
              >
                <p>{uploadStatus.error}</p>
                {uploadStatus.missingKeys && uploadStatus.missingKeys.length > 0 && (
                  <p className="mt-1">
                    Configure in <code>backend/.env</code>:{' '}
                    <code>{uploadStatus.missingKeys.join(', ')}</code>
                  </p>
                )}
              </div>
            )}
          </div>

          {activeConnection.connected && (
            <div className="rounded-md border border-slate-200 bg-white p-4 dark:border-white/[0.06] dark:bg-[#13161d]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-slate-900 dark:text-white">
                  Remote Explorer · {activeConnection.displayName}
                </h3>
                {remoteFolderStack.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setRemoteFolderStack((prev) => prev.slice(0, -1))}
                    className="text-[11px] font-medium text-sky-500 hover:underline"
                  >
                    ← Back
                  </button>
                )}
              </div>

              <div className="mt-2.5 flex gap-1.5">
                <input
                  type="text"
                  value={newRemoteFolderName}
                  onChange={(e) => setNewRemoteFolderName(e.target.value)}
                  placeholder="New remote folder..."
                  autoComplete="off"
                  className="min-w-0 flex-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] dark:border-white/10 dark:bg-[#0b0d11] dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => void handleCreateRemoteFolder()}
                  className="rounded-md bg-[#2563eb] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-blue-500"
                >
                  Create
                </button>
              </div>

              <div className="mt-2 flex gap-1.5">
                <input
                  type="text"
                  role="searchbox"
                  value={remoteSearchTerm}
                  onChange={(e) => setRemoteSearchTerm(e.target.value)}
                  placeholder="Search remote..."
                  autoComplete="off"
                  className="min-w-0 flex-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] dark:border-white/10 dark:bg-[#0b0d11] dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => void reloadRemoteItems(targetProvider, remoteSearchTerm)}
                  className="rounded-md border border-slate-200 px-2.5 py-1 text-[11px] font-medium dark:border-white/10 dark:text-slate-200"
                >
                  Find
                </button>
              </div>

              {remoteLoading ? (
                <p className="mt-3 text-[11px] text-slate-500">Loading remote entries...</p>
              ) : remoteItems.length === 0 ? (
                <p className="mt-3 text-[11px] text-slate-500">No items in this cloud folder.</p>
              ) : (
                <ul className="mt-3 max-h-64 space-y-2 overflow-y-auto text-xs">
                  {remoteItems.map((rf) => (
                    <li
                      key={rf.id}
                      className="flex items-center justify-between gap-2 rounded-sm border border-slate-100 px-2 py-1.5 dark:border-white/[0.05]"
                    >
                      {rf.isFolder ? (
                        <button
                          type="button"
                          onClick={() =>
                            setRemoteFolderStack((prev) => [...prev, { id: rf.id, name: rf.name }])
                          }
                          className="inline-flex min-w-0 items-center gap-1.5 truncate font-medium text-sky-600 hover:underline dark:text-[#00B8F4]"
                        >
                          <TileFolderIcon className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{rf.name}</span>
                        </button>
                      ) : (
                        <span className="truncate text-slate-800 dark:text-slate-200">
                          {rf.name}
                        </span>
                      )}

                      <div className="flex shrink-0 items-center gap-1.5 text-[10px]">
                        {!rf.isFolder && (
                          <a
                            href={cloudService.getDownloadUrl(targetProvider, rf.id)}
                            className="text-sky-500 hover:underline"
                          >
                            DL
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleRenameRemoteFile(rf)}
                          className="text-slate-500 hover:text-slate-800 dark:hover:text-white"
                        >
                          Rename
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteRemoteFile(rf)}
                          className="text-rose-500 hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="text-center">
            <Link to="/clouds" className="text-xs font-medium text-sky-500 hover:underline">
              Manage All Cloud OAuth Connections →
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
