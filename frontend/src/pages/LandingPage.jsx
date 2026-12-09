import {
  Activity,
  Bot,
  CloudCog,
  Database,
  Layers,
  Lock,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { StatusBadge } from '../components/common/StatusBadge.jsx';
import { fetchSystemSnapshot } from '../features/systemSlice.js';

const PILLARS = [
  {
    icon: Lock,
    title: 'User-Authorized OAuth 2.0',
    description:
      'Connect Google Drive, Microsoft OneDrive, and Dropbox using least-privilege OAuth 2.0 + PKCE. Cloud passwords are never requested.',
  },
  {
    icon: Layers,
    title: 'Provider Adapter Architecture',
    description:
      'Standardized cloud adapter contract preserves native provider capabilities, explicit error semantics, and authentic quota reporting.',
  },
  {
    icon: Bot,
    title: 'CloudFusion Intelligence',
    description:
      'Privacy-scoped semantic search, summarization, RAG citations, categorization, and checksum-based duplicate detection (Phases 8–9).',
  },
  {
    icon: ShieldCheck,
    title: 'Tenant & Permission Integrity',
    description:
      'Files remain inside your connected accounts unless explicitly transferred, with strict per-user authorization and audit logging.',
  },
];

export function LandingPage() {
  const dispatch = useDispatch();
  const { status, health, readiness, info, error } = useSelector((state) => state.system);

  useEffect(() => {
    if (status === 'idle') {
      dispatch(fetchSystemSnapshot());
    }
  }, [dispatch, status]);

  const providers = info?.providers || [];

  return (
    <div className="space-y-10">
      {/* Hero Section */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10 dark:border-slate-800 dark:bg-slate-900/70">
        <div className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700 dark:border-sky-900/60 dark:bg-sky-950/60 dark:text-sky-300">
          <CloudCog className="h-3.5 w-3.5" />
          Phase 1 Foundation Active
        </div>

        <h1 className="mt-4 max-w-3xl text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
          Unified, Intelligent Multi-Cloud Storage Management
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
          <strong className="font-semibold text-slate-900 dark:text-white">CloudFusion AI</strong>{' '}
          (CloudX) unifies file management, storage analytics, and AI document intelligence across
          Google Drive, OneDrive, and Dropbox—without pooling quotas or copying your files away
          from your cloud providers.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            to="/architecture"
            className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
          >
            <Activity className="h-4 w-4" />
            Inspect Live System Status
          </Link>
          <button
            type="button"
            onClick={() => dispatch(fetchSystemSnapshot())}
            disabled={status === 'loading'}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw className={`h-4 w-4 ${status === 'loading' ? 'animate-spin' : ''}`} />
            {status === 'loading' ? 'Checking Backend...' : 'Refresh API Connection'}
          </button>
        </div>
      </section>

      {/* Core Architectural Pillars */}
      <section aria-labelledby="pillars-heading" className="space-y-4">
        <h2 id="pillars-heading" className="text-lg font-semibold text-slate-900 dark:text-white">
          Core Platform Architecture
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/60"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-950/70 dark:text-sky-400">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    {pillar.title}
                  </h3>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {pillar.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Live Backend Telemetry & Provider Adapter Registry */}
      <section
        aria-labelledby="telemetry-heading"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/70"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Database className="h-5 w-5 text-sky-600 dark:text-sky-400" />
            <h2 id="telemetry-heading" className="text-lg font-semibold text-slate-900 dark:text-white">
              Live Backend &amp; Provider Adapter Registry
            </h2>
          </div>
          {status === 'succeeded' && <StatusBadge status={readiness?.status || health?.status} />}
          {status === 'failed' && <StatusBadge status="error" />}
        </div>

        {status === 'loading' && (
          <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
            Connecting to CloudX Express API...
          </p>
        )}

        {status === 'failed' && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
          >
            <p className="font-semibold">Backend API Unavailable</p>
            <p className="mt-1">{error?.message || 'Unable to query system endpoints.'}</p>
          </div>
        )}

        {status === 'succeeded' && (
          <div className="mt-5 space-y-5">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  API Status
                </p>
                <div className="mt-1.5 flex items-center justify-between">
                  <span className="text-sm font-semibold">{health?.apiVersion?.toUpperCase()}</span>
                  <StatusBadge status={health?.status} />
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  MongoDB
                </p>
                <div className="mt-1.5 flex items-center justify-between">
                  <span className="text-sm font-semibold">Primary Store</span>
                  <StatusBadge status={readiness?.dependencies?.mongodb?.status} />
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Redis
                </p>
                <div className="mt-1.5 flex items-center justify-between">
                  <span className="text-sm font-semibold">Cache &amp; Queue</span>
                  <StatusBadge status={readiness?.dependencies?.redis?.status} />
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Cloud Storage Provider Contracts
              </h3>
              <div className="mt-2 grid gap-3 sm:grid-cols-3">
                {providers.map((provider) => (
                  <div
                    key={provider.providerKey}
                    className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 dark:border-slate-800"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {provider.displayName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {provider.authProtocol.toUpperCase()} &middot; Phase {provider.plannedPhase}
                      </p>
                    </div>
                    <StatusBadge status={provider.status} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
