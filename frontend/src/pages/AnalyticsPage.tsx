import { Bar, BarChart, Tooltip, XAxis, YAxis } from 'recharts';

const EMPTY_PROVIDER_SERIES = [
  { name: 'Google Drive', usedGb: 0 },
  { name: 'OneDrive', usedGb: 0 },
  { name: 'Dropbox', usedGb: 0 },
  { name: 'iCloud', usedGb: 0 },
];

export function AnalyticsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Storage Analytics
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Per-provider quota consumption, file-type distribution, and duplicate detection reports
          (Phase 4). Reported provider quotas are always distinguished from unavailable values.
        </p>
      </div>

      <div className="rounded-md border border-slate-200 bg-white p-6 shadow-sm dark:border-white/[0.06] dark:bg-[#14171d]">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Per-Provider Storage Consumption (Live Reported Bytes)
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Currently 0 GB reported across all providers (no OAuth accounts connected yet).
        </p>

        <div className="mt-6 overflow-x-auto">
          <BarChart width={560} height={240} data={EMPTY_PROVIDER_SERIES}>
            <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
            <YAxis stroke="#94a3b8" fontSize={12} unit=" GB" />
            <Tooltip
              contentStyle={{
                backgroundColor: '#0f172a',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '12px',
              }}
            />
            <Bar dataKey="usedGb" fill="#2563eb" radius={[8, 8, 0, 0]} />
          </BarChart>
        </div>
      </div>
    </div>
  );
}
