import {
  AppIconTile,
  TileAiRadarIcon,
  TileArchitecturePulseIcon,
  TileExternalLinkIcon,
  TileLayersAdapterIcon,
  TileRecentListIcon,
  TileRefreshIcon,
  TileSecurityLockIcon,
  TileShieldCheckIcon,
} from '../components/common/AppIcons';
import { ProviderBrandIcon } from '../components/common/ProviderIcons';
import { StatusBadge } from '../components/common/StatusBadge';
import { useSystemSnapshot } from '../hooks/useSystemSnapshot';

const API_DOCS_URL = import.meta.env.VITE_API_DOCS_URL || 'http://localhost:5001/api/docs';

const ARCHITECTURE_CARDS = [
  {
    icon: TileSecurityLockIcon,
    title: 'User-Authorized OAuth 2.0',
    description:
      'Connect Google Drive, Microsoft OneDrive, and Dropbox using OAuth 2.0 + PKCE with encrypted refresh tokens. CloudX never requests users’ cloud passwords.',
  },
  {
    icon: TileLayersAdapterIcon,
    title: 'Provider Adapter Architecture',
    description:
      'Every provider implements a standardized BaseCloudProvider contract while explicitly declaring capability differences and honest quota availability.',
  },
  {
    icon: TileAiRadarIcon,
    title: 'CloudX Intelligence',
    description:
      'User-consented semantic search, summarization, RAG answers with source citations, and checksum-assisted duplicate review without automatic deletion.',
  },
  {
    icon: TileShieldCheckIcon,
    title: 'Tenant & Permission Integrity',
    description:
      'Files remain inside your connected accounts with strict per-user tenant isolation, Helmet security headers, rate limiting, and audit trails.',
  },
];

const DELIVERY_PHASES = [
  { phase: 1, name: 'Project foundation (MERN + TypeScript + Auth base + Health)', active: true },
  { phase: 2, name: 'Cloud provider architecture & OAuth 2.0 + PKCE flows', active: true },
  { phase: 3, name: 'Unified file management (Explorer, upload/download, search, ops)', active: true },
  { phase: 4, name: 'Storage analytics (Quotas, charts, duplicates, activity audit)', active: true },
  { phase: 5, name: 'AI intelligence (Document extraction, semantic search, RAG)', active: false },
  { phase: 6, name: 'Security hardening (RBAC, tenant isolation, audit & security tests)', active: false },
  { phase: 7, name: 'DevOps (Docker Compose, CI/CD, AWS, Prometheus & Grafana)', active: false },
];

export function ArchitecturePage() {
  const { status, health, readiness, info, error, lastFetchedAt, refresh } = useSystemSnapshot();

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Architecture &amp; System Status
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Core security architecture, live backend telemetry, and provider adapter configuration.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <a
            href={API_DOCS_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-[#14171d] dark:text-slate-200 dark:hover:bg-[#1c2029]"
          >
            Swagger API Docs
            <TileExternalLinkIcon className="h-4 w-4" />
          </a>

          <button
            type="button"
            onClick={() => void refresh()}
            disabled={status === 'loading'}
            className="inline-flex items-center gap-2 rounded-md bg-[#2563eb] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-60"
          >
            <AppIconTile size="xs">
              <TileRefreshIcon className={`h-3.5 w-3.5 ${status === 'loading' ? 'animate-spin' : ''}`} />
            </AppIconTile>
            Run Live Check
          </button>
        </div>
      </div>

      {/* 4 Architecture Cards */}
      <section aria-labelledby="arch-cards-heading" className="space-y-4">
        <h2 id="arch-cards-heading" className="text-lg font-semibold text-slate-900 dark:text-white">
          Core Platform Architecture
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {ARCHITECTURE_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.title}
                className="rounded-md border border-slate-200 bg-white p-5 shadow-sm dark:border-white/[0.06] dark:bg-[#14171d]"
              >
                <div className="flex items-center gap-3">
                  <AppIconTile size="lg">
                    <Icon className="h-5 w-5" />
                  </AppIconTile>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    {card.title}
                  </h3>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {card.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Live Backend & Provider Adapter Registry */}
      <section
        aria-labelledby="registry-heading"
        className="rounded-md border border-slate-200 bg-white p-6 shadow-sm dark:border-white/[0.06] dark:bg-[#14171d]"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <AppIconTile size="md">
              <TileArchitecturePulseIcon className="h-5 w-5" />
            </AppIconTile>
            <h2 id="registry-heading" className="text-base font-semibold text-slate-900 dark:text-white">
              Live Backend &amp; Provider Adapter Registry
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
            className="mt-4 rounded-md border border-slate-300 bg-slate-100 p-4 text-sm text-slate-800 dark:border-white/15 dark:bg-white/[0.05] dark:text-white"
          >
            <p className="font-semibold">Backend API Unavailable</p>
            <p className="mt-1 text-slate-600 dark:text-slate-300">{error?.message}</p>
          </div>
        )}

        {status === 'succeeded' && (
          <div className="mt-5 space-y-5">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-md border border-slate-200 p-4 dark:border-white/[0.06]">
                <p className="text-xs text-slate-500 dark:text-slate-400">API Status</p>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-sm font-semibold">{health?.apiVersion?.toUpperCase()}</span>
                  <StatusBadge status={health?.status} />
                </div>
              </div>

              <div className="rounded-md border border-slate-200 p-4 dark:border-white/[0.06]">
                <p className="text-xs text-slate-500 dark:text-slate-400">MongoDB Connection</p>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-sm font-semibold">Primary Store</span>
                  <StatusBadge status={readiness?.dependencies?.mongodb?.status} />
                </div>
              </div>

              <div className="rounded-md border border-slate-200 p-4 dark:border-white/[0.06]">
                <p className="text-xs text-slate-500 dark:text-slate-400">Redis Connection</p>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-sm font-semibold">Cache &amp; BullMQ</span>
                  <StatusBadge status={readiness?.dependencies?.redis?.status} />
                </div>
              </div>

              <div className="rounded-md border border-slate-200 p-4 dark:border-white/[0.06]">
                <p className="text-xs text-slate-500 dark:text-slate-400">JWT Auth Secrets</p>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-sm font-semibold">Access/Refresh</span>
                  <StatusBadge
                    status={info?.securityConfig.jwtConfigured ? 'ready' : 'not_configured'}
                  />
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Provider Integrations (Actual Configuration State)
              </h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {(info?.providers || []).map((provider) => (
                  <div
                    key={provider.providerKey}
                    className="flex items-center justify-between rounded-md border border-slate-200 px-4 py-3.5 dark:border-white/[0.06]"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-md border border-slate-200 bg-slate-50 dark:border-white/10 dark:bg-[#0b0d11]">
                        <ProviderBrandIcon providerKey={provider.providerKey} className="h-5 w-5" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">
                          {provider.displayName}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {provider.authProtocol === 'cloudkit'
                            ? `CloudKit · Phase ${provider.plannedPhase}`
                            : `OAuth 2.0 + PKCE · Phase ${provider.plannedPhase}`}
                        </p>
                      </div>
                    </div>
                    <StatusBadge status={provider.integrationStatus} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 7-Phase Delivery Roadmap */}
      <section className="rounded-md border border-slate-200 bg-white p-6 shadow-sm dark:border-white/[0.06] dark:bg-[#14171d]">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Development Execution Phases
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {DELIVERY_PHASES.map((item) => (
            <div
              key={item.phase}
              className={`flex items-start gap-2.5 rounded-md border p-3.5 text-sm ${
                item.active
                  ? 'border-sky-300 bg-sky-50/70 dark:border-sky-500/40 dark:bg-sky-500/10'
                  : 'border-slate-200 bg-slate-50/50 dark:border-white/[0.06] dark:bg-white/[0.02]'
              }`}
            >
              <AppIconTile size="sm" active={item.active}>
                {item.active ? (
                  <TileShieldCheckIcon className="h-4 w-4" />
                ) : (
                  <TileRecentListIcon className="h-4 w-4" />
                )}
              </AppIconTile>
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">Phase {item.phase}</p>
                <p className="text-xs text-slate-600 dark:text-slate-300">{item.name}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
