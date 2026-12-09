import { Activity, CloudCog, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { FetchStatus } from '../../hooks/useSystemSnapshot';

export function HeroBanner({
  status,
  onRefresh,
}: {
  status: FetchStatus;
  onRefresh: () => void;
}) {
  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-white/[0.06] dark:bg-[#14171d]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-300">
          <CloudCog className="h-3.5 w-3.5" />
          CloudX · One Platform. All Your Clouds.
        </div>
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Phase 1: Foundation &amp; Auth Ready
        </span>
      </div>

      <h2 className="mt-4 max-w-3xl text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
        Unified, Intelligent Multi-Cloud Storage Management
      </h2>
      <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        CloudX unifies file management, storage analytics, and AI document intelligence across
        Google Drive, Microsoft OneDrive, and Dropbox—while keeping your files in their original
        providers and tracking each quota independently.
      </p>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Link
          to="/architecture"
          className="inline-flex items-center gap-2 rounded-xl bg-[#2563eb] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
        >
          <Activity className="h-4 w-4" />
          Inspect Live System Status
        </Link>
        <button
          type="button"
          onClick={onRefresh}
          disabled={status === 'loading'}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-60 dark:border-white/10 dark:bg-[#1a1e27] dark:text-slate-200 dark:hover:bg-[#232834]"
        >
          <RefreshCw className={`h-4 w-4 ${status === 'loading' ? 'animate-spin' : ''}`} />
          {status === 'loading' ? 'Checking Connection...' : 'Refresh API Connection'}
        </button>
      </div>
    </section>
  );
}
