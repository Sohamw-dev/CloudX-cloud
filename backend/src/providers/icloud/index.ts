import type { AppEnv } from '../../config/env.js';

export function getICloudConfigStatus(config: AppEnv) {
  const credentialsConfigured = Boolean(
    config.ICLOUD_CONTAINER_ID && config.ICLOUD_API_TOKEN
  );

  return {
    providerKey: 'icloud' as const,
    displayName: 'iCloud',
    authProtocol: 'cloudkit' as const,
    plannedPhase: 2,
    credentialsConfigured,
    oauthImplemented: false,
    limitationsNote:
      'Apple CloudKit scopes app container data; Apple does not expose full personal iCloud Drive files via a public third-party OAuth 2.0 API.',
    integrationStatus: credentialsConfigured
      ? ('awaiting_oauth_implementation' as const)
      : ('missing_credentials' as const),
  };
}
