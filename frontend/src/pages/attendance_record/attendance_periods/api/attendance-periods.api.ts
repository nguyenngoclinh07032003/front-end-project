import { api } from '@/lib/axios.config';
import type {
  AttendancePeriod,
  CreateAttendancePeriodDto,
  UpdateAttendancePeriodDto,
} from '../types';

/** Pure HTTP layer for attendance (payroll) periods. */
export const attendancePeriodsApi = {
  list: (params: { year: number }, signal?: AbortSignal) =>
    api.get<AttendancePeriod[]>('/attendance/periods', { params, signal }),

  /** 409 DUPLICATE_RESOURCE (month/year) / 422 PERIOD_RANGE_INVALID */
  create: (dto: CreateAttendancePeriodDto) =>
    api.post<AttendancePeriod>('/attendance/periods', dto),

  /** Never send payMonth/payYear; never send an empty body */
  update: (id: number, dto: UpdateAttendancePeriodDto) =>
    api.patch<AttendancePeriod>(`/attendance/periods/${id}`, dto),

  /** 204. 422 PERIOD_HAS_PAYROLL (details.payrollCount) */
  remove: (id: number) => api.delete<void>(`/attendance/periods/${id}`),
};
