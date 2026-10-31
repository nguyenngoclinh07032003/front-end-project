import { api } from '@/lib/axios.config';
import type {
  CreateRoleDto,
  PermissionItem,
  RoleDetail,
  RoleItem,
  UpdateRoleDto,
  UpdateRolePermissionsDto,
} from '../types';

/** Pure HTTP layer for roles & permissions — the only place that knows these URLs. */
export const rolesApi = {
  list: (signal?: AbortSignal) => api.get<RoleItem[]>('/roles', { signal }),

  detail: (id: number, signal?: AbortSignal) =>
    api.get<RoleDetail>(`/roles/${id}`, { signal }),

  /** Every permission available in the system */
  permissions: (signal?: AbortSignal) =>
    api.get<PermissionItem[]>('/roles/permissions', { signal }),

  /** 409 DUPLICATE_RESOURCE if the key is taken */
  create: (dto: CreateRoleDto) => api.post<RoleDetail>('/roles', dto),

  /** 422 ROLE_IS_SYSTEM for system roles */
  update: (id: number, dto: UpdateRoleDto) =>
    api.patch<RoleDetail>(`/roles/${id}`, dto),

  /** 422 ROLE_HAS_USERS / ROLE_IS_SYSTEM */
  remove: (id: number) => api.delete<void>(`/roles/${id}`),

  /** Replaces the full permission set. 422 ROLE_SELF_LOCKOUT / ROLE_IS_SYSTEM */
  updatePermissions: (id: number, dto: UpdateRolePermissionsDto) =>
    api.put<RoleDetail>(`/roles/${id}/permissions`, dto),
};
