import { hrmss } from '@/lib/axios.config';
import type {
  CreatePositionPolicyDto,
  PositionCurrentPolicyRow,
  PositionPolicy,
  UpdatePositionPolicyDto,
} from '../types';

export const positionPoliciesApi = {
  current: (
    asOf?: string,
    signal?: AbortSignal,
  ): Promise<PositionCurrentPolicyRow[]> => {
    return hrmss.get<PositionCurrentPolicyRow[]>(
      '/salaries/config/position-policies/current',
      {
        params: { asOf: asOf || undefined },
        signal,
      },
    );
  },

  history: (
    positionId: number,
    signal?: AbortSignal,
  ): Promise<PositionPolicy[]> => {
    return hrmss.get<PositionPolicy[]>('/salaries/config/position-policies', {
      params: { positionId },
      signal,
    });
  },

  create: (dto: CreatePositionPolicyDto) =>
    hrmss.post<PositionPolicy>('/salaries/config/position-policies', dto),

  update: (id: number, dto: UpdatePositionPolicyDto) =>
    hrmss.patch<PositionPolicy>(`/salaries/config/position-policies/${id}`, dto),

  remove: (id: number) =>
    hrmss.delete<null>(`/salaries/config/position-policies/${id}`),
};
