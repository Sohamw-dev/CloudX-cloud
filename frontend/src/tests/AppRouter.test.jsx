import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { systemApi } from '../api/systemApi.js';
import { createAppStore } from '../app/store.js';
import { AppRouter } from '../routes/AppRouter.jsx';

function renderAtRoute(route = '/') {
  const store = createAppStore();
  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[route]}>
        <AppRouter />
      </MemoryRouter>
    </Provider>
  );
}

describe('AppRouter & Pages', () => {
  it('renders the multi-cloud dashboard landing page and live backend status', async () => {
    vi.spyOn(systemApi, 'getPlatformSnapshot').mockResolvedValue({
      health: {
        status: 'ok',
        apiVersion: 'v1',
        environment: 'test',
        uptimeSeconds: 1.25,
      },
      readiness: {
        status: 'ready_standalone',
        dependencies: {
          mongodb: { configured: false, status: 'not_configured' },
          redis: { configured: false, status: 'not_configured' },
        },
      },
      info: {
        platform: 'CloudFusion AI (CloudX)',
        providers: [
          {
            providerKey: 'google_drive',
            displayName: 'Google Drive',
            authProtocol: 'oauth2',
            plannedPhase: 3,
            status: 'planned',
          },
        ],
      },
    });

    renderAtRoute('/');

    expect(screen.getByRole('heading', { level: 1, name: /personal clouds/i })).toBeInTheDocument();
    expect(screen.getByText('Images')).toBeInTheDocument();
    expect(screen.getByText('Video')).toBeInTheDocument();
    expect(screen.getByText('Apps')).toBeInTheDocument();
    expect(screen.getByText('Audio')).toBeInTheDocument();
    expect(screen.getByText('Storage Statistic')).toBeInTheDocument();
    expect(screen.getByText('Cloud workload')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Standalone Ready')).toBeInTheDocument();
    });

    // Interactive provider selection switches active card
    const [dropboxCardBtn] = screen.getAllByRole('button', { name: /dropbox/i });
    fireEvent.click(dropboxCardBtn);
    expect(dropboxCardBtn).toHaveAttribute('aria-pressed', 'true');
  });

  it('displays API error state honestly when backend is unreachable', async () => {
    vi.spyOn(systemApi, 'getPlatformSnapshot').mockRejectedValue({
      statusCode: 0,
      code: 'NETWORK_ERROR',
      message: 'Unable to reach the CloudX API server.',
    });

    renderAtRoute('/');

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/backend api unavailable/i);
    });
    expect(screen.getByRole('alert')).toHaveTextContent(/unable to reach the cloudx api server/i);
  });

  it('renders ArchitecturePage on /architecture and 404 on unknown route', async () => {
    vi.spyOn(systemApi, 'getPlatformSnapshot').mockResolvedValue({
      health: { status: 'ok', apiVersion: 'v1', environment: 'test', uptimeSeconds: 2.0 },
      readiness: { status: 'ready_standalone', dependencies: {} },
      info: { platform: 'CloudFusion AI (CloudX)', providers: [] },
    });

    renderAtRoute('/architecture');
    expect(
      screen.getByRole('heading', { name: /system architecture & live readiness/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/phase 15/i)).toBeInTheDocument();

    renderAtRoute('/does-not-exist');
    expect(await screen.findByRole('heading', { name: /page not found/i })).toBeInTheDocument();
  });
});
