import type { AppEnv } from '../../config/env.js';

export function getDropboxConfigStatus(config: AppEnv) {
  const credentialsConfigured = Boolean(
    config.DROPBOX_CLIENT_ID && config.DROPBOX_CLIENT_SECRET && config.DROPBOX_REDIRECT_URI
  );

  return {
    providerKey: 'dropbox' as const,
    displayName: 'Dropbox',
    authProtocol: 'oauth2' as const,
    plannedPhase: 2,
    credentialsConfigured,
    oauthImplemented: false,
    integrationStatus: credentialsConfigured
      ? ('awaiting_oauth_implementation' as const)
      : ('missing_credentials' as const),
  };
}
