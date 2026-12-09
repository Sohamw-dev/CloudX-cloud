import { PieChart as PieIcon } from 'lucide-react';
import { Cell, Pie, PieChart, Tooltip } from 'recharts';
import type { ProviderCardKey } from '../../types/cloudx';
import { ProviderBrandIcon } from '../common/ProviderIcons';

const CHART_SEGMENTS: Array<{
  key: ProviderCardKey;
  label: string;
  value: number;
  color: string;
}> = [
  { key: 'google_drive', label: 'Google Drive', value: 112, color: '#2563eb' },
  { key: 'dropbox', label: 'Dropbox', value: 30, color: '#64748b' },
  { key: 'cloudx_core', label: 'CloudX Core', value: 30, color: '#475569' },
  { key: 'onedrive', label: 'OneDrive', value: 19, color: '#7c3aed' },
];

const CALLOUT_POSITIONS: Record<ProviderCardKey, string> = {
  dropbox: 'top-4 left-1',
  google_drive: 'top-5 right-0',
  cloudx_core: 'bottom-12 left-0',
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
    : [{ key: 'cloudx_core' as const, label: 'Unconnected', value: 1, color: '#334155' }];

  return (
    <section
      aria-labelledby="storage-stat-heading"
      className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/[0.06] dark:bg-[#14171d]"
    >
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
              {showSampleMetrics ? 'Dev Preview · Per-Provider Sample' : 'Phase 1 · Awaiting OAuth'}
            </p>
          </div>
        </div>
      </div>

      <div className="relative mx-auto mt-4 flex h-60 w-full max-w-[260px] items-center justify-center">
        {/* Diagonal hatched capacity background ring */}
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
                opacity={
                  !showSampleMetrics || selectedProvider === entry.key ? 1 : 0.72
                }
              />
            ))}
          </Pie>
          {showSampleMetrics && (
            <Tooltip
              formatter={(value) => [`${value} GB (Sample)`, 'Used']}
              contentStyle={{
                backgroundColor: '#0f172a',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '12px',
                fontSize: '12px',
                color: '#f8fafc',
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
              className={`absolute inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium shadow-md transition ${
                CALLOUT_POSITIONS[seg.key]
              } ${
                active
                  ? 'border-sky-400/60 bg-[#2563eb] text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-white/10 dark:bg-[#1e232d] dark:text-slate-200 dark:hover:border-white/25'
              }`}
            >
              <ProviderBrandIcon providerKey={seg.key} className="h-3 w-3" />
              <span>{seg.label}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
