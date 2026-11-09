import { useAuth } from '@/auth/context/auth-context';
import { MenuTreeSchema } from '@/schemas/menu.schemas';
import { useQuery } from '@tanstack/react-query';
import { hrmss } from '@/lib/axios.config';
import { queryKeys } from '@/lib/query-keys';

export function useDynamicMenu() {
  const { user } = useAuth();
  const userId = user?.id ?? 'guest';

  const query = useQuery({
    queryKey: queryKeys.menus.sidebar(userId, '/menu'),
    queryFn: async ({ signal }) =>
      MenuTreeSchema.parse(await hrmss.get('/menu', { signal })),
    enabled: Boolean(user),
    staleTime: 60_000,
    gcTime: 15 * 60_000,
    refetchOnWindowFocus: true,
  });

  return {
    ...query,
    menuItems: query.data ?? [],
  };
}
