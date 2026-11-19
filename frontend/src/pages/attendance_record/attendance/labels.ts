import {
  type AttendanceStatus,
  type ApprovalStatus,
} from '@/schemas/attendance.schemas';

export const ATTENDANCE_STATUS_MAP: Record<
  AttendanceStatus,
  { label: string; className: string }
> = {
  WORKING: {
    label: 'Đang trong ca',
    className:
      'bg-blue-500/10 text-blue-600 border-blue-200 dark:border-blue-800 dark:text-blue-400',
  },
  COMPLETED: {
    label: 'Đã ra ca',
    className:
      'bg-emerald-500/10 text-emerald-600 border-emerald-200 dark:border-emerald-800 dark:text-emerald-400',
  },
  MISSING_CLOCK_OUT: {
    label: 'Quên ra ca',
    className:
      'bg-amber-500/10 text-amber-600 border-amber-200 dark:border-amber-800 dark:text-amber-400',
  },
  ABSENT: {
    label: 'Vắng',
    className:
      'bg-rose-500/10 text-rose-600 border-rose-200 dark:border-rose-800 dark:text-rose-400',
  },
};

export const APPROVAL_STATUS_MAP: Record<
  ApprovalStatus,
  { label: string; className: string }
> = {
  AUTO_APPROVED: {
    label: 'Hợp lệ',
    className: 'bg-muted text-muted-foreground border-border',
  },
  PENDING_REVIEW: {
    label: 'Chờ duyệt',
    className:
      'bg-amber-500/10 text-amber-600 border-amber-200 dark:border-amber-800 dark:text-amber-400',
  },
  APPROVED: {
    label: 'Đã duyệt',
    className:
      'bg-emerald-500/10 text-emerald-600 border-emerald-200 dark:border-emerald-800 dark:text-emerald-400',
  },
  REJECTED: {
    label: 'Từ chối',
    className:
      'bg-rose-500/10 text-rose-600 border-rose-200 dark:border-rose-800 dark:text-rose-400',
  },
};

export const EXCEPTION_CODE_MAP: Record<string, string> = {
  OUTSIDE_OFFICE_AREA: 'Vào ca ngoài văn phòng',
  CLOCK_OUT_OUTSIDE_OFFICE_AREA: 'Ra ca ngoài văn phòng',
  OFFICE_LOCATION_NOT_CONFIGURED: 'Chưa cấu hình vị trí văn phòng',
  UNSCHEDULED: 'Ngoài ca',
  NO_JOB_CHECK_IN: 'Không có check-in tại nhà khách',
  MISSING_CLOCK_OUT: 'Quên ra ca',
};

export function getExceptionLabel(code: string): string {
  return EXCEPTION_CODE_MAP[code] || code;
}

export const SHIFT_SOURCE_MAP: Record<string, string> = {
  OFFICE_TEMPLATE: 'Ca văn phòng',
  TECHNICIAN_SHIFT: 'Ca thợ',
  UNSCHEDULED: 'Ngoài ca',
};

export function getShiftSourceLabel(source?: string | null): string {
  if (!source) return 'Không xác định';
  return SHIFT_SOURCE_MAP[source] || source;
}

/**
 * Convert UTC ISO string (e.g. 2026-11-19T01:00:00.000Z) to Vietnam time string (HH:mm)
 */
export function formatVnTime(isoString?: string | null): string {
  if (!isoString) return '--:--';
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return '--:--';
    return d.toLocaleTimeString('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  } catch {
    return '--:--';
  }
}

/**
 * Convert UTC ISO string to Vietnam full datetime string (HH:mm DD/MM/YYYY)
 */
export function formatVnDateTime(isoString?: string | null): string {
  if (!isoString) return '--';
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return '--';
    const timeStr = d.toLocaleTimeString('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    const dateStr = d.toLocaleDateString('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
    return `${timeStr} ${dateStr}`;
  } catch {
    return '--';
  }
}

/**
 * Format date string (YYYY-MM-DD) into DD/MM/YYYY
 */
export function formatVnDateOnly(dateStr?: string | null): string {
  if (!dateStr) return '--/--/----';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dateStr;
}

/**
 * Calculate client-side Haversine distance in meters between two lat/lon points
 */
export function calculateHaversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371e3; // Earth's radius in meters
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) *
      Math.cos(phi2) *
      Math.sin(deltaLambda / 2) *
      Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(R * c);
}
