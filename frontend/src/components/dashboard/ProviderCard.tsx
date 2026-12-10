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
        className={`group relative flex w-full flex-col justify-between overflow-hidden rounded-md border transition duration-200 ${
          isSelected
            ? 'border-[#00B8F4]/50 bg-gradient-to-br from-[#0e2342] via-[#0c182b] to-[#0a0f18] text-white shadow-[0_10px_28px_-12px_rgba(0,184,244,0.35)]'
            : 'border-slate-200 bg-white text-slate-900 hover:border-slate-300 dark:border-white/[0.08] dark:bg-[#13161d] dark:text-white dark:hover:border-[#00B8F4]/35'
        }`}
      >
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] ${
            isSelected ? 'bg-[#00B8F4]' : 'bg-[#2563eb]/60'
          }`}
        />

        <button
          type="button"
          onClick={() => onSelect?.(providerKey)}
          aria-pressed={isSelected}
          className="flex flex-1 flex-col justify-between p-4 pb-3 text-left focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#00B8F4]"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-3">
              <span
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-md border ${
                  isSelected
                    ? 'border-[#00B8F4]/40 bg-[#080a0d]/85'
                    : 'border-slate-200 bg-slate-50 dark:border-white/10 dark:bg-[#080a0d]'
                }`}
              >
                <ProviderBrandIcon providerKey={providerKey} className="h-9 w-9" />
              </span>
              <div className="min-w-0">
                <span className="block truncate text-sm font-semibold">{displayName}</span>
                {badgeLabel && (
                  <span
                    className={`block text-[11px] font-medium ${
                      isSelected ? 'text-sky-200/75' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {badgeLabel}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="mt-4 w-full space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-0.5 tracking-tight">
                <span
                  className={`text-2xl font-bold ${
                    isSelected ? 'text-[#00B8F4]' : 'text-slate-900 dark:text-white'
                  }`}
                >
                  {usedLabel}
                </span>
                {totalLabel && (
                  <span
                    className={`text-base font-semibold ${
                      isSelected ? 'text-sky-100/50' : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    /{totalLabel}
                  </span>
                )}
              </div>
              <span
                className={`text-xs font-semibold ${
                  isSelected ? 'text-sky-200/80' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {clampedPercent}%
              </span>
            </div>

            <div className="h-1 w-full overflow-hidden rounded-sm bg-slate-200 dark:bg-white/10">
              <div
                className="h-full bg-[#00B8F4] transition-all duration-300"
                style={{ width: `${clampedPercent}%` }}
              />
            </div>
          </div>
        </button>

        <Link
          to={`/files?provider=${providerKey}`}
          className={`flex items-center justify-between border-t px-4 py-2 text-[11px] font-medium transition ${
            isSelected
              ? 'border-white/10 text-sky-200 hover:bg-white/[0.06] hover:text-white'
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
      className={`group flex w-full flex-col justify-between overflow-hidden rounded-md border transition duration-200 ${
        isSelected
          ? 'border-[#00B8F4]/40 bg-gradient-to-b from-[#163567] via-[#11274d] to-[#0d182d] text-white shadow-[0_14px_34px_-12px_rgba(0,184,244,0.32)]'
          : 'border-slate-200 bg-white text-slate-900 hover:border-slate-300 dark:border-white/[0.06] dark:bg-[#13161d] dark:text-white dark:hover:border-white/15'
      }`}
    >
      <button
        type="button"
        onClick={() => onSelect?.(providerKey)}
        aria-pressed={isSelected}
        className="flex flex-1 flex-col justify-between p-4 pb-3 text-left focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#00B8F4]"
      >
        <div className="flex items-center gap-2.5">
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md border ${
              isSelected
                ? 'border-[#00B8F4]/35 bg-[#080a0d]/85'
                : 'border-slate-200 bg-slate-50 dark:border-white/10 dark:bg-[#0b0d11]'
            }`}
          >
            <ProviderBrandIcon providerKey={providerKey} className="h-6 w-6" />
          </span>
          <div className="min-w-0">
            <span className="block truncate text-sm font-semibold">{displayName}</span>
            {badgeLabel && (
              <span
                className={`block text-[11px] font-medium ${
                  isSelected ? 'text-sky-200/75' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {badgeLabel}
              </span>
            )}
          </div>
        </div>

        <div className="mt-4 w-full space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-0.5 tracking-tight">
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
            <span
              className={`text-xs font-semibold ${
                isSelected ? 'text-sky-200/80' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {clampedPercent}%
            </span>
          </div>

          <div className="h-1 w-full overflow-hidden rounded-sm bg-slate-200 dark:bg-white/10">
            <div
              className="h-full bg-[#2563eb] transition-all duration-300"
              style={{ width: `${clampedPercent}%` }}
            />
          </div>
        </div>
      </button>

      <Link
        to={`/files?provider=${providerKey}`}
        className={`flex items-center justify-between border-t px-4 py-2 text-[11px] font-medium transition ${
          isSelected
            ? 'border-white/10 text-sky-200 hover:bg-white/[0.06] hover:text-white'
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
