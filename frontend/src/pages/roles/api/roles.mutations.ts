import { useMutation, useQueryClient } from '@tanstack/react-query';
import { LOCAL_ERROR_META, useInvalidate } from '@/hooks/use-invalidate';
import { queryKeys } from '@/lib/query-keys';
import {
  type CreateRoleFormValues,
  type Role,
  type UpdateRoleFormValues,
} from '@/schemas/role.schemas';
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
    mutationFn: ({ id, dto }: { id: string | number; dto: UpdateRoleFormValues }) =>
      rolesApi.update(id, dto),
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

/** Optimistic mutation for role permissions matrix */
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

    onMutate: async ({ roleId, permissionIds }) => {
      const idStr = String(roleId);
      await qc.cancelQueries({ queryKey: queryKeys.roles.list() });
      const previous = qc.getQueryData<Role[]>(queryKeys.roles.list());

      qc.setQueryData<Role[]>(queryKeys.roles.list(), (roles) =>
        roles?.map((r) =>
          r.id === idStr ? { ...r, permission_ids: permissionIds } : r,
        ),
      );

      return { previous };
    },

    onError: (_e, _v, ctx) => {
      if (ctx?.previous) {
        qc.setQueryData(queryKeys.roles.list(), ctx.previous);
      }
    },

    onSuccess: (role) => {
      qc.setQueryData(queryKeys.roles.detail(role.id), role);
    },

    onSettled: () => {
      invalidate(queryKeys.roles.all, queryKeys.auth.me(), queryKeys.menus.all);
    },
  });
}

// Alias for backward compatibility
export const useUpdateRolePermissions = useSetRolePermissionsMutation;
