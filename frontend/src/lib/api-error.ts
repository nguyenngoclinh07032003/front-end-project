import { isAxiosError } from 'axios';

/**
 * Normalized shape of an API error, independent of axios internals.
 * Use this everywhere instead of reaching into `error.response.data` manually.
 */
export interface ApiError {
  status?: number;
  code?: string;
  message: string;
  /** Field-level validation errors (HTTP 400), keyed by field name */
  errors?: Record<string, string>;
  /** Extra context from backend, e.g. `fields` for DUPLICATE_RESOURCE, counts for *_IN_USE */
  details?: ApiErrorDetails;
  requestId?: string;
}

export interface ApiErrorDetails {
  fields?: string[];
  [key: string]: unknown;
}

export const DEFAULT_ERROR_MESSAGE = 'Có lỗi xảy ra. Vui lòng thử lại.';

function toFieldErrors(raw: unknown): Record<string, string> | undefined {
  if (!raw) return undefined;
  if (!Array.isArray(raw)) {
    if (typeof raw === 'object') return raw as Record<string, string>;
    return undefined;
  }
  if (raw.length === 0) return undefined;
  return Object.fromEntries(
    raw
      .filter((e) => e && typeof e.field === 'string')
      .map((e) => [e.field, String(e.message)]),
  );
}

export function parseApiError(
  error: unknown,
  fallback: string = DEFAULT_ERROR_MESSAGE,
): ApiError {
  if (isAxiosError(error)) {
    const data = error.response?.data as
      | {
          message?: string | string[];
          code?: string;
          errors?: unknown;
          details?: ApiErrorDetails;
        }
      | undefined;
    const raw = data?.message;
    const rawMessage = Array.isArray(raw) ? raw.join(', ') : raw || fallback;
    const status = error.response?.status;
    const requestId = (error.response?.headers?.['x-request-id'] ||
      error.response?.headers?.['X-Request-Id']) as string | undefined;

    let message = rawMessage;
    if (status && status >= 500 && requestId) {
      message = `${rawMessage} (Mã lỗi: ${requestId.slice(0, 8)})`;
    }

    return {
      status,
      code: data?.code,
      message,
      errors: toFieldErrors(data?.errors),
      details: data?.details,
      requestId,
    };
  }

  if (error instanceof Error) {
    return { message: error.message || fallback };
  }

  return { message: fallback };
}

export function isNotFoundError(error: ApiError): boolean {
  return error.status === 404 || error.code === 'RESOURCE_NOT_FOUND';
}
