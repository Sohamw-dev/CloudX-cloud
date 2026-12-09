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
    <section className="flex flex-col justify-between gap-5 rounded-[26px] border border-slate-200 bg-white p-6 shadow-sm lg:flex-row lg:items-center dark:border-white/[0.05] dark:bg-[#13161d]">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 text-xs font-medium text-sky-600 dark:text-[#00B8F4]">
          <CloudCog className="h-3.5 w-3.5" />
          <span>CloudX · One Platform. All Your Clouds.</span>
        </div>

        <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
          Unified, Intelligent Multi-Cloud Storage Management
        </h2>
        <p className="max-w-2xl text-xs leading-relaxed text-slate-600 dark:text-slate-400">
          CloudX unifies file management, storage analytics, and AI document intelligence across
          Google Drive, Microsoft OneDrive, and Dropbox—keeping files in their original providers.
        </p>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2.5">
        <Link
          to="/architecture"
          className="inline-flex items-center gap-2 rounded-full bg-[#2563eb] px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
        >
          <Activity className="h-3.5 w-3.5" />
          Inspect Live System Status
        </Link>
        <button
          type="button"
          onClick={onRefresh}
          disabled={status === 'loading'}
          className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-60 dark:border-white/10 dark:bg-[#191d26] dark:text-slate-200 dark:hover:bg-[#222733]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${status === 'loading' ? 'animate-spin' : ''}`} />
          {status === 'loading' ? 'Checking...' : 'Refresh API Connection'}
        </button>
      </div>
    </section>
  );
}
