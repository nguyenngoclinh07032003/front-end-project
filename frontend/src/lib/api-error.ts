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
}

export interface ApiErrorDetails {
  fields?: string[];
  [key: string]: unknown;
}

export const DEFAULT_ERROR_MESSAGE = 'Có lỗi xảy ra. Vui lòng thử lại.';

export function parseApiError(
  error: unknown,
  fallback: string = DEFAULT_ERROR_MESSAGE,
): ApiError {
  if (isAxiosError(error)) {
    const data = error.response?.data as
      | {
          message?: string | string[];
          code?: string;
          errors?: Record<string, string>;
          details?: ApiErrorDetails;
        }
      | undefined;
    const raw = data?.message;
    const message = Array.isArray(raw) ? raw.join(', ') : raw || fallback;

    return {
      status: error.response?.status,
      code: data?.code,
      message,
      errors: data?.errors,
      details: data?.details,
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
