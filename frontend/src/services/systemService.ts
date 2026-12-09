import type { HealthData, NormalizedApiError, ReadinessData, SystemInfoData } from '../types/cloudx';
import { apiClient } from './apiClient';

export interface PlatformSnapshot {
  health: HealthData;
  readiness: ReadinessData;
  info: SystemInfoData;
}

export const systemService = {
  async getHealth(): Promise<HealthData> {
    const { data } = await apiClient.get<{ data: HealthData }>('/health');
    return data.data;
  },

  async getReadiness(): Promise<ReadinessData> {
    try {
      const { data } = await apiClient.get<{ data: ReadinessData }>('/health/ready');
      return data.data;
    } catch (err) {
      const apiErr = err as NormalizedApiError;
      if (apiErr.statusCode === 503 && apiErr.details) {
        return apiErr.details as ReadinessData;
      }
      throw err;
    }
  },

  async getSystemInfo(): Promise<SystemInfoData> {
    const { data } = await apiClient.get<{ data: SystemInfoData }>('/system/info');
    return data.data;
  },

  async getPlatformSnapshot(): Promise<PlatformSnapshot> {
    const [health, readiness, info] = await Promise.all([
      systemService.getHealth(),
      systemService.getReadiness(),
      systemService.getSystemInfo(),
    ]);
    return { health, readiness, info };
  },
};
