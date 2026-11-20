import { hrmss } from '@/lib/axios.config';
import type {
  AllowanceCurrentRow,
  AllowanceItem,
  CreateAllowanceDto,
  UpdateAllowanceDto,
} from '../allowances/types';
import type {
  AttendanceBonusCurrentRow,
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
 * Pure HTTP layer for salary configuration — calls backend via `hrmss`.
 */

export const allowancesApi = {
  current: (
    params: CurrentConfigParams,
    signal?: AbortSignal,
  ): Promise<AllowanceCurrentRow[]> => {
    return hrmss.get<AllowanceCurrentRow[]>(
      '/salaries/config/allowances/current',
      {
        params: toCurrentQuery(params),
        signal,
      },
    );
  },

  history: (userId: number, signal?: AbortSignal): Promise<AllowanceItem[]> => {
    return hrmss.get<AllowanceItem[]>('/salaries/config/allowances', {
      params: { userId },
      signal,
    });
  },

  create: (dto: CreateAllowanceDto) =>
    hrmss.post<AllowanceItem>('/salaries/config/allowances', dto),

  update: (id: number, dto: UpdateAllowanceDto) =>
    hrmss.patch<AllowanceItem>(`/salaries/config/allowances/${id}`, dto),

  remove: (id: number) =>
    hrmss.delete<null>(`/salaries/config/allowances/${id}`),
};

export const attendanceBonusesApi = {
  current: (
    params: CurrentConfigParams,
    signal?: AbortSignal,
  ): Promise<AttendanceBonusCurrentRow[]> => {
    return hrmss.get<AttendanceBonusCurrentRow[]>(
      '/salaries/config/attendance-bonuses/current',
      {
        params: toCurrentQuery(params),
        signal,
      },
    );
  },

  list: (signal?: AbortSignal): Promise<AttendanceBonusItem[]> => {
    return hrmss.get<AttendanceBonusItem[]>(
      '/salaries/config/attendance-bonuses',
      { signal },
    );
  },

  history: (
    userId: number,
    signal?: AbortSignal,
  ): Promise<AttendanceBonusItem[]> => {
    return hrmss.get<AttendanceBonusItem[]>(
      '/salaries/config/attendance-bonuses',
      {
        params: { userId },
        signal,
      },
    );
  },

  create: (dto: CreateAttendanceBonusDto) =>
    hrmss.post<AttendanceBonusItem>(
      '/salaries/config/attendance-bonuses',
      dto,
    ),

  update: (id: number, dto: UpdateAttendanceBonusDto) =>
    hrmss.patch<AttendanceBonusItem>(
      `/salaries/config/attendance-bonuses/${id}`,
      dto,
    ),

  remove: (id: number) =>
    hrmss.delete<null>(`/salaries/config/attendance-bonuses/${id}`),
};

export const shiftRatesApi = {
  current: (
    params: CurrentConfigParams,
    signal?: AbortSignal,
  ): Promise<ShiftRateCurrentRow[]> => {
    return hrmss.get<ShiftRateCurrentRow[]>(
      '/salaries/config/shift-rates/current',
      {
        params: toCurrentQuery(params),
        signal,
      },
    );
  },

  history: (userId: number, signal?: AbortSignal): Promise<ShiftRateItem[]> => {
    return hrmss.get<ShiftRateItem[]>('/salaries/config/shift-rates', {
      params: { userId },
      signal,
    });
  },

  create: (dto: CreateShiftRateDto) =>
    hrmss.post<ShiftRateItem>('/salaries/config/shift-rates', dto),

  update: (id: number, dto: UpdateShiftRateDto) =>
    hrmss.patch<ShiftRateItem>(`/salaries/config/shift-rates/${id}`, dto),

  remove: (id: number) =>
    hrmss.delete<null>(`/salaries/config/shift-rates/${id}`),
};
