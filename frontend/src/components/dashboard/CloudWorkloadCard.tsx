import { ChevronDown } from 'lucide-react';
import { useMemo, useState } from 'react';
import { DEV_PREVIEW_WORKLOAD } from '../../data/devPreviewData';
import type { CloudProviderKey, UnifiedFileItem } from '../../types/cloudx';
import { formatBytes, getProviderLabel } from '../../utils/format';
import {
  AppIconTile,
  TileAppsGridIcon,
  TileAudioWaveIcon,
  TileDocsNoteIcon,
  TileFolderIcon,
  TileImagesPetalIcon,
  TileVideoDisplayIcon,
} from '../common/AppIcons';
import { ProviderBrandIcon } from '../common/ProviderIcons';

const CATEGORY_ICONS = {
  video: TileVideoDisplayIcon,
  apps: TileAppsGridIcon,
  audio: TileAudioWaveIcon,
  images: TileImagesPetalIcon,
  folders: TileFolderIcon,
  docs: TileDocsNoteIcon,
};

interface DisplayWorkloadRow {
  id: string;
  name: string;
  category: keyof typeof CATEGORY_ICONS;
  provider: CloudProviderKey;
  size: string;
  modifiedAt: string;
}

export function CloudWorkloadCard({
  showSampleMetrics = true,
  liveItems = [],
}: {
  showSampleMetrics?: boolean;
  liveItems?: UnifiedFileItem[];
}) {
  const [providerFilter, setProviderFilter] = useState('all');

  const rows: DisplayWorkloadRow[] = useMemo(() => {
    if (liveItems.length > 0) {
      const filtered =
        providerFilter === 'all'
          ? liveItems
          : liveItems.filter((item) => item.providerKey === providerFilter);
      return filtered.slice(0, 6).map((item) => ({
        id: `${item.providerKey}:${item.id}`,
        name: item.name,
        category: item.category,
        provider: item.providerKey,
        size: item.isFolder ? 'Folder' : formatBytes(item.size),
        modifiedAt: new Date(item.modifiedAt).toLocaleDateString(),
      }));
    }

    if (!showSampleMetrics) return [];
    const base =
      providerFilter === 'all'
        ? DEV_PREVIEW_WORKLOAD
        : DEV_PREVIEW_WORKLOAD.filter((row) => row.provider === providerFilter);
    return base.map((r) => ({
      id: r.id,
      name: r.name,
      category: r.category,
      provider: r.provider,
      size: r.size,
      modifiedAt: r.modifiedAt,
    }));
  }, [liveItems, providerFilter, showSampleMetrics]);

  return (
    <section
      aria-labelledby="workload-heading"
      className="overflow-hidden rounded-md border border-slate-200 bg-white dark:border-white/[0.07] dark:bg-[#13161d]"
    >
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 border-b border-slate-200 px-5 py-3.5 dark:border-white/[0.06]">
        <div aria-hidden="true" />
        <h2
          id="workload-heading"
          className="text-center text-sm font-semibold text-slate-900 dark:text-white"
        >
          Cloud Workload
        </h2>

        <div className="relative justify-self-end">
          <select
            aria-label="Filter workload by cloud provider"
            value={providerFilter}
            onChange={(e) => setProviderFilter(e.target.value)}
            className="appearance-none rounded-md border border-slate-200 bg-white py-1.5 pr-8 pl-3 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#00B8F4] dark:border-white/10 dark:bg-[#0b0d11] dark:text-slate-200"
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

      {rows.length === 0 ? (
        <div className="px-5 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
          {showSampleMetrics && liveItems.length === 0
            ? 'No sample workload entries match the selected provider filter.'
            : 'Live file workload will appear once you authorize Google Drive, OneDrive, or Dropbox.'}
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
                const CategoryIcon = CATEGORY_ICONS[item.category] || TileAppsGridIcon;
                return (
                  <tr
                    key={item.id}
                    className="transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.025]"
                  >
                    <td className="py-3 pr-4 pl-5">
                      <div className="flex items-center gap-3">
                        <AppIconTile size="sm">
                          <CategoryIcon className="h-4 w-4" />
                        </AppIconTile>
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
