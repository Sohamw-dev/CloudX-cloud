import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AppIconTile,
  TileAnalyticsBarIcon,
  TileCloudIcon,
  TileDocsNoteIcon,
  TileFolderIcon,
  TilePieStatIcon,
  TileRefreshIcon,
  TileShieldCheckIcon,
} from '../components/common/AppIcons';
import { ProviderBrandIcon } from '../components/common/ProviderIcons';
import { StatusBadge } from '../components/common/StatusBadge';
import { cloudService } from '../services/cloudService';
import type { NormalizedApiError, StorageAnalyticsSummary } from '../types/cloudx';
import { formatBytes, getProviderLabel } from '../utils/format';

const EMPTY_SUMMARY: StorageAnalyticsSummary = {
  quotas: [
    {
      providerKey: 'google_drive',
      displayName: 'Google Drive',
      usedBytes: null,
      totalBytes: null,
      availableBytes: null,
      isEstimated: false,
      reportingStatus: 'unavailable',
      syncedAt: null,
    },
    {
      providerKey: 'onedrive',
      displayName: 'Microsoft OneDrive',
      usedBytes: null,
      totalBytes: null,
      availableBytes: null,
      isEstimated: false,
      reportingStatus: 'unavailable',
      syncedAt: null,
    },
    {
      providerKey: 'dropbox',
      displayName: 'Dropbox',
      usedBytes: null,
      totalBytes: null,
      availableBytes: null,
      isEstimated: false,
      reportingStatus: 'unavailable',
      syncedAt: null,
    },
    {
      providerKey: 'icloud',
      displayName: 'iCloud',
      usedBytes: null,
      totalBytes: null,
      availableBytes: null,
      isEstimated: false,
      reportingStatus: 'unavailable',
      syncedAt: null,
    },
  ],
  pooled: false,
  totals: {
    connectedCount: 0,
    reportedQuotaCount: 0,
    unavailableQuotaCount: 4,
    reportedUsedBytes: 0,
    reportedQuotaBytes: 0,
    totalFilesScanned: 0,
  },
  typeBreakdown: [
    { category: 'images', count: 0, totalBytes: 0 },
    { category: 'video', count: 0, totalBytes: 0 },
    { category: 'apps', count: 0, totalBytes: 0 },
    { category: 'audio', count: 0, totalBytes: 0 },
    { category: 'docs', count: 0, totalBytes: 0 },
    { category: 'folders', count: 0, totalBytes: 0 },
  ],
  largestFiles: [],
  duplicateGroups: [],
  recentActivity: [],
  providerErrors: [],
};

function toGb(bytes: number | null): number {
  if (!bytes || bytes <= 0) return 0;
  return Number((bytes / (1024 * 1024 * 1024)).toFixed(2));
}

export function AnalyticsPage() {
  const [summary, setSummary] = useState<StorageAnalyticsSummary>(EMPTY_SUMMARY);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await cloudService.getAnalyticsSummary();
      setSummary(data);
    } catch (err) {
      const apiErr = err as NormalizedApiError;
      setError(apiErr.message || 'Unable to load storage analytics from CloudX API.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    cloudService
      .getAnalyticsSummary()
      .then((data) => {
        if (active) setSummary(data);
      })
      .catch((err: unknown) => {
        if (active) {
          const apiErr = err as NormalizedApiError;
          setError(apiErr.message || null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const chartSeries = summary.quotas.map((q) => ({
    name: q.displayName,
    usedGb: toGb(q.usedBytes),
    availableGb: toGb(q.availableBytes),
  }));

  const maxCategoryBytes = Math.max(
    1,
    ...summary.typeBreakdown.map((item) => item.totalBytes)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Storage Analytics
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Per-provider quota consumption, file-type distribution, largest assets, and safe
            cross-provider duplicate review. Individual quotas are never combined into a shared pool.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadAnalytics()}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 dark:border-white/10 dark:bg-[#14171d] dark:text-white"
        >
          <TileRefreshIcon className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh Analytics
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-md border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-300"
        >
          {error}
        </div>
      )}

      {/* Executive Summary KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-md border border-slate-200 bg-white p-5 dark:border-white/[0.06] dark:bg-[#13161d]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Connected Accounts
            </span>
            <AppIconTile size="sm">
              <TileCloudIcon className="h-4 w-4" />
            </AppIconTile>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
            {summary.totals.connectedCount} / 4
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            OAuth 2.0 verified sessions
          </p>
        </div>

        <div className="rounded-md border border-slate-200 bg-white p-5 dark:border-white/[0.06] dark:bg-[#13161d]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Reported Storage Used
            </span>
            <AppIconTile size="sm">
              <TilePieStatIcon className="h-4 w-4" />
            </AppIconTile>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
            {summary.totals.reportedQuotaCount > 0
              ? formatBytes(summary.totals.reportedUsedBytes)
              : '0 B'}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            {summary.totals.reportedQuotaCount} reporting ·{' '}
            {summary.totals.unavailableQuotaCount} unavailable
          </p>
        </div>

        <div className="rounded-md border border-slate-200 bg-white p-5 dark:border-white/[0.06] dark:bg-[#13161d]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Scanned Cloud Items
            </span>
            <AppIconTile size="sm">
              <TileFolderIcon className="h-4 w-4" />
            </AppIconTile>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
            {summary.totals.totalFilesScanned}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Across active providers
          </p>
        </div>

        <div className="rounded-md border border-slate-200 bg-white p-5 dark:border-white/[0.06] dark:bg-[#13161d]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Duplicate Groups
            </span>
            <AppIconTile size="sm">
              <TileShieldCheckIcon className="h-4 w-4" />
            </AppIconTile>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
            {summary.duplicateGroups.length}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Manual review only · No auto-delete
          </p>
        </div>
      </div>

      {/* Main Analytics Grid: Per-Provider BarChart + Reported Quota Cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_380px]">
        <section className="rounded-md border border-slate-200 bg-white p-6 dark:border-white/[0.06] dark:bg-[#13161d]">
          <div className="flex items-center gap-2.5">
            <AppIconTile size="sm">
              <TileAnalyticsBarIcon className="h-4 w-4" />
            </AppIconTile>
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Per-Provider Storage Consumption
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {summary.totals.reportedQuotaCount > 0
                  ? 'Live bytes reported individually by each connected provider API (not pooled).'
                  : 'Connect an account in Connected Clouds to inspect live provider quota telemetry.'}
              </p>
            </div>
          </div>

          <div className="mt-6 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartSeries}>
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} unit=" GB" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '6px',
                    fontSize: '12px',
                    color: '#ffffff',
                  }}
                />
                <Bar dataKey="usedGb" name="Used (GB)" fill="#2563eb" radius={[4, 4, 0, 0]} />
                <Bar
                  dataKey="availableGb"
                  name="Available (GB)"
                  fill="#0ea5e9"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-md border border-slate-200 bg-white p-6 dark:border-white/[0.06] dark:bg-[#13161d]">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Provider Quota Integrity
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Explicitly distinguishes reported provider APIs from unavailable quotas.
          </p>

          <div className="mt-4 space-y-3">
            {summary.quotas.map((q) => (
              <div
                key={q.providerKey}
                className="rounded-md border border-slate-200 p-3 dark:border-white/[0.06]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
                    <ProviderBrandIcon providerKey={q.providerKey} className="h-4 w-4" />
                    <span>{q.displayName}</span>
                  </span>
                  <StatusBadge
                    status={q.reportingStatus === 'reported' ? 'ready' : 'not_configured'}
                  />
                </div>
                <p className="mt-1.5 text-xs tabular-nums text-slate-600 dark:text-slate-300">
                  {q.reportingStatus === 'reported' && q.usedBytes !== null
                    ? `${formatBytes(q.usedBytes)}${
                        q.totalBytes !== null ? ` / ${formatBytes(q.totalBytes)}` : ' (unlimited cap)'
                      }`
                    : q.note || 'Quota unavailable until OAuth account is connected.'}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* File-Type Distribution & Largest Files */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-md border border-slate-200 bg-white p-6 dark:border-white/[0.06] dark:bg-[#13161d]">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            File-Type Distribution
          </h2>
          <div className="mt-4 space-y-3">
            {summary.typeBreakdown.map((bucket) => {
              const pct = Math.min(100, Math.round((bucket.totalBytes / maxCategoryBytes) * 100));
              return (
                <div key={bucket.category} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium capitalize text-slate-800 dark:text-slate-200">
                      {bucket.category} ({bucket.count})
                    </span>
                    <span className="tabular-nums text-slate-600 dark:text-slate-400">
                      {formatBytes(bucket.totalBytes)}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-sm bg-slate-100 dark:bg-white/10">
                    <div
                      className="h-full bg-[#2563eb]"
                      style={{ width: `${bucket.totalBytes > 0 ? Math.max(4, pct) : 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-md border border-slate-200 bg-white p-6 dark:border-white/[0.06] dark:bg-[#13161d]">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Largest Cloud Files
          </h2>
          {summary.largestFiles.length === 0 ? (
            <div className="mt-4 rounded-md border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500 dark:border-white/10 dark:text-slate-400">
              No remote cloud files scanned yet.{' '}
              <Link to="/clouds" className="font-medium text-sky-600 hover:underline">
                Connect a cloud provider
              </Link>{' '}
              to analyze file distribution.
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100 text-xs dark:divide-white/[0.05]">
              {summary.largestFiles.slice(0, 6).map((file) => (
                <li
                  key={`${file.providerKey}:${file.id}`}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <ProviderBrandIcon providerKey={file.providerKey} className="h-4 w-4 shrink-0" />
                    <span className="truncate font-medium text-slate-900 dark:text-slate-100">
                      {file.name}
                    </span>
                  </div>
                  <span className="shrink-0 tabular-nums font-semibold text-slate-700 dark:text-slate-300">
                    {formatBytes(file.size)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Cross-Provider Duplicate Detection & Recent Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-md border border-slate-200 bg-white p-6 dark:border-white/[0.06] dark:bg-[#13161d]">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Cross-Provider Duplicate Report
            </h2>
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Review only · Safe mode
            </span>
          </div>

          {summary.duplicateGroups.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
              No duplicate checksum or filename/size matches found across connected providers.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {summary.duplicateGroups.map((group) => (
                <div
                  key={group.groupKey}
                  className="rounded-md border border-slate-200 p-3 text-xs dark:border-white/10"
                >
                  <div className="flex items-center justify-between font-semibold text-slate-900 dark:text-white">
                    <span>
                      {group.files[0]?.name} ({group.files.length} copies)
                    </span>
                    <span className="tabular-nums">{formatBytes(group.size)}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    Matched via{' '}
                    {group.matchType === 'checksum' ? 'provider checksum' : 'name & byte size'}:{' '}
                    {group.files.map((f) => getProviderLabel(f.providerKey)).join(', ')}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-md border border-slate-200 bg-white p-6 dark:border-white/[0.06] dark:bg-[#13161d]">
          <div className="flex items-center gap-2">
            <AppIconTile size="xs">
              <TileDocsNoteIcon className="h-3.5 w-3.5" />
            </AppIconTile>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Recent Activity Timeline
            </h2>
          </div>

          {summary.recentActivity.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
              No cloud uploads or file operations logged yet.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100 text-xs dark:divide-white/[0.05]">
              {summary.recentActivity.slice(0, 6).map((act) => (
                <li key={act.id} className="flex items-center justify-between gap-2 py-2">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-800 dark:text-slate-200">
                      {act.fileName}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {act.action} · {new Date(act.timestamp).toLocaleTimeString()}
                    </p>
                  </div>
                  <StatusBadge status={act.status === 'failure' ? 'error' : 'ready'} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
