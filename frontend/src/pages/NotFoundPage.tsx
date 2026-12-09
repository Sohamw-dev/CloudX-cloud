import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm dark:border-white/[0.06] dark:bg-[#14171d]">
      <p className="text-sm font-semibold tracking-widest text-sky-500 uppercase">404</p>
      <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">Page Not Found</h1>
      <p className="mt-2 max-w-md text-sm text-slate-600 dark:text-slate-300">
        The requested route does not exist in this CloudX workspace.
      </p>
      <Link
        to="/"
        className="mt-6 rounded-xl bg-[#2563eb] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500"
      >
        Return to Overview
      </Link>
    </div>
  );
}
