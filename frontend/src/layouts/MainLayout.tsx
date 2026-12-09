import {
  Activity,
  BarChart3,
  BookOpen,
  Bot,
  Cloud,
  FolderOpen,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Plus,
  X,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { AuthModal } from '../components/common/AuthModal';
import { CloudXLogoMark } from '../components/common/ProviderIcons';
import { ThemeToggle } from '../components/common/ThemeToggle';
import { WORKSPACE_AVATARS } from '../data/devPreviewData';
import { useAuth } from '../hooks/useAuth';

const API_DOCS_URL = import.meta.env.VITE_API_DOCS_URL || 'http://localhost:5001/api/docs';

const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/files', label: 'My Files', icon: FolderOpen, end: false },
  { to: '/clouds', label: 'Connected Clouds', icon: Cloud, end: false },
  { to: '/analytics', label: 'Storage Analytics', icon: BarChart3, end: false },
  { to: '/ai', label: 'AI Assistant', icon: Bot, end: false },
  { to: '/architecture', label: 'Architecture & Status', icon: Activity, end: false },
];

export function MainLayout({ children }: { children: ReactNode }) {
  const { user, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const topLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium whitespace-nowrap transition ${
      isActive
        ? 'bg-[#2563eb] text-white shadow-sm'
        : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white'
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-slate-100 text-slate-900 md:flex-row dark:bg-[#0b0d11] dark:text-slate-100">
      {/* Left Vertical Rail matching reference screenshot */}
      <aside
        aria-label="Workspace rail"
        className="hidden w-[76px] shrink-0 flex-col items-center justify-between border-r border-slate-200/80 bg-white py-5 md:flex dark:border-white/[0.06] dark:bg-[#0e1015]"
      >
        <div className="flex flex-col items-center gap-6">
          <Link to="/" aria-label="CloudX – Multi-Cloud Platform Home">
            <CloudXLogoMark className="h-6 w-6" />
          </Link>

          <div className="flex flex-col items-center gap-3 rounded-full border border-slate-200 bg-slate-100/80 p-2 dark:border-white/[0.06] dark:bg-[#14171d]">
            <NavLink
              to="/"
              end
              title="Overview"
              aria-label="Overview"
              className={({ isActive }) =>
                `flex h-10 w-10 items-center justify-center rounded-full border transition ${
                  isActive
                    ? 'border-sky-400/50 bg-[#1e3a6d] text-sky-300 shadow-[0_0_20px_rgba(37,99,235,0.4)]'
                    : 'border-transparent text-slate-500 hover:bg-white hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white'
                }`
              }
            >
              <Cloud className="h-4 w-4" />
            </NavLink>

            {WORKSPACE_AVATARS.map((avatar) => (
              <span
                key={avatar.id}
                title={`Workspace Profile ${avatar.initials}`}
                className={`flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br text-xs font-bold text-white ring-2 ring-white dark:ring-[#14171d] ${avatar.gradient}`}
              >
                {avatar.initials}
              </span>
            ))}

            <Link
              to="/clouds"
              title="Connect Cloud Providers"
              aria-label="Connect Cloud Providers"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-200 text-slate-700 transition hover:bg-slate-300 dark:bg-[#1d212b] dark:text-slate-200 dark:hover:bg-[#272d3a]"
            >
              <Plus className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <div className="flex flex-col items-center gap-2.5">
          <NavLink
            to="/architecture"
            title="Architecture & Status"
            aria-label="Architecture & Status"
            className={({ isActive }) =>
              `flex h-10 w-10 items-center justify-center rounded-full border transition ${
                isActive
                  ? 'border-sky-400/50 bg-[#1e3a6d] text-sky-300'
                  : 'border-slate-200 bg-slate-100 text-slate-600 hover:text-slate-900 dark:border-white/[0.08] dark:bg-[#14171d] dark:text-slate-400 dark:hover:text-white'
              }`
            }
          >
            <Activity className="h-4 w-4" />
          </NavLink>
          <a
            href={API_DOCS_URL}
            target="_blank"
            rel="noreferrer"
            title="API Documentation"
            aria-label="API Documentation"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-slate-100 text-slate-600 transition hover:text-slate-900 dark:border-white/[0.08] dark:bg-[#14171d] dark:text-slate-400 dark:hover:text-white"
          >
            <BookOpen className="h-4 w-4" />
          </a>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar with Branding & All 7 Navigation Items */}
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 px-4 py-3 backdrop-blur sm:px-7 dark:border-white/[0.06] dark:bg-[#0b0d11]/90">
          <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Link to="/" className="flex items-center gap-2.5 md:hidden">
                <CloudXLogoMark className="h-5 w-5" />
              </Link>
              <div className="leading-tight">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
                    CloudX
                  </span>
                  <span className="hidden rounded-full border border-sky-400/30 bg-sky-500/10 px-2 py-0.5 text-[10px] font-semibold text-sky-600 sm:inline dark:text-sky-300">
                    Multi-Cloud Platform
                  </span>
                </div>
                <p className="hidden text-[11px] text-slate-500 sm:block dark:text-slate-400">
                  One Platform. All Your Clouds.
                </p>
              </div>
            </div>

            <nav
              aria-label="Primary navigation"
              className="hidden items-center gap-1 overflow-x-auto rounded-full border border-slate-200 bg-slate-100/70 p-1 lg:flex dark:border-white/[0.06] dark:bg-[#14171d]"
            >
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink key={item.to} to={item.to} end={item.end} className={topLinkClass}>
                    <Icon className="h-3.5 w-3.5" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
              <a
                href={API_DOCS_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium whitespace-nowrap text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>API Documentation</span>
              </a>
            </nav>

            <div className="flex items-center gap-2">
              <ThemeToggle />

              {user ? (
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-[#14171d] dark:text-slate-200"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{user.name}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#2563eb] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-500"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Sign In</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setMobileOpen((prev) => !prev)}
                aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
                className="rounded-lg border border-slate-200 p-2 text-slate-700 lg:hidden dark:border-white/10 dark:text-slate-200"
              >
                {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {mobileOpen && (
            <nav
              aria-label="Mobile navigation"
              className="mt-3 flex flex-col gap-1 border-t border-slate-200 pt-2 lg:hidden dark:border-white/10"
            >
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/5"
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
              <a
                href={API_DOCS_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/5"
              >
                <BookOpen className="h-4 w-4" />
                <span>API Documentation</span>
              </a>
            </nav>
          )}
        </header>

        <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-6 sm:px-7">
          {children}
        </main>
      </div>

      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />
    </div>
  );
}
