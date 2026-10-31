import { api } from '@/lib/axios.config';
import type {
  AttendanceGridResponse,
  AttendanceRow,
  CheckInDto,
  PendingApprovalItem,
  RecordAttendanceDto,
  RejectShiftDto,
  UpdateDayDto,
} from '../types';

export interface AttendanceGridParams {
  month: number;
  year: number;
  includeInactive?: boolean;
  userId?: number;
}

/** Pure HTTP layer for attendance — the only place that knows these URLs. */
export const attendanceApi = {
  /** Company grid: GET /attendance */
  grid: (params: AttendanceGridParams, signal?: AbortSignal) =>
    api.get<AttendanceGridResponse>('/attendance', { params, signal }),

  /** Personal row: GET /attendance/me (null when no data) */
  me: (params: AttendanceGridParams, signal?: AbortSignal) =>
    api.get<AttendanceRow | null>('/attendance/me', { params, signal }),

  /** Shifts waiting for approval */
  pending: (signal?: AbortSignal) =>
    api.get<PendingApprovalItem[]>('/attendance/pending', { signal }),

  /** Manager records shifts for an employee/day */
  create: (dto: RecordAttendanceDto) => api.post<any>('/attendance', dto),

  /** PATCH { isDayOff, note } */
  update: (id: number, dto: UpdateDayDto) =>
    api.patch<any>(`/attendance/${id}`, dto),

  /** ⚠ check-in CHỈ gửi { shiftId } */
  checkIn: (dto: CheckInDto) =>
    api.post<{ message?: string } | undefined>('/attendance/check-in', dto),

  approveShift: (attendanceId: number, shiftId: number) =>
    api.post<any>(`/attendance/${attendanceId}/shifts/${shiftId}/approve`),

  rejectShift: (attendanceId: number, shiftId: number, dto: RejectShiftDto) =>
    api.post<any>(`/attendance/${attendanceId}/shifts/${shiftId}/reject`, dto),

  removeShift: (attendanceId: number, shiftId: number) =>
    api.delete<any>(`/attendance/${attendanceId}/shifts/${shiftId}`),
};
