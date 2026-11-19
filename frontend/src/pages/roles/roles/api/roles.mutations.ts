import {
  type CreateRoleFormValues,
  type UpdateRoleFormValues,
} from '@/schemas/role.schemas';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import { LOCAL_ERROR_META, useInvalidate } from '@/hooks/use-invalidate';
import { rolesApi } from './roles.api';

export function useCreateRole() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (dto: CreateRoleFormValues) => rolesApi.create(dto),
    onSuccess: () => invalidate(queryKeys.roles.all),
    meta: LOCAL_ERROR_META,
  });
}

export function useUpdateRole() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({
      id,
      dto,
    }: {
      id: string | number;
      dto: UpdateRoleFormValues;
    }) => rolesApi.update(id, dto),
    onSuccess: () => invalidate(queryKeys.roles.all, queryKeys.users.all),
    meta: LOCAL_ERROR_META,
  });
}

export function useDeleteRole() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (id: string | number) => rolesApi.remove(id),
    onSettled: () => invalidate(queryKeys.roles.all, queryKeys.users.all),
    meta: LOCAL_ERROR_META,
  });
}

/** Publish server-confirmed role permissions to the cache. */
export function useSetRolePermissionsMutation() {
  const qc = useQueryClient();
  const invalidate = useInvalidate();

  return useMutation({
    mutationFn: async ({
      roleId,
      permissionIds,
    }: {
      roleId: string | number;
      permissionIds: string[];
    }) => rolesApi.updatePermissions(roleId, permissionIds),

    onSuccess: (role) => {
      qc.setQueryData(queryKeys.roles.detail(role.id), role);
      qc.setQueryData<import('@/schemas/role.schemas').Role[]>(
        queryKeys.roles.list(),
        (roles) =>
          roles?.map((r) => (String(r.id) === String(role.id) ? role : r)),
      );
    },

    onSettled: () => {
      return invalidate(
        queryKeys.roles.all,
        queryKeys.auth.me(),
        queryKeys.menus.all,
      );
    },
  });
}

// Alias for backward compatibility
export const useUpdateRolePermissions = useSetRolePermissionsMutation;
