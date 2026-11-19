import { useEffect } from 'react';
import { StaffListSchema } from '@/schemas/resource.schemas';
import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { hrmss } from '@/lib/axios.config';
import { queryKeys } from '@/lib/query-keys';
import { DEFAULT_QUERY_OPTIONS } from '@/hooks/use-api-query';
import type { UserFilterParams } from '../types';
import { positionsApi, usersApi } from './users.api';

const FIVE_MINUTES = 5 * 60 * 1000;

export function useUsers(params: UserFilterParams) {
  const qc = useQueryClient();
  const query = { ...params, type: (params.type ?? 'staff') as 'staff' };

  const result = useQuery({
    queryKey: queryKeys.users.list(query),
    queryFn: async ({ signal }) =>
      StaffListSchema.parse(
        await hrmss.get('/users', { params: query, signal }),
      ),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });

  useEffect(() => {
    if (!result.data?.meta?.hasNext) return;
    const next = {
      ...query,
      page: (query.page ?? 1) + 1,
      type: 'staff' as const,
    };
    void qc.prefetchQuery({
      queryKey: queryKeys.users.list(next),
      queryFn: async () =>
        StaffListSchema.parse(await hrmss.get('/users', { params: next })),
      staleTime: 30_000,
    });
  }, [result.data, query, qc]);

  return result;
}

/** Full user record (incl. `profile` when permitted). Errors are handled by the caller's fallback UI. */
export function useUserDetail(
  id: number | string | undefined,
  options: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: queryKeys.users.detail(id ?? 0),
    queryFn: ({ signal }) => usersApi.detail(id!, signal),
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
  paramsOrOptions?: {
    role?: string;
    roleId?: number;
    enabled?: boolean;
    staleTime?: number;
  },
  options: { enabled?: boolean; staleTime?: number } = {},
) {
  const isParams =
    paramsOrOptions &&
    ('role' in paramsOrOptions || 'roleId' in paramsOrOptions);
  const actualParams = isParams
    ? { role: paramsOrOptions.role, roleId: paramsOrOptions.roleId }
    : undefined;
  const actualOptions = isParams ? options : paramsOrOptions || options;

  return useQuery({
    queryKey: queryKeys.positions.list(actualParams || {}),
    queryFn: ({ signal }) => positionsApi.list(actualParams, signal),
    ...DEFAULT_QUERY_OPTIONS,
    staleTime: actualOptions.staleTime ?? FIVE_MINUTES,
    enabled: actualOptions.enabled ?? true,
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

export type { TechnicianSpecialtyItem } from './technician-specialties-client';

/** Errors remain query errors; an empty server list remains an empty list. */
export function useTechnicianSpecialties(
  userId: number | string | undefined,
  options: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: queryKeys.users.specialties(userId ?? 0),
    queryFn: ({ signal }) => usersApi.getTechnicianSpecialties(userId!, signal),
    ...DEFAULT_QUERY_OPTIONS,
    retry: false,
    meta: { handleErrorLocally: true },
    staleTime: 60_000,
    enabled: Boolean((options.enabled ?? true) && userId != null),
  });
}
