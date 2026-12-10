import { Image as ImageIcon, LayoutGrid, Music, Plus, Video } from 'lucide-react';
import { WORKSPACE_AVATARS, type DevCategorySample } from '../../data/devPreviewData';

const CATEGORY_STYLES = {
  cyan: {
    card: 'border-sky-200 bg-gradient-to-b from-sky-50 to-white dark:border-[#00B8F4]/25 dark:from-[#0e2a3d] dark:via-[#0d1c29] dark:to-[#0f131a]',
    glow: 'from-[#00B8F4]/70 via-[#00B8F4]/25 to-transparent',
    iconBox:
      'border-sky-200 bg-sky-100 text-sky-700 dark:border-[#00B8F4]/30 dark:bg-[#00B8F4]/15 dark:text-[#00B8F4]',
    dotActive: 'bg-[#00B8F4]',
    pill: 'bg-sky-100 text-sky-700 dark:bg-[#00B8F4]/20 dark:text-[#7dd3fc]',
  },
  blue: {
    card: 'border-blue-200 bg-gradient-to-b from-blue-50 to-white dark:border-[#2563eb]/30 dark:from-[#122548] dark:via-[#101a30] dark:to-[#0f131a]',
    glow: 'from-[#2563eb]/75 via-[#2563eb]/25 to-transparent',
    iconBox:
      'border-blue-200 bg-blue-100 text-blue-700 dark:border-sky-400/25 dark:bg-[#2563eb]/20 dark:text-sky-300',
    dotActive: 'bg-[#2563eb] dark:bg-sky-400',
    pill: 'bg-blue-100 text-blue-700 dark:bg-[#2563eb]/30 dark:text-sky-200',
  },
  ice: {
    card: 'border-slate-200 bg-gradient-to-b from-slate-50 to-white dark:border-white/15 dark:from-[#1a2230] dark:via-[#141922] dark:to-[#0f131a]',
    glow: 'from-white/45 via-sky-200/20 to-transparent',
    iconBox:
      'border-slate-200 bg-slate-100 text-slate-800 dark:border-white/20 dark:bg-white/10 dark:text-white',
    dotActive: 'bg-slate-800 dark:bg-white',
    pill: 'bg-slate-200 text-slate-800 dark:bg-white/15 dark:text-white',
  },
  slate: {
    card: 'border-slate-200 bg-gradient-to-b from-slate-100 to-white dark:border-white/10 dark:from-[#171b22] dark:via-[#12151b] dark:to-[#0d1015]',
    glow: 'from-slate-400/50 via-slate-400/15 to-transparent',
    iconBox:
      'border-slate-300 bg-slate-200 text-slate-800 dark:border-white/15 dark:bg-white/[0.08] dark:text-slate-200',
    dotActive: 'bg-slate-700 dark:bg-[#00B8F4]',
    pill: 'bg-slate-200 text-slate-700 dark:bg-white/10 dark:text-slate-200',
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
  const style = CATEGORY_STYLES[category.tone] || CATEGORY_STYLES.cyan;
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
          <div className="flex items-center gap-1 rounded-full bg-black/10 px-2 py-1 dark:bg-black/40">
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
              className={`flex h-6 w-6 items-center justify-center rounded-full border border-white bg-gradient-to-br text-[9px] font-bold text-white dark:border-[#13161d] ${avatar.gradient}`}
            >
              {avatar.initials}
            </span>
          ))}
          <span className="flex h-6 w-6 items-center justify-center rounded-full border border-white bg-slate-900 text-[9px] font-semibold text-white dark:border-[#13161d] dark:bg-[#1e222b]">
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
