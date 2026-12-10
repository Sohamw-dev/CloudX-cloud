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

export function CloudsPage() {
  const { status, info, error, refresh } = useSystemSnapshot();
  const [liveConnections, setLiveConnections] = useState<
    Record<string, CloudConnectionStatus>
  >({});
  const [actionAlert, setActionAlert] = useState<string | null>(null);

  const fetchConnections = async () => {
    try {
      const list = await cloudService.getConnections();
      const map: Record<string, CloudConnectionStatus> = {};
      for (const item of list) {
        map[item.providerKey] = item;
      }
      setLiveConnections(map);
    } catch {
      // Ignore network errors cleanly; systemSnapshot already renders honest state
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
        // Fallback silently; useSystemSnapshot displays error banner if API offline
      });
    return () => {
      active = false;
    };
  }, []);

  const handleConnect = async (providerKey: CloudProviderKey) => {
    setActionAlert(null);
    try {
      const { authUrl } = await cloudService.getOAuthUrl(providerKey);
      window.location.assign(authUrl);
    } catch (err) {
      const apiErr = err as NormalizedApiError;
      setActionAlert(apiErr.message || 'Unable to start OAuth authorization flow.');
    }
  };

  const handleDisconnect = async (providerKey: CloudProviderKey) => {
    setActionAlert(null);
    try {
      await cloudService.disconnect(providerKey);
      await fetchConnections();
    } catch (err) {
      const apiErr = err as NormalizedApiError;
      setActionAlert(apiErr.message || 'Unable to disconnect cloud session.');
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
            Authorize accounts via OAuth 2.0 + PKCE. CloudX never collects cloud passwords and
            never claims providers are connected before real OAuth verification.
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
          className="rounded-md border border-amber-500/35 bg-amber-500/10 p-4 text-xs text-amber-800 dark:text-amber-300"
        >
          {actionAlert}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {(info?.providers || []).map((provider) => {
          const live = liveConnections[provider.providerKey];
          const isConnected = Boolean(live?.connected);
          const badgeStatus = isConnected ? 'connected' : provider.integrationStatus;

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
                        ? 'h-14 w-14 border-sky-400/35 bg-[#080a0d]'
                        : 'h-12 w-12 border-slate-200 bg-slate-50 dark:border-white/10 dark:bg-[#0b0d11]'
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
                  Official Free Plan: {PROVIDER_FREE_TIERS[provider.providerKey]?.limitLabel}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {isConnected
                    ? 'Active OAuth 2.0 session stored with AES-256-GCM encryption.'
                    : provider.limitationsNote
                      ? provider.limitationsNote
                      : provider.credentialsConfigured
                        ? 'OAuth client credentials detected in backend/.env. Ready to authorize via OAuth 2.0 + PKCE.'
                        : 'OAuth client credentials are not configured in backend/.env yet.'}
                </p>

                {live && !live.credentialsConfigured && live.missingEnvKeys.length > 0 && (
                  <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                    Missing: <code>{live.missingEnvKeys.join(', ')}</code>
                  </p>
                )}
              </div>

              <div className="mt-5 space-y-2">
                {isConnected ? (
                  <button
                    type="button"
                    onClick={() => void handleDisconnect(provider.providerKey)}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-slate-300 bg-slate-100 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-200 dark:border-white/15 dark:bg-white/10 dark:text-white"
                  >
                    Disconnect Session
                  </button>
                ) : provider.authProtocol === 'oauth2' ? (
                  <button
                    type="button"
                    onClick={() => void handleConnect(provider.providerKey)}
                    disabled={!provider.credentialsConfigured}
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
