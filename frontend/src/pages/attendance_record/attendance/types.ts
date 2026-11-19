export interface DayShift {
  entryId: number;
  type?: 'CATALOG' | 'TECHNICIAN_SHIFT';
  shiftId: number | null;
  technicianShiftId?: number | null;
  shiftCode: string;
  shiftName: string;
  startTime: string; // 'HH:mm'
  endTime: string; // 'HH:mm'
  source: 'self' | 'manager' | 'system';
  status: 'pending' | 'approved' | 'rejected';
  checkedInAt: string | null; // ISO string or null for manager
  recordedBy?: any;
  checkIn?: {
    latitude: number;
    longitude: number;
    accuracyM?: number | null;
    distanceM?: number | null;
    outsideOfficeArea: boolean;
    note?: string | null;
  } | null;
  approvedBy?: any;
  approvedAt?: string | null;
  rejectReason?: string | null;
}

export interface AttendanceDay {
  attendanceId: number;
  date: string; // 'YYYY-MM-DD'
  dayType: 'weekday' | 'sunday';
  isDayOff: boolean;
  isLocked: boolean;
  note?: string | null;
  shifts: DayShift[];
}

export interface AttendanceSummary {
  approvedShifts: number;
  pendingShifts: number;
  rejectedShifts: number;
  dayOffCount: number;
  workedDays: number;
}

export interface AttendanceRow {
  user: {
    id: number;
    username?: string;
    fullName: string;
    employeeCode?: string | null;
    roleCode?: string;
    positionName?: string | null;
  };
  days: AttendanceDay[];
  summary: AttendanceSummary;
}

export interface AttendanceGridResponse {
  month: number;
  year: number;
  periodStart: string; // 'YYYY-MM-DD'
  periodEnd: string; // 'YYYY-MM-DD'
  rows: AttendanceRow[];
}

export interface PendingApprovalItem {
  attendanceId: number;
  entryId: number;
  date: string;
  dayType: 'weekday' | 'sunday';
  user: {
    id: number;
    username?: string;
    fullName: string;
    employeeCode?: string | null;
    roleCode?: string;
    positionName?: string | null;
  };
  shift: DayShift;
  source?: 'self' | 'manager' | 'system';
  checkIn?: {
    latitude: number;
    longitude: number;
    accuracyM?: number | null;
    distanceM?: number | null;
    outsideOfficeArea: boolean;
    note?: string | null;
  } | null;
}

export interface CheckInDto {
  shiftId?: number;
  technicianShiftId?: number;
  latitude: number;
  longitude: number;
  accuracyM?: number;
  note?: string;
}

export interface RecordAttendanceDto {
  userId: number;
  workDate: string; // 'YYYY-MM-DD'
  shiftIds?: number[];
  technicianShiftIds?: number[];
  note?: string;
}

export interface UpdateDayDto {
  isDayOff?: boolean;
  note?: string;
}

export interface RejectShiftDto {
  reason: string;
}

export interface CalendarDayInfo {
  dateStr: string; // 'YYYY-MM-DD'
  dayOfMonth: number;
  dayOfWeek: number; // 0 (Sun) to 6 (Sat)
  dayName: string; // 'T2', 'T3'..., 'CN'
  isSunday: boolean;
}

/**
 * Generate all calendar days between periodStart and periodEnd inclusive
 */
export function getDaysInPeriod(periodStart: string, periodEnd: string): CalendarDayInfo[] {
  const result: CalendarDayInfo[] = [];
  if (!periodStart || !periodEnd) return result;

  const start = new Date(periodStart);
  const end = new Date(periodEnd);

  if (isNaN(start.getTime()) || isNaN(end.getTime())) return result;

  const dayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

  const current = new Date(start);
  while (current <= end) {
    const y = current.getFullYear();
    const m = String(current.getMonth() + 1).padStart(2, '0');
    const d = String(current.getDate()).padStart(2, '0');
    const dateStr = `${y}-${m}-${d}`;
    const dayOfWeek = current.getDay();

    result.push({
      dateStr,
      dayOfMonth: current.getDate(),
      dayOfWeek,
      dayName: dayNames[dayOfWeek],
      isSunday: dayOfWeek === 0,
    });

    current.setDate(current.getDate() + 1);
  }

  return result;
}

/**
 * Format ISO checkedInAt to HH:mm, or return '—' if null/manager
 */
export function formatCheckedInTime(dateStr?: string | null): string {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '—';
    const hours = String(d.getHours()).padStart(2, '0');
    const mins = String(d.getMinutes()).padStart(2, '0');
    return `${hours}:${mins}`;
  } catch {
    return '—';
  }
}
