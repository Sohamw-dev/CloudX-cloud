import { useCallback, useEffect, useState } from 'react';
import { systemService } from '../services/systemService';
import type {
  HealthData,
  NormalizedApiError,
  ReadinessData,
  SystemInfoData,
} from '../types/cloudx';

export type FetchStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

export function useSystemSnapshot() {
  const [status, setStatus] = useState<FetchStatus>('idle');
  const [health, setHealth] = useState<HealthData | null>(null);
  const [readiness, setReadiness] = useState<ReadinessData | null>(null);
  const [info, setInfo] = useState<SystemInfoData | null>(null);
  const [error, setError] = useState<NormalizedApiError | null>(null);
  const [lastFetchedAt, setLastFetchedAt] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setStatus('loading');
    setError(null);
    try {
      const snapshot = await systemService.getPlatformSnapshot();
      setHealth(snapshot.health);
      setReadiness(snapshot.readiness);
      setInfo(snapshot.info);
      setLastFetchedAt(new Date().toISOString());
      setStatus('succeeded');
    } catch (err) {
      setError(err as NormalizedApiError);
      setStatus('failed');
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return {
    status,
    health,
    readiness,
    info,
    error,
    lastFetchedAt,
    refresh,
  };
}
