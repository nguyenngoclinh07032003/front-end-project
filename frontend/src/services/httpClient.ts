// Client dùng chung cho API thật; không sử dụng token hoặc dữ liệu đăng nhập demo.
const BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
let accessToken: string | null = null;
let refreshTask: Promise<void> | null = null;

export class ApiError extends Error {
  constructor(message: string, public status: number, public code?: string, public details?: unknown) {
    super(message);
    this.name = 'ApiError';
  }
}

// Giữ token trong bộ nhớ; sau khi tải lại trang có thể khôi phục bằng cookie refresh.
export function setApiAccessToken(token: string | null): void {
  accessToken = token;
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  json?: unknown;
  authenticated?: boolean;
}

async function send<T>(path: string, options: RequestOptions, retry: boolean): Promise<T> {
  if (!BASE_URL) throw new Error('Chưa cấu hình VITE_API_URL cho API thật.');
  if (!path.startsWith('/') || path.startsWith('//')) throw new Error('Đường dẫn API phải bắt đầu bằng một dấu /.');
  const { json, authenticated = true, ...init } = options;
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  if (json !== undefined) headers.set('Content-Type', 'application/json');
  if (authenticated && accessToken) headers.set('Authorization', `Bearer ${accessToken}`);
  const response = await fetch(`${BASE_URL}${path}`, {
    ...init, headers, credentials: 'include', body: json === undefined ? undefined : JSON.stringify(json),
  });

  // Không refresh các API xác thực để tránh vòng lặp; mỗi request chỉ thử lại một lần.
  if (response.status === 401 && authenticated && retry && !path.split('?')[0].startsWith('/auth/')) {
    await refreshApiSession();
    return send<T>(path, options, false);
  }
  if (response.status === 204) return undefined as T;
  let payload: { code?: string; message?: string; details?: unknown; data?: T };
  try {
    payload = await response.json();
    if (!payload || typeof payload !== 'object') throw new Error();
  } catch {
    throw new ApiError('Máy chủ trả về dữ liệu không đúng định dạng JSON.', response.status);
  }
  if (!response.ok) {
    throw new ApiError(payload.message || 'Yêu cầu API thất bại.', response.status, payload.code, payload.details);
  }
  if (!('data' in payload)) throw new ApiError('Response API thiếu trường data.', response.status);
  return payload.data as T;
}

export function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  return send<T>(path, options, true);
}

export function refreshApiSession(): Promise<void> {
  // Các request đồng thời dùng chung một lần refresh để tránh xoay cookie nhiều lần.
  if (!refreshTask) {
    refreshTask = send<{ access_token: string }>('/auth/refresh', { method: 'POST', authenticated: false }, false)
      .then(data => {
        if (typeof data?.access_token !== 'string' || !data.access_token) throw new Error('Response refresh thiếu access_token.');
        accessToken = data.access_token;
      })
      .catch(error => {
        accessToken = null;
        throw error;
      })
      .finally(() => { refreshTask = null; });
  }
  return refreshTask;
}
