import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ThemeContext, type ThemeContextValue, type ThemeMode } from './contexts';

const STORAGE_KEY = 'cloudx-theme';
const LIGHT_DEFAULT_VERSION_KEY = 'cloudx-theme-v2';

function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  if (window.localStorage.getItem(LIGHT_DEFAULT_VERSION_KEY) !== '1') {
    window.localStorage.setItem(LIGHT_DEFAULT_VERSION_KEY, '1');
    window.localStorage.setItem(STORAGE_KEY, 'light');
    return 'light';
  }
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (saved === 'dark' || saved === 'light') return saved;
  return 'light';
}

function applyThemeToDom(mode: ThemeMode): void {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('dark', mode === 'dark');
}

export function ThemeProvider({
  children,
  initialMode,
}: {
  children: ReactNode;
  initialMode?: ThemeMode;
}) {
  const [mode, setModeState] = useState<ThemeMode>(() => initialMode ?? getInitialTheme());

  useEffect(() => {
    applyThemeToDom(mode);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, mode);
    }
  }, [mode]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      toggleTheme: () => setModeState((prev) => (prev === 'dark' ? 'light' : 'dark')),
      setTheme: (next) => setModeState(next),
    }),
    [mode]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
