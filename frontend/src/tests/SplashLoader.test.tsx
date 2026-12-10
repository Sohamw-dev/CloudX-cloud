import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { SplashLoader } from '../components/common/SplashLoader';
import { cloudService } from '../services/cloudService';
import { systemService } from '../services/systemService';

describe('SplashLoader & App Boot Sequence', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows CloudX loading logo and triggers onFinish after duration and fade', () => {
    const onFinish = vi.fn();
    render(<SplashLoader durationMs={1000} fadeMs={300} onFinish={onFinish} />);

    const loader = screen.getByRole('status', { name: /loading cloudx/i });
    expect(loader).toBeInTheDocument();
    expect(loader).toHaveTextContent('CloudX');

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(onFinish).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it('starts the page smoothly once initial splash loading completes', async () => {
    vi.spyOn(cloudService, 'getConnections').mockResolvedValue([]);
    vi.spyOn(systemService, 'getPlatformSnapshot').mockResolvedValue({
      health: {
        status: 'ok',
        service: 'CloudX',
        apiVersion: 'v1',
        environment: 'test',
        uptimeSeconds: 1,
        timestamp: new Date().toISOString(),
      },
      readiness: { status: 'ready_standalone', dependencies: {} },
      info: {
        platform: 'CloudX',
        brandName: 'CloudX',
        subtitle: 'Multi-Cloud Platform',
        tagline: 'One Platform. All Your Clouds.',
        assistantName: 'CloudX Intelligence',
        apiVersion: 'v1',
        currentPhase: { number: 1, name: 'Phase 1' },
        securityConfig: {
          jwtConfigured: false,
          tokenEncryptionConfigured: false,
          databaseConfigured: false,
          redisConfigured: false,
        },
        providers: [],
        documentationUrl: '/api/docs',
      },
    });

    render(<App />);

    expect(screen.getByRole('status', { name: /loading cloudx/i })).toBeInTheDocument();

    await act(async () => {
      vi.advanceTimersByTime(1750);
      await Promise.resolve();
    });

    expect(screen.queryByRole('status', { name: /loading cloudx/i })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: /personal clouds/i })).toBeInTheDocument();
  });
});
