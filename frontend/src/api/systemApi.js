import { axiosClient } from './axiosClient.js';

export const systemApi = {
  async getHealth() {
    const { data } = await axiosClient.get('/health');
    return data.data;
  },

  async getReadiness() {
    try {
      const { data } = await axiosClient.get('/health/ready');
      return data.data;
    } catch (err) {
      if (err.statusCode === 503 && err.details) {
        return err.details;
      }
      throw err;
    }
  },

  async getSystemInfo() {
    const { data } = await axiosClient.get('/system/info');
    return data.data;
  },

  async getPlatformSnapshot() {
    const [health, readiness, info] = await Promise.all([
      systemApi.getHealth(),
      systemApi.getReadiness(),
      systemApi.getSystemInfo(),
    ]);
    return { health, readiness, info };
  },
};
