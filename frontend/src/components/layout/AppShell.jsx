import { Navbar } from './Navbar.jsx';

export function AppShell({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">{children}</main>
      <footer className="border-t border-slate-200/80 bg-white/60 py-5 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-4 sm:flex-row sm:items-center sm:px-6">
          <p>
            CloudFusion AI (CloudX) &middot; OAuth 2.0 multi-cloud orchestration. Files remain in
            your connected providers.
          </p>
          <p className="font-medium text-slate-600 dark:text-slate-300">
            Phase 1: Project Initialization &amp; Architecture
          </p>
        </div>
      </footer>
    </div>
  );
}
