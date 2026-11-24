/**
 * Bảng dịch mã lý do không đủ điều kiện (reasons) từ backend sang tiếng Việt thân thiện
 */
export const DISPATCH_REASON_LABELS: Record<string, string> = {
  SPECIALTY_MISMATCH: 'Không đúng chuyên môn',
  TIME_CONFLICT: 'Trùng giờ việc khác',
  MAX_ACTIVE_JOBS: 'Đã đủ số việc đang làm',
  NOT_ACCEPTING_JOBS: 'Đang tắt nhận việc',
  DECLINED: 'Đã từ chối đơn này',
  WARRANTY_ORIGINAL_REQUIRED: 'Đơn bảo hành yêu cầu thợ gốc',
  NO_SHIFT: 'Không có ca làm vào giờ hẹn',
};

/**
 * Hiển thị nhãn lý do thân thiện từ mã lỗi backend.
 * Nếu là mã lạ chưa có trong từ điển thì hiển thị nguyên mã gốc.
 */
export function formatDispatchReason(code: string): string {
  return DISPATCH_REASON_LABELS[code] || code;
}

/**
 * Định dạng thời gian theo múi giờ Việt Nam (Asia/Ho_Chi_Minh) dạng HH:mm
 */
export function formatVietnamTime(isoDate?: string | null): string | null {
  if (!isoDate) return null;
  try {
    const d = new Date(isoDate);
    if (isNaN(d.getTime())) return null;
    return new Intl.DateTimeFormat('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Ho_Chi_Minh',
      hour12: false,
    }).format(d);
  } catch {
    return null;
  }
}
