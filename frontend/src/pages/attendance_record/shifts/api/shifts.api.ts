import { hrmss } from '@/lib/axios.config';
import type { CreateShiftDto, Shift, UpdateShiftDto } from '../types';

/** Pure HTTP layer for shifts — the only place that knows these URLs. */
export const shiftsApi = {
  /** All shifts (active + inactive), sorted by sortOrder */
  list: (signal?: AbortSignal) => hrmss.get<Shift[]>('/shifts', { signal }),

  /** 409 SHIFT_CODE_EXISTS / 422 SHIFT_ZERO_LENGTH */
  create: (dto: CreateShiftDto) => hrmss.post<Shift>('/shifts', dto),

  /** PATCH semantics: only send changed keys, never null */
  update: (id: number, dto: UpdateShiftDto) =>
    hrmss.patch<Shift>(`/shifts/${id}`, dto),

  /** 422 SHIFT_IN_USE if already has attendance entries */
  remove: (id: number) => hrmss.delete<null>(`/shifts/${id}`),
};
