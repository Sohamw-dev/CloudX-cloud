import type { ProviderCardKey } from '../../types/cloudx';
import { ProviderBrandIcon } from '../common/ProviderIcons';

const BADGE_TONES: Record<string, string> = {
  blue: 'border-sky-300/30 bg-sky-400/15 text-sky-200',
  emerald: 'border-emerald-400/25 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  rose: 'border-rose-400/25 bg-rose-500/10 text-rose-600 dark:text-rose-400',
  amber: 'border-amber-400/25 bg-amber-500/10 text-amber-600 dark:text-amber-300',
  slate:
    'border-slate-300 bg-slate-100 text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-400',
};

export interface ProviderCardProps {
  providerKey: ProviderCardKey;
  displayName: string;
  usedLabel: string;
  totalLabel: string;
  badgeLabel: string;
  badgeTone?: string;
  isSelected?: boolean;
  onSelect?: (key: ProviderCardKey) => void;
}

export function ProviderCard({
  providerKey,
  displayName,
  usedLabel,
  totalLabel,
  badgeLabel,
  badgeTone = 'slate',
  isSelected = false,
  onSelect,
}: ProviderCardProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect?.(providerKey)}
      aria-pressed={isSelected}
      className={`group flex w-full flex-col justify-between rounded-2xl border p-4 text-left transition duration-200 focus:outline-none focus:ring-2 focus:ring-sky-500 ${
        isSelected
          ? 'border-sky-400/40 bg-gradient-to-b from-[#1f427e] via-[#19325f] to-[#132240] text-white shadow-[0_12px_32px_-10px_rgba(37,99,235,0.5)]'
          : 'border-slate-200 bg-white text-slate-900 hover:border-slate-300 dark:border-white/[0.06] dark:bg-[#14171d] dark:text-white dark:hover:border-white/15'
      }`}
    >
      <div className="flex items-center gap-2.5">
        <span
          className={`flex h-7 w-7 items-center justify-center rounded-full ${
            isSelected
              ? 'bg-white text-[#1d4ed8] shadow-sm'
              : 'bg-slate-100 text-slate-800 dark:bg-white/10 dark:text-white'
          }`}
        >
          <ProviderBrandIcon providerKey={providerKey} className="h-3.5 w-3.5" />
        </span>
        <span className="truncate text-sm font-semibold">{displayName}</span>
      </div>

      <div className="mt-4 flex items-baseline gap-0.5 tracking-tight">
        <span
          className={`text-2xl font-bold ${
            isSelected ? 'text-sky-300' : 'text-slate-900 dark:text-white'
          }`}
        >
          {usedLabel}
        </span>
        {totalLabel && (
          <span
            className={`text-lg font-semibold ${
              isSelected ? 'text-sky-200/50' : 'text-slate-400 dark:text-slate-500'
            }`}
          >
            /{totalLabel}
          </span>
        )}
      </div>

      <div className="mt-3">
        <span
          className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase ${
            isSelected ? BADGE_TONES.blue : BADGE_TONES[badgeTone] || BADGE_TONES.slate
          }`}
        >
          {badgeLabel}
        </span>
      </div>
    </button>
  );
}
