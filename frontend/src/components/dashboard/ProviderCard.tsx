import type { ProviderCardKey } from '../../types/cloudx';
import { ProviderBrandIcon } from '../common/ProviderIcons';

export interface ProviderCardProps {
  providerKey: ProviderCardKey;
  displayName: string;
  usedLabel: string;
  totalLabel: string;
  badgeLabel?: string;
  usagePercent?: number;
  /** Replaces the numeric quota block when a provider has no live quota to report. */
  statusText?: string;
  isSelected?: boolean;
  onSelect?: (key: ProviderCardKey) => void;
}

export function ProviderCard({
  providerKey,
  displayName,
  usedLabel,
  totalLabel,
  badgeLabel,
  usagePercent = 0,
  statusText,
  isSelected = false,
  onSelect,
}: ProviderCardProps) {
  const isGoogleDrive = providerKey === 'google_drive';
  const clampedPercent = Math.max(0, Math.min(100, usagePercent));

  return (
    <button
      type="button"
      onClick={() => onSelect?.(providerKey)}
      aria-pressed={isSelected}
      className={`group flex min-h-[144px] w-full flex-col justify-between overflow-hidden rounded-md border p-5 text-left transition duration-200 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#00B8F4] ${
        isSelected
          ? 'border-sky-500/70 bg-[#f0f7ff] text-slate-900 shadow-xs dark:border-[#00B8F4]/40 dark:bg-gradient-to-b dark:from-[#163567] dark:via-[#11274d] dark:to-[#0d182d] dark:text-white dark:shadow-[0_14px_34px_-12px_rgba(0,184,244,0.32)]'
          : 'border-slate-200 bg-white text-slate-900 hover:border-slate-300 dark:border-white/[0.06] dark:bg-[#13161d] dark:text-white dark:hover:border-white/15'
      }`}
    >
      <div className="flex items-center gap-3.5">
        <ProviderBrandIcon
          providerKey={providerKey}
          className={isGoogleDrive ? 'h-11 w-11 shrink-0' : 'h-10 w-10 shrink-0'}
        />
        <div className="min-w-0">
          <span className="block truncate text-base font-semibold">{displayName}</span>
          {badgeLabel && (
            <span
              className={`block text-[11px] font-medium ${
                isSelected ? 'text-sky-700 dark:text-sky-200/75' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {badgeLabel}
            </span>
          )}
        </div>
      </div>

      {statusText ? (
        <div className="mt-5 w-full">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{statusText}</p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-sm bg-slate-200 dark:bg-white/10">
            <div className="h-full w-0 bg-[#1a73e8] dark:bg-[#2563eb]" />
          </div>
        </div>
      ) : (
        <div className="mt-5 w-full space-y-2.5">
        <div className="flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-0.5 tracking-tight">
            <span
              className={`text-3xl font-bold ${
                isSelected ? 'text-[#1a73e8] dark:text-[#00B8F4]' : 'text-slate-900 dark:text-white'
              }`}
            >
              {usedLabel}
            </span>
            {totalLabel && (
              <span
                className={`text-lg font-semibold ${
                  isSelected ? 'text-slate-500 dark:text-sky-100/50' : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                /{totalLabel}
              </span>
            )}
          </div>
          <span
            className={`text-xs font-semibold ${
              isSelected ? 'text-sky-700 dark:text-sky-200/80' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {clampedPercent}%
          </span>
        </div>

        <div className="h-1.5 w-full overflow-hidden rounded-sm bg-slate-200 dark:bg-white/10">
          <div
            className="h-full bg-[#1a73e8] transition-all duration-300 dark:bg-[#2563eb]"
            style={{ width: `${clampedPercent}%` }}
          />
        </div>
      </div>
      )}
    </button>
  );
}
