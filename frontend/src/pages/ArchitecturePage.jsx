import { CheckCircle2, Clock, RefreshCw, Server } from 'lucide-react';
import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { StatusBadge } from '../components/common/StatusBadge.jsx';
import { fetchSystemSnapshot } from '../features/systemSlice.js';

const ROADMAP_PHASES = [
  { phase: 1, name: 'Project initialization & architecture', status: 'active' },
  { phase: 2, name: 'MERN authentication & dashboard', status: 'upcoming' },
  { phase: 3, name: 'Google Drive OAuth integration', status: 'upcoming' },
  { phase: 4, name: 'Google Drive file management', status: 'upcoming' },
  { phase: 5, name: 'OneDrive integration', status: 'upcoming' },
  { phase: 6, name: 'Dropbox integration', status: 'upcoming' },
  { phase: 7, name: 'Unified file manager & storage analytics', status: 'upcoming' },
  { phase: 8, name: 'Python AI microservice & RAG', status: 'upcoming' },
  { phase: 9, name: 'Smart search & document intelligence', status: 'upcoming' },
  { phase: 10, name: 'Docker & Docker Compose', status: 'upcoming' },
  { phase: 11, name: 'GitHub Actions CI/CD', status: 'upcoming' },
  { phase: 12, name: 'AWS deployment', status: 'upcoming' },
  { phase: 13, name: 'Prometheus & Grafana monitoring', status: 'upcoming' },
  { phase: 14, name: 'Kubernetes & Terraform', status: 'upcoming' },
  { phase: 15, name: 'Security, performance & final docs', status: 'upcoming' },
];

export function ArchitecturePage() {
  const dispatch = useDispatch();
  const { status, health, readiness, info, error, lastFetchedAt } = useSelector(
    (state) => state.system
  );

  useEffect(() => {
    if (status === 'idle') {
      dispatch(fetchSystemSnapshot());
    }
  }, [dispatch, status]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            System Architecture &amp; Live Readiness
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Real-time dependency diagnostics and incremental delivery tracker.
          </p>
        </div>
        <button
          type="button"
          onClick={() => dispatch(fetchSystemSnapshot())}
          disabled={status === 'loading'}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <RefreshCw className={`h-4 w-4 ${status === 'loading' ? 'animate-spin' : ''}`} />
          Run Live Check
        </button>
      </div>

      {/* Live Diagnostics Card */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/[0.06] dark:bg-[#14171d]">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Server className="h-5 w-5 text-sky-600 dark:text-sky-400" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Backend Service Diagnostics
            </h2>
          </div>
          {lastFetchedAt && (
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Last checked: {new Date(lastFetchedAt).toLocaleTimeString()}
            </span>
          )}
        </div>

        {status === 'failed' && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
          >
            {error?.message}
          </div>
        )}

        {status === 'succeeded' && (
          <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
              <dt className="text-xs text-slate-500 dark:text-slate-400">Platform</dt>
              <dd className="mt-1 text-sm font-semibold">{info?.platform}</dd>
            </div>
            <div className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
              <dt className="text-xs text-slate-500 dark:text-slate-400">Environment</dt>
              <dd className="mt-1 text-sm font-semibold">{health?.environment}</dd>
            </div>
            <div className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
              <dt className="text-xs text-slate-500 dark:text-slate-400">Process Uptime</dt>
              <dd className="mt-1 text-sm font-semibold">{health?.uptimeSeconds}s</dd>
            </div>
            <div className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
              <dt className="text-xs text-slate-500 dark:text-slate-400">Readiness Mode</dt>
              <dd className="mt-1">
                <StatusBadge status={readiness?.status} />
              </dd>
            </div>
          </dl>
        )}
      </section>

      {/* Incremental Roadmap */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/[0.06] dark:bg-[#14171d]">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          15-Phase Incremental Execution Roadmap
        </h2>
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {ROADMAP_PHASES.map((item) => {
            const isActive = item.status === 'active';
            return (
              <div
                key={item.phase}
                className={`flex items-start gap-2.5 rounded-xl border p-3 text-sm ${
                  isActive
                    ? 'border-sky-300 bg-sky-50/70 dark:border-sky-800 dark:bg-sky-950/40'
                    : 'border-slate-200 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-950/30'
                }`}
              >
                {isActive ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
                ) : (
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                )}
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">
                    Phase {item.phase}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{item.name}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
