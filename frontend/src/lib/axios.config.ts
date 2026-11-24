import {
  type ApiEnvelope,
} from '@/auth/services/hrmss-contract';
import { tokenStore } from '@/auth/services/token-store';
import { queryClient } from '@/providers/query-client';
import { queryKeys } from '@/lib/query-keys';
import { LoginDataSchema } from '@/schemas/auth.schemas';
import { createHttpClient } from './http-client';
import type { z } from 'zod';
import axios, {
  type AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';

export type { ApiEnvelope };

/**
 * Base API URL configured from environment variable or default backend port 3000
 */
export const API_URL = import.meta.env.VITE_API_URL || '';

/**
 * Axios Client instance configured for INJ Admin Backend
 * withCredentials: true ensures httpOnly refresh cookie is sent automatically.
 */
export const apiClient: AxiosInstance = createHttpClient(API_URL);

// Callbacks for coordination with React Auth State
let onAuthFailureCallback: (() => void) | null = null;
let onRefreshSuccessCallback:
  | ((accessToken: string, expiresIn: number | undefined) => void)
  | null = null;

export const setAuthCallbacks = (callbacks: {
  onAuthFailure?: () => void;
  onRefreshSuccess?: (
    accessToken: string,
    expiresIn: number | undefined,
  ) => void;
}) => {
  if (callbacks.onAuthFailure !== undefined) {
    onAuthFailureCallback = callbacks.onAuthFailure;
  }
  if (callbacks.onRefreshSuccess !== undefined) {
    onRefreshSuccessCallback = callbacks.onRefreshSuccess;
  }
};

// Request Interceptor: Attach in-memory access token dynamically at request time
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = tokenStore.getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    } else {
      delete config.headers.Authorization;
    }

    // Enforce backend pagination limit constraints across all endpoints: min 10, max 100, default 10
    if (
      config.params &&
      typeof config.params === 'object' &&
      'limit' in config.params
    ) {
      const lim = Number(config.params.limit);
      if (!isNaN(lim)) {
        config.params.limit = Math.min(Math.max(lim, 10), 100);
      }
    }

    if (config.url && config.url.includes('limit=')) {
      config.url = config.url.replace(/([?&]limit=)(\d+)/, (_, prefix, num) => {
        const clamped = Math.min(Math.max(Number(num), 10), 100);
        return `${prefix}${clamped}`;
      });
    }

    return config;
  },
  (error) => Promise.reject(error),
);

/**
 * Single-Flight Refresh Promise to prevent race conditions and token reuse
 */
let refreshingPromise: Promise<string> | null = null;

export const refreshTokensSingleFlight = (): Promise<string> => {
  if (!refreshingPromise) {
    refreshingPromise = (async () => {
      try {
        const response = await axios.post<ApiEnvelope<z.input<typeof LoginDataSchema>>>(
          `${API_URL}/auth/refresh`,
          {},
          {
            withCredentials: true,
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
          },
        );

        const { access_token: accessToken, expires_in: expiresIn } =
          LoginDataSchema.parse(response.data.data);
        tokenStore.setAccessToken(accessToken);

        if (onRefreshSuccessCallback) {
          onRefreshSuccessCallback(accessToken, expiresIn);
        }

        return accessToken;
      } catch (error) {
        tokenStore.clear();
        if (onAuthFailureCallback) {
          onAuthFailureCallback();
        }
        throw error;
      } finally {
        refreshingPromise = null;
      }
    })();
  }

  return refreshingPromise;
};

// Custom interface for request retry flag
interface CustomRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

// Response Interceptor: Centralized error handling & single-flight 401 retry
apiClient.interceptors.response.use(
  (response: AxiosResponse) => response,
  async (
    error: AxiosError<{ message?: string | string[]; [key: string]: any }>,
  ) => {
    const originalRequest = error.config as CustomRequestConfig | undefined;

    if (error.response) {
      const { status, data, headers } = error.response;
      const requestId = headers?.['x-request-id'];

      // Log 400 Bad Request with full response and request payload
      if (status === 400) {
        console.error(
          `[API 400 Bad Request] [${originalRequest?.method?.toUpperCase()} ${originalRequest?.url}]`,
          {
            response: data,
            requestBody: originalRequest?.data,
          },
        );
      }

      // Log server errors with Request ID
      if (status >= 500) {
        console.error(
          `[API 500 Server Error] [Request-ID: ${requestId || 'N/A'}]`,
          data?.message || error.message,
        );
      }

      // Handle 401 Unauthorized
      if (status === 401 && originalRequest) {
        const requestUrl = originalRequest.url || '';

        // A wrong current password also returns 401; let the form display it.
        if (requestUrl.includes('/auth/change-password')) {
          return Promise.reject(error);
        }

        // If 401 happens on refresh or login endpoint, DO NOT retry to avoid infinite loop
        if (
          requestUrl.includes('/auth/refresh') ||
          requestUrl.includes('/auth/login')
        ) {
          tokenStore.clear();
          if (onAuthFailureCallback) {
            onAuthFailureCallback();
          }
          return Promise.reject(error);
        }

        // Retry only once per request
        if (!originalRequest._retry) {
          originalRequest._retry = true;

          try {
            const newAccessToken = await refreshTokensSingleFlight();
            originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
            return apiClient(originalRequest);
          } catch (refreshErr) {
            return Promise.reject(refreshErr);
          }
        }
      }

      // Handle 403 Forbidden: DO NOT REFRESH (as strictly instructed in PROMPT_FRONTEND.md)
      if (status === 403) {
        console.warn(
          'API Error (403): Insufficient permissions or account restricted.',
        );
        void queryClient.invalidateQueries({ queryKey: queryKeys.auth.me() });
        // A denied menu request must not invalidate and refetch itself forever.
        if (originalRequest?.url?.split('?')[0] !== '/menu') {
          void queryClient.invalidateQueries({ queryKey: queryKeys.menus.all });
        }
      }

      // Handle 429 Rate Limit
      if (status === 429) {
        const retryAfter = headers?.['retry-after'];
        console.warn(
          `API Error (429): Too many requests. Retry-After: ${retryAfter || 'N/A'}`,
        );
      }
    }

    return Promise.reject(error);
  },
);

// Convenient helper methods wrapper
export const api = {
  get: <T = any>(url: string, config?: AxiosRequestConfig) =>
    apiClient.get<T>(url, config).then((res: AxiosResponse<T>) => res.data),
  post: <T = any>(url: string, data?: any, config?: AxiosRequestConfig) =>
    apiClient
      .post<T>(url, data, config)
      .then((res: AxiosResponse<T>) => res.data),
  put: <T = any>(url: string, data?: any, config?: AxiosRequestConfig) =>
    apiClient
      .put<T>(url, data, config)
      .then((res: AxiosResponse<T>) => res.data),
  patch: <T = any>(url: string, data?: any, config?: AxiosRequestConfig) =>
    apiClient
      .patch<T>(url, data, config)
      .then((res: AxiosResponse<T>) => res.data),
  delete: <T = any>(url: string, config?: AxiosRequestConfig) =>
    apiClient.delete<T>(url, config).then((res: AxiosResponse<T>) => res.data),
};

/** Gọi API HRMSS và trả về `data` bên trong envelope. Dùng cho MỌI endpoint HRMSS. */
export const hrmss = {
  get: <T>(url: string, config?: AxiosRequestConfig) =>
    apiClient.get<ApiEnvelope<T>>(url, config).then((res) => res.data.data),
  post: <T>(url: string, body?: unknown, config?: AxiosRequestConfig) =>
    apiClient
      .post<ApiEnvelope<T>>(url, body, config)
      .then((res) => res.data.data),
  put: <T>(url: string, body?: unknown, config?: AxiosRequestConfig) =>
    apiClient
      .put<ApiEnvelope<T>>(url, body, config)
      .then((res) => res.data.data),
  patch: <T>(url: string, body?: unknown, config?: AxiosRequestConfig) =>
    apiClient
      .patch<ApiEnvelope<T>>(url, body, config)
      .then((res) => res.data.data),
  delete: <T>(url: string, config?: AxiosRequestConfig) =>
    apiClient.delete<ApiEnvelope<T>>(url, config).then((res) => res.data.data),
};
