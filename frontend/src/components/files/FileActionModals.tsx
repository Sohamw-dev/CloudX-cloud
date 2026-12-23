import { X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useDialogA11y } from '../../hooks/useDialogA11y';
import type { CloudProviderKey } from '../../types/cloudx';
import { resolvePreviewKind } from '../../utils/filePreview';
import { formatBytes, getProviderLabel } from '../../utils/format';
import { TileAlertIcon, TileExternalLinkIcon, TileUploadIcon } from '../common/AppIcons';
import { ProviderBrandIcon } from '../common/ProviderIcons';

export interface PreviewTarget {
  id: string;
  name: string;
  size: number;
  mimeType: string;
  modifiedAt: string;
  providerKey?: CloudProviderKey;
  checksum?: string;
  webViewUrl?: string;
  objectUrl?: string;
  textSnippet?: string;
}

export function RenameFileModal({
  isOpen,
  initialName,
  busy,
  onClose,
  onConfirm,
}: {
  isOpen: boolean;
  initialName: string;
  busy?: boolean;
  onClose: () => void;
  onConfirm: (nextName: string) => Promise<void>;
}) {
  const [name, setName] = useState(initialName);
  const panelRef = useDialogA11y<HTMLDivElement>({ onClose, active: isOpen });

  useEffect(() => {
    setName(initialName);
  }, [initialName, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || trimmed === initialName) return;
    await onConfirm(trimmed);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="rename-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className="w-full max-w-md rounded-md border border-slate-200 bg-white p-5 shadow-xl outline-none dark:border-white/10 dark:bg-[#13161d]"
      >
        <div className="flex items-center justify-between">
          <h2 id="rename-modal-title" className="text-base font-semibold text-slate-900 dark:text-white">
            Rename Item
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close rename modal"
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-4">
          <div>
            <label htmlFor="rename-input" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              New file or folder name
            </label>
            <input
              id="rename-input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
              required
              autoComplete="off"
              className="mt-1.5 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1a73e8] dark:border-white/15 dark:bg-[#0b0d11] dark:text-white"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy || !name.trim() || name.trim() === initialName}
              className="rounded-md bg-[#2563eb] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
            >
              {busy ? 'Saving...' : 'Save Name'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function DeleteConfirmModal({
  isOpen,
  fileName,
  providerKey,
  busy,
  onClose,
  onConfirm,
}: {
  isOpen: boolean;
  fileName: string;
  providerKey: CloudProviderKey;
  busy?: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}) {
  const panelRef = useDialogA11y<HTMLDivElement>({ onClose, active: isOpen });

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className="w-full max-w-md rounded-md border border-slate-200 bg-white p-5 shadow-xl outline-none dark:border-white/10 dark:bg-[#13161d]"
      >
        <div className="flex items-start gap-3">
          <TileAlertIcon className="mt-0.5 h-6 w-6 shrink-0" />
          <div className="flex-1">
            <h2 id="delete-modal-title" className="text-base font-semibold text-slate-900 dark:text-white">
              Confirm Cloud File Deletion
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Delete <strong>{fileName}</strong> from{' '}
              <strong>{getProviderLabel(providerKey)}</strong>? This action runs directly against
              your authorized cloud provider account.
            </p>
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void onConfirm()}
            className="rounded-md bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
          >
            {busy ? 'Deleting...' : 'Delete File'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function FilePreviewDetailsModal({
  target,
  onClose,
  onDownload,
}: {
  target: PreviewTarget | null;
  onClose: () => void;
  onDownload?: () => void;
}) {
  const panelRef = useDialogA11y<HTMLDivElement>({ onClose, active: Boolean(target) });

  if (!target) return null;

  const previewKind = resolvePreviewKind(target.mimeType, target.name);
  const hasBlobPreview = Boolean(target.objectUrl) && previewKind !== 'text';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="preview-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className="w-full max-w-2xl rounded-md border border-slate-200 bg-white p-5 shadow-2xl outline-none dark:border-white/10 dark:bg-[#13161d]"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3 dark:border-white/10">
          <div className="flex min-w-0 items-center gap-2.5">
            {target.providerKey && (
              <ProviderBrandIcon providerKey={target.providerKey} className="h-5 w-5 shrink-0" />
            )}
            <div className="min-w-0">
              <h2
                id="preview-modal-title"
                className="truncate text-base font-semibold text-slate-900 dark:text-white"
              >
                {target.name}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {target.providerKey ? getProviderLabel(target.providerKey) : 'Local Folder'} ·{' '}
                {formatBytes(target.size)} · {target.mimeType}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close file details"
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3">
          {hasBlobPreview && previewKind === 'image' && (
            <div className="flex justify-center rounded-md border border-slate-200 bg-slate-50 p-3 dark:border-white/10 dark:bg-[#0b0d11]">
              <img
                src={target.objectUrl}
                alt={target.name}
                className="max-h-72 rounded object-contain"
              />
            </div>
          )}

          {hasBlobPreview && previewKind === 'video' && (
            <video
              src={target.objectUrl}
              controls
              preload="metadata"
              aria-label={`Video preview of ${target.name}`}
              className="max-h-72 w-full rounded-md bg-black"
            />
          )}

          {hasBlobPreview && previewKind === 'audio' && (
            <audio
              src={target.objectUrl}
              controls
              preload="metadata"
              aria-label={`Audio preview of ${target.name}`}
              className="w-full"
            />
          )}

          {hasBlobPreview && previewKind === 'pdf' && (
            <iframe
              src={target.objectUrl}
              title={`PDF preview of ${target.name}`}
              className="h-72 w-full rounded-md border border-slate-200 dark:border-white/10"
            />
          )}

          {previewKind !== 'none' && !hasBlobPreview && target.textSnippet === undefined && (
            <p className="rounded-md border border-dashed border-slate-200 px-3 py-2 text-xs text-slate-500 dark:border-white/10 dark:text-slate-400">
              Inline preview is unavailable for this file size. Download it or open it in the
              provider.
            </p>
          )}

          {target.textSnippet !== undefined && (
            <pre className="max-h-64 overflow-auto rounded-md border border-slate-200 bg-slate-50 p-3 text-xs text-slate-800 dark:border-white/10 dark:bg-[#0b0d11] dark:text-slate-200">
              {target.textSnippet}
            </pre>
          )}

          <dl className="grid grid-cols-2 gap-3 rounded-md border border-slate-200 p-3 text-xs dark:border-white/10">
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Modified</dt>
              <dd className="mt-0.5 font-medium text-slate-900 dark:text-white">
                {new Date(target.modifiedAt).toLocaleString()}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Checksum</dt>
              <dd className="mt-0.5 truncate font-mono text-[11px] text-slate-700 dark:text-slate-300">
                {target.checksum || 'Not exposed by provider'}
              </dd>
            </div>
          </dl>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
          {target.webViewUrl && (
            <a
              href={target.webViewUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:text-slate-200"
            >
              <span>Open in Cloud</span>
              <TileExternalLinkIcon className="h-3.5 w-3.5" />
            </a>
          )}
          {onDownload && (
            <button
              type="button"
              onClick={onDownload}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#2563eb] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-500"
            >
              <TileUploadIcon className="h-3.5 w-3.5 rotate-180" />
              <span>Download</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
