import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { env } from '@/config/env';
import type { ApiErrorResponse } from '@/types';

export const apiClient = axios.create({
  baseURL: env.API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// Request interceptor: attach bearer token & security transport headers
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('auth_token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    const candidateToken = localStorage.getItem('candidate_session_token');
    if (candidateToken && config.headers) {
      config.headers['x-candidate-session'] = candidateToken;
    }

    if (config.headers) {
      config.headers['X-Requested-With'] = 'XMLHttpRequest';
      if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        config.headers['X-Request-Id'] = crypto.randomUUID();
      }
    }

    return config;
  },
  (error) => Promise.reject(error),
);

// Response interceptor: standardize error format and handle expired sessions
apiClient.interceptors.response.use(
  (response) => response.data,
  (error: AxiosError<ApiErrorResponse>) => {
    const status = error.response?.status;
    const reqUrl = error.config?.url || '';
    const isAuthAttempt =
      reqUrl.includes('/auth/login') ||
      reqUrl.includes('/auth/me') ||
      reqUrl.includes('/assessments/portal/login');
    const isCandidateRoute =
      reqUrl.includes('/assessments/portal/') || reqUrl.includes('/candidate-exam/');

    if (status === 401 && !isAuthAttempt && !isCandidateRoute) {
      localStorage.removeItem('auth_token');
      window.dispatchEvent(new Event('auth:session-expired'));
    }

    if (error.response?.data) {
      return Promise.reject(error.response.data);
    }
    return Promise.reject({
      success: false,
      error: {
        code: 'NETWORK_ERROR',
        message: error.message || 'Network request failed',
      },
    });
  },
);

