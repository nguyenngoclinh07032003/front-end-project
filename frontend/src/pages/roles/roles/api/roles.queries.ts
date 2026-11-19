import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import { rolesApi } from './roles.api';

export function useRoles(options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: queryKeys.roles.list(),
    queryFn: ({ signal }) => rolesApi.list(signal),
    staleTime: 60_000,
    enabled: options.enabled ?? true,
  });
}

/** System permission catalogue — rarely changes (migration only) */
export function useRolePermissions(options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: queryKeys.roles.permissions(),
    queryFn: ({ signal }) => rolesApi.permissions(signal),
    staleTime: Infinity,
    enabled: options.enabled ?? true,
  });
}

export function useRoleDetail(
  id: string | number | null,
  options: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: queryKeys.roles.detail(id ?? '0'),
    queryFn: ({ signal }) => rolesApi.detail(id as string, signal),
    staleTime: 60_000,
    enabled: (options.enabled ?? true) && id !== null,
  });
}
