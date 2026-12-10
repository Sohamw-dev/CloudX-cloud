import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AppIconTile,
  TileGridIcon,
  TileListIcon,
  TileSearchLensIcon,
  TileUploadIcon,
} from '../components/common/AppIcons';
import { ProviderBrandIcon } from '../components/common/ProviderIcons';

const TAB_TITLES: Record<string, string> = {
  shared: 'Shared with me',
  recent: 'Recent Files',
  starred: 'Starred Files',
};

export function FilesPage() {
  const [searchParams] = useSearchParams();
  const activeTab = searchParams.get('tab');
  const initialProvider = searchParams.get('provider') || 'all';
  const initialQuery = searchParams.get('q') || '';

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [providerFilter, setProviderFilter] = useState(initialProvider);
  const [searchQuery, setSearchQuery] = useState(initialQuery);

  const pageTitle = (activeTab && TAB_TITLES[activeTab]) || 'My Files';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {pageTitle}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Unified explorer across Google Drive, Microsoft OneDrive, and Dropbox.
          </p>
        </div>

        <button
          type="button"
          disabled
          title="Available after Phase 2–3 OAuth provider connections"
          className="inline-flex items-center gap-2 rounded-md bg-[#2563eb]/50 px-4 py-2 text-sm font-semibold text-white cursor-not-allowed"
        >
          <AppIconTile size="xs">
            <TileUploadIcon className="h-3.5 w-3.5" />
          </AppIconTile>
          Upload File (Phase 3)
        </button>
      </div>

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

        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'google_drive', 'onedrive', 'dropbox', 'icloud'] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setProviderFilter(key)}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
                providerFilter === key
                  ? 'bg-[#2563eb] text-white'
                  : 'bg-slate-100 text-slate-600 dark:bg-white/5 dark:text-slate-300'
              }`}
            >
              {key !== 'all' && <ProviderBrandIcon providerKey={key} className="h-3.5 w-3.5" />}
              <span>
                {key === 'all'
                  ? 'All Providers'
                  : key === 'google_drive'
                    ? 'Google Drive'
                    : key === 'onedrive'
                      ? 'OneDrive'
                      : key === 'dropbox'
                        ? 'Dropbox'
                        : 'iCloud'}
              </span>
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

      <div className="rounded-md border border-dashed border-slate-300 bg-white p-10 text-center dark:border-white/10 dark:bg-[#14171d]">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          No Cloud Accounts Connected Yet
        </h2>
        <p className="mx-auto mt-2 max-w-lg text-sm text-slate-600 dark:text-slate-300">
          CloudX never fabricates file listings or stores your cloud files inside MongoDB. Connect
          Google Drive, OneDrive, or Dropbox via OAuth 2.0 in Phase 2–3 to browse and manage live
          files.
        </p>
        <Link
          to="/clouds"
          className="mt-5 inline-flex rounded-md bg-[#2563eb] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500"
        >
          Inspect Connected Clouds Status
        </Link>
      </div>
    </div>
  );
}
