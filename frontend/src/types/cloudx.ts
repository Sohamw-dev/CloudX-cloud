export type CloudProviderKey = 'google_drive' | 'onedrive' | 'dropbox' | 'icloud';
export type ProviderCardKey = CloudProviderKey;

export interface DependencyHealth {
  configured: boolean;
  status: string;
  readyState?: number;
}

export interface HealthData {
  status: string;
  service: string;
  apiVersion: string;
  environment: string;
  uptimeSeconds: number;
  timestamp: string;
}

export interface ReadinessData {
  status: string;
  dependencies: {
    mongodb?: DependencyHealth;
    redis?: DependencyHealth;
  };
  timestamp?: string;
}

export interface ProviderConfigDescriptor {
  providerKey: CloudProviderKey;
  displayName: string;
  authProtocol: 'oauth2' | 'cloudkit';
  plannedPhase: number;
  credentialsConfigured: boolean;
  oauthImplemented: boolean;
  limitationsNote?: string;
  integrationStatus:
    | 'connected_ready'
    | 'ready_to_connect'
    | 'awaiting_oauth_implementation'
    | 'missing_credentials';
  status: 'registered' | 'planned';
}

export interface CloudQuotaSummary {
  usedBytes: number | null;
  totalBytes: number | null;
  availableBytes: number | null;
  isEstimated: boolean;
  reportingStatus: 'reported' | 'estimated' | 'unavailable';
  syncedAt: string | null;
}

export interface CloudQuotaReport extends CloudQuotaSummary {
  providerKey: CloudProviderKey;
  displayName: string;
  accountEmail?: string;
  accountId?: string;
  note?: string;
}

export interface CloudConnectionStatus {
  providerKey: CloudProviderKey;
  displayName: string;
  authProtocol: 'oauth2' | 'cloudkit';
  credentialsConfigured: boolean;
  connected: boolean;
  connectionStatus?: 'connected' | 'expired' | 'revoked' | 'error' | 'not_connected';
  accountEmail?: string;
  accountId?: string;
  connectedAt?: string;
  expiresAt?: string;
  hasRefreshToken?: boolean;
  scopes?: string[];
  redirectUri?: string;
  quota?: CloudQuotaSummary;
  missingEnvKeys: string[];
  developerConsoleUrl: string;
  webPortalUrl: string;
  supportsDirectOAuthUpload: boolean;
  limitationsNote?: string;
}

export interface CloudFileEntry {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  isFolder: boolean;
  modifiedAt: string;
  webViewUrl?: string;
  checksum?: string;
}

export type UnifiedFileCategory = 'folders' | 'images' | 'video' | 'audio' | 'apps' | 'docs';
export type UnifiedSortBy = 'name' | 'size' | 'modifiedAt';
export type UnifiedSortOrder = 'asc' | 'desc';

export interface UnifiedFileItem extends CloudFileEntry {
  providerKey: CloudProviderKey;
  providerLabel: string;
  category: UnifiedFileCategory;
}

export interface UnifiedFilesResponse {
  items: UnifiedFileItem[];
  totalItems: number;
  page: number;
  pageSize: number;
  totalPages: number;
  connectedProviders: CloudProviderKey[];
  providerErrors: Array<{ providerKey: CloudProviderKey; message: string }>;
}

export interface DuplicateCheckResult {
  checked: boolean;
  isDuplicate: boolean;
  matches: CloudFileEntry[];
  reason?: string;
}

export interface FileActivityRecord {
  id: string;
  action: string;
  provider: CloudProviderKey | 'system';
  fileName: string;
  size?: number;
  status: 'success' | 'failure' | 'pending';
  errorMessage?: string;
  timestamp: string;
}

export interface DuplicateFileGroup {
  groupKey: string;
  matchType: 'checksum' | 'name_and_size';
  size: number;
  checksum?: string;
  files: UnifiedFileItem[];
}

export interface TypeBreakdownItem {
  category: UnifiedFileCategory;
  count: number;
  totalBytes: number;
}

export interface StorageAnalyticsSummary {
  quotas: CloudQuotaReport[];
  pooled: false;
  totals: {
    connectedCount: number;
    reportedQuotaCount: number;
    unavailableQuotaCount: number;
    reportedUsedBytes: number;
    reportedQuotaBytes: number;
    totalFilesScanned: number;
  };
  typeBreakdown: TypeBreakdownItem[];
  largestFiles: UnifiedFileItem[];
  duplicateGroups: DuplicateFileGroup[];
  recentActivity: FileActivityRecord[];
  providerErrors: Array<{ providerKey: CloudProviderKey; message: string }>;
}

export interface SystemInfoData {
  platform: string;
  brandName: string;
  subtitle: string;
  tagline: string;
  assistantName: string;
  apiVersion: string;
  currentPhase: {
    number: number;
    name: string;
  };
  securityConfig: {
    jwtConfigured: boolean;
    tokenEncryptionConfigured: boolean;
    databaseConfigured: boolean;
    redisConfigured: boolean;
  };
  providers: ProviderConfigDescriptor[];
  documentationUrl: string;
}

export interface NormalizedApiError {
  statusCode: number;
  code: string;
  message: string;
  details: unknown;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'org_admin' | 'admin';
  isEmailVerified: boolean;
  createdAt: string;
}

export interface UserPreference {
  theme: 'dark' | 'light';
  defaultViewMode: 'grid' | 'list';
  defaultProvider: CloudProviderKey | null;
  aiProcessingConsent: boolean;
  duplicateAutoScan: boolean;
}

export interface ActivityItem {
  _id: string;
  action: string;
  provider: CloudProviderKey | 'system' | null;
  status: 'success' | 'failure' | 'pending';
  timestamp: string;
}

export type AssistantIntent = 'search' | 'largest' | 'recent' | 'connections';
export type AssistantEngine = 'local-metadata';
export type AssistantGrounding = 'filename_metadata' | 'connection_state' | 'none';

export interface AssistantCitation {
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

export interface AssistantAnswer {
  query: string;
  intent: AssistantIntent;
  engine: AssistantEngine;
  answer: string;
  citations: AssistantCitation[];
  matchedFileCount: number;
  scannedProviders: CloudProviderKey[];
  providerErrors: Array<{ providerKey: CloudProviderKey; message: string }>;
  suggestions: string[];
  groundedIn: AssistantGrounding;
  latencyMs: number;
  generatedAt: string;
}

export interface AssistantCapabilities {
  engine: AssistantEngine;
  readsFileContents: boolean;
  requiresAiConsent: boolean;
  supportsIntents: AssistantIntent[];
  citationPolicy: string;
}
