import {
  type ApiEnvelope,
} from '@/auth/services/hrmss-contract';
import { tokenStore } from '@/auth/services/token-store';
import {
  authBroadcast,
  remainingExpiresIn,
  withRefreshLock,
} from '@/auth/services/auth-broadcast';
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

/** Giới hạn limit tối đa mỗi trang của backend (pageFields maxLimit). */
export const MAX_PAGE_LIMIT = 100;

const warnLimitClamped = (url: string | undefined, requested: number) => {
  if (import.meta.env.DEV) {
    console.warn(
      `[API] limit=${requested} vượt quá ${MAX_PAGE_LIMIT} cho ${url ?? ''}; đã giới hạn về ${MAX_PAGE_LIMIT}. Dùng fetchAllPages để lấy đủ dữ liệu.`,
    );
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

    // Backend giới hạn limit tối đa 100/trang. Không tự nâng limit nhỏ; khi cần
    // nhiều hơn 100 dòng hãy dùng fetchAllPages (src/lib/fetch-all-pages.ts).
    if (
      config.params &&
      typeof config.params === 'object' &&
      'limit' in config.params
    ) {
      const lim = Number(config.params.limit);
      if (!isNaN(lim) && lim > MAX_PAGE_LIMIT) {
        warnLimitClamped(config.url, lim);
        config.params.limit = MAX_PAGE_LIMIT;
      }
    }

    if (config.url && config.url.includes('limit=')) {
      config.url = config.url.replace(/([?&]limit=)(\d+)/, (match, prefix, num) => {
        const lim = Number(num);
        if (lim <= MAX_PAGE_LIMIT) return match;
        warnLimitClamped(config.url, lim);
        return `${prefix}${MAX_PAGE_LIMIT}`;
      });
    }

    return config;
  },
  (error) => Promise.reject(error),
);

/** Only 400/401 from /auth/refresh indicates a truly dead session (FE2). */
export function isTerminalRefreshError(error: unknown): boolean {
  if (!axios.isAxiosError(error)) return false;
  const status = error.response?.status;
  return status === 400 || status === 401;
}

/**
 * Refresh bị server từ chối (cookie hết hạn / bị thu hồi / không hợp lệ).
 * Chỉ trường hợp này mới được xoá phiên; lỗi mạng, 5xx (502 khi deploy,
 * 503 SESSION_UNAVAILABLE) là lỗi tạm thời -> giữ phiên và thử lại sau.
 */
export const isRefreshRejected = (error: unknown): boolean => {
  if (!axios.isAxiosError(error)) return false;
  const status = error.response?.status;
  return status === 400 || status === 401;
};

export interface RefreshResult {
  accessToken: string;
  expiresIn: number | undefined;
}

const applyRefreshedToken = (result: RefreshResult) => {
  tokenStore.setAccessToken(result.accessToken);
  if (onRefreshSuccessCallback) {
    onRefreshSuccessCallback(result.accessToken, result.expiresIn);
  }
};

// Nhận token / đăng xuất từ tab khác (token chỉ giữ trong RAM của từng tab).
authBroadcast.subscribe((message) => {
  if (message.type === 'refreshed') {
    // Tab đã đăng xuất (không có token) thì bỏ qua, không tự đăng nhập lại.
    if (!tokenStore.getAccessToken()) return;
    if (tokenStore.getAccessToken() === message.accessToken) return;
    applyRefreshedToken({
      accessToken: message.accessToken,
      expiresIn: remainingExpiresIn(message),
    });
  } else if (message.type === 'logout') {
    tokenStore.clear();
    if (onAuthFailureCallback) {
      onAuthFailureCallback();
    }
  }
});

const callRefreshEndpoint = async (): Promise<RefreshResult> => {
  const response = await axios.post<ApiEnvelope<z.input<typeof LoginDataSchema>>>(
    `${API_URL}/auth/refresh`,
    {},
    {
      withCredentials: true,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
    },
  );
  const { access_token: accessToken, expires_in: expiresIn } =
    LoginDataSchema.parse(response.data.data);
  return { accessToken, expiresIn };
};

/**
 * Single-flight trong tab + Web Lock giữa các tab: chỉ một tab gọi
 * /auth/refresh tại một thời điểm. Tab lấy được lock sau khi tab khác vừa
 * refresh sẽ dùng lại token được broadcast thay vì refresh lần nữa.
 */
let refreshingPromise: Promise<RefreshResult> | null = null;

export const refreshSessionSingleFlight = (): Promise<RefreshResult> => {
  if (!refreshingPromise) {
    const requestedAt = Date.now();
    refreshingPromise = (async () => {
      try {
        const result = await withRefreshLock(async () => {
          const shared = authBroadcast.getLastSharedToken();
          if (shared && shared.issuedAt >= requestedAt) {
            const expiresIn = remainingExpiresIn(shared);
            if (expiresIn === undefined || expiresIn > 0) {
              return { accessToken: shared.accessToken, expiresIn, reused: true };
            }
          }
          const fresh = await callRefreshEndpoint();
          authBroadcast.publishRefreshed({ ...fresh, issuedAt: Date.now() });
          return { ...fresh, reused: false };
        });

        const refreshed = {
          accessToken: result.accessToken,
          expiresIn: result.expiresIn,
        };
        applyRefreshedToken(refreshed);
        return refreshed;
      } catch (error) {
        if (isRefreshRejected(error)) {
          tokenStore.clear();
          if (onAuthFailureCallback) {
            onAuthFailureCallback();
          }
        }
        // Lỗi tạm thời: giữ nguyên token hiện tại, caller tự quyết định thử lại.
        throw error;
      } finally {
        refreshingPromise = null;
      }
    })();
  }

  return refreshingPromise;
};

export const refreshTokensSingleFlight = (): Promise<string> =>
  refreshSessionSingleFlight().then((result) => result.accessToken);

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

          // Token đã được thay (tab này hoặc tab khác vừa refresh) trong lúc
          // request đang chạy: thử lại bằng token mới, không cần refresh nữa.
          const sentAuth = originalRequest.headers?.Authorization;
          const currentToken = tokenStore.getAccessToken();
          if (currentToken && sentAuth !== `Bearer ${currentToken}`) {
            originalRequest.headers.Authorization = `Bearer ${currentToken}`;
            return apiClient(originalRequest);
          }

          try {
            const newAccessToken = await refreshTokensSingleFlight();
            originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
            return apiClient(originalRequest);
          } catch (refreshErr) {
            // Refresh bị từ chối -> phiên đã bị xoá, trả lỗi refresh.
            // Lỗi tạm thời (mạng/5xx) -> giữ phiên, request gốc thất bại như thường.
            return Promise.reject(
              isRefreshRejected(refreshErr) ? refreshErr : error,
            );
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
