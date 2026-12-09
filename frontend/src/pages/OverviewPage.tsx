import { RefreshCw, Settings } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CategoryCard } from '../components/dashboard/CategoryCard';
import { CloudWorkloadCard } from '../components/dashboard/CloudWorkloadCard';
import { HeroBanner } from '../components/dashboard/HeroBanner';
import { ProviderCard } from '../components/dashboard/ProviderCard';
import { RightBottomWidgets } from '../components/dashboard/RightBottomWidgets';
import { StorageStatisticCard } from '../components/dashboard/StorageStatisticCard';
import { SummaryStatsRow } from '../components/dashboard/SummaryStatsRow';
import { DEV_PREVIEW_CATEGORIES, DEV_PREVIEW_PROVIDERS } from '../data/devPreviewData';
import { useSystemSnapshot } from '../hooks/useSystemSnapshot';
import type { ProviderCardKey } from '../types/cloudx';

const PROVIDER_CARDS_ORDER: Array<{ key: ProviderCardKey; label: string }> = [
  { key: 'dropbox', label: 'Dropbox' },
  { key: 'google_drive', label: 'Google Drive' },
  { key: 'onedrive', label: 'OneDrive' },
  { key: 'cloudx_core', label: 'CloudX Core' },
];

export function OverviewPage() {
  const { status, health, readiness, info, error, refresh } = useSystemSnapshot();
  const [selectedProvider, setSelectedProvider] = useState<ProviderCardKey>('google_drive');
  const [showDevPreview, setShowDevPreview] = useState<boolean>(import.meta.env.DEV);

  const backendProvidersByKey = new Map(
    (info?.providers || []).map((provider) => [provider.providerKey, provider])
  );

  const providerCards = PROVIDER_CARDS_ORDER.map((item) => {
    const sample = DEV_PREVIEW_PROVIDERS[item.key];
    const backendDescriptor =
      item.key !== 'cloudx_core' ? backendProvidersByKey.get(item.key) : undefined;

    if (showDevPreview) {
      return {
        providerKey: item.key,
        displayName: item.label,
        usedLabel: sample.usedLabel,
        totalLabel: sample.totalLabel,
        badgeLabel: sample.badgeLabel,
        badgeTone: sample.badgeTone,
      };
    }

    if (item.key === 'cloudx_core') {
      return {
        providerKey: item.key,
        displayName: 'CloudX Core',
        usedLabel: health?.status === 'ok' ? 'Online' : 'Offline',
        totalLabel: health?.apiVersion?.toUpperCase() || '',
        badgeLabel: readiness?.status === 'ready_standalone' ? 'STANDALONE' : 'PHASE 1',
        badgeTone: health?.status === 'ok' ? 'emerald' : 'rose',
      };
    }

    return {
      providerKey: item.key,
      displayName: backendDescriptor?.displayName || item.label,
      usedLabel: '0',
      totalLabel: 'Connected',
      badgeLabel: backendDescriptor?.credentialsConfigured ? 'OAUTH PHASE 2' : 'SETUP NEEDED',
      badgeTone: 'amber',
    };
  });

  return (
    <div className="space-y-8">
      {/* Primary Personal Clouds Bento Workspace — clean & uncluttered above the fold */}
      <section aria-labelledby="personal-clouds-heading" className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1
            id="personal-clouds-heading"
            className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-[34px] sm:leading-[1.12] dark:text-white"
          >
            Personal
            <span className="block font-medium text-slate-700 dark:text-slate-100">Clouds</span>
          </h1>

          <div className="flex items-center gap-2.5">
            {import.meta.env.DEV && (
              <button
                type="button"
                onClick={() => setShowDevPreview((prev) => !prev)}
                className={`rounded-full border px-3 py-1.5 text-[11px] font-medium transition ${
                  showDevPreview
                    ? 'border-amber-400/25 bg-amber-500/10 text-amber-600 dark:text-amber-300/90'
                    : 'border-emerald-400/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                }`}
              >
                {showDevPreview ? 'Dev Sample Preview' : 'Live Phase 1 Only'}
              </button>
            )}

            <button
              type="button"
              onClick={() => void refresh()}
              disabled={status === 'loading'}
              aria-label="Refresh backend connection"
              title="Refresh backend connection"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 dark:border-white/[0.08] dark:bg-[#13161d] dark:text-slate-200 dark:hover:bg-[#1b2029]"
            >
              <RefreshCw className={`h-4 w-4 ${status === 'loading' ? 'animate-spin' : ''}`} />
            </button>

            <Link
              to="/architecture"
              aria-label="Architecture and Status Settings"
              title="Architecture & System Status"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 dark:border-white/[0.08] dark:bg-[#13161d] dark:text-slate-200 dark:hover:bg-[#1b2029]"
            >
              <Settings className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_324px]">
          <div className="space-y-4">
            <div aria-label="Cloud providers" className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
              {providerCards.map((card) => (
                <ProviderCard
                  key={card.providerKey}
                  {...card}
                  isSelected={selectedProvider === card.providerKey}
                  onSelect={setSelectedProvider}
                />
              ))}
            </div>

            <div
              aria-label="File categories"
              className="rounded-[26px] border border-slate-200 bg-white/80 p-3.5 shadow-sm dark:border-white/[0.05] dark:bg-[#101319]"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {DEV_PREVIEW_CATEGORIES.map((category) => (
                  <CategoryCard
                    key={category.id}
                    category={category}
                    showSampleMetrics={showDevPreview}
                  />
                ))}
              </div>
            </div>

            <CloudWorkloadCard showSampleMetrics={showDevPreview} />
          </div>

          <div className="space-y-4">
            <StorageStatisticCard
              selectedProvider={selectedProvider}
              onSelectProvider={setSelectedProvider}
              showSampleMetrics={showDevPreview}
            />
            <RightBottomWidgets
              status={status}
              health={health}
              readiness={readiness}
              error={error}
            />
          </div>
        </div>
      </section>

      {/* Calm Summary Metrics & Platform Overview Strip */}
      <SummaryStatsRow showDevPreview={showDevPreview} />
      <HeroBanner status={status} onRefresh={() => void refresh()} />
    </div>
  );
}
