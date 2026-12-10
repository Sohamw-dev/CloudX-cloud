import { createHash, randomBytes } from 'node:crypto';
import { env, type AppEnv } from '../config/env.js';
import type { CloudProviderKey } from '../models/ConnectedCloudAccount.model.js';
import { ApiError } from '../utils/ApiError.js';
import { decryptSecret, encryptSecret } from '../utils/encryption.js';

interface PkceStateRecord {
  providerKey: CloudProviderKey;
  codeVerifier: string;
  createdAt: number;
}

interface EncryptedConnectionRecord {
  providerKey: CloudProviderKey;
  displayName: string;
  accountEmail?: string;
  encryptedAccessToken: string;
  encryptedRefreshToken?: string;
  expiresAt?: string;
  connectedAt: string;
}

export interface ProviderSetupMetadata {
  providerKey: CloudProviderKey;
  displayName: string;
  authProtocol: 'oauth2' | 'cloudkit';
  credentialsConfigured: boolean;
  connected: boolean;
  accountEmail?: string;
  connectedAt?: string;
  missingEnvKeys: string[];
  developerConsoleUrl: string;
  webPortalUrl: string;
  supportsDirectOAuthUpload: boolean;
  limitationsNote?: string;
}

const pkceStates = new Map<string, PkceStateRecord>();
const activeConnections = new Map<CloudProviderKey, EncryptedConnectionRecord>();
const STATE_TTL_MS = 10 * 60 * 1000;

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

export function getProviderSetupMetadata(
  providerKey: CloudProviderKey,
  config: AppEnv = env
): ProviderSetupMetadata {
  const session = activeConnections.get(providerKey);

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
        connected: Boolean(session),
        accountEmail: session?.accountEmail,
        connectedAt: session?.connectedAt,
        missingEnvKeys: missing,
        developerConsoleUrl: 'https://console.cloud.google.com/apis/credentials',
        webPortalUrl: 'https://drive.google.com/drive/my-drive',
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
        connected: Boolean(session),
        accountEmail: session?.accountEmail,
        connectedAt: session?.connectedAt,
        missingEnvKeys: missing,
        developerConsoleUrl: 'https://www.dropbox.com/developers/apps',
        webPortalUrl: 'https://www.dropbox.com/home',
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
        connected: Boolean(session),
        accountEmail: session?.accountEmail,
        connectedAt: session?.connectedAt,
        missingEnvKeys: missing,
        developerConsoleUrl:
          'https://portal.azure.com/#view/Microsoft_AAD_RegisteredApps/ApplicationsListBlade',
        webPortalUrl: 'https://onedrive.live.com/',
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
        connected: false,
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

export function listAllCloudConnections(config: AppEnv = env): ProviderSetupMetadata[] {
  return (['google_drive', 'dropbox', 'onedrive', 'icloud'] as CloudProviderKey[]).map((key) =>
    getProviderSetupMetadata(key, config)
  );
}

export function createOAuthAuthorizationUrl(
  providerKey: CloudProviderKey,
  config: AppEnv = env
): { authUrl: string; state: string; providerKey: CloudProviderKey } {
  const setup = getProviderSetupMetadata(providerKey, config);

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
    createdAt: Date.now(),
  });

  if (providerKey === 'google_drive') {
    const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    url.searchParams.set('client_id', config.GOOGLE_CLIENT_ID);
    url.searchParams.set('redirect_uri', config.GOOGLE_REDIRECT_URI);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('scope', 'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/userinfo.email');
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
    throw ApiError.badRequest('Invalid or expired OAuth PKCE state parameter', null, 'INVALID_OAUTH_STATE');
  }
  pkceStates.delete(state);

  let tokenUrl = '';
  const form = new URLSearchParams();

  if (providerKey === 'google_drive') {
    tokenUrl = 'https://oauth2.googleapis.com/token';
    form.set('client_id', config.GOOGLE_CLIENT_ID);
    form.set('client_secret', config.GOOGLE_CLIENT_SECRET);
    form.set('redirect_uri', config.GOOGLE_REDIRECT_URI);
    form.set('grant_type', 'authorization_code');
    form.set('code', code);
    form.set('code_verifier', stateRecord.codeVerifier);
  } else if (providerKey === 'dropbox') {
    tokenUrl = 'https://api.dropboxapi.com/oauth2/token';
    form.set('client_id', config.DROPBOX_CLIENT_ID);
    form.set('client_secret', config.DROPBOX_CLIENT_SECRET);
    form.set('redirect_uri', config.DROPBOX_REDIRECT_URI);
    form.set('grant_type', 'authorization_code');
    form.set('code', code);
    form.set('code_verifier', stateRecord.codeVerifier);
  } else if (providerKey === 'onedrive') {
    tokenUrl = 'https://login.microsoftonline.com/common/oauth2/v2.0/token';
    form.set('client_id', config.ONEDRIVE_CLIENT_ID);
    form.set('client_secret', config.ONEDRIVE_CLIENT_SECRET);
    form.set('redirect_uri', config.ONEDRIVE_REDIRECT_URI);
    form.set('grant_type', 'authorization_code');
    form.set('code', code);
    form.set('code_verifier', stateRecord.codeVerifier);
  } else {
    throw ApiError.badRequest('Unsupported OAuth provider', null, 'UNSUPPORTED_PROVIDER');
  }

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
  };

  if (!tokenData.access_token) {
    throw ApiError.badRequest('Provider did not return an access_token', null, 'OAUTH_EXCHANGE_FAILED');
  }

  const setup = getProviderSetupMetadata(providerKey, config);
  activeConnections.set(providerKey, {
    providerKey,
    displayName: setup.displayName,
    encryptedAccessToken: encryptSecret(tokenData.access_token, config.TOKEN_ENCRYPTION_KEY),
    encryptedRefreshToken: tokenData.refresh_token
      ? encryptSecret(tokenData.refresh_token, config.TOKEN_ENCRYPTION_KEY)
      : undefined,
    expiresAt: tokenData.expires_in
      ? new Date(Date.now() + tokenData.expires_in * 1000).toISOString()
      : undefined,
    connectedAt: new Date().toISOString(),
  });

  return getProviderSetupMetadata(providerKey, config);
}

export function getProviderAccessToken(
  providerKey: CloudProviderKey,
  config: AppEnv = env
): string {
  const setup = getProviderSetupMetadata(providerKey, config);
  const record = activeConnections.get(providerKey);

  if (!record) {
    if (providerKey === 'icloud') {
      throw new ApiError(412, setup.limitationsNote || 'iCloud Drive does not support web OAuth uploads.', {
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

  return decryptSecret(record.encryptedAccessToken, config.TOKEN_ENCRYPTION_KEY);
}

export function disconnectCloudProvider(providerKey: CloudProviderKey): void {
  activeConnections.delete(providerKey);
}
