import { api } from '@/lib/axios.config';
import type {
  AllowanceCurrentRow,
  AllowanceItem,
  CreateAllowanceDto,
  UpdateAllowanceDto,
} from '../allowances/types';
import type {
  AttendanceBonusItem,
  CreateAttendanceBonusDto,
  UpdateAttendanceBonusDto,
} from '../attendance_bonuses/types';
import type {
  CreateShiftRateDto,
  ShiftRateCurrentRow,
  ShiftRateItem,
  UpdateShiftRateDto,
} from '../shift_rates/types';

/** `GET …/current` filters shared by allowances & shift rates */
export interface CurrentConfigParams {
  asOf?: string;
  includeInactive: boolean;
}

const toCurrentQuery = ({ asOf, includeInactive }: CurrentConfigParams) => ({
  asOf: asOf || undefined,
  includeInactive: includeInactive ? 'true' : 'false',
});

/*
 * Pure HTTP layer for salary configuration — the only place that knows these URLs.
 * Every write may fail with 422 *_LOCKED_BY_PAYROLL (details = PayrollLockDetails).
 */

export const allowancesApi = {
  current: (params: CurrentConfigParams, signal?: AbortSignal) =>
    api.get<AllowanceCurrentRow[]>('/salaries/config/allowances/current', {
      params: toCurrentQuery(params),
      signal,
    }),

  history: (userId: number, signal?: AbortSignal) =>
    api.get<AllowanceItem[]>('/salaries/config/allowances', {
      params: { userId },
      signal,
    }),

  create: (dto: CreateAllowanceDto) =>
    api.post<AllowanceItem>('/salaries/config/allowances', dto),

  update: (id: number, dto: UpdateAllowanceDto) =>
    api.patch<AllowanceItem>(`/salaries/config/allowances/${id}`, dto),

  remove: (id: number) => api.delete<void>(`/salaries/config/allowances/${id}`),
};

export const attendanceBonusesApi = {
  list: (signal?: AbortSignal) =>
    api.get<AttendanceBonusItem[]>('/salaries/config/attendance-bonuses', {
      signal,
    }),

  history: (userId: number, signal?: AbortSignal) =>
    api.get<AttendanceBonusItem[]>('/salaries/config/attendance-bonuses', {
      params: { userId },
      signal,
    }),

  create: (dto: CreateAttendanceBonusDto) =>
    api.post<AttendanceBonusItem>('/salaries/config/attendance-bonuses', dto),

  update: (id: number, dto: UpdateAttendanceBonusDto) =>
    api.patch<AttendanceBonusItem>(
      `/salaries/config/attendance-bonuses/${id}`,
      dto,
    ),

  remove: (id: number) =>
    api.delete<void>(`/salaries/config/attendance-bonuses/${id}`),
};

export const shiftRatesApi = {
  current: (params: CurrentConfigParams, signal?: AbortSignal) =>
    api.get<ShiftRateCurrentRow[]>('/salaries/config/shift-rates/current', {
      params: toCurrentQuery(params),
      signal,
    }),

  history: (userId: number, signal?: AbortSignal) =>
    api.get<ShiftRateItem[]>('/salaries/config/shift-rates', {
      params: { userId },
      signal,
    }),

  create: (dto: CreateShiftRateDto) =>
    api.post<ShiftRateItem>('/salaries/config/shift-rates', dto),

  update: (id: number, dto: UpdateShiftRateDto) =>
    api.patch<ShiftRateItem>(`/salaries/config/shift-rates/${id}`, dto),

  remove: (id: number) =>
    api.delete<void>(`/salaries/config/shift-rates/${id}`),
};
