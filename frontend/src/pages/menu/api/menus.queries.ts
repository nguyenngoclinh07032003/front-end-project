import { useQuery } from '@tanstack/react-query';
import { DEFAULT_QUERY_OPTIONS } from '@/hooks/use-api-query';
import { queryKeys } from '@/lib/query-keys';
import { menusApi } from './menus.api';

export function useAdminMenuTree() {
  return useQuery({
    queryKey: queryKeys.menus.list({ scope: 'admin' }),
    queryFn: ({ signal }) => menusApi.adminTree(signal),
    ...DEFAULT_QUERY_OPTIONS,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
}

export function useMenuPermissionOptions() {
  return useQuery({
    queryKey: queryKeys.menus.options(),
    queryFn: ({ signal }) => menusApi.permissions(signal),
    ...DEFAULT_QUERY_OPTIONS,
    staleTime: 10 * 60 * 1000,
    retry: false,
  });
}
