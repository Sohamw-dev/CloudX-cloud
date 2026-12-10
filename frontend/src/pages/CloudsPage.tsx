import { TileKeyOAuthIcon, TileRefreshIcon } from '../components/common/AppIcons';
import { ProviderBrandIcon } from '../components/common/ProviderIcons';
import { StatusBadge } from '../components/common/StatusBadge';
import { PROVIDER_FREE_TIERS } from '../data/devPreviewData';
import { useSystemSnapshot } from '../hooks/useSystemSnapshot';

export function CloudsPage() {
  const { status, info, error, refresh } = useSystemSnapshot();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Connected Clouds
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Authorize accounts via OAuth 2.0 + PKCE. CloudX never collects cloud passwords and
            never claims providers are connected before real OAuth verification.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void refresh()}
          disabled={status === 'loading'}
          className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-[#14171d] dark:text-slate-200"
        >
          <TileRefreshIcon className={`h-4 w-4 ${status === 'loading' ? 'animate-spin' : ''}`} />
          Refresh Status
        </button>
      </div>

      {status === 'failed' && (
        <div
          role="alert"
          className="rounded-md border border-slate-300 bg-white p-4 text-sm text-slate-800 dark:border-white/15 dark:bg-[#13161d] dark:text-white"
        >
          {error?.message}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {(info?.providers || []).map((provider) => (
          <div
            key={provider.providerKey}
            className="flex flex-col justify-between rounded-md border border-slate-200 bg-white p-6 shadow-sm dark:border-white/[0.06] dark:bg-[#14171d]"
          >
            <div>
              <div className="flex items-center justify-between">
                <span
                  className={`flex items-center justify-center rounded-md border ${
                    provider.providerKey === 'google_drive'
                      ? 'h-14 w-14 border-[#00B8F4]/35 bg-[#080a0d]'
                      : 'h-12 w-12 border-slate-200 bg-slate-50 dark:border-white/10 dark:bg-[#0b0d11]'
                  }`}
                >
                  <ProviderBrandIcon
                    providerKey={provider.providerKey}
                    className={provider.providerKey === 'google_drive' ? 'h-10 w-10' : 'h-7 w-7'}
                  />
                </span>
                <StatusBadge status={provider.integrationStatus} />
              </div>

              <h2 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">
                {provider.displayName}
              </h2>
              <p className="mt-1 text-xs font-medium text-sky-700 dark:text-[#00B8F4]">
                Official Free Plan: {PROVIDER_FREE_TIERS[provider.providerKey]?.limitLabel}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {provider.limitationsNote
                  ? provider.limitationsNote
                  : provider.credentialsConfigured
                    ? 'OAuth client credentials detected in environment. PKCE authorization flow activates in Phase 2.'
                    : 'OAuth client credentials are not configured in backend .env yet.'}
              </p>
            </div>

            <button
              type="button"
              disabled
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-md border border-slate-200 bg-slate-100 py-2.5 text-xs font-semibold text-slate-500 cursor-not-allowed dark:border-white/10 dark:bg-white/5 dark:text-slate-400"
            >
              <TileKeyOAuthIcon className="h-4 w-4" />
              {provider.authProtocol === 'cloudkit'
                ? 'CloudKit Connect (Phase 2)'
                : `OAuth 2.0 Connect (Phase ${provider.plannedPhase})`}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
