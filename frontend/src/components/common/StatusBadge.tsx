const VARIANT_STYLES: Record<string, string> = {
  ok: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300',
  ready:
    'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300',
  connected:
    'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300',
  connected_ready:
    'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300',
  ready_standalone:
    'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-300',
  awaiting_oauth_implementation:
    'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-300',
  not_configured:
    'border-slate-200 bg-slate-100 text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-300',
  missing_credentials:
    'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300',
  planned:
    'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300',
  degraded:
    'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300',
  disconnected:
    'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300',
  error:
    'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300',
};

const LABELS: Record<string, string> = {
  ok: 'Online',
  ready: 'Ready',
  connected: 'Connected',
  connected_ready: 'Configured',
  ready_standalone: 'Standalone Ready',
  awaiting_oauth_implementation: 'OAuth Phase 2',
  not_configured: 'Not Configured',
  missing_credentials: 'Missing Credentials',
  planned: 'Planned',
  degraded: 'Degraded',
  disconnected: 'Disconnected',
  error: 'Offline',
};

export function StatusBadge({ status }: { status?: string }) {
  const key = status || 'not_configured';
  const style = VARIANT_STYLES[key] || VARIANT_STYLES.not_configured;
  const label = LABELS[key] || key;

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${style}`}
    >
      {label}
    </span>
  );
}
