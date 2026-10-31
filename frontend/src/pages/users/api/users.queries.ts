import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { DEFAULT_QUERY_OPTIONS } from '@/hooks/use-api-query';
import { queryKeys } from '@/lib/query-keys';
import type { UserFilterParams } from '../types';
import { positionsApi, usersApi } from './users.api';

const FIVE_MINUTES = 5 * 60 * 1000;

export function useUsers(params: UserFilterParams) {
  return useQuery({
    queryKey: queryKeys.users.list(params),
    queryFn: ({ signal }) => usersApi.list(params, signal),
    ...DEFAULT_QUERY_OPTIONS,
    placeholderData: keepPreviousData,
    staleTime: 0,
  });
}

/** Full user record (incl. `profile` when permitted). Errors are handled by the caller's fallback UI. */
export function useUserDetail(
  id: number | undefined,
  options: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: queryKeys.users.detail(id ?? 0),
    queryFn: ({ signal }) => usersApi.detail(id as number, signal),
    ...DEFAULT_QUERY_OPTIONS,
    staleTime: 0,
    enabled: (options.enabled ?? true) && id != null,
    meta: { handleErrorLocally: true },
  });
}

/** Roles assignable to users (GET /users/roles) */
export function useRoleOptions(options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: queryKeys.roles.options(),
    queryFn: ({ signal }) => usersApi.roleOptions(signal),
    ...DEFAULT_QUERY_OPTIONS,
    staleTime: FIVE_MINUTES,
    enabled: options.enabled ?? true,
  });
}

export function usePositions(
  options: { enabled?: boolean; staleTime?: number } = {},
) {
  return useQuery({
    queryKey: queryKeys.positions.list(),
    queryFn: ({ signal }) => positionsApi.list(signal),
    ...DEFAULT_QUERY_OPTIONS,
    staleTime: options.staleTime ?? FIVE_MINUTES,
    enabled: options.enabled ?? true,
  });
}

/** Suggested next employee code (GET /users/next-employee-code) */
export function useNextEmployeeCode(options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: queryKeys.users.nextEmployeeCode(),
    queryFn: ({ signal }) => usersApi.getNextEmployeeCode(signal),
    enabled: options.enabled ?? true,
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
}
