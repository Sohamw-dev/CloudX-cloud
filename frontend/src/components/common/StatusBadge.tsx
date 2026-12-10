const VARIANT_STYLES: Record<string, string> = {
  ok: 'border-[#00B8F4]/35 bg-[#00B8F4]/12 text-[#0284c7] dark:text-[#00B8F4]',
  ready: 'border-[#00B8F4]/35 bg-[#00B8F4]/12 text-[#0284c7] dark:text-[#00B8F4]',
  connected: 'border-[#00B8F4]/35 bg-[#00B8F4]/12 text-[#0284c7] dark:text-[#00B8F4]',
  connected_ready: 'border-[#00B8F4]/35 bg-[#00B8F4]/12 text-[#0284c7] dark:text-[#00B8F4]',
  ready_to_connect: 'border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
  ready_standalone: 'border-sky-400/35 bg-sky-500/12 text-sky-700 dark:text-sky-300',
  awaiting_oauth_implementation:
    'border-sky-400/35 bg-sky-500/12 text-sky-700 dark:text-sky-300',
  not_configured:
    'border-slate-300 bg-slate-100 text-slate-700 dark:border-white/15 dark:bg-white/[0.05] dark:text-slate-300',
  missing_credentials:
    'border-slate-300 bg-slate-100 text-slate-700 dark:border-white/15 dark:bg-white/[0.05] dark:text-slate-300',
  planned:
    'border-slate-300 bg-slate-100 text-slate-700 dark:border-white/15 dark:bg-white/[0.05] dark:text-slate-300',
  degraded:
    'border-slate-900/20 bg-slate-900 text-white dark:border-white/30 dark:bg-white/15 dark:text-white',
  disconnected:
    'border-slate-900/20 bg-slate-900 text-white dark:border-white/30 dark:bg-white/15 dark:text-white',
  error:
    'border-slate-900/20 bg-slate-900 text-white dark:border-white/30 dark:bg-white/15 dark:text-white',
};

const LABELS: Record<string, string> = {
  ok: 'Online',
  ready: 'Ready',
  connected: 'Connected',
  connected_ready: 'Configured',
  ready_to_connect: 'Ready · OAuth 2.0',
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
      className={`inline-flex items-center rounded-sm border px-2 py-0.5 text-[11px] font-medium ${style}`}
    >
      {label}
    </span>
  );
}
