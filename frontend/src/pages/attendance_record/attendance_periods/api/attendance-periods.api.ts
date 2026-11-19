import { hrmss } from '@/lib/axios.config';
import type {
  AttendancePeriod,
  CreateAttendancePeriodDto,
  UpdateAttendancePeriodDto,
} from '../types';

/** Pure HTTP layer for attendance (payroll) periods. */
export const attendancePeriodsApi = {
  list: (params: { year: number }, signal?: AbortSignal) =>
    hrmss.get<AttendancePeriod[]>('/attendance/periods', { params, signal }),

  /** 409 PERIOD_EXISTS / 409 PERIOD_OVERLAP / 422 PERIOD_RANGE_INVALID */
  create: (dto: CreateAttendancePeriodDto) =>
    hrmss.post<AttendancePeriod>('/attendance/periods', dto),

  /** Never send payMonth/payYear; never send an empty body */
  update: (id: number, dto: UpdateAttendancePeriodDto) =>
    hrmss.patch<AttendancePeriod>(`/attendance/periods/${id}`, dto),

  /** 422 PERIOD_LOCKED_BY_PAYROLL */
  remove: (id: number) => hrmss.delete<null>(`/attendance/periods/${id}`),
};
