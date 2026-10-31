import { api } from '@/lib/axios.config';
import type {
  CreateViolationDto,
  UpdateViolationDto,
  ViolationFilterParams,
  ViolationItem,
  ViolationsResponse,
} from '../types';

/** 'all' = admin list (/violations), 'me' = current user's own list (/violations/me, no permission needed) */
export type ViolationScope = 'all' | 'me';

/**
 * Pure HTTP layer for violations — no React, no cache logic.
 * The only place in this feature that knows endpoint URLs.
 */
export const violationsApi = {
  list: (
    scope: ViolationScope,
    params: ViolationFilterParams,
    signal?: AbortSignal,
  ) =>
    api.get<ViolationsResponse>(
      scope === 'all' ? '/violations' : '/violations/me',
      { params, signal },
    ),

  /** Note: never send `recordedBy` — server derives it from the token */
  create: (dto: CreateViolationDto) =>
    api.post<ViolationItem>('/violations', dto),

  /** Note: `userId` is rejected by backend (400); send only changed fields */
  update: (id: number, dto: UpdateViolationDto) =>
    api.patch<ViolationItem>(`/violations/${id}`, dto),

  /** 204 No Content */
  remove: (id: number) => api.delete<void>(`/violations/${id}`),
};
