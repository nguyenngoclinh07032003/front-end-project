import { useQuery } from '@tanstack/react-query';
import { DEFAULT_QUERY_OPTIONS } from '@/hooks/use-api-query';
import { fetchAllUsers } from '@/lib/fetch-all-pages';
import { queryKeys } from '@/lib/query-keys';

export interface UserOption {
  id: number;
  fullName: string;
  username: string;
  employeeCode?: string | null;
  isActive?: boolean;
}

const EMPTY: UserOption[] = [];

/**
 * Shared user list for dropdowns & filters (includes locked/inactive users).
 * One cache entry for the whole app instead of each screen fetching `/users` under its own key.
 * Tải đủ mọi trang (backend giới hạn 100 dòng/trang) thay vì cắt ở 100 người.
 */
export function useUserOptions(options: { enabled?: boolean } = {}) {
  const query = useQuery({
    queryKey: queryKeys.users.options(),
    queryFn: ({ signal }) =>
      fetchAllUsers<UserOption>(
        { order: 'asc', sortBy: 'fullName' },
        { signal },
      ),
    ...DEFAULT_QUERY_OPTIONS,
    staleTime: 5 * 60 * 1000,
    enabled: options.enabled ?? true,
  });

  return { ...query, users: query.data ?? EMPTY };
}
