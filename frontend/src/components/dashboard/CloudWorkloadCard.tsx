import { ChevronDown, Image as ImageIcon, LayoutGrid, Music, Video } from 'lucide-react';
import { useMemo, useState } from 'react';
import { DEV_PREVIEW_WORKLOAD } from '../../data/devPreviewData';
import { getProviderLabel } from '../../utils/format';
import { ProviderBrandIcon } from '../common/ProviderIcons';

const CATEGORY_ICONS = {
  video: Video,
  apps: LayoutGrid,
  audio: Music,
  images: ImageIcon,
};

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
      className="overflow-hidden rounded-md border border-slate-200 bg-white dark:border-white/[0.07] dark:bg-[#13161d]"
    >
      {/* Flat Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5 dark:border-white/[0.06]">
        <div className="flex items-center gap-3">
          <h2 id="workload-heading" className="text-sm font-semibold text-slate-900 dark:text-white">
            Cloud workload
          </h2>
          <span className="text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">
            {showSampleMetrics ? '53% sample allocation' : '0% active'}
          </span>
          {showSampleMetrics && (
            <span className="rounded-sm border border-slate-200 bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-slate-500 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-400">
              Sample
            </span>
          )}
        </div>

        <div className="relative">
          <select
            aria-label="Filter workload by cloud provider"
            value={providerFilter}
            onChange={(e) => setProviderFilter(e.target.value)}
            className="appearance-none rounded-md border border-slate-200 bg-slate-50 py-1.5 pr-8 pl-3 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#00B8F4] dark:border-white/10 dark:bg-[#0b0d11] dark:text-slate-200"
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

      {/* Slim Proportional Bar (clean, zero barcode ticks) */}
      <div className="flex h-1 w-full bg-slate-100 dark:bg-white/[0.04]" aria-hidden="true">
        {showSampleMetrics && (
          <>
            <div className="h-full w-[24%] bg-[#00B8F4]" />
            <div className="h-full w-[14%] bg-[#2563eb]" />
            <div className="h-full w-[9%] bg-slate-400 dark:bg-white/70" />
            <div className="h-full w-[6%] bg-slate-600" />
          </>
        )}
      </div>

      {/* Flat Google Drive–style File Table */}
      {rows.length === 0 ? (
        <div className="px-5 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
          {showSampleMetrics
            ? 'No sample workload entries match the selected provider filter.'
            : 'Live file workload will appear after connecting Google Drive, OneDrive, or Dropbox in Phase 2.'}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-medium text-slate-500 dark:border-white/[0.06] dark:text-slate-400">
                <th className="py-2.5 pr-4 pl-5 font-medium">Name</th>
                <th className="px-4 py-2.5 font-medium">Cloud</th>
                <th className="px-4 py-2.5 text-right font-medium">Size</th>
                <th className="py-2.5 pr-5 pl-4 text-right font-medium">Modified</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
              {rows.map((item) => {
                const CategoryIcon = CATEGORY_ICONS[item.category] || LayoutGrid;
                return (
                  <tr
                    key={item.id}
                    className="transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.025]"
                  >
                    <td className="py-3 pr-4 pl-5">
                      <div className="flex items-center gap-3">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-sm border border-slate-200 bg-slate-50 text-slate-700 dark:border-white/10 dark:bg-[#0b0d11] dark:text-slate-300">
                          <CategoryIcon className="h-3.5 w-3.5" />
                        </span>
                        <span className="truncate font-medium text-slate-900 dark:text-slate-100">
                          {item.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-300">
                        <ProviderBrandIcon providerKey={item.provider} className="h-4 w-4 shrink-0" />
                        <span>{getProviderLabel(item.provider)}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-600 dark:text-slate-400">
                      {item.size}
                    </td>
                    <td className="py-3 pr-5 pl-4 text-right tabular-nums text-slate-500 dark:text-slate-400">
                      {item.modifiedAt}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
