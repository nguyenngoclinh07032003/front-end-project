import { useMemo } from 'react';
import { useApiQuery } from '@/hooks/use-api-query';
import { queryKeys } from '@/lib/query-keys';

export interface UserOption {
  id: number;
  fullName: string;
  username: string;
  employeeCode?: string | null;
  isActive?: boolean;
}

type UsersResponse =
  | UserOption[]
  | { items?: UserOption[]; data?: UserOption[] };

/**
 * Shared user list for dropdowns & filters (includes locked/inactive users).
 * One cache entry for the whole app instead of each screen fetching `/users` under its own key.
 */
export function useUserOptions(options: { enabled?: boolean } = {}) {
  const query = useApiQuery<UsersResponse>(queryKeys.users.options(), '/users', {
    params: { limit: 100, order: 'asc', sortBy: 'fullName' },
    staleTime: 5 * 60 * 1000,
    enabled: options.enabled ?? true,
  });

  const users = useMemo<UserOption[]>(() => {
    const data = query.data;
    if (!data) return [];
    if (Array.isArray(data)) return data;
    return data.items || data.data || [];
  }, [query.data]);

  return { ...query, users };
}
