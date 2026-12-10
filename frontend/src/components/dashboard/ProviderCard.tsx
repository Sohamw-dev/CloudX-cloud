import { Link } from 'react-router-dom';
import type { ProviderCardKey } from '../../types/cloudx';
import { AppIconTile, TileFolderIcon } from '../common/AppIcons';
import { ProviderBrandIcon } from '../common/ProviderIcons';

export interface ProviderCardProps {
  providerKey: ProviderCardKey;
  displayName: string;
  usedLabel: string;
  totalLabel: string;
  badgeLabel?: string;
  usagePercent?: number;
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
  isSelected = false,
  onSelect,
}: ProviderCardProps) {
  const isGoogleDrive = providerKey === 'google_drive';
  const clampedPercent = Math.max(0, Math.min(100, usagePercent));

  if (isGoogleDrive) {
    return (
      <div
        className={`group relative flex min-h-[176px] w-full flex-col justify-between overflow-hidden rounded-md border transition duration-200 ${
          isSelected
            ? 'border-sky-500/70 bg-[#f0f7ff] text-slate-900 shadow-xs dark:border-[#00B8F4]/50 dark:bg-gradient-to-br dark:from-[#0e2342] dark:via-[#0c182b] dark:to-[#0a0f18] dark:text-white dark:shadow-[0_10px_28px_-12px_rgba(0,184,244,0.35)]'
            : 'border-slate-200 bg-white text-slate-900 hover:border-slate-300 dark:border-white/[0.08] dark:bg-[#13161d] dark:text-white dark:hover:border-[#00B8F4]/35'
        }`}
      >
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] ${
            isSelected ? 'bg-[#1a73e8] dark:bg-[#00B8F4]' : 'bg-[#2563eb]/60'
          }`}
        />

        <button
          type="button"
          onClick={() => onSelect?.(providerKey)}
          aria-pressed={isSelected}
          className="flex flex-1 flex-col justify-between p-5 pb-4 text-left focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#00B8F4]"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-3.5">
              <span
                className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-md border ${
                  isSelected
                    ? 'border-sky-300 bg-white dark:border-[#00B8F4]/40 dark:bg-[#080a0d]/85'
                    : 'border-slate-200 bg-white dark:border-white/10 dark:bg-[#080a0d]'
                }`}
              >
                <ProviderBrandIcon providerKey={providerKey} className="h-10 w-10" />
              </span>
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
          </div>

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
                className="h-full bg-[#1a73e8] transition-all duration-300 dark:bg-[#00B8F4]"
                style={{ width: `${clampedPercent}%` }}
              />
            </div>
          </div>
        </button>

        <Link
          to={`/files?provider=${providerKey}`}
          className={`flex items-center justify-between border-t px-5 py-2.5 text-xs font-medium transition ${
            isSelected
              ? 'border-sky-200 text-sky-700 hover:bg-sky-100/60 dark:border-white/10 dark:text-sky-200 dark:hover:bg-white/[0.06] dark:hover:text-white'
              : 'border-slate-200/80 text-slate-600 hover:bg-slate-50 dark:border-white/[0.06] dark:text-slate-300 dark:hover:bg-white/[0.04]'
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            <AppIconTile size="xs">
              <TileFolderIcon className="h-3.5 w-3.5" />
            </AppIconTile>
            <span>Go to Folder</span>
          </span>
          <span aria-hidden="true">→</span>
        </Link>
      </div>
    );
  }

  return (
    <div
      className={`group flex min-h-[176px] w-full flex-col justify-between overflow-hidden rounded-md border transition duration-200 ${
        isSelected
          ? 'border-sky-500/70 bg-[#f0f7ff] text-slate-900 shadow-xs dark:border-[#00B8F4]/40 dark:bg-gradient-to-b dark:from-[#163567] dark:via-[#11274d] dark:to-[#0d182d] dark:text-white dark:shadow-[0_14px_34px_-12px_rgba(0,184,244,0.32)]'
          : 'border-slate-200 bg-white text-slate-900 hover:border-slate-300 dark:border-white/[0.06] dark:bg-[#13161d] dark:text-white dark:hover:border-white/15'
      }`}
    >
      <button
        type="button"
        onClick={() => onSelect?.(providerKey)}
        aria-pressed={isSelected}
        className="flex flex-1 flex-col justify-between p-5 pb-4 text-left focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#00B8F4]"
      >
        <div className="flex items-center gap-3">
          <span
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-md border ${
              isSelected
                ? 'border-sky-300 bg-white dark:border-[#00B8F4]/35 dark:bg-[#080a0d]/85'
                : 'border-slate-200 bg-white dark:border-white/10 dark:bg-[#0b0d11]'
            }`}
          >
            <ProviderBrandIcon providerKey={providerKey} className="h-8 w-8" />
          </span>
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
      </button>

      <Link
        to={`/files?provider=${providerKey}`}
        className={`flex items-center justify-between border-t px-5 py-2.5 text-xs font-medium transition ${
          isSelected
            ? 'border-sky-200 text-sky-700 hover:bg-sky-100/60 dark:border-white/10 dark:text-sky-200 dark:hover:bg-white/[0.06] dark:hover:text-white'
            : 'border-slate-200/80 text-slate-600 hover:bg-slate-50 dark:border-white/[0.06] dark:text-slate-300 dark:hover:bg-white/[0.04]'
        }`}
      >
        <span className="inline-flex items-center gap-1.5">
          <AppIconTile size="xs">
            <TileFolderIcon className="h-3.5 w-3.5" />
          </AppIconTile>
          <span>Go to Folder</span>
        </span>
        <span aria-hidden="true">→</span>
      </Link>
    </div>
  );
}
