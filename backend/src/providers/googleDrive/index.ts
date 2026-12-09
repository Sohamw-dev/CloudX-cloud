import type { AppEnv } from '../../config/env.js';

export function getGoogleDriveConfigStatus(config: AppEnv) {
  const credentialsConfigured = Boolean(
    config.GOOGLE_CLIENT_ID && config.GOOGLE_CLIENT_SECRET && config.GOOGLE_REDIRECT_URI
  );

  return {
    providerKey: 'google_drive' as const,
    displayName: 'Google Drive',
    authProtocol: 'oauth2' as const,
    plannedPhase: 2,
    credentialsConfigured,
    oauthImplemented: false,
    integrationStatus: credentialsConfigured
      ? ('awaiting_oauth_implementation' as const)
      : ('missing_credentials' as const),
  };
}
