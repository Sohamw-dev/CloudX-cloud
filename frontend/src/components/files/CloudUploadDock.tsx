import { useState } from 'react';
import { PROVIDER_FREE_TIERS } from '../../data/devPreviewData';
import type {
  CloudConnectionStatus,
  CloudProviderKey,
  FileActivityRecord,
} from '../../types/cloudx';
import type { DirectoryHandleLike, LocalFolderItem } from '../../utils/folderAccess';
import { formatBytes } from '../../utils/format';
import {
  TileExternalLinkIcon,
  TileFolderIcon,
  TileKeyOAuthIcon,
  TileRefreshIcon,
  TileUploadIcon,
} from '../common/AppIcons';
import { ProviderBrandIcon } from '../common/ProviderIcons';
import { StatusBadge } from '../common/StatusBadge';

export interface UploadJobStatus {
  fileId: string;
  fileName: string;
  size: number;
  status: 'queued' | 'uploading' | 'completed' | 'failed';
  progress: number;
  retries: number;
  error?: string;
}

export function CloudUploadDock({
  connections,
  targetProvider,
  onSelectProvider,
  activeConnection,
  remotePathInput,
  onChangeRemotePath,
  selectedFiles,
  authorizedTargetDir,
  onSelectTargetFolderWrite,
  onSaveToAuthorizedFolder,
  onAuthorizeProvider,
  onStartUpload,
  onRetryFailed,
  uploadJobs,
  uploadStatus,
  duplicateWarning,
  activityLogs,
}: {
  connections: CloudConnectionStatus[];
  targetProvider: CloudProviderKey;
  onSelectProvider: (key: CloudProviderKey) => void;
  activeConnection: CloudConnectionStatus;
  remotePathInput: string;
  onChangeRemotePath: (val: string) => void;
  selectedFiles: LocalFolderItem[];
  authorizedTargetDir: DirectoryHandleLike | null;
  onSelectTargetFolderWrite: () => void;
  onSaveToAuthorizedFolder: () => void;
  onAuthorizeProvider: () => void;
  onStartUpload: () => void;
  onRetryFailed: () => void;
  uploadJobs: UploadJobStatus[];
  uploadStatus: {
    busy: boolean;
    progress: number;
    message?: string;
    error?: string;
    missingKeys?: string[];
  };
  duplicateWarning: string | null;
  activityLogs: FileActivityRecord[];
}) {
  const [showActivity, setShowActivity] = useState(false);
  const hasFailedJobs = uploadJobs.some((j) => j.status === 'failed');

  return (
    <aside className="space-y-4">
      <div className="rounded-md border border-slate-200 bg-white p-5 dark:border-white/[0.06] dark:bg-[#13161d]">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Smart Multi-Cloud Upload
          </h2>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            {selectedFiles.length} file{selectedFiles.length === 1 ? '' : 's'} staged
          </span>
        </div>

        {/* Provider Selector */}
        <div className="mt-3 grid grid-cols-2 gap-2">
          {connections.map((conn) => {
            const active = targetProvider === conn.providerKey;
            return (
              <button
                key={conn.providerKey}
                type="button"
                onClick={() => onSelectProvider(conn.providerKey)}
                className={`flex items-center gap-2 rounded-md border p-2.5 text-left transition ${
                  active
                    ? 'border-[#00B8F4]/60 bg-sky-500/10 text-slate-900 dark:text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-[#0b0d11] dark:text-slate-300'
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

        <div className="mt-3">
          <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
            Destination Folder Path (optional)
          </label>
          <input
            type="text"
            value={remotePathInput}
            onChange={(e) => onChangeRemotePath(e.target.value)}
            placeholder="e.g. CloudX Uploads"
            autoComplete="off"
            className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 dark:border-white/10 dark:bg-[#0b0d11] dark:text-white"
          />
        </div>

        {/* Direct OAuth Upload Section */}
        <div className="mt-4 space-y-2.5 rounded-md border border-slate-200 bg-slate-50/70 p-3.5 dark:border-white/[0.07] dark:bg-[#0b0d11]">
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

          {duplicateWarning && (
            <div className="rounded-sm border border-amber-500/35 bg-amber-500/10 px-2.5 py-2 text-[11px] text-amber-800 dark:text-amber-300">
              {duplicateWarning}
            </div>
          )}

          {activeConnection.connected ? (
            <button
              type="button"
              disabled={uploadStatus.busy || selectedFiles.length === 0}
              onClick={onStartUpload}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#2563eb] px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-500 disabled:opacity-50"
            >
              <TileUploadIcon className="h-4 w-4" />
              Upload Selected to {activeConnection.displayName}
            </button>
          ) : activeConnection.supportsDirectOAuthUpload ? (
            <div className="space-y-2">
              <button
                type="button"
                onClick={onAuthorizeProvider}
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
                  in <code className="text-[10px]">backend/.env</code> to enable API uploads.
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

        {/* Upload Queue Progress & Retry List */}
        {uploadJobs.length > 0 && (
          <div className="mt-3 space-y-2 rounded-md border border-slate-200 p-3 dark:border-white/10">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                Upload Queue ({uploadJobs.length})
              </span>
              {hasFailedJobs && (
                <button
                  type="button"
                  onClick={onRetryFailed}
                  className="text-[11px] font-semibold text-sky-600 hover:underline dark:text-[#00B8F4]"
                >
                  Retry Failed
                </button>
              )}
            </div>
            <ul className="max-h-36 space-y-1.5 overflow-y-auto text-[11px]">
              {uploadJobs.map((job) => (
                <li key={job.fileId} className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                      {job.fileName}
                    </span>
                    <span
                      className={`shrink-0 font-semibold ${
                        job.status === 'completed'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : job.status === 'failed'
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-sky-600 dark:text-[#00B8F4]'
                      }`}
                    >
                      {job.status === 'uploading'
                        ? `${job.progress}%`
                        : job.status === 'completed'
                          ? 'Done'
                          : job.status === 'failed'
                            ? `Failed${job.retries > 0 ? ` (${job.retries}x)` : ''}`
                            : 'Queued'}
                    </span>
                  </div>
                  <div className="h-1 w-full overflow-hidden rounded-sm bg-slate-200 dark:bg-white/10">
                    <div
                      className={`h-full transition-all ${
                        job.status === 'failed'
                          ? 'bg-rose-500'
                          : job.status === 'completed'
                            ? 'bg-emerald-500'
                            : 'bg-[#00B8F4]'
                      }`}
                      style={{ width: `${job.progress}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Direct Authorized Mac Sync Folder Bridge */}
        <div className="mt-4 space-y-2 rounded-md border border-slate-200 bg-slate-50/70 p-3.5 dark:border-white/[0.07] dark:bg-[#0b0d11]">
          <p className="text-xs font-semibold text-slate-800 dark:text-white">
            Direct Mac Sync Folder (iCloud / GDrive / Dropbox)
          </p>
          <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
            Grant browser write access to your synced Finder cloud folder to save selected files
            directly:
          </p>

          <button
            type="button"
            onClick={onSelectTargetFolderWrite}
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
              onClick={onSaveToAuthorizedFolder}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
            >
              <TileUploadIcon className="h-4 w-4" />
              Copy {selectedFiles.length} File{selectedFiles.length === 1 ? '' : 's'} to{' '}
              {authorizedTargetDir.name}
            </button>
          )}
        </div>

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

      {/* Collapsible Upload & File Activity Audit Feed */}
      <div className="rounded-md border border-slate-200 bg-white p-4 dark:border-white/[0.06] dark:bg-[#13161d]">
        <button
          type="button"
          onClick={() => setShowActivity((prev) => !prev)}
          className="flex w-full items-center justify-between text-left text-xs font-semibold text-slate-900 dark:text-white"
        >
          <span>Recent File Activity ({activityLogs.length})</span>
          <span className="text-[11px] font-medium text-sky-600 dark:text-[#00B8F4]">
            {showActivity ? 'Hide' : 'Show'}
          </span>
        </button>

        {showActivity && (
          <div className="mt-3">
            {activityLogs.length === 0 ? (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                No file uploads or modifications recorded in this session yet.
              </p>
            ) : (
              <ul className="max-h-52 space-y-2 overflow-y-auto text-[11px]">
                {activityLogs.map((log) => (
                  <li
                    key={log.id}
                    className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5 last:border-none dark:border-white/[0.05]"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-800 dark:text-slate-200">
                        {log.fileName}
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">
                        {log.action} {log.size ? `· ${formatBytes(log.size)}` : ''}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 font-semibold uppercase ${
                        log.status === 'failure'
                          ? 'text-rose-500'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {log.status}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
