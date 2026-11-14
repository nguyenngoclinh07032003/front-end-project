import { useEffect } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { DEFAULT_QUERY_OPTIONS } from '@/hooks/use-api-query';
import { queryKeys } from '@/lib/query-keys';
import { hrmss } from '@/lib/axios.config';
import { StaffListSchema } from '@/schemas/resource.schemas';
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
        StaffListSchema.parse(
          await hrmss.get('/users', { params: next }),
        ),
      staleTime: 30_000,
    });
  }, [result.data, query, qc]);

  return result;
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

export interface TechnicianSpecialtyItem {
  category_id: string;
  category_name?: string;
}

/** Technician specialties (GET /admin/technicians/:id/specialties) */
export function useTechnicianSpecialties(
  userId: number | undefined,
  options: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: queryKeys.users.specialties(userId ?? 0),
    queryFn: async ({ signal }) => {
      try {
        const res = await usersApi.getTechnicianSpecialties(userId as number, signal);
        const data = (res as any)?.data || res;
        const list = Array.isArray(data?.specialties)
          ? data.specialties
          : Array.isArray(data)
            ? data
            : [];
        return list.map((item: any) => ({
          category_id: String(item.category_id ?? item.categoryId ?? item.id),
          category_name: item.category_name ?? item.categoryName ?? '',
        })) as TechnicianSpecialtyItem[];
      } catch (err) {
        console.warn('Could not fetch technician specialties from backend', err);
        return [] as TechnicianSpecialtyItem[];
      }
    },
    ...DEFAULT_QUERY_OPTIONS,
    staleTime: 60_000,
    enabled: Boolean((options.enabled ?? true) && userId != null),
  });
}
