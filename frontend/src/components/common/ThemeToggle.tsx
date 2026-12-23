import { useTheme } from '../../hooks/useTheme';
import { AppIconTile, TileMoonIcon, TileSunIcon } from './AppIcons';

interface ThemeToggleProps {
  variant?: 'header' | 'sidebar';
}

export function ThemeToggle({ variant = 'header' }: ThemeToggleProps) {
  const { mode, toggleTheme } = useTheme();
  const isDark = mode === 'dark';

  if (variant === 'sidebar') {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
        aria-pressed={isDark}
        className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-[13px] font-medium text-slate-700 transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500 dark:text-slate-300 dark:hover:bg-white/[0.06]"
      >
        <span className="inline-flex items-center gap-2.5">
          <AppIconTile size="sm">
            {isDark ? <TileMoonIcon className="h-6 w-6" /> : <TileSunIcon className="h-6 w-6" />}
          </AppIconTile>
          <span>Dark mode</span>
        </span>

        <span
          aria-hidden="true"
          className={`relative inline-flex h-4.5 w-8 shrink-0 items-center rounded-sm border transition-colors ${
            isDark
              ? 'border-[#1a73e8] bg-[#1a73e8]'
              : 'border-slate-300 bg-slate-200'
          }`}
        >
          <span
            className={`inline-block h-3 w-3 rounded-[2px] bg-white shadow-xs transition-transform ${
              isDark ? 'translate-x-4' : 'translate-x-0.5'
            }`}
          />
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500 dark:border-white/10 dark:bg-[#14171d] dark:text-slate-200 dark:hover:bg-[#1c2029]"
    >
      {isDark ? <TileSunIcon className="h-5 w-5" /> : <TileMoonIcon className="h-5 w-5" />}
      <span className="hidden sm:inline">{isDark ? 'Light' : 'Dark'}</span>
    </button>
  );
}
