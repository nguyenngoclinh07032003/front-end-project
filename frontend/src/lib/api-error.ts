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

export const ERROR_CODE_MESSAGES: Record<string, string> = {
  VALIDATION_ERROR: 'Dữ liệu không hợp lệ.',
  INVALID_UPLOAD: 'Sai trường file, quá số ảnh cho phép hoặc dữ liệu không hợp lệ.',
  UNAUTHENTICATED: 'Vui lòng đăng nhập.',
  FORBIDDEN: 'Bạn không có quyền thực hiện thao tác này.',
  SERVICE_NOT_FOUND: 'Không tìm thấy dịch vụ.',
  CATEGORY_NOT_FOUND: 'Không tìm thấy loại dịch vụ.',
  IMAGE_NOT_FOUND: 'Không tìm thấy hình ảnh.',
  SERVICE_NAME_CONFLICT: 'Tên dịch vụ đã có trong danh mục này.',
  CATEGORY_NAME_CONFLICT: 'Tên loại dịch vụ đã tồn tại.',
  CATEGORY_INACTIVE: 'Loại dịch vụ này đang tắt, không gán được.',
  NOT_TECHNICIAN: 'Tài khoản không phải kỹ thuật viên.',
  IMAGE_LIMIT: 'Mỗi dịch vụ tối đa 10 ảnh.',
  FILE_TOO_LARGE: 'Ảnh tối đa 5 MB / file Excel tối đa 10 MB.',
  UNSUPPORTED_FILE_TYPE: 'Chỉ nhận định dạng JPEG, PNG, WebP hoặc file .xlsx.',
  UNSUPPORTED_MEDIA_TYPE: 'Định dạng gửi lên không hợp lệ (yêu cầu FormData).',
  CANNOT_ASSIGN: 'Đơn hàng không ở trạng thái cho phép phân công hoặc đổi kỹ thuật viên.',
  CANNOT_REASSIGN: 'Không thể điều phối lại (thợ cũ đã xuất phát hoặc đơn đã tiến hành).',
  TECHNICIAN_NOT_ELIGIBLE: 'Kỹ thuật viên không đủ điều kiện nhận đơn này.',
  TIME_CONFLICT: 'Kỹ thuật viên bị trùng lịch với ca làm việc khác.',
  SPECIALTY_MISMATCH: 'Kỹ thuật viên không có chuyên môn phù hợp với dịch vụ này.',
  MAX_ACTIVE_JOBS: 'Kỹ thuật viên đã nhận tối đa số lượng việc cho phép.',
  NOT_ACCEPTING_JOBS: 'Kỹ thuật viên hiện đang tắt chế độ nhận việc hoặc nghỉ làm.',
  CANNOT_CANCEL: 'Đơn hàng đã bắt đầu thực hiện hoặc hoàn thành, không thể hủy.',
  CANCEL_TOO_LATE: 'Đã quá thời gian cho phép hủy đơn.',
  PAYMENT_REQUIRED: 'Đơn hàng chưa thanh toán đủ tiền, chưa thể nghiệm thu.',
  RECEIPT_REQUIRED: 'Thiếu hóa đơn/biên lai linh kiện mua ngoài.',
  DUPLICATE_REQUEST: 'Yêu cầu bị trùng lặp, vui lòng không thao tác quá nhanh.',
  SHIFT_RATE_EXISTS: 'Đã tồn tại đơn giá ca cho ngày hiệu lực này.',
  ALLOWANCE_EXISTS: 'Đã tồn tại mức phụ cấp cho ngày hiệu lực này.',
  ATTENDANCE_BONUS_EXISTS: 'Đã tồn tại mức thưởng chuyên cần cho ngày hiệu lực này.',
  POSITION_POLICY_EXISTS: 'Đã tồn tại chính sách chức vụ cho ngày hiệu lực này.',
  EMPLOYEE_NOT_FOUND: 'Không tìm thấy nhân viên chấm công.',
  POSITION_NOT_FOUND: 'Không tìm thấy chức vụ.',
  SHIFT_RATE_NOT_FOUND: 'Không tìm thấy bản ghi đơn giá ca.',
  ALLOWANCE_NOT_FOUND: 'Không tìm thấy bản ghi phụ cấp.',
  ATTENDANCE_BONUS_NOT_FOUND: 'Không tìm thấy bản ghi thưởng chuyên cần.',
  POSITION_POLICY_NOT_FOUND: 'Không tìm thấy chính sách chức vụ.',
};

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
    const localizedMessage = (data?.code && ERROR_CODE_MESSAGES[data.code]) || undefined;
    const rawMessage = localizedMessage || (Array.isArray(raw) ? raw.join(', ') : raw || fallback);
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
