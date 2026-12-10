import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AppIconTile,
  TileExternalLinkIcon,
  TileFolderIcon,
  TileKeyOAuthIcon,
  TileRefreshIcon,
} from '../components/common/AppIcons';
import { ProviderBrandIcon } from '../components/common/ProviderIcons';
import { StatusBadge } from '../components/common/StatusBadge';
import { PROVIDER_FREE_TIERS } from '../data/devPreviewData';
import { useSystemSnapshot } from '../hooks/useSystemSnapshot';
import { cloudService } from '../services/cloudService';
import type {
  CloudConnectionStatus,
  CloudProviderKey,
  NormalizedApiError,
} from '../types/cloudx';
import { formatBytes } from '../utils/format';

export function CloudsPage() {
  const { status, info, error, refresh } = useSystemSnapshot();
  const [liveConnections, setLiveConnections] = useState<
    Record<string, CloudConnectionStatus>
  >({});
  const [busyProvider, setBusyProvider] = useState<string | null>(null);
  const [actionAlert, setActionAlert] = useState<{ type: 'error' | 'info'; text: string } | null>(
    null
  );

  const fetchConnections = async () => {
    try {
      const list = await cloudService.getConnections();
      const map: Record<string, CloudConnectionStatus> = {};
      for (const item of list) {
        map[item.providerKey] = item;
      }
      setLiveConnections(map);
    } catch {
      // SystemSnapshot already reports offline API state
    }
  };

  useEffect(() => {
    let active = true;
    cloudService
      .getConnections()
      .then((list) => {
        if (!active) return;
        const map: Record<string, CloudConnectionStatus> = {};
        for (const item of list) {
          map[item.providerKey] = item;
        }
        setLiveConnections(map);
      })
      .catch(() => {
        // Ignore network errors cleanly in standalone/test mode
      });
    return () => {
      active = false;
    };
  }, []);

  const handleConnect = async (providerKey: CloudProviderKey) => {
    setActionAlert(null);
    setBusyProvider(providerKey);
    try {
      const { authUrl } = await cloudService.getOAuthUrl(providerKey);
      window.location.assign(authUrl);
    } catch (err) {
      const apiErr = err as NormalizedApiError;
      setActionAlert({
        type: 'error',
        text: apiErr.message || 'Unable to start OAuth authorization flow.',
      });
    } finally {
      setBusyProvider(null);
    }
  };

  const handleRefreshToken = async (providerKey: CloudProviderKey) => {
    setActionAlert(null);
    setBusyProvider(providerKey);
    try {
      const updated = await cloudService.refreshConnection(providerKey);
      setLiveConnections((prev) => ({ ...prev, [providerKey]: updated }));
      setActionAlert({
        type: 'info',
        text: `Refreshed OAuth access token for ${updated.displayName}.`,
      });
    } catch (err) {
      const apiErr = err as NormalizedApiError;
      setActionAlert({
        type: 'error',
        text: apiErr.message || 'Unable to refresh provider token.',
      });
    } finally {
      setBusyProvider(null);
    }
  };

  const handleSyncQuota = async (providerKey: CloudProviderKey) => {
    setActionAlert(null);
    setBusyProvider(providerKey);
    try {
      await cloudService.syncProviderQuota(providerKey);
      await fetchConnections();
      setActionAlert({
        type: 'info',
        text: 'Synchronized live provider storage quota.',
      });
    } catch (err) {
      const apiErr = err as NormalizedApiError;
      setActionAlert({
        type: 'error',
        text: apiErr.message || 'Unable to retrieve storage quota.',
      });
    } finally {
      setBusyProvider(null);
    }
  };

  const handleDisconnect = async (providerKey: CloudProviderKey, displayName: string) => {
    setActionAlert(null);
    setBusyProvider(providerKey);
    try {
      await cloudService.disconnect(providerKey);
      await fetchConnections();
      setActionAlert({
        type: 'info',
        text: `Disconnected ${displayName}. Stored tokens have been cleared.`,
      });
    } catch (err) {
      const apiErr = err as NormalizedApiError;
      setActionAlert({
        type: 'error',
        text: apiErr.message || 'Unable to disconnect cloud session.',
      });
    } finally {
      setBusyProvider(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Connected Clouds
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Authorize accounts via OAuth 2.0 + PKCE. Refresh tokens are encrypted at rest with
            AES-256-GCM and quotas are reported independently per provider.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            void refresh();
            void fetchConnections();
          }}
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

      {actionAlert && (
        <div
          role="alert"
          className={`rounded-md border p-4 text-xs ${
            actionAlert.type === 'info'
              ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : 'border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-300'
          }`}
        >
          {actionAlert.text}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {(info?.providers || []).map((provider) => {
          const live = liveConnections[provider.providerKey];
          const isConnected = Boolean(live?.connected);
          const badgeStatus = isConnected ? 'connected' : provider.integrationStatus;
          const quota = live?.quota;
          const hasReportedQuota =
            quota?.reportingStatus === 'reported' && quota.usedBytes !== null;
          const pct =
            hasReportedQuota && quota?.totalBytes
              ? Math.min(100, Math.round(((quota.usedBytes || 0) / quota.totalBytes) * 100))
              : 0;

          return (
            <div
              key={provider.providerKey}
              className="flex flex-col justify-between rounded-md border border-slate-200 bg-white p-6 shadow-sm dark:border-white/[0.06] dark:bg-[#14171d]"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span
                    className={`flex items-center justify-center rounded-md border ${
                      provider.providerKey === 'google_drive'
                        ? 'h-14 w-14 border-sky-200 bg-white dark:border-sky-400/35 dark:bg-[#080a0d]'
                        : 'h-12 w-12 border-slate-200 bg-white dark:border-white/10 dark:bg-[#0b0d11]'
                    }`}
                  >
                    <ProviderBrandIcon
                      providerKey={provider.providerKey}
                      className={provider.providerKey === 'google_drive' ? 'h-10 w-10' : 'h-7 w-7'}
                    />
                  </span>
                  <StatusBadge status={badgeStatus} />
                </div>

                <h2 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">
                  {provider.displayName}
                </h2>
                <p className="mt-1 text-xs font-medium text-sky-700 dark:text-[#00B8F4]">
                  Base Quota: {PROVIDER_FREE_TIERS[provider.providerKey]?.limitLabel}
                </p>

                {live?.accountEmail && (
                  <p className="mt-1 truncate text-xs font-medium text-slate-700 dark:text-slate-200">
                    Account: {live.accountEmail}
                  </p>
                )}

                {hasReportedQuota ? (
                  <div className="mt-3 space-y-1.5 rounded-md border border-slate-200 bg-slate-50 p-2.5 dark:border-white/10 dark:bg-[#0b0d11]">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-500 dark:text-slate-400">Live Quota</span>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {formatBytes(quota?.usedBytes || 0)}
                        {quota?.totalBytes ? ` / ${formatBytes(quota.totalBytes)}` : ''}
                      </span>
                    </div>
                    {quota?.totalBytes && (
                      <div className="h-1.5 w-full overflow-hidden rounded-sm bg-slate-200 dark:bg-white/10">
                        <div className="h-full bg-[#00B8F4]" style={{ width: `${pct}%` }} />
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {provider.limitationsNote
                      ? provider.limitationsNote
                      : provider.credentialsConfigured
                        ? 'OAuth client credentials verified in backend/.env. Authorize to access files and live quota.'
                        : 'OAuth client credentials are not configured in backend/.env yet.'}
                  </p>
                )}

                {live && !live.credentialsConfigured && live.missingEnvKeys.length > 0 && (
                  <div className="mt-2 space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                    <p>
                      Missing: <code>{live.missingEnvKeys.join(', ')}</code>
                    </p>
                    {live.redirectUri && (
                      <p className="truncate">
                        Callback: <code>{live.redirectUri}</code>
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-5 space-y-2">
                {isConnected ? (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={busyProvider === provider.providerKey}
                        onClick={() => void handleSyncQuota(provider.providerKey)}
                        className="rounded-md border border-slate-200 bg-slate-50 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
                      >
                        Sync Quota
                      </button>
                      <button
                        type="button"
                        disabled={busyProvider === provider.providerKey || !live?.hasRefreshToken}
                        onClick={() => void handleRefreshToken(provider.providerKey)}
                        className="rounded-md border border-slate-200 bg-slate-50 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-45 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
                      >
                        Refresh Token
                      </button>
                    </div>
                    <button
                      type="button"
                      disabled={busyProvider === provider.providerKey}
                      onClick={() =>
                        void handleDisconnect(provider.providerKey, provider.displayName)
                      }
                      className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-slate-300 bg-slate-100 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-200 dark:border-white/15 dark:bg-white/10 dark:text-white"
                    >
                      Disconnect Account
                    </button>
                  </>
                ) : provider.authProtocol === 'oauth2' ? (
                  <button
                    type="button"
                    disabled={
                      !provider.credentialsConfigured || busyProvider === provider.providerKey
                    }
                    onClick={() => void handleConnect(provider.providerKey)}
                    className={`inline-flex w-full items-center justify-center gap-2 rounded-md py-2 text-xs font-semibold transition ${
                      provider.credentialsConfigured
                        ? 'bg-[#2563eb] text-white hover:bg-blue-500'
                        : 'border border-slate-200 bg-slate-100 text-slate-500 cursor-not-allowed dark:border-white/10 dark:bg-white/5 dark:text-slate-400'
                    }`}
                  >
                    <TileKeyOAuthIcon className="h-4 w-4" />
                    {provider.credentialsConfigured
                      ? 'Connect via OAuth 2.0'
                      : 'Add OAuth Keys in .env'}
                  </button>
                ) : (
                  <a
                    href={live?.webPortalUrl || 'https://www.icloud.com/iclouddrive/'}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-slate-200 bg-slate-100 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
                  >
                    <span>Open iCloud Drive Web</span>
                    <TileExternalLinkIcon className="h-3.5 w-3.5" />
                  </a>
                )}

                <Link
                  to={`/files?provider=${provider.providerKey}`}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-slate-200 bg-white py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-[#0b0d11] dark:text-slate-200 dark:hover:bg-white/[0.05]"
                >
                  <AppIconTile size="xs">
                    <TileFolderIcon className="h-3.5 w-3.5" />
                  </AppIconTile>
                  <span>Go to Folder &amp; Upload</span>
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
