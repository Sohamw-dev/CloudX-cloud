import type { AIAnswer, AICitation, AIAssistantCapabilities, AIAssistantIntent } from '../ai/index.js';
import { env, type AppEnv } from '../config/env.js';
import type { CloudProviderKey } from '../models/ConnectedCloudAccount.model.js';
import { providerRegistry, type ProviderRegistry } from '../providers/ProviderRegistry.js';
import { listAllCloudConnections } from './cloudOAuth.service.js';
import { listUnifiedCloudFiles, type UnifiedFileItem } from './unifiedFiles.service.js';

const MAX_CITATIONS = 5;
const WIDE_SCAN_PAGE_SIZE = 50;

const STOPWORDS = new Set([
  'about',
  'all',
  'an',
  'and',
  'any',
  'are',
  'can',
  'document',
  'documents',
  'file',
  'files',
  'find',
  'for',
  'from',
  'get',
  'give',
  'have',
  'how',
  'in',
  'is',
  'list',
  'many',
  'me',
  'my',
  'of',
  'on',
  'open',
  'or',
  'please',
  'show',
  'the',
  'to',
  'what',
  'when',
  'where',
  'which',
  'with',
  'you',
]);

function tokenize(input: string): string[] {
  return input
    .toLowerCase()
    .split(/[^a-z0-9.]+/)
    .map((token) => token.replace(/^\.+|\.+$/g, ''))
    .filter((token) => token.length > 1 && !STOPWORDS.has(token));
}

function detectIntent(rawQuery: string): AIAssistantIntent {
  const lower = rawQuery.toLowerCase();

  if (/\b(connected|connection|connections|linked|providers?|accounts?|integrations?)\b/.test(lower)) {
    return 'connections';
  }
  if (/\b(largest|biggest|heaviest|bulkiest|big)\b/.test(lower)) {
    return 'largest';
  }
  if (/\b(recent|recently|latest|newest|modified|updated|touched)\b/.test(lower)) {
    return 'recent';
  }
  return 'search';
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const exponent = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const value = bytes / 1024 ** exponent;
  return `${value >= 10 || exponent === 0 ? Math.round(value) : value.toFixed(1)} ${units[exponent]}`;
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'unknown date';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function relevanceScore(item: UnifiedFileItem, rawQuery: string, tokens: string[]): number {
  const name = item.name.toLowerCase();
  const target = rawQuery.toLowerCase().trim();
  let score = 0;

  if (target && name === target) score += 100;
  else if (target && name.startsWith(target)) score += 60;
  else if (target && name.includes(target)) score += 40;

  const matchedTokens = tokens.filter((token) => name.includes(token));
  score += matchedTokens.length * 15;
  if (tokens.length > 0 && matchedTokens.length === tokens.length) score += 20;

  const modifiedAt = new Date(item.modifiedAt).getTime();
  if (Number.isFinite(modifiedAt)) {
    const ageInDays = Math.max(0, (Date.now() - modifiedAt) / 86_400_000);
    score += Math.max(0, 10 - ageInDays / 30);
  }

  return Math.round(score);
}

function toCitation(item: UnifiedFileItem, score: number): AICitation {
  return {
    fileId: item.id,
    fileName: item.name,
    provider: item.providerKey,
    providerLabel: item.providerLabel,
    mimeType: item.mimeType,
    size: item.size,
    modifiedAt: item.modifiedAt,
    webViewUrl: item.webViewUrl,
    excerpt: `${item.providerLabel} · ${item.mimeType || 'unknown type'} · ${formatBytes(
      item.size
    )} · updated ${formatDate(item.modifiedAt)}`,
    relevanceScore: score,
  };
}

function buildSuggestions(intent: AIAssistantIntent, items: UnifiedFileItem[]): string[] {
  if (intent === 'connections') {
    return ['largest files', 'recently modified', 'pdf'];
  }

  const extensions = new Map<string, number>();
  for (const item of items) {
    const match = /\.([a-z0-9]{2,5})$/i.exec(item.name);
    if (match) {
      const ext = match[1].toLowerCase();
      extensions.set(ext, (extensions.get(ext) || 0) + 1);
    }
  }

  const topExtensions = [...extensions.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([ext]) => ext);

  const fallback = intent === 'search' ? ['largest files', 'recently modified'] : ['pdf', 'png'];
  return [...new Set([...topExtensions, ...fallback])].slice(0, 3);
}

export interface AssistantQueryInput {
  query: string;
  provider?: CloudProviderKey | 'all';
}

export function getAssistantCapabilities(): AIAssistantCapabilities {
  return {
    engine: 'local-metadata',
    readsFileContents: false,
    requiresAiConsent: false,
    supportsIntents: ['search', 'largest', 'recent', 'connections'],
    citationPolicy:
      'Answers cite real files returned by connected providers, with metadata excerpts only. Ranking uses filenames and metadata; document bodies are never read or transmitted.',
  };
}

/**
 * Answers a natural-language question over connected cloud accounts using a
 * deterministic retrieval engine. Four intents are supported: keyword search,
 * largest files, recently modified files, and connection inventory.
 */
export async function queryCloudxAssistant(
  {
    config = env,
    registry = providerRegistry,
  }: { config?: AppEnv; registry?: ProviderRegistry },
  ownerKey: string,
  input: AssistantQueryInput
): Promise<AIAnswer> {
  const startedAt = Date.now();
  const rawQuery = input.query.trim();
  const tokens = tokenize(rawQuery);
  const intent = detectIntent(rawQuery);
  const providerFilter = input.provider || 'all';

  const connections = await listAllCloudConnections(config, ownerKey);
  const connected = connections.filter((connection) => connection.connected);

  const base = {
    query: rawQuery,
    intent,
    engine: 'local-metadata' as const,
    scannedProviders: connected.map((connection) => connection.providerKey),
    providerErrors: [] as AIAnswer['providerErrors'],
    generatedAt: new Date().toISOString(),
  };

  if (intent === 'connections') {
    const notConnected = connections.filter((connection) => !connection.connected);

    if (connected.length === 0) {
      return {
        ...base,
        answer:
          'No cloud accounts are connected yet, so there is nothing to search. Connect Google Drive, OneDrive, or Dropbox from the Clouds page to let CloudX index filenames across providers.',
        citations: [],
        matchedFileCount: 0,
        suggestions: buildSuggestions(intent, []),
        groundedIn: 'none',
        latencyMs: Date.now() - startedAt,
      };
    }

    const lines = connected.map((connection) => {
      const label = connection.accountEmail
        ? `${connection.displayName} (${connection.accountEmail})`
        : connection.displayName;
      const usage =
        connection.quota.reportingStatus === 'reported' && connection.quota.usedBytes !== null
          ? ` — ${formatBytes(connection.quota.usedBytes)} used`
          : '';
      return `${label}${usage}`;
    });

    const pendingNote =
      notConnected.length > 0
        ? ` Not connected yet: ${notConnected.map((connection) => connection.displayName).join(', ')}.`
        : ' All supported providers are connected.';

    return {
      ...base,
      answer: `${connected.length} of ${connections.length} providers are connected:\n${lines
        .map((line) => `• ${line}`)
        .join('\n')}\n\n${pendingNote}`,
      citations: [],
      matchedFileCount: 0,
      suggestions: buildSuggestions(intent, []),
      groundedIn: 'connection_state',
      latencyMs: Date.now() - startedAt,
    };
  }

  if (connected.length === 0) {
    return {
      ...base,
      answer:
        'No cloud accounts are connected yet, so I have nothing to search. Head to the Clouds page and connect Google Drive, OneDrive, or Dropbox first.',
      citations: [],
      matchedFileCount: 0,
      suggestions: buildSuggestions(intent, []),
      groundedIn: 'none',
      latencyMs: Date.now() - startedAt,
    };
  }

  if (providerFilter !== 'all' && !connected.some((c) => c.providerKey === providerFilter)) {
    const label = connections.find((c) => c.providerKey === providerFilter)?.displayName || providerFilter;
    return {
      ...base,
      answer: `${label} is not connected, so it cannot be searched. Connect it from the Clouds page, or ask without filtering by provider.`,
      citations: [],
      matchedFileCount: 0,
      suggestions: buildSuggestions(intent, []),
      groundedIn: 'none',
      latencyMs: Date.now() - startedAt,
    };
  }

  const listing = await listUnifiedCloudFiles({ config, registry }, ownerKey, {
    provider: providerFilter,
    q: intent === 'search' ? rawQuery : undefined,
    sortBy: intent === 'largest' ? 'size' : 'modifiedAt',
    sortOrder: 'desc',
    pageSize: intent === 'search' ? WIDE_SCAN_PAGE_SIZE : MAX_CITATIONS,
  });

  const ranked = [...listing.items]
    .map((item) => ({ item, score: relevanceScore(item, rawQuery, tokens) }))
    .sort((a, b) => {
      if (intent === 'search' && b.score !== a.score) return b.score - a.score;
      if (intent === 'largest') return b.item.size - a.item.size;
      return new Date(b.item.modifiedAt).getTime() - new Date(a.item.modifiedAt).getTime();
    })
    .slice(0, MAX_CITATIONS);

  const citations = ranked.map(({ item, score }) => toCitation(item, score));
  const providerNames = listing.connectedProviders
    .map((key) => connections.find((c) => c.providerKey === key)?.displayName || key)
    .join(', ');

  const shared = {
    ...base,
    scannedProviders: listing.connectedProviders,
    providerErrors: listing.providerErrors,
    citations,
    suggestions: buildSuggestions(intent, listing.items),
    latencyMs: Date.now() - startedAt,
  };

  if (citations.length === 0) {
    return {
      ...shared,
      answer: `No file names matched "${rawQuery}" across ${providerNames}. Try a shorter keyword, or open the Files workspace to browse everything.`,
      matchedFileCount: 0,
      groundedIn: 'none',
    };
  }

  const nameList = citations
    .slice(0, 3)
    .map((citation) => `"${citation.fileName}"`)
    .join(', ');

  if (intent === 'largest') {
    const top = citations[0];
    const totalBytes = citations.reduce((sum, citation) => sum + (citation.size || 0), 0);
    return {
      ...shared,
      answer: `Your largest file is "${top.fileName}" at ${formatBytes(
        top.size || 0
      )} in ${top.providerLabel}. The ${citations.length} largest files I can see total ${formatBytes(
        totalBytes
      )}.\n\nTop matches: ${nameList}.`,
      matchedFileCount: listing.totalItems,
      groundedIn: 'filename_metadata',
    };
  }

  if (intent === 'recent') {
    const top = citations[0];
    return {
      ...shared,
      answer: `"${top.fileName}" was updated most recently, on ${formatDate(
        top.modifiedAt || ''
      )} in ${top.providerLabel}. The newest ${citations.length} files across ${providerNames} are: ${nameList}.`,
      matchedFileCount: listing.totalItems,
      groundedIn: 'filename_metadata',
    };
  }

  return {
    ...shared,
    answer: `Found ${listing.totalItems} file${
      listing.totalItems === 1 ? '' : 's'
    } matching "${rawQuery}" across ${providerNames}. Closest matches: ${nameList}.`,
    matchedFileCount: listing.totalItems,
    groundedIn: 'filename_metadata',
  };
}
