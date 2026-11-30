import { OfficeRequestItem } from '../types/order.types';

export const REWORK_WINDOW_HOURS = 72; // 3 ngày
export const REWORK_WINDOW_MS = REWORK_WINDOW_HOURS * 60 * 60 * 1000;

export interface ReworkEligibilityResult {
  /** Có đủ điều kiện tạo đơn khắc phục hay không */
  isEligible: boolean;
  /** Lý do nếu không đủ điều kiện */
  reason?: string;
  /** Thời gian hoàn thành tính toán */
  completedAt?: Date | null;
  /** Số giờ còn lại trong thời hạn 3 ngày (có thể là số thập phân) */
  remainingHours?: number;
  /** Chuỗi định dạng hiển thị thời gian còn lại (ví dụ "Còn 1 ngày 8 giờ" hoặc "Còn 5 giờ") */
  remainingTimeFormatted?: string;
  /** Đơn khắc phục đang xử lý (nếu có) */
  existingReworkOrder?: OfficeRequestItem | null;
}

/**
 * Tìm thời điểm hoàn thành của đơn hàng (dựa trên timeline COMPLETED, updated_at hoặc created_at)
 */
export function getOrderCompletedAt(order: OfficeRequestItem): Date | null {
  if (order.request_status !== 'COMPLETED') {
    return null;
  }

  // 1. Tìm trong timeline trạng thái COMPLETED
  if (Array.isArray(order.timeline) && order.timeline.length > 0) {
    const completedEntry = [...order.timeline]
      .reverse()
      .find(
        (t) =>
          t.new_status === 'COMPLETED' ||
          t.status === 'COMPLETED' ||
          (t.status_label && t.status_label.toLowerCase().includes('hoàn thành')),
      );

    const timeStr = completedEntry?.changed_at || completedEntry?.time;
    if (timeStr) {
      const d = new Date(timeStr);
      if (!isNaN(d.getTime())) return d;
    }
  }

  // 2. Fallback về updated_at
  if (order.updated_at) {
    const d = new Date(order.updated_at);
    if (!isNaN(d.getTime())) return d;
  }

  // 3. Fallback về created_at
  if (order.created_at) {
    const d = new Date(order.created_at);
    if (!isNaN(d.getTime())) return d;
  }

  return null;
}

/**
 * Định dạng số mili-giây hoặc giờ còn lại thành chuỗi tiếng Việt dễ hiểu
 */
export function formatRemainingTime(ms: number): string {
  if (ms <= 0) return 'Đã hết hạn';
  const totalMinutes = Math.floor(ms / (1000 * 60));
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  if (days > 0) {
    return `${days} ngày ${hours} giờ`;
  }
  if (hours > 0) {
    return `${hours} giờ ${minutes} phút`;
  }
  return `${minutes} phút`;
}

/**
 * Kiểm tra điều kiện đơn hàng có đủ điều kiện tạo Đơn khắc phục (3 ngày) hay không.
 *
 * @param order Đơn hàng cần kiểm tra
 * @param allOrders Danh sách toàn bộ đơn hàng hiện có để đối soát đơn khắc phục con đã tạo
 * @param now Thời điểm tham chiếu (mặc định Date.now())
 */
export function checkReworkEligibility(
  order: OfficeRequestItem | null | undefined,
  allOrders: OfficeRequestItem[] = [],
  now: Date = new Date(),
): ReworkEligibilityResult {
  if (!order) {
    return { isEligible: false, reason: 'Không tìm thấy đơn hàng' };
  }

  // 1. Không áp dụng cho đơn chưa hoàn thành
  if (order.request_status !== 'COMPLETED') {
    return {
      isEligible: false,
      reason: 'Chỉ áp dụng cho đơn hàng đã hoàn thành (COMPLETED)',
    };
  }

  // 2. Đơn khắc phục (REWORK) không được phép tạo thêm đơn khắc phục tiếp nối
  if (order.request_source === 'REWORK') {
    return {
      isEligible: false,
      reason: 'Không thể tạo đơn khắc phục từ một đơn khắc phục khác',
    };
  }

  // 3. Kiểm tra xem đã có đơn khắc phục nào của đơn này đang xử lý hay chưa
  const existingRework = allOrders.find(
    (o) =>
      o.request_source === 'REWORK' &&
      o.original_request_id != null &&
      Number(o.original_request_id) === Number(order.request_id) &&
      !o.request_status.startsWith('CANCELLED'),
  );

  if (existingRework) {
    return {
      isEligible: false,
      reason: `Đã có đơn khắc phục ${existingRework.request_code} đang xử lý`,
      existingReworkOrder: existingRework,
    };
  }

  // 4. Kiểm tra thời hạn 3 ngày (72 giờ)
  const completedAt = getOrderCompletedAt(order);
  if (!completedAt) {
    return {
      isEligible: true,
      remainingHours: REWORK_WINDOW_HOURS,
      remainingTimeFormatted: '3 ngày',
    };
  }

  const elapsedMs = now.getTime() - completedAt.getTime();
  const remainingMs = REWORK_WINDOW_MS - elapsedMs;

  if (remainingMs <= 0) {
    return {
      isEligible: false,
      completedAt,
      remainingHours: 0,
      reason: `Đã quá thời hạn 3 ngày kể từ khi hoàn thành (${completedAt.toLocaleDateString('vi-VN')})`,
    };
  }

  const remainingHours = Math.round((remainingMs / (1000 * 60 * 60)) * 10) / 10;

  return {
    isEligible: true,
    completedAt,
    remainingHours,
    remainingTimeFormatted: formatRemainingTime(remainingMs),
  };
}
