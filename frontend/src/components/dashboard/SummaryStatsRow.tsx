import { Activity, Cloud, Files, HardDrive, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

export function SummaryStatsRow({ showDevPreview }: { showDevPreview: boolean }) {
  const { user, activities } = useAuth();

  const recentActivityValue = user
    ? `${activities.length} Events`
    : showDevPreview
      ? '3 Events'
      : '0 Events';

  const recentActivityNote = user
    ? 'Live MongoDB audit log'
    : showDevPreview
      ? 'Sample workload logs'
      : 'Sign in to view audit log';

  const stats = [
    {
      label: 'Total Connected Accounts',
      value: showDevPreview ? '4 (Sample)' : '0',
      note: showDevPreview ? 'Official free tier preview' : 'OAuth activates in Phase 2',
      icon: Cloud,
    },
    {
      label: 'Total Files',
      value: showDevPreview ? '780' : '0',
      note: showDevPreview ? 'Sample index count' : 'No connected clouds yet',
      icon: Files,
    },
    {
      label: 'Storage Used',
      value: showDevPreview ? '11.2 GB' : '0 B',
      note: showDevPreview ? 'Across free-tier samples' : 'Reported per provider',
      icon: HardDrive,
    },
    {
      label: 'Available Storage',
      value: '15 / 5 / 5 / 2 GB',
      note: 'Free plans · never pooled',
      icon: ShieldAlert,
    },
    {
      label: 'Recent Activities',
      value: recentActivityValue,
      note: recentActivityNote,
      icon: Activity,
    },
  ];

  return (
    <section aria-label="Dashboard statistics" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <div
            key={stat.label}
            className="rounded-md border border-slate-200 bg-white p-4 shadow-sm dark:border-white/[0.05] dark:bg-[#13161d]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {stat.label}
              </span>
              <Icon className="h-4 w-4 text-sky-500" />
            </div>
            <p className="mt-2 text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              {stat.value}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{stat.note}</p>
          </div>
        );
      })}
    </section>
  );
}
