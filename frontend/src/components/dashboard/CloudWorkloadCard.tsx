import { ChevronDown, Image as ImageIcon, LayoutGrid, Music, PieChart, Video } from 'lucide-react';
import { useMemo, useState } from 'react';
import { DEV_PREVIEW_WORKLOAD } from '../../data/devPreviewData';

const TOTAL_TICKS = 56;

const ROW_BADGES = {
  video: { icon: Video, style: 'bg-[#00B8F4] text-[#080a0d]' },
  apps: { icon: LayoutGrid, style: 'bg-[#2563eb] text-white' },
  audio: { icon: Music, style: 'bg-slate-900 text-white dark:bg-white/15 dark:text-white' },
  images: { icon: ImageIcon, style: 'bg-slate-200 text-slate-900 dark:bg-white text-[#080a0d]' },
};

function getTickColor(index: number, showSampleMetrics: boolean): string {
  if (!showSampleMetrics) return 'bg-slate-300 dark:bg-white/10';
  if (index < 12) return 'bg-[#00B8F4]';
  if (index < 26) return 'bg-[#2563eb]';
  if (index < 34) return 'bg-slate-700 dark:bg-white/80';
  if (index < 40) return 'bg-slate-400 dark:bg-slate-500';
  return 'bg-slate-200 dark:bg-white/10';
}

export function CloudWorkloadCard({ showSampleMetrics = true }: { showSampleMetrics?: boolean }) {
  const [providerFilter, setProviderFilter] = useState('all');

  const rows = useMemo(() => {
    if (!showSampleMetrics) return [];
    if (providerFilter === 'all') return DEV_PREVIEW_WORKLOAD;
    return DEV_PREVIEW_WORKLOAD.filter((row) => row.provider === providerFilter);
  }, [providerFilter, showSampleMetrics]);

  return (
    <section
      aria-labelledby="workload-heading"
      className="rounded-md border border-slate-200 bg-white p-5 shadow-sm dark:border-white/[0.06] dark:bg-[#13161d]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 id="workload-heading" className="text-base font-semibold text-slate-900 dark:text-white">
            Cloud workload
          </h2>
          {showSampleMetrics && (
            <span className="rounded-sm border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-400">
              Dev Sample
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200">
            <PieChart className="h-4 w-4" />
          </span>
          <div className="relative">
            <select
              aria-label="Filter workload by cloud provider"
              value={providerFilter}
              onChange={(e) => setProviderFilter(e.target.value)}
              className="appearance-none rounded-md border border-slate-200 bg-slate-50 py-1.5 pr-8 pl-3.5 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#00B8F4] dark:border-white/10 dark:bg-[#1a1e26] dark:text-slate-200"
            >
              <option value="all">All Clouds</option>
              <option value="google_drive">Google Drive</option>
              <option value="dropbox">Dropbox</option>
              <option value="onedrive">OneDrive</option>
              <option value="icloud">iCloud</option>
            </select>
            <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <span className="text-2xl font-bold text-slate-900 dark:text-white">
            {showSampleMetrics ? '53%' : '0%'}
          </span>
          <span className="rounded-md bg-[#00B8F4]/15 px-2 py-0.5 text-xs font-semibold text-sky-700 dark:bg-[#2563eb] dark:text-white">
            {showSampleMetrics ? '3.2%' : 'Phase 1'}
          </span>
        </div>

        <div
          aria-hidden="true"
          className="flex flex-1 items-center justify-between gap-[3px] overflow-hidden py-1"
        >
          {Array.from({ length: TOTAL_TICKS }, (_, idx) => (
            <span
              key={idx}
              className={`h-5 w-[2.5px] shrink-0 rounded-full ${getTickColor(idx, showSampleMetrics)}`}
            />
          ))}
        </div>
      </div>

      <div className="mt-5 space-y-2">
        {rows.length === 0 ? (
          <div className="rounded-md border border-dashed border-slate-200 px-4 py-5 text-center text-xs text-slate-500 dark:border-white/10 dark:text-slate-400">
            {showSampleMetrics
              ? 'No sample workload entries match the selected provider filter.'
              : 'Live file workload will appear after connecting Google Drive, OneDrive, or Dropbox in Phase 2.'}
          </div>
        ) : (
          rows.map((item) => {
            const badge = ROW_BADGES[item.category] || ROW_BADGES.apps;
            const Icon = badge.icon;
            return (
              <div
                key={item.id}
                className="grid grid-cols-12 items-center gap-2 rounded-md border border-slate-100 bg-slate-50/80 px-3.5 py-2.5 text-xs transition hover:border-slate-200 dark:border-white/[0.04] dark:bg-[#191d25] dark:hover:border-white/10"
              >
                <div className="col-span-6 flex items-center gap-3 sm:col-span-5">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${badge.style}`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="truncate font-medium text-slate-900 dark:text-slate-100">
                    {item.name}
                  </span>
                </div>
                <span className="col-span-3 text-slate-500 sm:col-span-2 dark:text-slate-400">
                  {item.size}
                </span>
                <span className="hidden text-slate-500 sm:col-span-2 sm:block dark:text-slate-400">
                  {item.duration}
                </span>
                <span className="hidden text-slate-500 md:col-span-1 md:block dark:text-slate-400">
                  {item.date}
                </span>
                <span className="col-span-3 truncate text-right text-slate-600 sm:col-span-2 dark:text-slate-300">
                  {item.owner}
                </span>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
