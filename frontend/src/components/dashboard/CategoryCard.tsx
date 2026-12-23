import { Link } from 'react-router-dom';
import {
  AppIconTile,
  TileAppsGridIcon,
  TileAudioWaveIcon,
  TileImagesPetalIcon,
  TileVideoDisplayIcon,
} from '../common/AppIcons';

export interface CategoryMetric {
  id: 'images' | 'video' | 'apps' | 'audio';
  title: string;
  filesCount: string;
  sizeLabel: string;
  percent: number;
}

const ICONS = {
  images: TileImagesPetalIcon,
  video: TileVideoDisplayIcon,
  apps: TileAppsGridIcon,
  audio: TileAudioWaveIcon,
};

export function CategoryPanel({ categories }: { categories: CategoryMetric[] }) {
  return (
    <div
      aria-label="File categories"
      className="grid grid-cols-1 divide-y divide-slate-200 overflow-hidden rounded-md border border-slate-200 bg-white sm:grid-cols-2 sm:divide-y-0 xl:grid-cols-4 xl:divide-x dark:divide-white/[0.06] dark:border-white/[0.07] dark:bg-[#13161d]"
    >
      {categories.map((category) => {
        const Icon = ICONS[category.id] || TileAppsGridIcon;
        const widthPct = Math.max(0, Math.min(100, category.percent));

        return (
          <Link
            key={category.id}
            to={`/files?category=${category.id}`}
            className="group flex flex-col justify-between p-5 transition hover:bg-slate-50 dark:hover:bg-white/[0.025]"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <AppIconTile size="lg">
                  <Icon className="h-8 w-8" />
                </AppIconTile>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  {category.title}
                </h3>
              </div>
              <span className="text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                {widthPct}%
              </span>
            </div>

            <div className="mt-5 flex items-baseline justify-between text-sm">
              <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {category.filesCount}{' '}
                <span className="font-normal text-slate-500 dark:text-slate-400">files</span>
              </span>
              <span className="font-semibold tabular-nums text-slate-700 dark:text-slate-300">
                {category.sizeLabel}
              </span>
            </div>

            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-sm bg-slate-200 dark:bg-white/[0.07]">
              <div
                className="h-full bg-[#2563eb] transition-all duration-300 group-hover:bg-[#00B8F4]"
                style={{ width: `${widthPct}%` }}
              />
            </div>
          </Link>
        );
      })}
    </div>
  );
}
