import { apiClient } from './apiClient';
import type {
  AssistantAnswer,
  AssistantCapabilities,
  CloudProviderKey,
  NormalizedApiError,
} from '../types/cloudx';

interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}

export const assistantService = {
  async query(payload: {
    query: string;
    provider?: CloudProviderKey | 'all';
  }): Promise<AssistantAnswer> {
    const res = await apiClient.post<ApiEnvelope<AssistantAnswer>>('/assistant/query', payload);
    return res.data.data;
  },

  async capabilities(): Promise<AssistantCapabilities> {
    const res = await apiClient.get<ApiEnvelope<AssistantCapabilities>>('/assistant/capabilities');
    return res.data.data;
  },
};

export function isAssistantError(error: unknown): error is NormalizedApiError {
  return typeof error === 'object' && error !== null && 'message' in error && 'statusCode' in error;
}
