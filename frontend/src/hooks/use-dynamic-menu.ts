import { useMemo } from 'react';
import { useAuth } from '@/auth/context/auth-context';
import { MenuTreeSchema } from '@/schemas/menu.schemas';
import { useQuery } from '@tanstack/react-query';
import { MENU_SIDEBAR } from '@/config/menu.config';
import { hrmss } from '@/lib/axios.config';
import { filterMenuByAccess } from '@/lib/menu-access';
import { queryKeys } from '@/lib/query-keys';

export function useDynamicMenu() {
  const { user, isAdmin, hasRole, can } = useAuth();
  const userId = user?.id ?? 'guest';
  const menuApiEnabled = import.meta.env.VITE_MENU_API_ENABLED === 'true';
  const isManager = hasRole('MANAGER');
  const query = useQuery({
    queryKey: queryKeys.menus.sidebar(userId, '/menu'),
    queryFn: async ({ signal }) =>
      MenuTreeSchema.parse(await hrmss.get('/menu', { signal })),
    enabled: menuApiEnabled && Boolean(user),
    staleTime: 5 * 60_000,
    gcTime: 15 * 60_000,
    retry: false,
    refetchOnWindowFocus: false,
    meta: { handleErrorLocally: true },
  });

  const isDynamic = menuApiEnabled && query.isSuccess;
  const menuItems = useMemo(
    () =>
      filterMenuByAccess(isDynamic ? (query.data ?? []) : MENU_SIDEBAR, {
        isAdmin,
        isManager,
        can,
      }),
    [isDynamic, query.data, isAdmin, isManager, can],
  );
  return {
    ...query,
    menuItems,
    isLoading: menuApiEnabled && query.isLoading,
    // A remote menu failure must not hide the usable local menu.
    isError: false,
    error: null,
    menuApiError: query.error,
    isDynamic,
  };
}
