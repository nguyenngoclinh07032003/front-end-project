import { hrmss } from '@/lib/axios.config';
import type {
  AttendanceGridResponse,
  AttendanceRow,
  CheckInDto,
  PendingApprovalItem,
  RecordAttendanceDto,
  RejectShiftDto,
  UpdateDayDto,
} from '../types';
import type { ShiftOptions, CheckInResult } from '@/schemas/attendance.schemas';

export interface AttendanceGridParams {
  month: number;
  year: number;
  userId?: number;
  includeInactive?: boolean;
}

export interface AttendancePendingParams {
  outsideOnly?: boolean;
}

/** Pure HTTP layer for attendance — the only place that knows these URLs. */
export const attendanceApi = {
  /** Company grid: GET /attendance */
  grid: (params: AttendanceGridParams, signal?: AbortSignal) =>
    hrmss.get<AttendanceGridResponse>('/attendance', { params, signal }),

  /** Personal row: GET /attendance/me (null when no data) */
  me: (params: AttendanceGridParams, signal?: AbortSignal) =>
    hrmss.get<AttendanceRow | null>('/attendance/me', { params, signal }),

  /** Shifts waiting for approval */
  pending: (params?: AttendancePendingParams, signal?: AbortSignal) =>
    hrmss.get<PendingApprovalItem[]>('/attendance/pending', { params, signal }),

  /** Shift options for current user today */
  shiftOptionsMe: (signal?: AbortSignal) =>
    hrmss.get<ShiftOptions>('/attendance/me/shift-options', { signal }),

  /** Shift options for user on specific work date (for manager) */
  shiftOptions: (params: { userId: number; workDate: string }, signal?: AbortSignal) =>
    hrmss.get<ShiftOptions>('/attendance/shift-options', { params, signal }),

  /** Manager records shifts for an employee/day */
  create: (dto: RecordAttendanceDto) =>
    hrmss.post<{ attendanceId: number }>('/attendance', dto),

  /** PATCH { isDayOff, note } */
  update: (id: number, dto: UpdateDayDto) =>
    hrmss.patch<null>(`/attendance/${id}`, dto),

  /** Check-in with GPS coords */
  checkIn: (dto: CheckInDto) =>
    hrmss.post<CheckInResult>('/attendance/check-in', dto),

  /** Approve shift entry */
  approveShift: (attendanceId: number, entryId: number) =>
    hrmss.post<null>(`/attendance/${attendanceId}/shifts/${entryId}/approve`),

  /** Reject shift entry */
  rejectShift: (attendanceId: number, entryId: number, dto: RejectShiftDto) =>
    hrmss.post<null>(`/attendance/${attendanceId}/shifts/${entryId}/reject`, dto),

  /** Remove shift entry */
  removeShift: (attendanceId: number, entryId: number) =>
    hrmss.delete<null>(`/attendance/${attendanceId}/shifts/${entryId}`),
};
