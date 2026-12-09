/**
 * CloudX Intelligence (AI / RAG / Document Summarization) module contract.
 * Implemented in Phase 5 after explicit per-user document authorization and indexing consent.
 */
export interface AIQueryRequest {
  userId: string;
  query: string;
  fileIds?: string[];
}

export interface AICitation {
  fileId: string;
  fileName: string;
  provider: 'google_drive' | 'onedrive' | 'dropbox';
  excerpt: string;
}
