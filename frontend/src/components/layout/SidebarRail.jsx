import { Activity, BookOpen, Cloud, Menu, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { WORKSPACE_AVATARS } from '../../data/devPreviewData.js';
import { CloudXLogoMark } from '../common/ProviderIcons.jsx';
import { ThemeToggle } from '../common/ThemeToggle.jsx';

const API_DOCS_URL = import.meta.env.VITE_API_DOCS_URL || 'http://localhost:5001/api/docs';

export function SidebarRail() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      {/* Desktop Vertical Rail matching the reference UI */}
      <aside
        aria-label="Workspace rail"
        className="hidden w-[76px] shrink-0 flex-col items-center justify-between border-r border-slate-200/80 bg-white py-5 md:flex dark:border-white/[0.06] dark:bg-[#0e1015]"
      >
        <div className="flex flex-col items-center gap-6">
          <Link
            to="/"
            aria-label="CloudFusion AI Home"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-900 transition hover:opacity-80 dark:text-white"
          >
            <CloudXLogoMark className="h-8 w-8" />
          </Link>

          <div className="flex flex-col items-center gap-3 rounded-full border border-slate-200 bg-slate-100/80 p-2 dark:border-white/[0.06] dark:bg-[#14171d]">
            <NavLink
              to="/"
              end
              aria-label="Personal Clouds Overview"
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
                title={`Workspace Profile ${avatar.initials} (Sample)`}
                className={`flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br text-xs font-bold text-white ring-2 ring-white dark:ring-[#14171d] ${avatar.gradient}`}
              >
                {avatar.initials}
              </span>
            ))}

            <Link
              to="/architecture"
              title="Inspect Cloud Provider Roadmap"
              aria-label="Inspect Cloud Provider Roadmap"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-200 text-slate-700 transition hover:bg-slate-300 dark:bg-[#1d212b] dark:text-slate-200 dark:hover:bg-[#272d3a]"
            >
              <Plus className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <div className="flex flex-col items-center gap-2.5">
          <NavLink
            to="/architecture"
            aria-label="System Architecture and Readiness"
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
            title="Swagger API Docs"
            aria-label="Swagger API Docs"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-slate-100 text-slate-600 transition hover:text-slate-900 dark:border-white/[0.08] dark:bg-[#14171d] dark:text-slate-400 dark:hover:text-white"
          >
            <BookOpen className="h-4 w-4" />
          </a>
        </div>
      </aside>

      {/* Mobile Compact Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 px-4 py-3 backdrop-blur md:hidden dark:border-white/[0.06] dark:bg-[#0e1015]/95">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 text-slate-900 dark:text-white">
            <CloudXLogoMark className="h-7 w-7" />
            <span className="text-sm font-bold">CloudFusion AI</span>
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="rounded-lg border border-slate-200 p-2 text-slate-700 dark:border-white/10 dark:text-slate-200"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <nav aria-label="Mobile navigation" className="mt-3 flex flex-col gap-1 border-t border-slate-200 pt-2 dark:border-white/10">
            <NavLink
              to="/"
              end
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/5"
            >
              Personal Clouds Overview
            </NavLink>
            <NavLink
              to="/architecture"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/5"
            >
              Architecture &amp; Readiness
            </NavLink>
            <a
              href={API_DOCS_URL}
              target="_blank"
              rel="noreferrer"
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/5"
            >
              Swagger API Docs
            </a>
          </nav>
        )}
      </header>
    </>
  );
}
