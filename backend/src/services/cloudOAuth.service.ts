import { createHash, randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import { env, type AppEnv } from '../config/env.js';
import { ActivityLogModel } from '../models/ActivityLog.model.js';
import {
  ConnectedCloudAccountModel,
  type CloudConnectionStatus as DbConnectionStatus,
  type CloudProviderKey,
} from '../models/ConnectedCloudAccount.model.js';
import type { CloudQuotaReport } from '../providers/BaseCloudProvider.js';
import { providerRegistry } from '../providers/ProviderRegistry.js';
import { ApiError } from '../utils/ApiError.js';
import { decryptSecret, encryptSecret } from '../utils/encryption.js';

interface PkceStateRecord {
  providerKey: CloudProviderKey;
  codeVerifier: string;
  ownerKey: string;
  createdAt: number;
}

interface StoredQuotaSummary {
  usedBytes: number | null;
  totalBytes: number | null;
  availableBytes: number | null;
  isEstimated: boolean;
  reportingStatus: 'reported' | 'estimated' | 'unavailable';
  syncedAt: string | null;
}

interface EncryptedConnectionRecord {
  ownerKey: string;
  providerKey: CloudProviderKey;
  displayName: string;
  accountId: string;
  accountEmail?: string;
  connectionStatus: DbConnectionStatus;
  lastErrorCode?: string | null;
  scopes: string[];
  encryptedAccessToken: string;
  encryptedRefreshToken?: string;
  hasRefreshToken: boolean;
  expiresAt?: string;
  connectedAt: string;
  quota: StoredQuotaSummary;
}

export interface ProviderSetupMetadata {
  providerKey: CloudProviderKey;
  displayName: string;
  authProtocol: 'oauth2' | 'cloudkit';
  credentialsConfigured: boolean;
  connected: boolean;
  connectionStatus: DbConnectionStatus | 'not_connected';
  accountEmail?: string;
  accountId?: string;
  connectedAt?: string;
  expiresAt?: string;
  hasRefreshToken?: boolean;
  scopes?: string[];
  quota: StoredQuotaSummary;
  missingEnvKeys: string[];
  developerConsoleUrl: string;
  webPortalUrl: string;
  redirectUri?: string;
  supportsDirectOAuthUpload: boolean;
  limitationsNote?: string;
}

const pkceStates = new Map<string, PkceStateRecord>();
const activeConnections = new Map<string, EncryptedConnectionRecord>();
const STATE_TTL_MS = 10 * 60 * 1000;

function connectionKey(ownerKey: string, providerKey: CloudProviderKey): string {
  return `${ownerKey}:${providerKey}`;
}

export function resolveOwnerKey(userId?: string): string {
  return userId && userId.trim() ? userId.trim() : 'standalone';
}

function isDbActiveForOwner(ownerKey: string): boolean {
  return (
    ownerKey !== 'standalone' &&
    mongoose.connection.readyState === 1 &&
    mongoose.Types.ObjectId.isValid(ownerKey)
  );
}

function base64Url(input: Buffer): string {
  return input
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function pruneExpiredStates(): void {
  const now = Date.now();
  for (const [state, record] of pkceStates.entries()) {
    if (now - record.createdAt > STATE_TTL_MS) {
      pkceStates.delete(state);
    }
  }
}

function defaultUnavailableQuota(): StoredQuotaSummary {
  return {
    usedBytes: null,
    totalBytes: null,
    availableBytes: null,
    isEstimated: false,
    reportingStatus: 'unavailable',
    syncedAt: null,
  };
}

export async function recordCloudActivity({
  ownerKey,
  action,
  provider,
  status = 'success',
  metadata = {},
}: {
  ownerKey: string;
  action: string;
  provider: CloudProviderKey | 'system';
  status?: 'success' | 'failure' | 'pending';
  metadata?: Record<string, unknown>;
}): Promise<void> {
  if (!isDbActiveForOwner(ownerKey)) return;
  try {
    await ActivityLogModel.create({
      userId: new mongoose.Types.ObjectId(ownerKey),
      action,
      provider,
      status,
      metadata,
    });
  } catch {
    // Audit write errors should not crash primary user cloud operations
  }
}

function buildStaticSetup(
  providerKey: CloudProviderKey,
  config: AppEnv
): Omit<
  ProviderSetupMetadata,
  'connected' | 'connectionStatus' | 'quota' | 'accountEmail' | 'accountId' | 'connectedAt' | 'expiresAt' | 'hasRefreshToken' | 'scopes'
> {
  switch (providerKey) {
    case 'google_drive': {
      const missing: string[] = [];
      if (!config.GOOGLE_CLIENT_ID) missing.push('GOOGLE_CLIENT_ID');
      if (!config.GOOGLE_CLIENT_SECRET) missing.push('GOOGLE_CLIENT_SECRET');
      if (!config.GOOGLE_REDIRECT_URI) missing.push('GOOGLE_REDIRECT_URI');
      return {
        providerKey,
        displayName: 'Google Drive',
        authProtocol: 'oauth2',
        credentialsConfigured: missing.length === 0,
        missingEnvKeys: missing,
        developerConsoleUrl: 'https://console.cloud.google.com/apis/credentials',
        webPortalUrl: 'https://drive.google.com/drive/my-drive',
        redirectUri: config.GOOGLE_REDIRECT_URI || undefined,
        supportsDirectOAuthUpload: true,
      };
    }
    case 'dropbox': {
      const missing: string[] = [];
      if (!config.DROPBOX_CLIENT_ID) missing.push('DROPBOX_CLIENT_ID');
      if (!config.DROPBOX_CLIENT_SECRET) missing.push('DROPBOX_CLIENT_SECRET');
      if (!config.DROPBOX_REDIRECT_URI) missing.push('DROPBOX_REDIRECT_URI');
      return {
        providerKey,
        displayName: 'Dropbox',
        authProtocol: 'oauth2',
        credentialsConfigured: missing.length === 0,
        missingEnvKeys: missing,
        developerConsoleUrl: 'https://www.dropbox.com/developers/apps',
        webPortalUrl: 'https://www.dropbox.com/home',
        redirectUri: config.DROPBOX_REDIRECT_URI || undefined,
        supportsDirectOAuthUpload: true,
      };
    }
    case 'onedrive': {
      const missing: string[] = [];
      if (!config.ONEDRIVE_CLIENT_ID) missing.push('ONEDRIVE_CLIENT_ID');
      if (!config.ONEDRIVE_CLIENT_SECRET) missing.push('ONEDRIVE_CLIENT_SECRET');
      if (!config.ONEDRIVE_REDIRECT_URI) missing.push('ONEDRIVE_REDIRECT_URI');
      return {
        providerKey,
        displayName: 'Microsoft OneDrive',
        authProtocol: 'oauth2',
        credentialsConfigured: missing.length === 0,
        missingEnvKeys: missing,
        developerConsoleUrl:
          'https://portal.azure.com/#view/Microsoft_AAD_RegisteredApps/ApplicationsListBlade',
        webPortalUrl: 'https://onedrive.live.com/',
        redirectUri: config.ONEDRIVE_REDIRECT_URI || undefined,
        supportsDirectOAuthUpload: true,
      };
    }
    case 'icloud': {
      const missing: string[] = [];
      if (!config.ICLOUD_CONTAINER_ID) missing.push('ICLOUD_CONTAINER_ID');
      if (!config.ICLOUD_API_TOKEN) missing.push('ICLOUD_API_TOKEN');
      return {
        providerKey,
        displayName: 'iCloud',
        authProtocol: 'cloudkit',
        credentialsConfigured: missing.length === 0,
        missingEnvKeys: missing,
        developerConsoleUrl: 'https://developer.apple.com/icloud/cloudkit/',
        webPortalUrl: 'https://www.icloud.com/iclouddrive/',
        supportsDirectOAuthUpload: false,
        limitationsNote:
          'Apple does not offer a public third-party web OAuth upload API for personal iCloud Drive. Use Authorized Destination Folder mode to save straight to your synced macOS iCloud Drive folder, or open iCloud Drive web.',
      };
    }
  }
}

async function getStoredRecord(
  ownerKey: string,
  providerKey: CloudProviderKey
): Promise<EncryptedConnectionRecord | null> {
  const mem = activeConnections.get(connectionKey(ownerKey, providerKey));
  if (mem) return mem;

  if (!isDbActiveForOwner(ownerKey)) return null;

  const doc = await ConnectedCloudAccountModel.findOne({
    userId: new mongoose.Types.ObjectId(ownerKey),
    provider: providerKey,
    connectionStatus: { $ne: 'revoked' },
  })
    .select('+encryptedAccessToken +encryptedRefreshToken')
    .lean();

  if (!doc) return null;

  const usedBytes = doc.quota?.usedBytes ?? null;
  const totalBytes = doc.quota?.totalBytes ?? null;
  const record: EncryptedConnectionRecord = {
    ownerKey,
    providerKey,
    displayName: buildStaticSetup(providerKey, env).displayName,
    accountId: doc.providerAccountId,
    accountEmail: doc.providerAccountEmail,
    connectionStatus: doc.connectionStatus,
    lastErrorCode: doc.lastErrorCode,
    scopes: doc.scopes || [],
    encryptedAccessToken: doc.encryptedAccessToken,
    encryptedRefreshToken: doc.encryptedRefreshToken || undefined,
    hasRefreshToken: Boolean(doc.encryptedRefreshToken),
    expiresAt: doc.tokenExpiry ? new Date(doc.tokenExpiry).toISOString() : undefined,
    connectedAt: new Date(doc.connectedAt).toISOString(),
    quota: {
      usedBytes,
      totalBytes,
      availableBytes:
        usedBytes !== null && totalBytes !== null ? Math.max(0, totalBytes - usedBytes) : null,
      isEstimated: Boolean(doc.quota?.isEstimated),
      reportingStatus: doc.quota?.reportingStatus || 'unavailable',
      syncedAt: doc.quota?.syncedAt ? new Date(doc.quota.syncedAt).toISOString() : null,
    },
  };

  activeConnections.set(connectionKey(ownerKey, providerKey), record);
  return record;
}

export function getProviderSetupMetadata(
  providerKey: CloudProviderKey,
  config: AppEnv = env,
  ownerKey = 'standalone'
): ProviderSetupMetadata {
  const base = buildStaticSetup(providerKey, config);
  const session = activeConnections.get(connectionKey(ownerKey, providerKey));

  if (!session || session.connectionStatus === 'revoked') {
    return {
      ...base,
      connected: false,
      connectionStatus: 'not_connected',
      quota: defaultUnavailableQuota(),
    };
  }

  return {
    ...base,
    connected: session.connectionStatus === 'connected',
    connectionStatus: session.connectionStatus,
    accountEmail: session.accountEmail,
    accountId: session.accountId,
    connectedAt: session.connectedAt,
    expiresAt: session.expiresAt,
    hasRefreshToken: session.hasRefreshToken,
    scopes: session.scopes,
    quota: session.quota,
  };
}

export async function listAllCloudConnections(
  config: AppEnv = env,
  ownerKey = 'standalone'
): Promise<ProviderSetupMetadata[]> {
  const keys: CloudProviderKey[] = ['google_drive', 'dropbox', 'onedrive', 'icloud'];
  return Promise.all(
    keys.map(async (key) => {
      await getStoredRecord(ownerKey, key);
      return getProviderSetupMetadata(key, config, ownerKey);
    })
  );
}

export function createOAuthAuthorizationUrl(
  providerKey: CloudProviderKey,
  config: AppEnv = env,
  ownerKey = 'standalone'
): { authUrl: string; state: string; providerKey: CloudProviderKey } {
  const setup = getProviderSetupMetadata(providerKey, config, ownerKey);

  if (providerKey === 'icloud') {
    throw ApiError.badRequest(
      setup.limitationsNote || 'iCloud uses CloudKit rather than consumer OAuth 2.0.',
      setup,
      'ICLOUD_OAUTH_UNSUPPORTED'
    );
  }

  if (!setup.credentialsConfigured) {
    throw ApiError.badRequest(
      `${setup.displayName} OAuth 2.0 credentials are missing in backend/.env (${setup.missingEnvKeys.join(', ')})`,
      setup,
      'PROVIDER_CREDENTIALS_MISSING'
    );
  }

  pruneExpiredStates();
  const state = base64Url(randomBytes(24));
  const codeVerifier = base64Url(randomBytes(32));
  const codeChallenge = base64Url(createHash('sha256').update(codeVerifier).digest());

  pkceStates.set(state, {
    providerKey,
    codeVerifier,
    ownerKey,
    createdAt: Date.now(),
  });

  if (providerKey === 'google_drive') {
    const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    url.searchParams.set('client_id', config.GOOGLE_CLIENT_ID);
    url.searchParams.set('redirect_uri', config.GOOGLE_REDIRECT_URI);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set(
      'scope',
      'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/drive.metadata.readonly https://www.googleapis.com/auth/userinfo.email'
    );
    url.searchParams.set('access_type', 'offline');
    url.searchParams.set('prompt', 'consent');
    url.searchParams.set('code_challenge', codeChallenge);
    url.searchParams.set('code_challenge_method', 'S256');
    url.searchParams.set('state', state);
    return { authUrl: url.toString(), state, providerKey };
  }

  if (providerKey === 'dropbox') {
    const url = new URL('https://www.dropbox.com/oauth2/authorize');
    url.searchParams.set('client_id', config.DROPBOX_CLIENT_ID);
    url.searchParams.set('redirect_uri', config.DROPBOX_REDIRECT_URI);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('token_access_type', 'offline');
    url.searchParams.set('code_challenge', codeChallenge);
    url.searchParams.set('code_challenge_method', 'S256');
    url.searchParams.set('state', state);
    return { authUrl: url.toString(), state, providerKey };
  }

  const url = new URL('https://login.microsoftonline.com/common/oauth2/v2.0/authorize');
  url.searchParams.set('client_id', config.ONEDRIVE_CLIENT_ID);
  url.searchParams.set('redirect_uri', config.ONEDRIVE_REDIRECT_URI);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', 'Files.ReadWrite User.Read offline_access');
  url.searchParams.set('code_challenge', codeChallenge);
  url.searchParams.set('code_challenge_method', 'S256');
  url.searchParams.set('state', state);
  return { authUrl: url.toString(), state, providerKey };
}

function getTokenEndpointAndCredentials(
  providerKey: CloudProviderKey,
  config: AppEnv
): { tokenUrl: string; params: Record<string, string> } {
  if (providerKey === 'google_drive') {
    return {
      tokenUrl: 'https://oauth2.googleapis.com/token',
      params: {
        client_id: config.GOOGLE_CLIENT_ID,
        client_secret: config.GOOGLE_CLIENT_SECRET,
        redirect_uri: config.GOOGLE_REDIRECT_URI,
      },
    };
  }
  if (providerKey === 'dropbox') {
    return {
      tokenUrl: 'https://api.dropboxapi.com/oauth2/token',
      params: {
        client_id: config.DROPBOX_CLIENT_ID,
        client_secret: config.DROPBOX_CLIENT_SECRET,
        redirect_uri: config.DROPBOX_REDIRECT_URI,
      },
    };
  }
  return {
    tokenUrl: 'https://login.microsoftonline.com/common/oauth2/v2.0/token',
    params: {
      client_id: config.ONEDRIVE_CLIENT_ID,
      client_secret: config.ONEDRIVE_CLIENT_SECRET,
      redirect_uri: config.ONEDRIVE_REDIRECT_URI,
    },
  };
}

async function persistRecordToDb(record: EncryptedConnectionRecord): Promise<void> {
  if (!isDbActiveForOwner(record.ownerKey)) return;

  const userObjectId = new mongoose.Types.ObjectId(record.ownerKey);
  await ConnectedCloudAccountModel.findOneAndUpdate(
    {
      userId: userObjectId,
      provider: record.providerKey,
      providerAccountId: record.accountId,
    },
    {
      userId: userObjectId,
      provider: record.providerKey,
      providerAccountId: record.accountId,
      providerAccountEmail: record.accountEmail || `${record.providerKey}@connected.cloudx`,
      encryptedAccessToken: record.encryptedAccessToken,
      encryptedRefreshToken: record.encryptedRefreshToken || null,
      scopes: record.scopes,
      tokenExpiry: record.expiresAt ? new Date(record.expiresAt) : null,
      connectionStatus: record.connectionStatus,
      lastErrorCode: record.lastErrorCode || null,
      quota: {
        usedBytes: record.quota.usedBytes,
        totalBytes: record.quota.totalBytes,
        isEstimated: record.quota.isEstimated,
        reportingStatus: record.quota.reportingStatus,
        syncedAt: record.quota.syncedAt ? new Date(record.quota.syncedAt) : null,
      },
    },
    { upsert: true, new: true }
  );
}

export async function completeOAuthCallback(
  providerKey: CloudProviderKey,
  { code, state }: { code: string; state: string },
  config: AppEnv = env
): Promise<ProviderSetupMetadata> {
  if (!config.TOKEN_ENCRYPTION_KEY) {
    throw ApiError.serviceUnavailable(
      'TOKEN_ENCRYPTION_KEY is required before storing encrypted provider OAuth tokens'
    );
  }

  pruneExpiredStates();
  const stateRecord = pkceStates.get(state);
  if (!stateRecord || stateRecord.providerKey !== providerKey) {
    throw ApiError.badRequest(
      'Invalid or expired OAuth PKCE state parameter',
      null,
      'INVALID_OAUTH_STATE'
    );
  }
  pkceStates.delete(state);

  const ownerKey = stateRecord.ownerKey;
  if (providerKey === 'icloud') {
    throw ApiError.badRequest('Unsupported OAuth provider', null, 'UNSUPPORTED_PROVIDER');
  }

  const { tokenUrl, params } = getTokenEndpointAndCredentials(providerKey, config);
  const form = new URLSearchParams({
    ...params,
    grant_type: 'authorization_code',
    code,
    code_verifier: stateRecord.codeVerifier,
  });

  const tokenRes = await fetch(tokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString(),
  });

  if (!tokenRes.ok) {
    const errText = await tokenRes.text();
    throw ApiError.badRequest(
      `OAuth token exchange failed (${tokenRes.status}): ${errText.slice(0, 200)}`,
      null,
      'OAUTH_EXCHANGE_FAILED'
    );
  }

  const tokenData = (await tokenRes.json()) as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
    scope?: string;
  };

  if (!tokenData.access_token) {
    throw ApiError.badRequest('Provider did not return an access_token', null, 'OAUTH_EXCHANGE_FAILED');
  }

  const adapter = providerRegistry.get(providerKey);
  const tempCtx = { userId: ownerKey, connectionId: providerKey, accessToken: tokenData.access_token };

  let accountId = `${providerKey}-${ownerKey}`;
  let accountEmail: string | undefined;
  try {
    const profile = await adapter.getAccountProfile(tempCtx);
    accountId = profile.accountId || accountId;
    accountEmail = profile.email;
  } catch {
    // Non-fatal if profile endpoint scope is unavailable
  }

  let initialQuota: StoredQuotaSummary = defaultUnavailableQuota();
  try {
    const q = await adapter.getStorageQuota(tempCtx);
    initialQuota = {
      usedBytes: q.usedBytes,
      totalBytes: q.totalBytes,
      availableBytes: q.availableBytes,
      isEstimated: q.isEstimated,
      reportingStatus: q.reportingStatus,
      syncedAt: q.syncedAt,
    };
  } catch {
    // Quota unavailable on initial connect is tracked explicitly as 'unavailable'
  }

  const baseSetup = buildStaticSetup(providerKey, config);
  const record: EncryptedConnectionRecord = {
    ownerKey,
    providerKey,
    displayName: baseSetup.displayName,
    accountId,
    accountEmail,
    connectionStatus: 'connected',
    lastErrorCode: null,
    scopes: tokenData.scope ? tokenData.scope.split(/\s+/).filter(Boolean) : [],
    encryptedAccessToken: encryptSecret(tokenData.access_token, config.TOKEN_ENCRYPTION_KEY),
    encryptedRefreshToken: tokenData.refresh_token
      ? encryptSecret(tokenData.refresh_token, config.TOKEN_ENCRYPTION_KEY)
      : undefined,
    hasRefreshToken: Boolean(tokenData.refresh_token),
    expiresAt: tokenData.expires_in
      ? new Date(Date.now() + tokenData.expires_in * 1000).toISOString()
      : undefined,
    connectedAt: new Date().toISOString(),
    quota: initialQuota,
  };

  activeConnections.set(connectionKey(ownerKey, providerKey), record);
  await persistRecordToDb(record);
  await recordCloudActivity({
    ownerKey,
    action: 'cloud.oauth.connected',
    provider: providerKey,
    metadata: { accountEmail },
  });

  return getProviderSetupMetadata(providerKey, config, ownerKey);
}

export async function refreshProviderToken(
  providerKey: CloudProviderKey,
  config: AppEnv = env,
  ownerKey = 'standalone'
): Promise<ProviderSetupMetadata> {
  if (!config.TOKEN_ENCRYPTION_KEY) {
    throw ApiError.serviceUnavailable('TOKEN_ENCRYPTION_KEY missing');
  }

  const record = await getStoredRecord(ownerKey, providerKey);
  const setup = getProviderSetupMetadata(providerKey, config, ownerKey);

  if (!record || !record.encryptedRefreshToken) {
    throw new ApiError(
      412,
      `No refresh token stored for ${setup.displayName}. Authorize via OAuth 2.0 to obtain offline refresh access.`,
      { code: 'REFRESH_TOKEN_UNAVAILABLE', details: setup }
    );
  }

  const refreshToken = decryptSecret(record.encryptedRefreshToken, config.TOKEN_ENCRYPTION_KEY);
  const { tokenUrl, params } = getTokenEndpointAndCredentials(providerKey, config);
  const form = new URLSearchParams({
    client_id: params.client_id,
    client_secret: params.client_secret,
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
  });

  const tokenRes = await fetch(tokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString(),
  });

  if (!tokenRes.ok) {
    const errText = await tokenRes.text();
    record.connectionStatus = 'expired';
    record.lastErrorCode = 'REFRESH_FAILED';
    activeConnections.set(connectionKey(ownerKey, providerKey), record);
    await persistRecordToDb(record);
    throw ApiError.unauthorized(
      `${setup.displayName} token refresh failed (${tokenRes.status}): ${errText.slice(0, 160)}`,
      'PROVIDER_REFRESH_FAILED'
    );
  }

  const tokenData = (await tokenRes.json()) as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
  };

  if (!tokenData.access_token) {
    throw ApiError.unauthorized('Refresh response omitted access_token', 'PROVIDER_REFRESH_FAILED');
  }

  record.encryptedAccessToken = encryptSecret(tokenData.access_token, config.TOKEN_ENCRYPTION_KEY);
  if (tokenData.refresh_token) {
    record.encryptedRefreshToken = encryptSecret(
      tokenData.refresh_token,
      config.TOKEN_ENCRYPTION_KEY
    );
    record.hasRefreshToken = true;
  }
  record.expiresAt = tokenData.expires_in
    ? new Date(Date.now() + tokenData.expires_in * 1000).toISOString()
    : record.expiresAt;
  record.connectionStatus = 'connected';
  record.lastErrorCode = null;

  activeConnections.set(connectionKey(ownerKey, providerKey), record);
  await persistRecordToDb(record);
  await recordCloudActivity({
    ownerKey,
    action: 'cloud.token.refreshed',
    provider: providerKey,
  });

  return getProviderSetupMetadata(providerKey, config, ownerKey);
}

export async function getProviderAccessToken(
  providerKey: CloudProviderKey,
  config: AppEnv = env,
  ownerKey = 'standalone'
): Promise<string> {
  const setup = getProviderSetupMetadata(providerKey, config, ownerKey);
  let record = await getStoredRecord(ownerKey, providerKey);

  if (!record || record.connectionStatus === 'revoked') {
    if (providerKey === 'icloud') {
      throw new ApiError(412, setup.limitationsNote || 'iCloud Drive does not support web OAuth.', {
        code: 'ICLOUD_API_RESTRICTED',
        details: setup,
      });
    }
    const code = setup.credentialsConfigured
      ? 'PROVIDER_AUTH_REQUIRED'
      : 'PROVIDER_CREDENTIALS_MISSING';
    throw new ApiError(
      412,
      setup.credentialsConfigured
        ? `Authorize ${setup.displayName} via OAuth 2.0 before uploading or browsing cloud folders.`
        : `${setup.displayName} is not configured in backend/.env (${setup.missingEnvKeys.join(', ') || 'credentials missing'}).`,
      { code, details: setup }
    );
  }

  if (!config.TOKEN_ENCRYPTION_KEY) {
    throw ApiError.serviceUnavailable('TOKEN_ENCRYPTION_KEY missing');
  }

  // Auto-refresh expired token when a refresh token exists
  if (
    record.expiresAt &&
    Date.now() >= new Date(record.expiresAt).getTime() - 60_000 &&
    record.encryptedRefreshToken
  ) {
    await refreshProviderToken(providerKey, config, ownerKey);
    record = (await getStoredRecord(ownerKey, providerKey))!;
  }

  return decryptSecret(record.encryptedAccessToken, config.TOKEN_ENCRYPTION_KEY);
}

export async function syncProviderQuota(
  providerKey: CloudProviderKey,
  config: AppEnv = env,
  ownerKey = 'standalone'
): Promise<CloudQuotaReport> {
  if (providerKey === 'icloud') {
    return providerRegistry.get('icloud').getStorageQuota({
      userId: ownerKey,
      connectionId: 'icloud',
      accessToken: '',
    });
  }

  const record = await getStoredRecord(ownerKey, providerKey);
  if (!record || record.connectionStatus !== 'connected') {
    const base = buildStaticSetup(providerKey, config);
    return {
      providerKey,
      displayName: base.displayName,
      usedBytes: null,
      totalBytes: null,
      availableBytes: null,
      isEstimated: false,
      reportingStatus: 'unavailable',
      syncedAt: new Date().toISOString(),
      note: 'Connect this account via OAuth 2.0 to read live provider storage quota.',
    };
  }

  const accessToken = await getProviderAccessToken(providerKey, config, ownerKey);
  const report = await providerRegistry.get(providerKey).getStorageQuota({
    userId: ownerKey,
    connectionId: providerKey,
    accessToken,
  });

  record.quota = {
    usedBytes: report.usedBytes,
    totalBytes: report.totalBytes,
    availableBytes: report.availableBytes,
    isEstimated: report.isEstimated,
    reportingStatus: report.reportingStatus,
    syncedAt: report.syncedAt,
  };
  if (report.accountEmail && !record.accountEmail) {
    record.accountEmail = report.accountEmail;
  }
  activeConnections.set(connectionKey(ownerKey, providerKey), record);
  await persistRecordToDb(record);

  return report;
}

export async function listAllCloudQuotas(
  config: AppEnv = env,
  ownerKey = 'standalone'
): Promise<CloudQuotaReport[]> {
  const keys: CloudProviderKey[] = ['google_drive', 'dropbox', 'onedrive', 'icloud'];
  return Promise.all(keys.map((key) => syncProviderQuota(key, config, ownerKey)));
}

export async function disconnectCloudProvider(
  providerKey: CloudProviderKey,
  ownerKey = 'standalone'
): Promise<void> {
  activeConnections.delete(connectionKey(ownerKey, providerKey));

  if (isDbActiveForOwner(ownerKey)) {
    await ConnectedCloudAccountModel.updateMany(
      { userId: new mongoose.Types.ObjectId(ownerKey), provider: providerKey },
      { connectionStatus: 'revoked', encryptedAccessToken: 'revoked', encryptedRefreshToken: null }
    );
  }

  await recordCloudActivity({
    ownerKey,
    action: 'cloud.oauth.disconnected',
    provider: providerKey,
  });
}

export function __clearCloudOAuthStoresForTest(): void {
  pkceStates.clear();
  activeConnections.clear();
}
