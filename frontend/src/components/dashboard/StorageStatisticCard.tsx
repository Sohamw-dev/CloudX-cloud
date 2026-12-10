import { PieChart as PieIcon } from 'lucide-react';
import { Cell, Pie, PieChart, Tooltip } from 'recharts';
import { DEV_PREVIEW_PROVIDERS, PROVIDER_FREE_TIERS } from '../../data/devPreviewData';
import type { ProviderCardKey } from '../../types/cloudx';
import { ProviderBrandIcon } from '../common/ProviderIcons';

const CHART_SEGMENTS: Array<{
  key: ProviderCardKey;
  label: string;
  value: number;
  color: string;
}> = [
  { key: 'google_drive', label: 'Google Drive', value: 6.4, color: '#00B8F4' },
  { key: 'onedrive', label: 'OneDrive', value: 2.1, color: '#2563eb' },
  { key: 'icloud', label: 'iCloud', value: 1.9, color: '#cbd5e1' },
  { key: 'dropbox', label: 'Dropbox', value: 0.8, color: '#334155' },
];

const CALLOUT_POSITIONS: Record<ProviderCardKey, string> = {
  dropbox: 'top-4 left-1',
  google_drive: 'top-5 right-0',
  icloud: 'bottom-12 left-0',
  onedrive: 'bottom-2 left-1/2 -translate-x-1/2',
};

export function StorageStatisticCard({
  selectedProvider,
  onSelectProvider,
  showSampleMetrics = true,
}: {
  selectedProvider: ProviderCardKey;
  onSelectProvider: (key: ProviderCardKey) => void;
  showSampleMetrics?: boolean;
}) {
  const data = showSampleMetrics
    ? CHART_SEGMENTS
    : [{ key: 'google_drive' as const, label: 'Unconnected', value: 1, color: '#334155' }];

  return (
    <section
      aria-labelledby="storage-stat-heading"
      className="flex h-full flex-col justify-between rounded-md border border-slate-200 bg-white p-5 shadow-sm dark:border-white/[0.06] dark:bg-[#13161d]"
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-white">
              <PieIcon className="h-4 w-4" />
            </span>
            <div>
              <h2
                id="storage-stat-heading"
                className="text-sm font-semibold text-slate-900 dark:text-white"
              >
                Storage Statistic
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {showSampleMetrics ? 'Free Tier Sample (Per Provider)' : 'Phase 1 · Awaiting OAuth'}
              </p>
            </div>
          </div>
        </div>

        <div className="relative mx-auto mt-4 flex h-60 w-full max-w-[260px] items-center justify-center">
          <svg viewBox="0 0 210 210" className="pointer-events-none absolute h-[210px] w-[210px]" aria-hidden="true">
            <defs>
              <pattern
                id="cloudxDiagonalHatch"
                width="6"
                height="6"
                patternTransform="rotate(45 0 0)"
                patternUnits="userSpaceOnUse"
              >
                <line x1="0" y1="0" x2="0" y2="6" stroke="#334155" strokeWidth="2.4" />
              </pattern>
            </defs>
            <circle
              cx="105"
              cy="105"
              r="67"
              fill="none"
              stroke="url(#cloudxDiagonalHatch)"
              strokeWidth="22"
              opacity="0.7"
            />
          </svg>

          <PieChart width={210} height={210}>
            <Pie
              data={data}
              dataKey="value"
              nameKey="label"
              cx="50%"
              cy="50%"
              innerRadius={56}
              outerRadius={78}
              paddingAngle={showSampleMetrics ? 5 : 0}
              stroke="none"
              isAnimationActive={false}
            >
              {data.map((entry) => (
                <Cell
                  key={entry.key}
                  fill={entry.color}
                  opacity={!showSampleMetrics || selectedProvider === entry.key ? 1 : 0.72}
                />
              ))}
            </Pie>
            {showSampleMetrics && (
              <Tooltip
                formatter={(value) => [`${value} GB used (Free Tier Sample)`, 'Used']}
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

          {CHART_SEGMENTS.map((seg) => {
            const active = selectedProvider === seg.key;
            return (
              <button
                key={seg.key}
                type="button"
                onClick={() => onSelectProvider(seg.key)}
                className={`absolute inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium shadow-md transition ${
                  CALLOUT_POSITIONS[seg.key]
                } ${
                  active
                    ? 'border-[#00B8F4]/60 bg-[#2563eb] text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-white/10 dark:bg-[#191d25] dark:text-slate-200 dark:hover:border-white/25'
                }`}
              >
                <ProviderBrandIcon providerKey={seg.key} className="h-3 w-3" />
                <span>{seg.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Per-Provider Quota Breakdown */}
      <div className="mt-5 divide-y divide-slate-100 border-t border-slate-200 pt-2 dark:divide-white/[0.05] dark:border-white/[0.06]">
        {CHART_SEGMENTS.map((seg) => {
          const sample = DEV_PREVIEW_PROVIDERS[seg.key];
          const freeTier = PROVIDER_FREE_TIERS[seg.key];
          const active = selectedProvider === seg.key;

          return (
            <button
              key={seg.key}
              type="button"
              onClick={() => onSelectProvider(seg.key)}
              className={`flex w-full items-center justify-between py-2.5 text-left text-xs transition ${
                active
                  ? 'text-slate-900 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <span className="inline-flex items-center gap-2 font-medium">
                <ProviderBrandIcon providerKey={seg.key} className="h-4 w-4" />
                <span>{seg.label}</span>
              </span>
              <span className="tabular-nums">
                {showSampleMetrics ? `${sample.usedLabel} / ${sample.totalLabel}` : `0 / ${freeTier.limitGb} GB`}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
