import { useMutation } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import { LOCAL_ERROR_META, useInvalidate } from '@/hooks/use-invalidate';
import type {
  CreateUserDto,
  UpdateUserDto,
  UpdateUserStatusDto,
} from '../types';
import {
  positionsApi,
  usersApi,
  type CreatePositionDto,
  type UpdatePositionDto,
} from './users.api';

/*
 * Dependency map:
 * - users        → every user list / dropdown / detail
 * - positions    → positions carry `userCount`, so adding/removing/moving users changes them
 * - roles        → role pages may show member counts
 *
 * All user dialogs render their own error UI → LOCAL_ERROR_META (no global toast).
 */

export function useCreateUser() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (args: CreateUserDto | { dto: CreateUserDto; file?: File | null }) => {
      if ('dto' in args) {
        return usersApi.create(args.dto, args.file);
      }
      return usersApi.create(args);
    },
    onSuccess: () =>
      invalidate(
        queryKeys.users.all,
        queryKeys.positions.all,
        queryKeys.roles.all,
      ),
    meta: LOCAL_ERROR_META,
  });
}

export function useUpdateUser() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, dto, file }: { id: number; dto: UpdateUserDto; file?: File | null }) =>
      usersApi.update(id, dto, file),
    onSuccess: () =>
      invalidate(
        queryKeys.users.all,
        queryKeys.positions.all,
        queryKeys.accounts.all,
      ),
    meta: LOCAL_ERROR_META,
  });
}

export function useUpdateUserStatus() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: UpdateUserStatusDto }) =>
      usersApi.updateStatus(id, dto),
    onSuccess: () => invalidate(queryKeys.users.all, queryKeys.accounts.all),
    meta: LOCAL_ERROR_META,
  });
}

export function useDeleteUser() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (id: number) => usersApi.remove(id),
    onSuccess: () =>
      invalidate(
        queryKeys.users.all,
        queryKeys.positions.all,
        queryKeys.roles.all,
      ),
    meta: LOCAL_ERROR_META,
  });
}

export function useResetUserPassword() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, password }: { id: number; password: string }) =>
      usersApi.resetPassword(id, { password }),
    // mustChangePassword flag on the user row changes
    onSuccess: () => invalidate(queryKeys.users.all),
    meta: LOCAL_ERROR_META,
  });
}

/** Applies a role diff (adds first, then removals) as one logical operation. */
export function useUpdateUserRoles() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async ({
      userId,
      addRoleIds,
      removeRoleIds,
      positionId,
    }: {
      userId: number;
      addRoleIds: number[];
      removeRoleIds: number[];
      positionId?: number | null;
    }) => {
      let anyPositionCleared = false;
      for (const roleId of addRoleIds) {
        const res = await usersApi.assignRole(userId, roleId, positionId);
        if (res?.positionCleared) {
          anyPositionCleared = true;
        }
      }
      for (const roleId of removeRoleIds) {
        await usersApi.unassignRole(userId, roleId);
      }
      return { positionCleared: anyPositionCleared };
    },
    // onSettled: a partial failure still changed some roles
    onSettled: () =>
      invalidate(
        queryKeys.users.all,
        queryKeys.roles.all,
        queryKeys.positions.all,
      ),
    meta: LOCAL_ERROR_META,
  });
}

// ---------------------------------------------------------------------------
// Positions
// ---------------------------------------------------------------------------

export function useCreatePosition() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (dto: CreatePositionDto) => positionsApi.create(dto),
    onSuccess: () => invalidate(queryKeys.positions.all),
    meta: LOCAL_ERROR_META,
  });
}

export function useUpdatePosition() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: UpdatePositionDto }) =>
      positionsApi.update(id, dto),
    // user rows display the position name
    onSuccess: () => invalidate(queryKeys.positions.all, queryKeys.users.all),
    meta: LOCAL_ERROR_META,
  });
}

export function useDeletePosition() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (id: number) => positionsApi.remove(id),
    onSettled: () => invalidate(queryKeys.positions.all, queryKeys.users.all),
    meta: LOCAL_ERROR_META,
  });
}
