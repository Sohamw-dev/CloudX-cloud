import { Activity, BookOpen, Bot, Server } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { FetchStatus } from '../../hooks/useSystemSnapshot';
import type { HealthData, NormalizedApiError, ReadinessData } from '../../types/cloudx';
import { StatusBadge } from '../common/StatusBadge';

const API_DOCS_URL = import.meta.env.VITE_API_DOCS_URL || 'http://localhost:5001/api/docs';

export function RightBottomWidgets({
  status,
  health,
  readiness,
  error,
}: {
  status: FetchStatus;
  health: HealthData | null;
  readiness: ReadinessData | null;
  error: NormalizedApiError | null;
}) {
  return (
    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
      <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/[0.06] dark:bg-[#13161d]">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#00B8F4]/18 to-transparent" />
        <div className="relative flex items-center justify-between gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#00B8F4]/15 text-[#0284c7] dark:text-[#00B8F4]">
            <Server className="h-4 w-4" />
          </span>
          {status === 'succeeded' && <StatusBadge status={readiness?.status || health?.status} />}
          {status === 'failed' && <StatusBadge status="error" />}
        </div>

        <h3 className="relative mt-3 text-sm font-semibold text-slate-900 dark:text-white">
          Backend API
        </h3>

        {status === 'loading' && (
          <p className="relative mt-1 text-xs text-slate-500 dark:text-slate-400">
            Checking API telemetry...
          </p>
        )}

        {status === 'failed' && (
          <div
            role="alert"
            className="relative mt-1.5 text-xs text-slate-700 dark:text-slate-200"
          >
            <p className="font-semibold">Backend API Unavailable</p>
            <p className="mt-0.5 line-clamp-2 text-slate-500 dark:text-slate-400">
              {error?.message}
            </p>
          </div>
        )}

        {status === 'succeeded' && (
          <div className="relative mt-2 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
            <div className="flex items-center justify-between">
              <span>API</span>
              <StatusBadge status={health?.status} />
            </div>
            <div className="flex items-center justify-between">
              <span>MongoDB</span>
              <StatusBadge status={readiness?.dependencies?.mongodb?.status} />
            </div>
            <div className="flex items-center justify-between">
              <span>Redis</span>
              <StatusBadge status={readiness?.dependencies?.redis?.status} />
            </div>
          </div>
        )}
      </div>

      <div className="relative flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/[0.06] dark:bg-[#13161d]">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#2563eb]/20 to-transparent" />
        <div>
          <div className="relative flex items-center justify-between gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#2563eb]/15 text-[#2563eb] dark:text-sky-300">
              <Bot className="h-4 w-4" />
            </span>
            <StatusBadge status="planned" />
          </div>
          <h3 className="relative mt-3 text-sm font-semibold text-slate-900 dark:text-white">
            CloudX Intelligence
          </h3>
          <p className="relative mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            RAG search &amp; insights arrive in Phase 5.
          </p>
        </div>

        <div className="relative mt-3 flex flex-wrap gap-2">
          <Link
            to="/architecture"
            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
          >
            <Activity className="h-3 w-3" />
            Status
          </Link>
          <a
            href={API_DOCS_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
          >
            <BookOpen className="h-3 w-3" />
            Swagger
          </a>
        </div>
      </div>
    </div>
  );
}
