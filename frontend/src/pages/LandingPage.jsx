import { RefreshCw, Settings } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { ThemeToggle } from '../components/common/ThemeToggle.jsx';
import { CategoryCard } from '../components/dashboard/CategoryCard.jsx';
import { CloudWorkloadCard } from '../components/dashboard/CloudWorkloadCard.jsx';
import { ProviderCard } from '../components/dashboard/ProviderCard.jsx';
import { RightBottomWidgets } from '../components/dashboard/RightBottomWidgets.jsx';
import { StorageStatisticCard } from '../components/dashboard/StorageStatisticCard.jsx';
import {
  DEV_PREVIEW_CATEGORIES,
  DEV_PREVIEW_PROVIDERS,
} from '../data/devPreviewData.js';
import { fetchSystemSnapshot } from '../features/systemSlice.js';

const PROVIDER_CARDS_ORDER = [
  { key: 'dropbox', label: 'Dropbox' },
  { key: 'google_drive', label: 'Google Drive' },
  { key: 'onedrive', label: 'OneDrive' },
  { key: 'cloudx_core', label: 'CloudX Core' },
];

export function LandingPage() {
  const dispatch = useDispatch();
  const { status, health, readiness, info, error } = useSelector((state) => state.system);
  const [selectedProvider, setSelectedProvider] = useState('google_drive');
  const [showDevPreview, setShowDevPreview] = useState(import.meta.env.DEV);

  useEffect(() => {
    if (status === 'idle') {
      dispatch(fetchSystemSnapshot());
    }
  }, [dispatch, status]);

  const backendProvidersByKey = new Map(
    (info?.providers || []).map((provider) => [provider.providerKey, provider])
  );

  const providerCards = PROVIDER_CARDS_ORDER.map((item) => {
    const sample = DEV_PREVIEW_PROVIDERS[item.key];
    const backendDescriptor = backendProvidersByKey.get(item.key);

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
      badgeLabel: backendDescriptor ? `PHASE ${backendDescriptor.plannedPhase} · PLANNED` : 'PLANNED',
      badgeTone: 'amber',
    };
  });

  return (
    <div className="space-y-6">
      {/* Top Header Row matching screenshot */}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            CloudFusion AI
            <span className="block font-medium text-slate-700 dark:text-slate-100">
              Personal Clouds
            </span>
          </h1>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            Unified multi-cloud orchestration · Files stay in your connected OAuth 2.0 accounts
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {import.meta.env.DEV && (
            <button
              type="button"
              onClick={() => setShowDevPreview((prev) => !prev)}
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                showDevPreview
                  ? 'border-amber-400/30 bg-amber-500/10 text-amber-600 dark:text-amber-300'
                  : 'border-emerald-400/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              }`}
            >
              {showDevPreview ? 'Dev Sample Preview' : 'Live Phase 1 Only'}
            </button>
          )}

          <div className="hidden md:block">
            <ThemeToggle />
          </div>

          <button
            type="button"
            onClick={() => dispatch(fetchSystemSnapshot())}
            disabled={status === 'loading'}
            aria-label="Refresh backend connection"
            title="Refresh backend connection"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 dark:border-white/10 dark:bg-[#14171d] dark:text-slate-200 dark:hover:bg-[#1c2029]"
          >
            <RefreshCw className={`h-4 w-4 ${status === 'loading' ? 'animate-spin' : ''}`} />
          </button>

          <Link
            to="/architecture"
            aria-label="System Architecture Settings"
            title="System Architecture & Readiness"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 dark:border-white/10 dark:bg-[#14171d] dark:text-slate-200 dark:hover:bg-[#1c2029]"
          >
            <Settings className="h-4 w-4" />
          </Link>
        </div>
      </header>

      {/* Main Asymmetric Bento Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_330px]">
        {/* Left/Center Main Workspace */}
        <div className="space-y-4">
          {/* Row 1: 4 Cloud Provider Cards */}
          <section aria-label="Cloud providers" className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
            {providerCards.map((card) => (
              <ProviderCard
                key={card.providerKey}
                {...card}
                isSelected={selectedProvider === card.providerKey}
                onSelect={setSelectedProvider}
              />
            ))}
          </section>

          {/* Row 2: 4 Colored Category Cards Container */}
          <section
            aria-label="File categories"
            className="rounded-3xl border border-slate-200 bg-white/80 p-3.5 shadow-sm dark:border-white/[0.06] dark:bg-[#11141a]"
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
          </section>

          {/* Row 3: Cloud Workload */}
          <CloudWorkloadCard showSampleMetrics={showDevPreview} />
        </div>

        {/* Right Analytics & Live Diagnostics Column */}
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
    </div>
  );
}
