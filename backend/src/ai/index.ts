/**
 * CloudX Intelligence (AI / RAG / Document Summarization) module contract.
 *
 * The current engine is a deterministic metadata retriever: it ranks documents by
 * filename and file metadata only. File contents are never read, buffered, or sent
 * to an external LLM. Content-aware indexing activates in Phase 5, gated on explicit
 * per-user consent (`UserPreference.aiProcessingConsent`).
 */
import type { CloudProviderKey } from '../models/ConnectedCloudAccount.model.js';

export interface AIQueryRequest {
  userId: string;
  query: string;
  fileIds?: string[];
}

export interface AICitation {
  fileId: string;
  fileName: string;
  provider: CloudProviderKey;
  excerpt: string;
  providerLabel?: string;
  mimeType?: string;
  size?: number;
  modifiedAt?: string;
  webViewUrl?: string;
  relevanceScore?: number;
}

/** Deterministic intents the local metadata engine can answer without an LLM. */
export type AIAssistantIntent = 'search' | 'largest' | 'recent' | 'connections';

export type AIEngine = 'local-metadata';

export type AIGroundingSource = 'filename_metadata' | 'connection_state' | 'none';

export interface AIAnswer {
  query: string;
  intent: AIAssistantIntent;
  engine: AIEngine;
  answer: string;
  citations: AICitation[];
  matchedFileCount: number;
  scannedProviders: CloudProviderKey[];
  providerErrors: Array<{ providerKey: CloudProviderKey; message: string }>;
  suggestions: string[];
  groundedIn: AIGroundingSource;
  latencyMs: number;
  generatedAt: string;
}

export interface AIAssistantCapabilities {
  engine: AIEngine;
  readsFileContents: boolean;
  requiresAiConsent: boolean;
  supportsIntents: AIAssistantIntent[];
  citationPolicy: string;
}
