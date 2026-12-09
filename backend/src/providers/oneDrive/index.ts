import type { AppEnv } from '../../config/env.js';

export function getOneDriveConfigStatus(config: AppEnv) {
  const credentialsConfigured = Boolean(
    config.ONEDRIVE_CLIENT_ID && config.ONEDRIVE_CLIENT_SECRET && config.ONEDRIVE_REDIRECT_URI
  );

  return {
    providerKey: 'onedrive' as const,
    displayName: 'Microsoft OneDrive',
    authProtocol: 'oauth2' as const,
    plannedPhase: 2,
    credentialsConfigured,
    oauthImplemented: false,
    integrationStatus: credentialsConfigured
      ? ('awaiting_oauth_implementation' as const)
      : ('missing_credentials' as const),
  };
}
