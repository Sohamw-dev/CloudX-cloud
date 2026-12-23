import { ChevronDown, ChevronRight, Menu, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  AppIconTile,
  TileAiRadarIcon,
  TileAnalyticsBarIcon,
  TileArchitecturePulseIcon,
  TileCloudIcon,
  TileDocsNoteIcon,
  TileFolderIcon,
  TileOverviewIcon,
  TilePlusIcon,
  TileRecentListIcon,
  TileSearchLensIcon,
  TileSharedUsersIcon,
  TileSignInIcon,
  TileSignOutIcon,
  TileStarredIcon,
  TileUploadIcon,
} from '../components/common/AppIcons';
import { AuthModal } from '../components/common/AuthModal';
import { CommandPalette } from '../components/common/CommandPalette';
import { CloudXBrandLockup, ProviderBrandIcon } from '../components/common/ProviderIcons';
import { ThemeToggle } from '../components/common/ThemeToggle';
import { useAuth } from '../hooks/useAuth';
import { cloudService } from '../services/cloudService';
import type { CloudConnectionStatus } from '../types/cloudx';
import { formatBytes } from '../utils/format';

const API_DOCS_URL = import.meta.env.VITE_API_DOCS_URL || 'http://localhost:5001/api/docs';

export function MainLayout({ children }: { children: ReactNode }) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [newMenuOpen, setNewMenuOpen] = useState(false);
  const [filesExpanded, setFilesExpanded] = useState(true);
  const [cloudsExpanded, setCloudsExpanded] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [sidebarConnections, setSidebarConnections] = useState<CloudConnectionStatus[]>([]);
  const newMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    cloudService
      .getConnections()
      .then((list) => {
        if (active) setSidebarConnections(list);
      })
      .catch(() => {
        // Silent in sidebar so offline state doesn't spam UI
      });
    return () => {
      active = false;
    };
  }, [location.pathname]);

  const connectedClouds = sidebarConnections.filter((c) => c.connected);
  const reportedUsed = connectedClouds.reduce(
    (sum, c) => sum + (c.quota?.reportingStatus === 'reported' && c.quota.usedBytes ? c.quota.usedBytes : 0),
    0
  );
  const reportedTotal = connectedClouds.reduce(
    (sum, c) => sum + (c.quota?.reportingStatus === 'reported' && c.quota.totalBytes ? c.quota.totalBytes : 0),
    0
  );
  const sidebarFillPct =
    reportedTotal > 0 ? Math.min(100, Math.round((reportedUsed / reportedTotal) * 100)) : 0;

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (newMenuRef.current && !newMenuRef.current.contains(event.target as Node)) {
        setNewMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const pillClass = (active: boolean) =>
    `group flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-[14px] transition ${
      active
        ? 'font-semibold text-[#1e1919] dark:bg-white/[0.08] dark:text-white'
        : 'text-[#57534e] hover:bg-[#f4f2ee] hover:text-[#1e1919] dark:text-slate-300 dark:hover:bg-white/[0.05]'
    }`;

  const currentFilesTab = new URLSearchParams(location.search).get('tab');

  const closePalette = useCallback(() => setPaletteOpen(false), []);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen((current) => !current);
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  const renderSidebarContent = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col justify-between px-3 py-4 select-none">
      <div>
        {/* Top CloudX Logo & Wordmark */}
        <div className="px-2 pb-4">
          <Link
            to="/"
            onClick={onNavigate}
            aria-label="CloudX – Multi-Cloud Platform Home"
            className="inline-flex items-center transition hover:opacity-90"
          >
            <CloudXBrandLockup iconClassName="h-11 w-11" textClassName="text-[34px] leading-none" />
          </Link>
        </div>

        {/* Google Drive–style "+ New" Action Button */}
        <div ref={newMenuRef} className="relative mb-4 px-1">
          <button
            type="button"
            onClick={() => setNewMenuOpen((prev) => !prev)}
            aria-expanded={newMenuOpen}
            className="inline-flex items-center gap-3 rounded-md border border-slate-200/80 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 shadow-[0_1px_3px_rgba(0,0,0,0.12),0_4px_10px_rgba(0,0,0,0.08)] transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-sky-500 dark:border-white/10 dark:bg-[#1a1f29] dark:text-white dark:hover:bg-[#222836]"
          >
            <AppIconTile size="sm">
              <TilePlusIcon className="h-6 w-6" />
            </AppIconTile>
            <span>New</span>
          </button>

          {newMenuOpen && (
            <div
              role="menu"
              className="absolute top-full left-1 z-40 mt-2 w-64 rounded-md border border-slate-200 bg-white p-1.5 shadow-xl dark:border-white/10 dark:bg-[#181c24]"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setNewMenuOpen(false);
                  onNavigate?.();
                  navigate('/clouds');
                }}
                className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/10"
              >
                <AppIconTile size="xs">
                  <TileCloudIcon className="h-5 w-5" />
                </AppIconTile>
                <span>Connect Cloud Account</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setNewMenuOpen(false);
                  onNavigate?.();
                  navigate('/architecture');
                }}
                className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/10"
              >
                <AppIconTile size="xs">
                  <TileArchitecturePulseIcon className="h-5 w-5" />
                </AppIconTile>
                <span>Inspect System Status</span>
              </button>
              <div className="my-1 border-t border-slate-100 dark:border-white/10" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setNewMenuOpen(false);
                  onNavigate?.();
                  navigate('/files?action=open-folder');
                }}
                className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/10"
              >
                <AppIconTile size="xs">
                  <TileFolderIcon className="h-5 w-5" />
                </AppIconTile>
                <span>Open Folder Workspace</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setNewMenuOpen(false);
                  onNavigate?.();
                  navigate('/files?action=select-files');
                }}
                className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/10"
              >
                <AppIconTile size="xs">
                  <TileUploadIcon className="h-5 w-5" />
                </AppIconTile>
                <span>Upload Files to Clouds</span>
              </button>
            </div>
          )}
        </div>

        {/* Navigation Groups matching Dropbox minimal icon hierarchy */}
        <nav aria-label="Primary navigation" className="space-y-3.5">
          {/* Group 1: Overview & AI Assistant */}
          <div className="space-y-0.5 pl-5">
            <NavLink
              to="/"
              end
              onClick={onNavigate}
              className={({ isActive }) => pillClass(isActive)}
            >
              {({ isActive }) => (
                <>
                  <AppIconTile size="sm" variant="nav" active={isActive}>
                    <TileOverviewIcon active={isActive} className="h-6 w-6" />
                  </AppIconTile>
                  <span>Overview</span>
                </>
              )}
            </NavLink>
            <NavLink
              to="/ai"
              onClick={onNavigate}
              className={({ isActive }) => pillClass(isActive)}
            >
              {({ isActive }) => (
                <>
                  <AppIconTile size="sm" variant="nav" active={isActive}>
                    <TileAiRadarIcon active={isActive} className="h-6 w-6" />
                  </AppIconTile>
                  <span>AI Assistant</span>
                </>
              )}
            </NavLink>
          </div>

          {/* Group 2: Expandable My Files & Connected Clouds */}
          <div className="space-y-0.5">
            <div>
              <div className="flex items-center">
                <button
                  type="button"
                  aria-label="Toggle My Files providers"
                  onClick={() => setFilesExpanded((prev) => !prev)}
                  className="mr-0.5 flex h-6 w-5 items-center justify-center rounded text-slate-500 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-white/10"
                >
                  {filesExpanded ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                </button>
                <NavLink
                  to="/files"
                  onClick={onNavigate}
                  className={({ isActive }) => pillClass(isActive && !currentFilesTab)}
                >
                  {({ isActive }) => (
                    <>
                      <AppIconTile size="sm" variant="nav" active={isActive && !currentFilesTab}>
                        <TileFolderIcon active={isActive && !currentFilesTab} className="h-6 w-6" />
                      </AppIconTile>
                      <span>My Files</span>
                    </>
                  )}
                </NavLink>
              </div>
              {filesExpanded && (
                <div className="mt-0.5 ml-6 space-y-0.5 border-l border-slate-200 pl-2.5 dark:border-white/10">
                  {(['google_drive', 'onedrive', 'dropbox', 'icloud'] as const).map((key) => (
                    <Link
                      key={key}
                      to={`/files?provider=${key}`}
                      onClick={onNavigate}
                      className="flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-[#f4f2ee] hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.06]"
                    >
                      <ProviderBrandIcon providerKey={key} className="h-5 w-5" />
                      <span>
                        {key === 'google_drive'
                          ? 'Google Drive'
                          : key === 'onedrive'
                            ? 'OneDrive'
                            : key === 'dropbox'
                              ? 'Dropbox'
                              : 'iCloud'}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center">
                <button
                  type="button"
                  aria-label="Toggle Connected Clouds list"
                  onClick={() => setCloudsExpanded((prev) => !prev)}
                  className="mr-0.5 flex h-6 w-5 items-center justify-center rounded text-slate-500 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-white/10"
                >
                  {cloudsExpanded ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                </button>
                <NavLink
                  to="/clouds"
                  onClick={onNavigate}
                  className={({ isActive }) => pillClass(isActive)}
                >
                  {({ isActive }) => (
                    <>
                      <AppIconTile size="sm" variant="nav" active={isActive}>
                        <TileCloudIcon active={isActive} className="h-6 w-6" />
                      </AppIconTile>
                      <span>Connected Clouds</span>
                    </>
                  )}
                </NavLink>
              </div>
              {cloudsExpanded && (
                <div className="mt-0.5 ml-6 space-y-0.5 border-l border-slate-200 pl-2.5 text-xs font-medium text-slate-500 dark:border-white/10 dark:text-slate-400">
                  {(['google_drive', 'onedrive', 'dropbox', 'icloud'] as const).map((key) => (
                    <Link
                      key={key}
                      to="/clouds"
                      onClick={onNavigate}
                      className="flex items-center gap-2.5 rounded-md px-2.5 py-1.5 hover:bg-[#f4f2ee] hover:text-slate-900 dark:hover:bg-white/[0.06]"
                    >
                      <ProviderBrandIcon providerKey={key} className="h-5 w-5" />
                      <span>
                        {key === 'google_drive'
                          ? 'Google Drive'
                          : key === 'onedrive'
                            ? 'OneDrive'
                            : key === 'dropbox'
                              ? 'Dropbox'
                              : 'iCloud'}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Group 3: Shared, Recent, Starred */}
          <div className="space-y-0.5 pl-5">
            <Link
              to="/files?tab=shared"
              onClick={onNavigate}
              className={pillClass(
                location.pathname === '/files' && currentFilesTab === 'shared'
              )}
            >
              <AppIconTile
                size="sm"
                variant="nav"
                active={location.pathname === '/files' && currentFilesTab === 'shared'}
              >
                <TileSharedUsersIcon
                  active={location.pathname === '/files' && currentFilesTab === 'shared'}
                  className="h-6 w-6"
                />
              </AppIconTile>
              <span>Shared with me</span>
            </Link>
            <Link
              to="/files?tab=recent"
              onClick={onNavigate}
              className={pillClass(
                location.pathname === '/files' && currentFilesTab === 'recent'
              )}
            >
              <AppIconTile
                size="sm"
                variant="nav"
                active={location.pathname === '/files' && currentFilesTab === 'recent'}
              >
                <TileRecentListIcon
                  active={location.pathname === '/files' && currentFilesTab === 'recent'}
                  className="h-6 w-6"
                />
              </AppIconTile>
              <span>Recent</span>
            </Link>
            <Link
              to="/files?tab=starred"
              onClick={onNavigate}
              className={pillClass(
                location.pathname === '/files' && currentFilesTab === 'starred'
              )}
            >
              <AppIconTile
                size="sm"
                variant="nav"
                active={location.pathname === '/files' && currentFilesTab === 'starred'}
              >
                <TileStarredIcon
                  active={location.pathname === '/files' && currentFilesTab === 'starred'}
                  className="h-6 w-6"
                />
              </AppIconTile>
              <span>Starred</span>
            </Link>
          </div>

          {/* Group 4: Architecture & API Documentation */}
          <div className="space-y-0.5 pl-5">
            <NavLink
              to="/architecture"
              onClick={onNavigate}
              className={({ isActive }) => pillClass(isActive)}
            >
              {({ isActive }) => (
                <>
                  <AppIconTile size="sm" variant="nav" active={isActive}>
                    <TileArchitecturePulseIcon active={isActive} className="h-6 w-6" />
                  </AppIconTile>
                  <span>Architecture &amp; Status</span>
                </>
              )}
            </NavLink>
            <a
              href={API_DOCS_URL}
              target="_blank"
              rel="noreferrer"
              className={pillClass(false)}
            >
              <AppIconTile size="sm" variant="nav">
                <TileDocsNoteIcon className="h-6 w-6" />
              </AppIconTile>
              <span>API Documentation</span>
            </a>
          </div>
        </nav>
      </div>

      {/* Bottom Storage & Workspace Controls Footer */}
      <div className="mt-4 space-y-3 pt-3">
        <div className="pl-5">
          <NavLink
            to="/analytics"
            onClick={onNavigate}
            className={({ isActive }) => pillClass(isActive)}
          >
            {({ isActive }) => (
              <>
                <AppIconTile size="sm" variant="nav" active={isActive}>
                  <TileAnalyticsBarIcon active={isActive} className="h-6 w-6" />
                </AppIconTile>
                <span>Storage Analytics</span>
              </>
            )}
          </NavLink>
        </div>

        <div className="space-y-2 px-4">
          <div className="h-1 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
            <div
              className="h-full rounded-full bg-[#1a73e8] transition-all duration-300 dark:bg-[#00B8F4]"
              style={{ width: `${sidebarFillPct}%` }}
            />
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {connectedClouds.length > 0
              ? reportedTotal > 0
                ? `${formatBytes(reportedUsed)} of ${formatBytes(reportedTotal)} · ${connectedClouds.length} cloud${connectedClouds.length === 1 ? '' : 's'}`
                : `${connectedClouds.length} cloud${connectedClouds.length === 1 ? '' : 's'} connected`
              : '0 clouds connected · Per provider'}
          </p>
          <Link
            to="/clouds"
            onClick={onNavigate}
            className="inline-flex w-full items-center justify-center rounded-md border border-slate-300 bg-transparent px-4 py-1.5 text-xs font-medium text-[#0b57d0] transition hover:bg-sky-50 dark:border-white/20 dark:text-[#7cacf8] dark:hover:bg-white/[0.06]"
          >
            Connect clouds
          </Link>
        </div>

        {/* Appearance & Workspace Account */}
        <div className="space-y-1.5 border-t border-slate-200/80 px-2 pt-3 dark:border-white/[0.08]">
          <ThemeToggle variant="sidebar" />

          {user ? (
            <div className="flex items-center justify-between gap-2 rounded-md border border-slate-200/90 bg-slate-50/70 px-2.5 py-2 dark:border-white/[0.08] dark:bg-[#13161d]">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-slate-900 text-xs font-semibold text-white dark:bg-[#1a73e8]">
                  {user.name.trim().charAt(0).toUpperCase() || 'U'}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                    {user.name}
                  </p>
                  <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                    {user.email}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void signOut()}
                aria-label="Sign out"
                title="Sign out"
                className="shrink-0 rounded-md p-1.5 text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <TileSignOutIcon className="h-5 w-5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                onNavigate?.();
                setAuthModalOpen(true);
              }}
              className="flex w-full items-center justify-between rounded-md border border-slate-200 bg-white px-2.5 py-2 text-left transition hover:border-slate-300 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-sky-500 dark:border-white/[0.08] dark:bg-[#13161d] dark:hover:border-white/15 dark:hover:bg-[#191d26]"
            >
              <span className="inline-flex items-center gap-2.5">
                <AppIconTile size="sm">
                  <TileSignInIcon className="h-6 w-6" />
                </AppIconTile>
                <span className="text-[13.5px] font-semibold text-slate-900 dark:text-white">
                  Sign in
                </span>
              </span>
              <ChevronRight className="h-5 w-5 text-slate-400 dark:text-slate-500" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-white text-slate-900 dark:bg-[#0b0d11] dark:text-slate-100">
      {/* Desktop Google Drive-style Left Sidebar */}
      <aside
        aria-label="Primary sidebar"
        className="hidden w-[256px] shrink-0 border-r border-slate-200/80 bg-white md:block dark:border-white/[0.06] dark:bg-[#0e1015]"
      >
        <div className="sticky top-0 h-screen overflow-y-auto">{renderSidebarContent()}</div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-[264px] overflow-y-auto bg-white shadow-2xl dark:bg-[#0e1015]">
            <div className="flex justify-end px-3 pt-3">
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {renderSidebarContent(() => setMobileOpen(false))}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean Google Drive-style Top Search Bar */}
        <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white px-4 py-2.5 sm:px-7 dark:border-white/[0.05] dark:bg-[#0b0d11]/90">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-md border border-slate-200 p-2 text-slate-700 md:hidden dark:border-white/10 dark:text-slate-200"
            >
              <Menu className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Search in CloudX"
              aria-haspopup="dialog"
              className="group relative flex w-full max-w-2xl items-center gap-2.5 rounded-md border border-slate-200/80 bg-[#f1f3f4] py-2 pr-3 pl-11 text-left text-sm text-slate-500 transition hover:bg-white hover:shadow-xs focus:border-slate-300 focus:bg-white focus:shadow-xs focus:outline-none dark:border-white/[0.06] dark:bg-[#14171d] dark:text-slate-400 dark:hover:bg-[#181c24] dark:focus:border-sky-500/60"
            >
              <TileSearchLensIcon className="pointer-events-none absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
              <span className="flex-1 truncate">Search in CloudX</span>
              <kbd className="hidden shrink-0 items-center gap-0.5 rounded border border-slate-300/70 bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-500 sm:flex dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-400">
                <span aria-hidden="true">⌘</span>K
              </kbd>
            </button>
          </div>
        </header>

        <main className="animate-cloudx-workspace mx-auto w-full max-w-[1560px] flex-1 px-5 py-7 sm:px-9">
          {children}
        </main>
      </div>

      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />
      <CommandPalette open={paletteOpen} onClose={closePalette} />
    </div>
  );
}
