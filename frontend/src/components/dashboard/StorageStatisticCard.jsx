import { PieChart } from 'lucide-react';
import { ProviderBrandIcon } from '../common/ProviderIcons.jsx';

const SEGMENTS = [
  { key: 'google_drive', label: 'Google Drive', color: '#2563eb', dash: '88 390', offset: '0' },
  { key: 'dropbox', label: 'Dropbox', color: '#64748b', dash: '56 390', offset: '-96' },
  { key: 'cloudx_core', label: 'CloudX Core', color: '#475569', dash: '54 390', offset: '-160' },
  { key: 'onedrive', label: 'OneDrive', color: '#7c3aed', dash: '48 390', offset: '-222' },
];

const CALLOUT_POSITIONS = {
  dropbox: 'top-4 left-1',
  google_drive: 'top-5 right-0',
  cloudx_core: 'bottom-12 left-0',
  onedrive: 'bottom-2 left-1/2 -translate-x-1/2',
};

export function StorageStatisticCard({
  selectedProvider,
  onSelectProvider,
  showSampleMetrics = true,
}) {
  return (
    <section
      aria-labelledby="storage-stat-heading"
      className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/[0.06] dark:bg-[#14171d]"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-white">
            <PieChart className="h-4 w-4" />
          </span>
          <div>
            <h2
              id="storage-stat-heading"
              className="text-sm font-semibold text-slate-900 dark:text-white"
            >
              Storage Statistic
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {showSampleMetrics ? 'Dev Preview · Sample Quota' : 'Phase 1 · Awaiting OAuth'}
            </p>
          </div>
        </div>
      </div>

      <div className="relative mx-auto mt-4 flex h-60 w-full max-w-[260px] items-center justify-center">
        <svg viewBox="0 0 220 220" className="h-52 w-52 -rotate-90" aria-hidden="true">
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

          {/* Background hatched remaining capacity ring */}
          <circle
            cx="110"
            cy="110"
            r="68"
            fill="none"
            stroke="url(#cloudxDiagonalHatch)"
            strokeWidth="26"
            opacity="0.85"
          />

          {showSampleMetrics &&
            SEGMENTS.map((seg) => {
              const active = selectedProvider === seg.key;
              return (
                <circle
                  key={seg.key}
                  cx="110"
                  cy="110"
                  r="68"
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={active ? '30' : '24'}
                  strokeDasharray={seg.dash}
                  strokeDashoffset={seg.offset}
                  strokeLinecap="round"
                  className="transition-all duration-300"
                />
              );
            })}
        </svg>

        {SEGMENTS.map((seg) => {
          const active = selectedProvider === seg.key;
          return (
            <button
              key={seg.key}
              type="button"
              onClick={() => onSelectProvider?.(seg.key)}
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
