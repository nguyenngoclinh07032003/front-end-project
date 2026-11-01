import { api } from '@/lib/axios.config';
import type { CreateShiftDto, Shift, UpdateShiftDto } from '../types';

/** Pure HTTP layer for shifts — the only place that knows these URLs. */
export const shiftsApi = {
  /** All shifts (active + inactive), sorted by sortOrder */
  list: (signal?: AbortSignal) => api.get<Shift[]>('/shifts', { signal }),

  /** 409 DUPLICATE_RESOURCE (code) / 422 SHIFT_ZERO_LENGTH */
  create: (dto: CreateShiftDto) => api.post<Shift>('/shifts', dto),

  /** PATCH semantics: only send changed keys, never null */
  update: (id: number, dto: UpdateShiftDto) =>
    api.patch<Shift>(`/shifts/${id}`, dto),

  /** 204. 422 SHIFT_IN_USE (details.attendanceCount) */
  remove: (id: number) => api.delete<void>(`/shifts/${id}`),
};
