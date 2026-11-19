import { api } from '@/lib/axios.config';
import { toBody } from '@/lib/media';
import type {
  CreateUserDto,
  Position,
  ResetPasswordDto,
  ResetPasswordResponse,
  UpdateUserDto,
  UpdateUserStatusDto,
  UserFilterParams,
  UserListItem,
  UserListResponse,
  UserRole,
} from '../types';
import { fetchTechnicianSpecialties } from './technician-specialties-client';

export interface CreatePositionDto {
  name: string;
  description?: string;
  roleId?: number | null;
}

/** PATCH semantics: only send changed keys; `null` clears the field */
export interface UpdatePositionDto {
  name?: string;
  description?: string | null;
  roleId?: number | null;
}

/** Pure HTTP layer for users & positions — the only place that knows these URLs. */
export const usersApi = {
  list: (params: UserFilterParams, signal?: AbortSignal) =>
    api.get<UserListResponse>('/users', { params, signal }),

  /** Response includes `profile` only if caller has profile permission */
  detail: (id: number | string, signal?: AbortSignal) =>
    api.get<UserListItem>(`/users/${id}`, { signal }),

  /** Suggests the next available employee code (e.g. EMP004) */
  getNextEmployeeCode: (signal?: AbortSignal) =>
    api.get<{ code: string }>('/users/next-employee-code', { signal }),

  create: (dto: CreateUserDto, avatarFile?: File | null) => {
    const body = avatarFile ? toBody(dto, [avatarFile], 'avatar') : dto;
    return api.post<UserListItem>('/users', body);
  },

  update: (id: number | string, dto: UpdateUserDto, avatarFile?: File | null) => {
    const body = avatarFile ? toBody(dto, [avatarFile], 'avatar') : dto;
    return api.patch<UserListItem>(`/users/${id}`, body);
  },

  updateStatus: (id: number | string, dto: UpdateUserStatusDto) =>
    api.patch<UserListItem>(`/users/${id}/status`, dto),

  /** 422 USER_HAS_DATA if the account has operational records */
  remove: (id: number | string) => api.delete<void>(`/users/${id}`),

  resetPassword: (id: number | string, dto: ResetPasswordDto) =>
    api.post<ResetPasswordResponse>(`/users/${id}/reset-password`, dto),

  assignRole: (
    id: number | string,
    roleId: number | string,
    positionId?: number | null,
  ) =>
    api.post<{ success: boolean; message: string; positionCleared?: boolean }>(
      `/users/${id}/roles`,
      positionId !== undefined ? { roleId, positionId } : { roleId },
    ),

  unassignRole: (id: number | string, roleId: number | string) =>
    api.delete(`/users/${id}/roles/${roleId}`),

  roleOptions: (signal?: AbortSignal) =>
    api.get<UserRole[]>('/users/roles', { signal }),

  /** Technician specialties (GET /admin/technicians/:id/specialties) */
  getTechnicianSpecialties: (userId: number | string, signal?: AbortSignal) =>
    fetchTechnicianSpecialties(api.get, userId, signal),

  /** Legacy / direct update specialties (PUT /admin/technicians/:id/specialties) */
  updateTechnicianSpecialties: (userId: number | string, categoryIds: string[]) =>
    api.put<{
      specialties?: Array<{
        category_id: string | number;
        category_name?: string;
      }>;
    }>(`/admin/technicians/${userId}/specialties`, {
      category_ids: categoryIds,
    }),
};

export const positionsApi = {
  /** Unpaginated, sorted A-Z by backend, filterable by role / roleId */
  list: (
    params?: { role?: string; roleId?: number },
    signal?: AbortSignal,
  ) => api.get<Position[]>('/users/positions', { params, signal }),

  create: (dto: CreatePositionDto) =>
    api.post<Position>('/users/positions', dto),

  update: (id: number, dto: UpdatePositionDto) =>
    api.patch<Position>(`/users/positions/${id}`, dto),

  /** 422 POSITION_IN_USE if users still hold this position */
  remove: (id: number) => api.delete<void>(`/users/positions/${id}`),
};
