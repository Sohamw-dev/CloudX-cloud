import { Activity, Cloud, Files, HardDrive, ShieldAlert } from 'lucide-react';

export function SummaryStatsRow({ showDevPreview }: { showDevPreview: boolean }) {
  const stats = [
    {
      label: 'Total Connected Accounts',
      value: showDevPreview ? '3 (Sample)' : '0',
      note: showDevPreview ? 'Dev preview layout' : 'OAuth activates in Phase 2',
      icon: Cloud,
    },
    {
      label: 'Total Files',
      value: showDevPreview ? '10,070' : '0',
      note: showDevPreview ? 'Sample index count' : 'No connected clouds yet',
      icon: Files,
    },
    {
      label: 'Storage Used',
      value: showDevPreview ? '191 GB' : '0 B',
      note: showDevPreview ? 'Across sample cards' : 'Reported per provider',
      icon: HardDrive,
    },
    {
      label: 'Available Storage',
      value: 'Per Provider',
      note: 'Quotas are never pooled',
      icon: ShieldAlert,
    },
    {
      label: 'Recent Activities',
      value: showDevPreview ? '3 Events' : '0 Events',
      note: showDevPreview ? 'Sample workload logs' : 'Live audit trail active',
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
            className="rounded-[20px] border border-slate-200 bg-white p-4 shadow-sm dark:border-white/[0.05] dark:bg-[#13161d]"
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
