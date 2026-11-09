import { hrmss } from '@/lib/axios.config';
import {
  PermissionSchema,
  RoleSchema,
  type CreateRoleFormValues,
  type Permission,
  type Role,
  type UpdateRoleFormValues,
} from '@/schemas/role.schemas';
import { z } from 'zod';

/** Pure HTTP layer for roles & permissions using backend contract */
export const rolesApi = {
  list: async (signal?: AbortSignal): Promise<Role[]> => {
    const raw = await hrmss.get<unknown>('/roles', { signal });
    return z.array(RoleSchema).parse(raw);
  },

  detail: async (id: string | number, signal?: AbortSignal): Promise<Role> => {
    const raw = await hrmss.get<unknown>(`/roles/${id}`, { signal });
    return RoleSchema.parse(raw);
  },

  /** Every permission available in the system: GET /permissions */
  permissions: async (signal?: AbortSignal): Promise<Permission[]> => {
    const raw = await hrmss.get<unknown>('/permissions', { signal });
    return z.array(PermissionSchema).parse(raw);
  },

  /** 409 ROLE_CODE_EXISTS */
  create: async (dto: CreateRoleFormValues): Promise<Role> => {
    const raw = await hrmss.post<unknown>('/roles', dto);
    return RoleSchema.parse(raw);
  },

  /** 409 ROLE_IS_SYSTEM for system roles */
  update: async (
    id: string | number,
    dto: UpdateRoleFormValues,
  ): Promise<Role> => {
    const raw = await hrmss.patch<unknown>(`/roles/${id}`, dto);
    return RoleSchema.parse(raw);
  },

  /** 409 ROLE_IS_SYSTEM / ROLE_HAS_USERS */
  remove: async (id: string | number): Promise<{ role_id: string; deleted: boolean }> => {
    return await hrmss.delete<{ role_id: string; deleted: boolean }>(
      `/roles/${id}`,
    );
  },

  /** Replaces the full permission set. 409 ROLE_SELF_LOCKOUT / ROLE_PERMISSIONS_LOCKED */
  updatePermissions: async (
    id: string | number,
    permissionIds: string[],
  ): Promise<Role> => {
    const raw = await hrmss.put<unknown>(`/roles/${id}/permissions`, {
      permission_ids: permissionIds,
    });
    return RoleSchema.parse(raw);
  },
};
