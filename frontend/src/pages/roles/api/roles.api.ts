import { api } from '@/lib/axios.config';
import type {
  CreateRoleDto,
  PermissionItem,
  RoleDetail,
  RoleItem,
  UpdateRoleDto,
  UpdateRolePermissionsDto,
} from '../types';
import { readRoleList, unwrapRoleResponse } from './roles-response';

/** Pure HTTP layer for roles & permissions — the only place that knows these URLs. */
export const rolesApi = {
  list: async (signal?: AbortSignal) =>
    readRoleList(
      await api.get<RoleItem[] | { data: RoleItem[] }>('/roles', { signal }),
    ),

  detail: (id: number, signal?: AbortSignal) =>
    api
      .get<RoleDetail | { data: RoleDetail }>(`/roles/${id}`, { signal })
      .then(unwrapRoleResponse),

  /** Every permission available in the system */
  permissions: async (signal?: AbortSignal) =>
    readRoleList(
      await api.get<PermissionItem[] | { data: PermissionItem[] }>(
        '/roles/permissions',
        { signal },
      ),
    ),

  /** 409 DUPLICATE_RESOURCE if the key is taken */
  create: (dto: CreateRoleDto) =>
    api
      .post<RoleDetail | { data: RoleDetail }>('/roles', dto)
      .then(unwrapRoleResponse),

  /** 422 ROLE_IS_SYSTEM for system roles */
  update: (id: number, dto: UpdateRoleDto) =>
    api
      .patch<RoleDetail | { data: RoleDetail }>(`/roles/${id}`, dto)
      .then(unwrapRoleResponse),

  /** 422 ROLE_HAS_USERS / ROLE_IS_SYSTEM */
  remove: (id: number) => api.delete<void>(`/roles/${id}`),

  /** Replaces the full permission set. 422 ROLE_SELF_LOCKOUT / ROLE_IS_SYSTEM */
  updatePermissions: (id: number, dto: UpdateRolePermissionsDto) =>
    api
      .put<RoleDetail | { data: RoleDetail }>(`/roles/${id}/permissions`, dto)
      .then(unwrapRoleResponse),
};
