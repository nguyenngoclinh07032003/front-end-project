import { AxiosError } from 'axios';
import { api, hrmss } from '@/lib/axios.config';
import type { SalaryUser } from '../common/types';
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

interface FallbackUserRaw {
  id: number | string;
  username?: string;
  fullName?: string;
  employeeCode?: string | null;
  position?: { name?: string | null } | null;
  isActive?: boolean;
  employmentStatus?: 'active' | 'on_leave' | 'terminated';
}

/**
 * Fallback to /users when backend salary config endpoints (Section 5.6)
 * are not yet implemented or return 404 on the live server.
 */
async function getFallbackUsers(
  includeInactive: boolean,
  signal?: AbortSignal,
): Promise<SalaryUser[]> {
  try {
    const res = await api.get<{ items?: FallbackUserRaw[] } | FallbackUserRaw[]>('/users', {
      params: {
        limit: 100,
        order: 'asc',
        sortBy: 'fullName',
        employmentStatus: includeInactive ? undefined : 'active',
      },
      signal,
    });
    const items = Array.isArray(res) ? res : res?.items || [];
    return items.map((u: FallbackUserRaw): SalaryUser => ({
      id: Number(u.id),
      username: u.username || '',
      fullName: u.fullName || u.username || '',
      employeeCode: u.employeeCode || null,
      positionName: u.position?.name || null,
      isActive: u.isActive ?? true,
      employmentStatus: u.employmentStatus || 'active',
    }));
  } catch {
    return [];
  }
}

/**
 * Trạng thái backend theo PROMPT_FE_CHAM_CONG_LUONG_V2.md (Mục 0 & 5.6):
 * Backend chưa triển khai nhóm API cấu hình lương (/salaries/config/*).
 * Khi backend deploy xong, chỉ cần cấu hình VITE_SALARY_CONFIG_API_ENABLED=true.
 */
export const IS_SALARY_CONFIG_API_READY =
  import.meta.env.VITE_SALARY_CONFIG_API_ENABLED === 'true';

/*
 * Pure HTTP layer for salary configuration — calls backend via `hrmss`.
 * Every write may fail with 422 *_LOCKED_BY_PAYROLL (details = PayrollLockDetails).
 */

export const allowancesApi = {
  current: async (
    params: CurrentConfigParams,
    signal?: AbortSignal,
  ): Promise<AllowanceCurrentRow[]> => {
    if (!IS_SALARY_CONFIG_API_READY) {
      const users = await getFallbackUsers(params.includeInactive, signal);
      return users.map((u: SalaryUser): AllowanceCurrentRow => ({
        user: u,
        current: null,
        historyCount: 0,
        effective: {
          value: null,
          source: 'NONE',
        },
      }));
    }

    try {
      return await hrmss.get<AllowanceCurrentRow[]>('/salaries/config/allowances/current', {
        params: toCurrentQuery(params),
        signal,
      });
    } catch (err: unknown) {
      if (err instanceof AxiosError && err.response?.status === 404) {
        const users = await getFallbackUsers(params.includeInactive, signal);
        return users.map((u: SalaryUser): AllowanceCurrentRow => ({
          user: u,
          current: null,
          historyCount: 0,
          effective: {
            value: null,
            source: 'NONE',
          },
        }));
      }
      throw err;
    }
  },

  history: async (userId: number, signal?: AbortSignal) => {
    if (!IS_SALARY_CONFIG_API_READY) return [];
    try {
      return await hrmss.get<AllowanceItem[]>('/salaries/config/allowances', {
        params: { userId },
        signal,
      });
    } catch (err: unknown) {
      if (err instanceof AxiosError && err.response?.status === 404) return [];
      throw err;
    }
  },

  create: (dto: CreateAllowanceDto) =>
    hrmss.post<AllowanceItem>('/salaries/config/allowances', dto),

  update: (id: number, dto: UpdateAllowanceDto) =>
    hrmss.patch<AllowanceItem>(`/salaries/config/allowances/${id}`, dto),

  remove: (id: number) => hrmss.delete<null>(`/salaries/config/allowances/${id}`),
};

export const attendanceBonusesApi = {
  current: async (params: CurrentConfigParams, signal?: AbortSignal) => {
    if (!IS_SALARY_CONFIG_API_READY) return [];
    try {
      return await hrmss.get<AttendanceBonusCurrentRow[]>(
        '/salaries/config/attendance-bonuses/current',
        {
          params: toCurrentQuery(params),
          signal,
        },
      );
    } catch (err: unknown) {
      if (err instanceof AxiosError && err.response?.status === 404) return [];
      throw err;
    }
  },

  list: async (signal?: AbortSignal) => {
    if (!IS_SALARY_CONFIG_API_READY) return [];
    try {
      return await hrmss.get<AttendanceBonusItem[]>('/salaries/config/attendance-bonuses', {
        signal,
      });
    } catch (err: unknown) {
      if (err instanceof AxiosError && err.response?.status === 404) return [];
      throw err;
    }
  },

  history: async (userId: number, signal?: AbortSignal) => {
    if (!IS_SALARY_CONFIG_API_READY) return [];
    try {
      return await hrmss.get<AttendanceBonusItem[]>('/salaries/config/attendance-bonuses', {
        params: { userId },
        signal,
      });
    } catch (err: unknown) {
      if (err instanceof AxiosError && err.response?.status === 404) return [];
      throw err;
    }
  },

  create: (dto: CreateAttendanceBonusDto) =>
    hrmss.post<AttendanceBonusItem>('/salaries/config/attendance-bonuses', dto),

  update: (id: number, dto: UpdateAttendanceBonusDto) =>
    hrmss.patch<AttendanceBonusItem>(
      `/salaries/config/attendance-bonuses/${id}`,
      dto,
    ),

  remove: (id: number) =>
    hrmss.delete<null>(`/salaries/config/attendance-bonuses/${id}`),
};

export const shiftRatesApi = {
  current: async (
    params: CurrentConfigParams,
    signal?: AbortSignal,
  ): Promise<ShiftRateCurrentRow[]> => {
    if (!IS_SALARY_CONFIG_API_READY) {
      const users = await getFallbackUsers(params.includeInactive, signal);
      return users.map((u: SalaryUser): ShiftRateCurrentRow => ({
        user: u,
        weekday: null,
        sunday: null,
        effective: {
          weekday: null,
          sunday: null,
          source: 'NONE',
        },
      }));
    }

    try {
      return await hrmss.get<ShiftRateCurrentRow[]>('/salaries/config/shift-rates/current', {
        params: toCurrentQuery(params),
        signal,
      });
    } catch (err: unknown) {
      if (err instanceof AxiosError && err.response?.status === 404) {
        const users = await getFallbackUsers(params.includeInactive, signal);
        return users.map((u: SalaryUser): ShiftRateCurrentRow => ({
          user: u,
          weekday: null,
          sunday: null,
          effective: {
            weekday: null,
            sunday: null,
            source: 'NONE',
          },
        }));
      }
      throw err;
    }
  },

  history: async (userId: number, signal?: AbortSignal) => {
    if (!IS_SALARY_CONFIG_API_READY) return [];
    try {
      return await hrmss.get<ShiftRateItem[]>('/salaries/config/shift-rates', {
        params: { userId },
        signal,
      });
    } catch (err: unknown) {
      if (err instanceof AxiosError && err.response?.status === 404) return [];
      throw err;
    }
  },

  create: (dto: CreateShiftRateDto) =>
    hrmss.post<ShiftRateItem>('/salaries/config/shift-rates', dto),

  update: (id: number, dto: UpdateShiftRateDto) =>
    hrmss.patch<ShiftRateItem>(`/salaries/config/shift-rates/${id}`, dto),

  remove: (id: number) =>
    hrmss.delete<null>(`/salaries/config/shift-rates/${id}`),
};
