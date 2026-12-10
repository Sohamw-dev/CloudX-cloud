import { AppIconTile, TileAiRadarIcon, TileShieldCheckIcon } from '../components/common/AppIcons';

export function AssistantPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          CloudX Intelligence
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          User-authorized semantic search, document summarization, categorization, and RAG Q&amp;A
          with verifiable source citations (Phase 5).
        </p>
      </div>

      <div className="rounded-md border border-slate-200 bg-white p-6 shadow-sm dark:border-white/[0.06] dark:bg-[#14171d]">
        <div className="flex items-start gap-3">
          <AppIconTile size="lg">
            <TileAiRadarIcon className="h-5 w-5" />
          </AppIconTile>
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Consent-First AI Document Processing
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Documents are never sent to AI indexing or external LLM endpoints without explicit
              per-user consent and verified provider access permissions.
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-2.5 rounded-md border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-300">
          <AppIconTile size="sm">
            <TileShieldCheckIcon className="h-4 w-4" />
          </AppIconTile>
          <span>
            AI Processing Consent (`UserPreference.aiProcessingConsent`) defaults to <strong>false</strong>.
            Semantic search and RAG endpoints activate in Phase 5.
          </span>
        </div>
      </div>
    </div>
  );
}
