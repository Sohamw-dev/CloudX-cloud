import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { ThemeProvider } from '../context/ThemeContext';
import { CloudsPage } from '../pages/CloudsPage';
import { cloudService } from '../services/cloudService';
import { systemService } from '../services/systemService';

const MOCK_SNAPSHOT = {
  health: {
    status: 'ok',
    service: 'CloudX – Multi-Cloud Platform',
    apiVersion: 'v1',
    environment: 'test',
    uptimeSeconds: 1.5,
    timestamp: new Date().toISOString(),
  },
  readiness: {
    status: 'ready_standalone',
    dependencies: {
      mongodb: { configured: false, status: 'not_configured', readyState: 0 },
      redis: { configured: false, status: 'not_configured' },
    },
  },
  info: {
    platform: 'CloudX – Multi-Cloud Platform',
    brandName: 'CloudX',
    subtitle: 'Multi-Cloud Platform',
    tagline: 'One Platform. All Your Clouds.',
    assistantName: 'CloudX Intelligence',
    apiVersion: 'v1',
    currentPhase: { number: 2, name: 'Cloud Provider Architecture & OAuth 2.0 Integrations' },
    securityConfig: {
      jwtConfigured: true,
      tokenEncryptionConfigured: true,
      databaseConfigured: false,
      redisConfigured: false,
    },
    providers: [
      {
        providerKey: 'google_drive' as const,
        displayName: 'Google Drive',
        authProtocol: 'oauth2' as const,
        plannedPhase: 2,
        credentialsConfigured: true,
        oauthImplemented: true,
        integrationStatus: 'ready_to_connect' as const,
        status: 'registered' as const,
      },
      {
        providerKey: 'dropbox' as const,
        displayName: 'Dropbox',
        authProtocol: 'oauth2' as const,
        plannedPhase: 2,
        credentialsConfigured: false,
        oauthImplemented: true,
        integrationStatus: 'missing_credentials' as const,
        status: 'registered' as const,
      },
    ],
    documentationUrl: '/api/docs',
  },
};

describe('CloudsPage Phase 2 OAuth & Quota Integration', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('displays connected identity, live reported quota, refresh token, and disconnect controls', async () => {
    vi.spyOn(systemService, 'getPlatformSnapshot').mockResolvedValue(MOCK_SNAPSHOT);
    vi.spyOn(cloudService, 'getConnections').mockResolvedValue([
      {
        providerKey: 'google_drive',
        displayName: 'Google Drive',
        authProtocol: 'oauth2',
        credentialsConfigured: true,
        connected: true,
        accountEmail: 'demo@gmail.com',
        hasRefreshToken: true,
        quota: {
          usedBytes: 1024 * 1024 * 512,
          totalBytes: 15 * 1024 * 1024 * 1024,
          availableBytes: 14 * 1024 * 1024 * 1024,
          isEstimated: false,
          reportingStatus: 'reported',
          syncedAt: new Date().toISOString(),
        },
        missingEnvKeys: [],
        developerConsoleUrl: 'https://console.cloud.google.com/apis/credentials',
        webPortalUrl: 'https://drive.google.com/drive/my-drive',
        supportsDirectOAuthUpload: true,
      },
      {
        providerKey: 'dropbox',
        displayName: 'Dropbox',
        authProtocol: 'oauth2',
        credentialsConfigured: false,
        connected: false,
        missingEnvKeys: ['DROPBOX_CLIENT_ID', 'DROPBOX_CLIENT_SECRET', 'DROPBOX_REDIRECT_URI'],
        developerConsoleUrl: 'https://www.dropbox.com/developers/apps',
        webPortalUrl: 'https://www.dropbox.com/home',
        supportsDirectOAuthUpload: true,
      },
    ]);

    const refreshSpy = vi.spyOn(cloudService, 'refreshConnection').mockResolvedValue({
      providerKey: 'google_drive',
      displayName: 'Google Drive',
      authProtocol: 'oauth2',
      credentialsConfigured: true,
      connected: true,
      accountEmail: 'demo@gmail.com',
      hasRefreshToken: true,
      missingEnvKeys: [],
      developerConsoleUrl: 'https://console.cloud.google.com/apis/credentials',
      webPortalUrl: 'https://drive.google.com/drive/my-drive',
      supportsDirectOAuthUpload: true,
    });

    render(
      <ThemeProvider initialMode="dark">
        <AuthProvider>
          <MemoryRouter initialEntries={['/clouds']}>
            <CloudsPage />
          </MemoryRouter>
        </AuthProvider>
      </ThemeProvider>
    );

    await waitFor(() => {
      expect(screen.getByText(/Account: demo@gmail.com/i)).toBeInTheDocument();
      expect(screen.getByText('512 MB / 15 GB')).toBeInTheDocument();
    });

    const refreshBtn = screen.getByRole('button', { name: /refresh token/i });
    fireEvent.click(refreshBtn);

    await waitFor(() => {
      expect(refreshSpy).toHaveBeenCalledWith('google_drive');
      expect(screen.getByText(/Refreshed OAuth access token for Google Drive/i)).toBeInTheDocument();
    });
  });
});
