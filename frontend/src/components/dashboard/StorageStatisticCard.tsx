import { Cell, Pie, PieChart, Tooltip } from 'recharts';
import { PROVIDER_FREE_TIERS } from '../../data/providerTiers';
import type { CloudConnectionStatus, ProviderCardKey } from '../../types/cloudx';
import { formatBytes } from '../../utils/format';
import { AppIconTile, TilePieStatIcon } from '../common/AppIcons';
import { ProviderBrandIcon } from '../common/ProviderIcons';

const PROVIDER_CHART_META: Array<{
  key: ProviderCardKey;
  label: string;
  color: string;
}> = [
  { key: 'google_drive', label: 'Google Drive', color: '#00B8F4' },
  { key: 'onedrive', label: 'OneDrive', color: '#2563eb' },
  { key: 'icloud', label: 'iCloud', color: '#cbd5e1' },
  { key: 'dropbox', label: 'Dropbox', color: '#334155' },
];

const CALLOUT_POSITIONS: Record<ProviderCardKey, string> = {
  dropbox: 'top-3 left-0',
  google_drive: 'top-4 right-0',
  icloud: 'bottom-10 left-0',
  onedrive: 'bottom-0 left-1/2 -translate-x-1/2',
};

const EMPTY_SEGMENT = { key: 'google_drive' as const, label: 'No data', value: 1, color: '#e2e8f0' };

function quotaReadout(connection?: CloudConnectionStatus): string {
  if (!connection?.connected) return 'Not connected';
  const used = connection.quota?.usedBytes;
  const total = connection.quota?.totalBytes;
  if (used === null || used === undefined) return 'Quota unavailable';
  return total === null || total === undefined
    ? `${formatBytes(used)} used`
    : `${formatBytes(used)} / ${formatBytes(total)}`;
}

export function StorageStatisticCard({
  selectedProvider,
  onSelectProvider,
  liveConnections = {},
}: {
  selectedProvider: ProviderCardKey;
  onSelectProvider: (key: ProviderCardKey) => void;
  liveConnections?: Record<string, CloudConnectionStatus>;
}) {
  const liveSegments = PROVIDER_CHART_META.map((seg) => {
    const conn = liveConnections[seg.key];
    if (conn?.connected && conn.quota?.usedBytes !== null && conn.quota?.usedBytes !== undefined) {
      return {
        ...seg,
        value: Math.max(0.05, Number((conn.quota.usedBytes / (1024 * 1024 * 1024)).toFixed(3))),
      };
    }
    return { ...seg, value: 0 };
  }).filter((segment) => segment.value > 0);

  const hasQuotaData = liveSegments.length > 0;
  const data = hasQuotaData ? liveSegments : [EMPTY_SEGMENT];

  const selectedConn = liveConnections[selectedProvider];
  const selectedMeta =
    PROVIDER_CHART_META.find((segment) => segment.key === selectedProvider) ??
    PROVIDER_CHART_META[0];
  const centerReadout = quotaReadout(selectedConn);

  return (
    <section
      aria-labelledby="storage-stat-heading"
      className="flex h-full flex-col justify-between rounded-md border border-slate-200 bg-white p-6 shadow-xs dark:border-white/[0.06] dark:bg-[#13161d]"
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <AppIconTile size="lg">
              <TilePieStatIcon className="h-8 w-8" />
            </AppIconTile>
            <h2
              id="storage-stat-heading"
              className="text-base font-semibold text-slate-900 dark:text-white"
            >
              Storage
            </h2>
          </div>
        </div>

        <div className="relative mx-auto mt-6 flex h-[316px] w-full max-w-[350px] items-center justify-center">
          <svg
            viewBox="0 0 280 280"
            className="pointer-events-none absolute h-[280px] w-[280px]"
            aria-hidden="true"
          >
            <defs>
              <pattern
                id="cloudxDiagonalHatch"
                width="7"
                height="7"
                patternTransform="rotate(45 0 0)"
                patternUnits="userSpaceOnUse"
              >
                <line x1="0" y1="0" x2="0" y2="7" stroke="#94a3b8" strokeWidth="2.4" />
              </pattern>
            </defs>
            <circle
              cx="140"
              cy="140"
              r="92"
              fill="none"
              stroke="url(#cloudxDiagonalHatch)"
              strokeWidth="30"
              opacity="0.4"
            />
          </svg>

          <PieChart width={280} height={280}>
            <Pie
              data={data}
              dataKey="value"
              nameKey="label"
              cx="50%"
              cy="50%"
              innerRadius={74}
              outerRadius={110}
              paddingAngle={hasQuotaData && liveSegments.length > 1 ? 5 : 0}
              stroke="none"
              isAnimationActive={false}
            >
              {data.map((entry) => (
                <Cell
                  key={entry.key}
                  fill={entry.color}
                  opacity={
                    !hasQuotaData || selectedProvider === entry.key ? 1 : 0.72
                  }
                />
              ))}
            </Pie>
            {hasQuotaData && (
              <Tooltip
                formatter={(value) => [`${value} GB used`, 'Used']}
                contentStyle={{
                  backgroundColor: '#080a0d',
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: '6px',
                  fontSize: '12px',
                  color: '#ffffff',
                }}
              />
            )}
          </PieChart>

          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {selectedMeta.label}
            </span>
            <span className="mt-0.5 px-6 text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              {centerReadout}
            </span>
            {!selectedConn?.connected && (
              <span className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                Free tier {PROVIDER_FREE_TIERS[selectedProvider].limitLabel}
              </span>
            )}
          </div>

          {PROVIDER_CHART_META.map((seg) => {
            const active = selectedProvider === seg.key;
            return (
              <button
                key={seg.key}
                type="button"
                onClick={() => onSelectProvider(seg.key)}
                className={`absolute inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium shadow-sm transition ${
                  CALLOUT_POSITIONS[seg.key]
                } ${
                  active
                    ? 'border-[#1a73e8] bg-[#1a73e8] text-white dark:border-[#00B8F4]/60 dark:bg-[#2563eb]'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-white/10 dark:bg-[#191d25] dark:text-slate-200 dark:hover:border-white/25'
                }`}
              >
                <ProviderBrandIcon providerKey={seg.key} className="h-5 w-5" />
                <span>{seg.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-6 divide-y divide-slate-100 border-t border-slate-200 pt-2 dark:divide-white/[0.05] dark:border-white/[0.06]">
        {PROVIDER_CHART_META.map((seg) => {
          const freeTier = PROVIDER_FREE_TIERS[seg.key];
          const conn = liveConnections[seg.key];
          const active = selectedProvider === seg.key;
          const rowQuotaText = conn?.connected
            ? quotaReadout(conn)
            : `Free tier ${freeTier.limitLabel}`;

          return (
            <button
              key={seg.key}
              type="button"
              onClick={() => onSelectProvider(seg.key)}
              className={`flex w-full items-center justify-between py-3 text-left text-sm transition ${
                active
                  ? 'font-medium text-slate-900 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <span className="inline-flex items-center gap-2.5 font-medium">
                <ProviderBrandIcon providerKey={seg.key} className="h-5 w-5" />
                <span>{seg.label}</span>
              </span>
              <span className="tabular-nums font-medium">{rowQuotaText}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
