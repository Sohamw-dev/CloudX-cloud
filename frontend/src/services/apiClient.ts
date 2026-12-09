import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import type { NormalizedApiError } from '../types/cloudx';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

let inMemoryAccessToken: string | null = null;

export function setAccessToken(token: string | null): void {
  inMemoryAccessToken = token;
}

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 8000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (inMemoryAccessToken && config.headers) {
    config.headers.Authorization = `Bearer ${inMemoryAccessToken}`;
  }
  return config;
});

interface ServerErrorBody {
  error?: {
    code?: string;
    message?: string;
    details?: unknown;
  };
}

export function normalizeApiError(error: AxiosError<ServerErrorBody>): NormalizedApiError {
  if (error.response) {
    const serverError = error.response.data?.error;
    return {
      statusCode: error.response.status,
      code: serverError?.code || 'HTTP_ERROR',
      message: serverError?.message || `Request failed with status ${error.response.status}`,
      details: serverError?.details || null,
    };
  }

  if (error.request) {
    return {
      statusCode: 0,
      code: 'NETWORK_ERROR',
      message: 'Unable to reach the CloudX API server. Ensure the backend service is running.',
      details: null,
    };
  }

  return {
    statusCode: 0,
    code: 'CLIENT_ERROR',
    message: error.message || 'Unexpected client error',
    details: null,
  };
}

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ServerErrorBody>) => Promise.reject(normalizeApiError(error))
);
