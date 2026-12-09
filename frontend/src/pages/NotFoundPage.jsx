import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900/70">
      <p className="text-sm font-semibold uppercase tracking-widest text-sky-600 dark:text-sky-400">
        404
      </p>
      <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">Page Not Found</h1>
      <p className="mt-2 max-w-md text-sm text-slate-600 dark:text-slate-300">
        The requested route does not exist in the current CloudFusion AI workspace.
      </p>
      <Link
        to="/"
        className="mt-6 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-500"
      >
        Return to Overview
      </Link>
    </div>
  );
}
