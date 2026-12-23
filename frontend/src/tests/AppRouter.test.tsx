import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { ThemeProvider } from '../context/ThemeContext';
import { AppRouter } from '../routes/AppRouter';
import { cloudService } from '../services/cloudService';
import { systemService } from '../services/systemService';

function renderAtRoute(route = '/') {
  return render(
    <ThemeProvider initialMode="dark">
      <AuthProvider>
        <MemoryRouter initialEntries={[route]}>
          <AppRouter />
        </MemoryRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

const MOCK_SNAPSHOT = {
  health: {
    status: 'ok',
    service: 'CloudX – Multi-Cloud Platform',
    apiVersion: 'v1',
    environment: 'test',
    uptimeSeconds: 1.25,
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
    currentPhase: { number: 1, name: 'Project Foundation & Authentication Base' },
    securityConfig: {
      jwtConfigured: false,
      tokenEncryptionConfigured: false,
      databaseConfigured: false,
      redisConfigured: false,
    },
    providers: [
      {
        providerKey: 'google_drive' as const,
        displayName: 'Google Drive',
        authProtocol: 'oauth2' as const,
        plannedPhase: 2,
        credentialsConfigured: false,
        oauthImplemented: false,
        integrationStatus: 'missing_credentials' as const,
        status: 'planned' as const,
      },
      {
        providerKey: 'onedrive' as const,
        displayName: 'Microsoft OneDrive',
        authProtocol: 'oauth2' as const,
        plannedPhase: 2,
        credentialsConfigured: false,
        oauthImplemented: false,
        integrationStatus: 'missing_credentials' as const,
        status: 'planned' as const,
      },
      {
        providerKey: 'dropbox' as const,
        displayName: 'Dropbox',
        authProtocol: 'oauth2' as const,
        plannedPhase: 2,
        credentialsConfigured: false,
        oauthImplemented: false,
        integrationStatus: 'missing_credentials' as const,
        status: 'planned' as const,
      },
      {
        providerKey: 'icloud' as const,
        displayName: 'iCloud',
        authProtocol: 'cloudkit' as const,
        plannedPhase: 2,
        credentialsConfigured: false,
        oauthImplemented: false,
        integrationStatus: 'missing_credentials' as const,
        status: 'planned' as const,
      },
    ],
    documentationUrl: '/api/docs',
  },
};

describe('AppRouter & CloudX Pages', () => {
  beforeEach(() => {
    vi.spyOn(cloudService, 'getConnections').mockResolvedValue([]);
    vi.spyOn(cloudService, 'getFileActivity').mockResolvedValue([]);
    vi.spyOn(cloudService, 'listUnifiedFiles').mockResolvedValue({
      items: [],
      totalItems: 0,
      page: 1,
      pageSize: 15,
      totalPages: 1,
      connectedProviders: [],
      providerErrors: [],
    });
    vi.spyOn(cloudService, 'getAnalyticsSummary').mockResolvedValue({
      quotas: [],
      pooled: false,
      totals: {
        connectedCount: 0,
        reportedQuotaCount: 0,
        unavailableQuotaCount: 4,
        reportedUsedBytes: 0,
        reportedQuotaBytes: 0,
        totalFilesScanned: 0,
      },
      typeBreakdown: [],
      largestFiles: [],
      duplicateGroups: [],
      recentActivity: [],
      providerErrors: [],
    });
  });

  it('renders OverviewPage with Personal Clouds workspace and live provider snapshot', async () => {
    vi.spyOn(systemService, 'getPlatformSnapshot').mockResolvedValue(MOCK_SNAPSHOT);

    renderAtRoute('/');

    expect(screen.getByRole('heading', { level: 1, name: /personal clouds/i })).toBeInTheDocument();
    expect(screen.getByText('Images')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /^storage$/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /^cloud workload$/i })).toBeInTheDocument();
    expect(screen.queryByText('Backend API')).not.toBeInTheDocument();
    expect(screen.queryByText('Total Connected Accounts')).not.toBeInTheDocument();

    // No provider has been connected in this test, so the storage card must report
    // an honest empty state instead of fabricated usage numbers.
    await waitFor(() => {
      expect(screen.getAllByText('Free tier 15 GB').length).toBeGreaterThan(0);
    });
    expect(screen.getAllByText('Not connected').length).toBeGreaterThan(0);
    expect(screen.queryByText(/\d+(\.\d+)? \/ \d+ GB/)).not.toBeInTheDocument();

    const sidebar = screen.getByRole('complementary', { name: /primary sidebar/i });
    expect(within(sidebar).getByRole('button', { name: /sign in/i })).toBeInTheDocument();
    expect(within(sidebar).getByRole('button', { name: /switch to light theme/i })).toBeInTheDocument();

    const header = screen.getByRole('banner');
    expect(within(header).queryByRole('button', { name: /sign in/i })).not.toBeInTheDocument();
    expect(within(header).queryByRole('button', { name: /switch to/i })).not.toBeInTheDocument();

    const [dropboxCardBtn] = screen.getAllByRole('button', { name: /dropbox/i });
    fireEvent.click(dropboxCardBtn);
    expect(dropboxCardBtn).toHaveAttribute('aria-pressed', 'true');
  });

  it('displays API error state honestly when backend is unreachable', async () => {
    vi.spyOn(systemService, 'getPlatformSnapshot').mockRejectedValue({
      statusCode: 0,
      code: 'NETWORK_ERROR',
      message: 'Unable to reach the CloudX API server.',
      details: null,
    });

    renderAtRoute('/');

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/backend api unavailable/i);
    });
  });

  it('renders ArchitecturePage with the 4 required cards and provider registry', async () => {
    vi.spyOn(systemService, 'getPlatformSnapshot').mockResolvedValue(MOCK_SNAPSHOT);

    renderAtRoute('/architecture');

    expect(
      screen.getByRole('heading', { name: /architecture & system status/i })
    ).toBeInTheDocument();
    expect(screen.getByText('User-Authorized OAuth 2.0')).toBeInTheDocument();
    expect(screen.getByText('Provider Adapter Architecture')).toBeInTheDocument();
    expect(screen.getByText('CloudX Intelligence')).toBeInTheDocument();
    expect(screen.getByText('Tenant & Permission Integrity')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getAllByText('Missing Credentials')).toHaveLength(4);
    });
  });

  it('renders My Files, Connected Clouds, Storage Analytics, AI Assistant, and 404 routes', async () => {
    vi.spyOn(systemService, 'getPlatformSnapshot').mockResolvedValue(MOCK_SNAPSHOT);
    vi.spyOn(cloudService, 'getConnections').mockResolvedValue([]);

    renderAtRoute('/files');
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: /my files/i })).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /open local folder/i })).toBeInTheDocument();
    cleanup();

    renderAtRoute('/clouds');
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: /connected clouds/i })).toBeInTheDocument();
    });
    cleanup();

    renderAtRoute('/analytics');
    expect(screen.getByRole('heading', { level: 1, name: /storage analytics/i })).toBeInTheDocument();
    cleanup();

    renderAtRoute('/ai');
    expect(screen.getByRole('heading', { level: 1, name: /cloudx intelligence/i })).toBeInTheDocument();
    cleanup();

    renderAtRoute('/unknown-route');
    expect(await screen.findByRole('heading', { name: /page not found/i })).toBeInTheDocument();
  });
});
