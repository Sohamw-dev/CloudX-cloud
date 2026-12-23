import { ArrowUpRight, Loader2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AppIconTile, TileAiRadarIcon, TileShieldCheckIcon } from '../components/common/AppIcons';
import { assistantService, isAssistantError } from '../services/assistantService';
import type { AssistantAnswer, AssistantIntent } from '../types/cloudx';
import { formatBytes, getProviderLabel } from '../utils/format';

const EXAMPLE_QUERIES = [
  'largest files',
  'recently modified',
  'which providers are connected?',
  'pdf',
];

const INTENT_LABELS: Record<AssistantIntent, string> = {
  search: 'Keyword search',
  largest: 'Largest files',
  recent: 'Recently modified',
  connections: 'Connections',
};

export function AssistantPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const [query, setQuery] = useState(initialQuery);
  const [answer, setAnswer] = useState<AssistantAnswer | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const lastRunRef = useRef<string | null>(null);

  const runQuery = useCallback(async (raw: string) => {
    const trimmed = raw.trim();
    if (trimmed.length < 2) {
      setError('Ask at least two characters, for example “largest files”.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const result = await assistantService.query({ query: trimmed });
      setAnswer(result);
    } catch (err) {
      setAnswer(null);
      setError(
        isAssistantError(err)
          ? err.message
          : 'CloudX Intelligence could not answer that question right now.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!initialQuery || lastRunRef.current === initialQuery) return;
    lastRunRef.current = initialQuery;
    setQuery(initialQuery);
    void runQuery(initialQuery);
  }, [initialQuery, runQuery]);

  const submitQuery = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    setQuery(trimmed);
    setSearchParams({ q: trimmed }, { replace: true });
    lastRunRef.current = trimmed;
    void runQuery(trimmed);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    submitQuery(query);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          CloudX Intelligence
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Ask questions across your connected clouds. Answers cite real files and are ranked from
          filenames and metadata only.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-md border border-slate-200 bg-white p-4 shadow-sm dark:border-white/[0.06] dark:bg-[#14171d]"
      >
        <label
          htmlFor="assistant-query"
          className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
        >
          Ask CloudX
        </label>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <input
            id="assistant-query"
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="e.g. largest files, recently modified, which providers are connected?"
            autoComplete="off"
            className="w-full rounded-md border border-slate-200 bg-[#f8f9fa] px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-sky-400 focus:bg-white focus:outline-none dark:border-white/[0.08] dark:bg-[#0f1218] dark:text-slate-100 dark:focus:border-sky-500/60"
          />
          <button
            type="submit"
            disabled={loading || query.trim().length < 2}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-md bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-sky-500 dark:hover:bg-sky-400"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Thinking
              </>
            ) : (
              'Ask'
            )}
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400 dark:text-slate-500">Try:</span>
          {EXAMPLE_QUERIES.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => submitQuery(example)}
              className="rounded-full border border-slate-200 px-2.5 py-1 text-xs text-slate-600 transition hover:border-sky-300 hover:text-sky-700 dark:border-white/10 dark:text-slate-300 dark:hover:border-sky-500/40 dark:hover:text-sky-300"
            >
              {example}
            </button>
          ))}
        </div>
      </form>

      {error && (
        <div
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300"
        >
          {error}
        </div>
      )}

      {answer && (
        <section
          aria-live="polite"
          className="rounded-md border border-slate-200 bg-white p-5 shadow-sm dark:border-white/[0.06] dark:bg-[#14171d]"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-medium text-sky-700 dark:bg-sky-500/10 dark:text-sky-300">
              {INTENT_LABELS[answer.intent]}
            </span>
            <span className="rounded-full border border-slate-200 px-2.5 py-1 text-[11px] text-slate-500 dark:border-white/10 dark:text-slate-400">
              {answer.engine}
            </span>
            <span className="text-[11px] text-slate-400 dark:text-slate-500">
              answered in {answer.latencyMs} ms
            </span>
          </div>

          <p className="mt-3 text-sm whitespace-pre-line text-slate-800 dark:text-slate-200">
            {answer.answer}
          </p>

          {answer.citations.length > 0 && (
            <div className="mt-4 space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Sources
              </h3>
              <ul className="space-y-2">
                {answer.citations.map((citation) => (
                  <li
                    key={`${citation.provider}:${citation.fileId}`}
                    className="rounded-md border border-slate-200 px-3 py-2.5 dark:border-white/[0.06]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                          {citation.fileName}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {citation.excerpt}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-3 text-xs">
                        <Link
                          to={`/files?q=${encodeURIComponent(citation.fileName)}`}
                          className="font-medium text-sky-700 hover:underline dark:text-sky-400"
                        >
                          Open in Files
                        </Link>
                        {citation.webViewUrl && (
                          <a
                            href={citation.webViewUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-slate-500 hover:underline dark:text-slate-400"
                          >
                            Provider
                            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {answer.providerErrors.length > 0 && (
            <div className="mt-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300">
              <p className="font-semibold">Some providers could not be reached</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4">
                {answer.providerErrors.map((providerError) => (
                  <li key={providerError.providerKey}>
                    {getProviderLabel(providerError.providerKey)}: {providerError.message}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400 dark:text-slate-500">
            <span>
              {answer.matchedFileCount} file{answer.matchedFileCount === 1 ? '' : 's'} matched
            </span>
            <span>
              Scanned:{' '}
              {answer.scannedProviders.length > 0
                ? answer.scannedProviders.map(getProviderLabel).join(', ')
                : 'no connected providers'}
            </span>
            <span>
              Grounded in{' '}
              {answer.groundedIn === 'filename_metadata'
                ? 'filename metadata'
                : answer.groundedIn === 'connection_state'
                  ? 'connection state'
                  : 'no sources'}
            </span>
          </div>

          {answer.suggestions.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-400 dark:text-slate-500">Next:</span>
              {answer.suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => submitQuery(suggestion)}
                  className="rounded-full border border-slate-200 px-2.5 py-1 text-xs text-slate-600 transition hover:border-sky-300 hover:text-sky-700 dark:border-white/10 dark:text-slate-300 dark:hover:border-sky-500/40 dark:hover:text-sky-300"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {answer && answer.citations.length > 0 && (
        <p className="text-xs text-slate-400 dark:text-slate-500">
          Top citation size: {formatBytes(answer.citations[0].size)}
        </p>
      )}

      <div className="rounded-md border border-slate-200 bg-white p-6 shadow-sm dark:border-white/[0.06] dark:bg-[#14171d]">
        <div className="flex items-start gap-3">
          <AppIconTile size="lg">
            <TileAiRadarIcon className="h-7 w-7" />
          </AppIconTile>
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Consent-First AI Document Processing
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              This engine ranks documents by filename and metadata only. Document contents are never
              read, buffered, or sent to an external LLM. Content-aware indexing activates only after
              explicit per-user consent.
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-2.5 rounded-md border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-300">
          <AppIconTile size="sm">
            <TileShieldCheckIcon className="h-6 w-6" />
          </AppIconTile>
          <span>
            AI Processing Consent (<code>UserPreference.aiProcessingConsent</code>) still defaults to{' '}
            <strong>false</strong> and is not required for these metadata-only answers.
          </span>
        </div>
      </div>
    </div>
  );
}
