import { AxiosError } from 'axios';
import { api, hrmss } from '@/lib/axios.config';
import type {
  CreatePositionPolicyDto,
  PositionCurrentPolicyRow,
  PositionPolicy,
  UpdatePositionPolicyDto,
} from '../types';

interface PositionRaw {
  id: number | string;
  name: string;
  roleCode?: string | null;
  role?: { code?: string | null } | null;
}

export const IS_POSITION_POLICIES_API_READY =
  import.meta.env.VITE_SALARY_CONFIG_API_ENABLED === 'true';

export const positionPoliciesApi = {
  current: async (
    asOf?: string,
    signal?: AbortSignal,
  ): Promise<PositionCurrentPolicyRow[]> => {
    if (!IS_POSITION_POLICIES_API_READY) {
      try {
        const res = await api.get<{ data?: PositionRaw[] } | PositionRaw[]>('/users/positions', { signal });
        const list = Array.isArray(res) ? res : res?.data || [];
        return list.map((p: PositionRaw): PositionCurrentPolicyRow => ({
          position: {
            id: Number(p.id),
            name: p.name || '',
            roleCode: p.roleCode || p.role?.code || 'STAFF',
          },
          policy: null,
        }));
      } catch {
        return [];
      }
    }

    try {
      return await hrmss.get<PositionCurrentPolicyRow[]>('/salaries/config/position-policies/current', {
        params: { asOf: asOf || undefined },
        signal,
      });
    } catch (err: unknown) {
      if (err instanceof AxiosError && err.response?.status === 404) {
        // Fallback to /users/positions when backend salary position-policies endpoint is not implemented
        try {
          const res = await api.get<{ data?: PositionRaw[] } | PositionRaw[]>('/users/positions', { signal });
          const list = Array.isArray(res) ? res : res?.data || [];
          return list.map((p: PositionRaw): PositionCurrentPolicyRow => ({
            position: {
              id: Number(p.id),
              name: p.name || '',
              roleCode: p.roleCode || p.role?.code || 'STAFF',
            },
            policy: null,
          }));
        } catch {
          return [];
        }
      }
      throw err;
    }
  },

  history: async (
    positionId: number,
    signal?: AbortSignal,
  ): Promise<PositionPolicy[]> => {
    if (!IS_POSITION_POLICIES_API_READY) return [];
    try {
      return await hrmss.get<PositionPolicy[]>('/salaries/config/position-policies', {
        params: { positionId },
        signal,
      });
    } catch (err: unknown) {
      if (err instanceof AxiosError && err.response?.status === 404) return [];
      throw err;
    }
  },

  create: (dto: CreatePositionPolicyDto) =>
    hrmss.post<PositionPolicy>('/salaries/config/position-policies', dto),

  update: (id: number, dto: UpdatePositionPolicyDto) =>
    hrmss.patch<PositionPolicy>(`/salaries/config/position-policies/${id}`, dto),

  remove: (id: number) =>
    hrmss.delete<null>(`/salaries/config/position-policies/${id}`),
};
