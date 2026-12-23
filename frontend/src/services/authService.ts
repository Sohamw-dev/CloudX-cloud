import type { ActivityItem, AuthUser, UserPreference } from '../types/cloudx';
import { apiClient, CSRF_COOKIE_NAME, readCookie, setAccessToken } from './apiClient';

interface AuthPayload {
  user: AuthUser;
  accessToken: string;
  csrfToken?: string;
}

/**
 * Ensures a double-submit CSRF cookie exists before cookie-authenticated mutations.
 * The token is echoed back automatically by the apiClient request interceptor.
 */
async function ensureCsrfToken(): Promise<void> {
  if (readCookie(CSRF_COOKIE_NAME)) return;
  try {
    await apiClient.get('/auth/csrf');
  } catch {
    // Let the mutation surface the authoritative error
  }
}


export const authService = {
  async register(input: { name: string; email: string; password: string }): Promise<AuthPayload> {
    const { data } = await apiClient.post<{ data: AuthPayload }>('/auth/register', input);
    setAccessToken(data.data.accessToken);
    return data.data;
  },

  async login(input: { email: string; password: string }): Promise<AuthPayload> {
    const { data } = await apiClient.post<{ data: AuthPayload }>('/auth/login', input);
    setAccessToken(data.data.accessToken);
    return data.data;
  },

  async refresh(): Promise<AuthPayload> {
    await ensureCsrfToken();
    const { data } = await apiClient.post<{ data: AuthPayload }>('/auth/refresh');
    setAccessToken(data.data.accessToken);
    return data.data;
  },

  async logout(): Promise<void> {
    try {
      await ensureCsrfToken();
      await apiClient.post('/auth/logout');
    } finally {
      setAccessToken(null);
    }
  },

  async getMe(): Promise<{ user: AuthUser; preferences: UserPreference | null }> {
    const { data } = await apiClient.get<{
      data: { user: AuthUser; preferences: UserPreference | null };
    }>('/auth/me');
    return data.data;
  },

  async getActivity(limit = 10): Promise<ActivityItem[]> {
    const { data } = await apiClient.get<{
      data: { activities: ActivityItem[] };
    }>(`/auth/activity?limit=${limit}`);
    return data.data.activities;
  },
};
