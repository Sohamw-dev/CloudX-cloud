import { SidebarRail } from './SidebarRail.jsx';

export function AppShell({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-100 text-slate-900 md:flex-row dark:bg-[#0b0d11] dark:text-slate-100">
      <SidebarRail />
      <div className="flex min-w-0 flex-1 flex-col">
        <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-6 sm:px-7">
          {children}
        </main>
      </div>
    </div>
  );
}
