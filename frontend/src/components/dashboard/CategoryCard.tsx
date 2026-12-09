import { Image as ImageIcon, LayoutGrid, Music, Plus, Video } from 'lucide-react';
import { WORKSPACE_AVATARS, type DevCategorySample } from '../../data/devPreviewData';

const CATEGORY_STYLES = {
  rose: {
    card: 'border-rose-200 bg-gradient-to-b from-rose-50 to-white dark:border-rose-400/20 dark:from-[#471f24] dark:via-[#2c171b] dark:to-[#1a1316]',
    glow: 'from-rose-400/70 via-rose-300/30 to-transparent',
    iconBox:
      'border-rose-200 bg-rose-100 text-rose-700 dark:border-rose-300/20 dark:bg-rose-400/15 dark:text-rose-200',
    dotActive: 'bg-rose-500 dark:bg-rose-300',
    pill: 'bg-rose-100 text-rose-700 dark:bg-rose-300/20 dark:text-rose-100',
  },
  fuchsia: {
    card: 'border-fuchsia-200 bg-gradient-to-b from-fuchsia-50 to-white dark:border-fuchsia-400/20 dark:from-[#481e42] dark:via-[#2d172c] dark:to-[#19131c]',
    glow: 'from-fuchsia-400/70 via-fuchsia-300/30 to-transparent',
    iconBox:
      'border-fuchsia-200 bg-fuchsia-100 text-fuchsia-700 dark:border-fuchsia-300/20 dark:bg-fuchsia-400/15 dark:text-fuchsia-200',
    dotActive: 'bg-fuchsia-500 dark:bg-fuchsia-300',
    pill: 'bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-300/20 dark:text-fuchsia-100',
  },
  indigo: {
    card: 'border-indigo-200 bg-gradient-to-b from-indigo-50 to-white dark:border-indigo-400/20 dark:from-[#262b57] dark:via-[#1c1f3c] dark:to-[#141624]',
    glow: 'from-indigo-400/70 via-indigo-300/30 to-transparent',
    iconBox:
      'border-indigo-200 bg-indigo-100 text-indigo-700 dark:border-indigo-300/20 dark:bg-indigo-400/15 dark:text-indigo-200',
    dotActive: 'bg-indigo-500 dark:bg-indigo-300',
    pill: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-300/20 dark:text-indigo-100',
  },
  amber: {
    card: 'border-amber-200 bg-gradient-to-b from-amber-50 to-white dark:border-amber-400/20 dark:from-[#4a421e] dark:via-[#2e2a17] dark:to-[#1a1813]',
    glow: 'from-amber-400/70 via-amber-300/30 to-transparent',
    iconBox:
      'border-amber-200 bg-amber-100 text-amber-700 dark:border-amber-300/20 dark:bg-amber-400/15 dark:text-amber-200',
    dotActive: 'bg-amber-500 dark:bg-amber-300',
    pill: 'bg-amber-100 text-amber-700 dark:bg-amber-300/20 dark:text-amber-100',
  },
};

const ICONS = {
  images: ImageIcon,
  video: Video,
  apps: LayoutGrid,
  audio: Music,
};

export function CategoryCard({
  category,
  showSampleMetrics = true,
}: {
  category: DevCategorySample;
  showSampleMetrics?: boolean;
}) {
  const style = CATEGORY_STYLES[category.tone] || CATEGORY_STYLES.indigo;
  const Icon = ICONS[category.id] || LayoutGrid;

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border p-4 transition hover:brightness-105 ${style.card}`}
    >
      <div
        className={`pointer-events-none absolute inset-x-4 top-0 h-[1.5px] bg-gradient-to-r ${style.glow}`}
      />

      <div className="flex items-center gap-2.5">
        <span
          className={`flex h-9 w-9 items-center justify-center rounded-full border ${style.iconBox}`}
        >
          <Icon className="h-4 w-4" />
        </span>
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{category.title}</h3>
      </div>

      <div className="mt-4 flex items-end justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            {showSampleMetrics ? category.filesCount : '0'}{' '}
            <span className="font-normal text-slate-500 dark:text-white/60">Files</span>
          </p>
          <p className="mt-0.5 text-xs font-semibold text-slate-700 dark:text-white/90">
            {showSampleMetrics ? category.sizeLabel : '0 GB'}
          </p>
        </div>

        <div className="flex flex-col items-end gap-1.5">
          {showSampleMetrics && (
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${style.pill}`}>
              {category.percent}%
            </span>
          )}
          <div className="flex items-center gap-1 rounded-full bg-black/10 px-2 py-1 dark:bg-black/30">
            {[0, 1, 2, 3].map((dot) => (
              <span
                key={dot}
                className={`h-1.5 w-1.5 rounded-full ${
                  showSampleMetrics && dot < category.dotsFilled
                    ? style.dotActive
                    : 'bg-slate-400/40 dark:bg-white/20'
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between">
        <div className="flex -space-x-2">
          {WORKSPACE_AVATARS.slice(0, 2).map((avatar) => (
            <span
              key={avatar.id}
              className={`flex h-6 w-6 items-center justify-center rounded-full border border-white bg-gradient-to-br text-[9px] font-bold text-white dark:border-[#181b22] ${avatar.gradient}`}
            >
              {avatar.initials}
            </span>
          ))}
          <span className="flex h-6 w-6 items-center justify-center rounded-full border border-white bg-slate-800 text-[9px] font-semibold text-white dark:border-[#181b22] dark:bg-[#1e222b]">
            {showSampleMetrics ? `+${category.extraMembers}` : '0'}
          </span>
        </div>

        <span
          aria-hidden="true"
          className="flex h-6 w-6 items-center justify-center rounded-full bg-black/10 text-slate-700 dark:bg-white/10 dark:text-white/80"
        >
          <Plus className="h-3.5 w-3.5" />
        </span>
      </div>
    </div>
  );
}
