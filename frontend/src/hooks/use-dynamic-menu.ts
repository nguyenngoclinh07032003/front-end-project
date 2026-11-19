import { useAuth } from '@/auth/context/auth-context';
import { loadMenu, retryMenu } from '@/lib/menu-loader';
import { useQuery } from '@tanstack/react-query';
import { hrmss } from '@/lib/axios.config';
import { queryKeys } from '@/lib/query-keys';

export function useDynamicMenu() {
  const { user } = useAuth();
  const userId = user?.id ?? 'guest';

  const query = useQuery({
    queryKey: queryKeys.menus.sidebar(userId, '/menu'),
    queryFn: ({ signal }) => loadMenu(() => hrmss.get<unknown>('/menu', { signal })),
    enabled: Boolean(user),
    retry: retryMenu,
    staleTime: 30_000,
    gcTime: 15 * 60_000,
    refetchOnWindowFocus: true,
  });

  return {
    ...query,
    source: query.data?.source,
    menuItems: query.data?.source === 'dynamic' ? query.data.items : [],
  };
}
