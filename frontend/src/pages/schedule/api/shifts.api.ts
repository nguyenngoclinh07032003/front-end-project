import { hrmss } from '@/lib/axios.config';
import type {
  CreateShiftPayload,
  DailyScheduleResponse,
  ShiftItem,
  ShiftListParams,
  ShiftListResponse,
  UpdateShiftPayload,
} from '../types/shift.types';

export const shiftsApi = {
  list: (params: ShiftListParams, signal?: AbortSignal) => {
    return hrmss.get<ShiftListResponse>('/office/shifts', {
      params,
      signal,
    });
  },

  create: (payload: CreateShiftPayload) => {
    return hrmss.post<{ shift: ShiftItem }>('/office/shifts', payload);
  },

  update: (id: number | string, payload: UpdateShiftPayload) => {
    return hrmss.patch<{ shift: ShiftItem }>(`/office/shifts/${id}`, payload);
  },

  getDailySchedule: (
    params: { date?: string; technician_id?: number } = {},
    signal?: AbortSignal,
  ) => {
    return hrmss.get<DailyScheduleResponse>('/office/shifts/schedule', {
      params,
      signal,
    });
  },
};
