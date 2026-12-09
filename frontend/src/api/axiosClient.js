import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

export const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 8000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Normalizes Axios and server error envelopes into a consistent UI error object.
 */
export function normalizeApiError(error) {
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

axiosClient.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(normalizeApiError(error))
);
