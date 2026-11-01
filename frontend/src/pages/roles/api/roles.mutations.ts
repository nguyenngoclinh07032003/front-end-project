import { useMutation, useQueryClient } from '@tanstack/react-query';
import { LOCAL_ERROR_META, useInvalidate } from '@/hooks/use-invalidate';
import { queryKeys } from '@/lib/query-keys';
import type { CreateRoleDto, UpdateRoleDto } from '../types';
import { rolesApi } from './roles.api';

/*
 * Dependency map:
 * - roles  → role list (counts), detail, dropdown options (`/users/roles`)
 * - users  → user rows display role names
 * - menus  → sidebar menu is filtered by permissions
 *
 * All role UIs render their own error message → LOCAL_ERROR_META.
 */

export function useCreateRole() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (dto: CreateRoleDto) => rolesApi.create(dto),
    onSuccess: () => invalidate(queryKeys.roles.all),
    meta: LOCAL_ERROR_META,
  });
}

export function useUpdateRole() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: UpdateRoleDto }) =>
      rolesApi.update(id, dto),
    onSuccess: () => invalidate(queryKeys.roles.all, queryKeys.users.all),
    meta: LOCAL_ERROR_META,
  });
}

export function useDeleteRole() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (id: number) => rolesApi.remove(id),
    // onSettled: a 404 means our list is stale as well
    onSettled: () => invalidate(queryKeys.roles.all, queryKeys.users.all),
    meta: LOCAL_ERROR_META,
  });
}

export function useUpdateRolePermissions() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, permissionIds }: { id: number; permissionIds: number[] }) =>
      rolesApi.updatePermissions(id, { permissionIds }),
    onSuccess: (updated, { id }) => {
      // Server returns the fresh detail → write it straight into the cache
      queryClient.setQueryData(queryKeys.roles.detail(id), updated);
      return invalidate(
        queryKeys.roles.lists(), // permission count badge
        queryKeys.menus.all, // sidebar visibility depends on permissions
      );
    },
    meta: LOCAL_ERROR_META,
  });
}
