import type { ProviderCardKey } from '../../types/cloudx';
import { ProviderBrandIcon } from '../common/ProviderIcons';

const BADGE_TONES: Record<string, string> = {
  cyan: 'border-[#00B8F4]/30 bg-[#00B8F4]/12 text-[#0284c7] dark:text-[#00B8F4]',
  blue: 'border-sky-400/30 bg-sky-500/12 text-sky-700 dark:text-sky-300',
  slate:
    'border-slate-300 bg-slate-100 text-slate-600 dark:border-white/12 dark:bg-white/[0.05] dark:text-slate-300',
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
      className={`group flex w-full flex-col justify-between rounded-md border p-4.5 text-left transition duration-200 focus:outline-none focus:ring-2 focus:ring-[#00B8F4] ${
        isSelected
          ? 'border-[#00B8F4]/40 bg-gradient-to-b from-[#163567] via-[#11274d] to-[#0d182d] text-white shadow-[0_14px_34px_-12px_rgba(0,184,244,0.32)]'
          : 'border-slate-200 bg-white text-slate-900 hover:border-slate-300 dark:border-white/[0.06] dark:bg-[#13161d] dark:text-white dark:hover:border-white/15'
      }`}
    >
      <div className="flex items-center gap-2.5">
        <span
          className={`flex h-9 w-9 items-center justify-center rounded-md border ${
            isSelected
              ? 'border-white/20 bg-white shadow-sm'
              : 'border-slate-200 bg-slate-50 dark:border-white/10 dark:bg-[#0b0d11]'
          }`}
        >
          <ProviderBrandIcon providerKey={providerKey} className="h-5 w-5" />
        </span>
        <span className="truncate text-sm font-semibold">{displayName}</span>
      </div>

      <div className="mt-4 flex items-baseline gap-0.5 tracking-tight">
        <span
          className={`text-2xl font-bold ${
            isSelected ? 'text-[#00B8F4]' : 'text-slate-900 dark:text-white'
          }`}
        >
          {usedLabel}
        </span>
        {totalLabel && (
          <span
            className={`text-lg font-semibold ${
              isSelected ? 'text-sky-100/50' : 'text-slate-400 dark:text-slate-500'
            }`}
          >
            /{totalLabel}
          </span>
        )}
      </div>

      <div className="mt-3">
        <span
          className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase ${
            isSelected
              ? 'border-[#00B8F4]/35 bg-[#00B8F4]/15 text-sky-100'
              : BADGE_TONES[badgeTone] || BADGE_TONES.slate
          }`}
        >
          {badgeLabel}
        </span>
      </div>
    </button>
  );
}
