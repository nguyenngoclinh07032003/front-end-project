import { useQuery } from '@tanstack/react-query';
import { DEFAULT_QUERY_OPTIONS } from '@/hooks/use-api-query';
import { queryKeys } from '@/lib/query-keys';
import { rolesApi } from './roles.api';

const FIVE_MINUTES = 5 * 60 * 1000;
const TEN_MINUTES = 10 * 60 * 1000;

export function useRoles(options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: queryKeys.roles.list(),
    queryFn: ({ signal }) => rolesApi.list(signal),
    ...DEFAULT_QUERY_OPTIONS,
    staleTime: FIVE_MINUTES,
    enabled: options.enabled ?? true,
  });
}

/** System permission catalogue — rarely changes */
export function useRolePermissions(options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: queryKeys.roles.permissions(),
    queryFn: ({ signal }) => rolesApi.permissions(signal),
    ...DEFAULT_QUERY_OPTIONS,
    staleTime: TEN_MINUTES,
    enabled: options.enabled ?? true,
  });
}

export function useRoleDetail(
  id: number | null,
  options: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: queryKeys.roles.detail(id ?? 0),
    queryFn: ({ signal }) => rolesApi.detail(id as number, signal),
    ...DEFAULT_QUERY_OPTIONS,
    staleTime: FIVE_MINUTES,
    enabled: (options.enabled ?? true) && id !== null,
  });
}
