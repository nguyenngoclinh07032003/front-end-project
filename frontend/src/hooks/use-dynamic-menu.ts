import { useAuth } from '@/auth/context/auth-context';
import { MenuTreeSchema, type MenuNode } from '@/schemas/menu.schemas';
import { useQuery } from '@tanstack/react-query';
import { hrmss } from '@/lib/axios.config';
import { queryKeys } from '@/lib/query-keys';

export function useDynamicMenu() {
  const { user } = useAuth();
  const userId = user?.id ?? 'guest';
  const isEnabled = import.meta.env.VITE_MENU_API_ENABLED === 'true';

  const query = useQuery({
    queryKey: queryKeys.menus.sidebar(userId, '/menu'),
    queryFn: async ({ signal }) => {
      const raw = await hrmss.get<unknown>('/menu', { signal });
      const parsed = MenuTreeSchema.safeParse(raw);
      if (parsed.success) {
        return parsed.data;
      }
      console.warn('MenuTreeSchema parsing warning:', parsed.error.issues, raw);
      if (Array.isArray(raw)) {
        return raw as unknown as MenuNode[];
      }
      return [];
    },
    enabled: Boolean(user) && isEnabled,
    staleTime: 30_000,
    gcTime: 15 * 60_000,
    refetchOnWindowFocus: true,
  });

  return {
    ...query,
    menuItems: isEnabled ? (query.data ?? []) : [],
  };
}
