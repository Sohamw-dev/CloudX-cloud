import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AppIconTile,
  TileFolderIcon,
  TileRefreshIcon,
  TileSettingsGearIcon,
} from '../components/common/AppIcons';
import { CategoryPanel } from '../components/dashboard/CategoryCard';
import { CloudWorkloadCard } from '../components/dashboard/CloudWorkloadCard';
import { ProviderCard } from '../components/dashboard/ProviderCard';
import { StorageStatisticCard } from '../components/dashboard/StorageStatisticCard';
import {
  DEV_PREVIEW_CATEGORIES,
  DEV_PREVIEW_PROVIDERS,
  PROVIDER_FREE_TIERS,
  type DevCategorySample,
} from '../data/devPreviewData';
import { useSystemSnapshot } from '../hooks/useSystemSnapshot';
import { cloudService } from '../services/cloudService';
import type {
  CloudConnectionStatus,
  ProviderCardKey,
  UnifiedFileItem,
} from '../types/cloudx';
import { formatBytes } from '../utils/format';

const PROVIDER_CARDS_ORDER: Array<{ key: ProviderCardKey; label: string }> = [
  { key: 'dropbox', label: 'Dropbox' },
  { key: 'google_drive', label: 'Google Drive' },
  { key: 'onedrive', label: 'OneDrive' },
  { key: 'icloud', label: 'iCloud' },
];

export function OverviewPage() {
  const { status, info, error, refresh } = useSystemSnapshot();
  const [selectedProvider, setSelectedProvider] = useState<ProviderCardKey>('google_drive');
  const [showDevPreview, setShowDevPreview] = useState<boolean>(import.meta.env.DEV);
  const [liveConnections, setLiveConnections] = useState<Record<string, CloudConnectionStatus>>(
    {}
  );
  const [liveFiles, setLiveFiles] = useState<UnifiedFileItem[]>([]);

  useEffect(() => {
    let active = true;
    cloudService
      .getConnections()
      .then(async (providers) => {
        if (!active) return;
        const map: Record<string, CloudConnectionStatus> = {};
        for (const p of providers) {
          map[p.providerKey] = p;
        }
        setLiveConnections(map);

        if (providers.some((p) => p.connected)) {
          try {
            const unified = await cloudService.listUnifiedFiles({
              page: 1,
              pageSize: 50,
              sortBy: 'modifiedAt',
              sortOrder: 'desc',
            });
            if (active) setLiveFiles(unified.items);
          } catch {
            // Keep overview responsive even if partial file listing fails
          }
        }
      })
      .catch(() => {
        // Offline API errors handled by useSystemSnapshot banner
      });
    return () => {
      active = false;
    };
  }, []);

  const hasConnectedClouds = useMemo(
    () => Object.values(liveConnections).some((c) => c.connected),
    [liveConnections]
  );

  const backendProvidersByKey = new Map(
    (info?.providers || []).map((provider) => [provider.providerKey, provider])
  );

  const providerCards = PROVIDER_CARDS_ORDER.map((item) => {
    const sample = DEV_PREVIEW_PROVIDERS[item.key];
    const backendDescriptor = backendProvidersByKey.get(item.key);
    const liveConn = liveConnections[item.key];

    if (liveConn?.connected) {
      const usedBytes = liveConn.quota?.usedBytes ?? null;
      const totalBytes = liveConn.quota?.totalBytes ?? null;
      const pct =
        usedBytes !== null && totalBytes && totalBytes > 0
          ? Math.min(100, Math.round((usedBytes / totalBytes) * 100))
          : 0;
      return {
        providerKey: item.key,
        displayName: item.label,
        usedLabel: usedBytes !== null ? formatBytes(usedBytes) : 'Live',
        totalLabel: totalBytes !== null ? formatBytes(totalBytes) : 'Connected',
        badgeLabel: liveConn.accountEmail || 'Connected',
        usagePercent: pct,
      };
    }

    if (showDevPreview && !hasConnectedClouds) {
      return {
        providerKey: item.key,
        displayName: item.label,
        usedLabel: sample.usedLabel,
        totalLabel: sample.totalLabel,
        usagePercent: sample.percent,
      };
    }

    return {
      providerKey: item.key,
      displayName: backendDescriptor?.displayName || item.label,
      usedLabel: '0',
      totalLabel: `${PROVIDER_FREE_TIERS[item.key].limitGb} GB`,
      badgeLabel: backendDescriptor?.credentialsConfigured ? 'OAuth Ready' : undefined,
      usagePercent: 0,
    };
  });

  const categoryCards: DevCategorySample[] = useMemo(() => {
    if (!hasConnectedClouds) return DEV_PREVIEW_CATEGORIES;

    const cats: Array<DevCategorySample['id']> = ['images', 'video', 'apps', 'audio'];
    const totalBytes = Math.max(
      1,
      liveFiles
        .filter((f) => cats.includes(f.category as DevCategorySample['id']))
        .reduce((acc, f) => acc + f.size, 0)
    );

    const titles: Record<DevCategorySample['id'], string> = {
      images: 'Images',
      video: 'Video',
      apps: 'Apps',
      audio: 'Audio',
    };

    return cats.map((id) => {
      const matched = liveFiles.filter((f) => f.category === id);
      const bytes = matched.reduce((acc, f) => acc + f.size, 0);
      return {
        id,
        title: titles[id],
        filesCount: String(matched.length),
        sizeLabel: formatBytes(bytes),
        percent: bytes > 0 ? Math.round((bytes / totalBytes) * 100) : 0,
      };
    });
  }, [hasConnectedClouds, liveFiles]);

  return (
    <section aria-labelledby="personal-clouds-heading" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1
          id="personal-clouds-heading"
          className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl dark:text-white"
        >
          Personal Clouds
        </h1>

        <div className="flex items-center gap-2.5">
          {import.meta.env.DEV && !hasConnectedClouds && (
            <button
              type="button"
              onClick={() => setShowDevPreview((prev) => !prev)}
              className={`rounded-md border px-3 py-1.5 text-[11px] font-medium transition ${
                showDevPreview
                  ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:bg-white/[0.05] dark:text-slate-200'
                  : 'border-[#00B8F4]/35 bg-[#00B8F4]/12 text-[#0284c7] dark:text-[#00B8F4]'
              }`}
            >
              {showDevPreview ? 'Sample Data' : 'Live Mode'}
            </button>
          )}

          <Link
            to="/files?action=open-folder"
            className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-xs transition hover:border-sky-400/50 hover:bg-slate-50 dark:border-white/[0.1] dark:bg-[#13161d] dark:text-white dark:hover:border-sky-400/40 dark:hover:bg-[#1b2029]"
          >
            <AppIconTile size="xs">
              <TileFolderIcon className="h-3.5 w-3.5" />
            </AppIconTile>
            <span>Go to Folder</span>
          </Link>

          <button
            type="button"
            onClick={() => void refresh()}
            disabled={status === 'loading'}
            aria-label="Refresh backend connection"
            title="Refresh backend connection"
            className="flex h-10 w-10 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 dark:border-white/[0.08] dark:bg-[#13161d] dark:text-slate-200 dark:hover:bg-[#1b2029]"
          >
            <TileRefreshIcon className={`h-5 w-5 ${status === 'loading' ? 'animate-spin' : ''}`} />
          </button>

          <Link
            to="/architecture"
            aria-label="Architecture and Status Settings"
            title="Architecture & System Status"
            className="flex h-10 w-10 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 dark:border-white/[0.08] dark:bg-[#13161d] dark:text-slate-200 dark:hover:bg-[#1b2029]"
          >
            <TileSettingsGearIcon className="h-5 w-5" />
          </Link>
        </div>
      </div>

      {status === 'failed' && (
        <div
          role="alert"
          className="rounded-md border border-slate-300 bg-white px-4 py-3 text-xs text-slate-800 dark:border-white/15 dark:bg-[#13161d] dark:text-slate-200"
        >
          <span className="font-semibold">Backend API Unavailable:</span>{' '}
          <span>{error?.message}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_390px] xl:grid-cols-[1fr_430px]">
        <div className="space-y-5">
          <div aria-label="Cloud providers" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {providerCards.map((card) => (
              <ProviderCard
                key={card.providerKey}
                {...card}
                isSelected={selectedProvider === card.providerKey}
                onSelect={setSelectedProvider}
              />
            ))}
          </div>

          <CategoryPanel
            categories={categoryCards}
            showSampleMetrics={hasConnectedClouds || showDevPreview}
          />

          <CloudWorkloadCard
            showSampleMetrics={hasConnectedClouds || showDevPreview}
            liveItems={liveFiles}
          />
        </div>

        <div className="lg:sticky lg:top-20 lg:self-start">
          <StorageStatisticCard
            selectedProvider={selectedProvider}
            onSelectProvider={setSelectedProvider}
            showSampleMetrics={showDevPreview}
            liveConnections={liveConnections}
          />
        </div>
      </div>
    </section>
  );
}
