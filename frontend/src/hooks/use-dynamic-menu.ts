import { useMemo } from 'react';
import { useAuth } from '@/auth/context/auth-context';
import { MENU_SIDEBAR } from '@/config/menu.config';
import { MenuConfig } from '@/config/types';
import { filterMenuByAccess } from '@/lib/menu-access';
import { queryKeys } from '@/lib/query-keys';
import { useApiQuery } from './use-api-query';

/**
 * Sanitizes menu items from the backend API:
 * 1. Deduplicates / merges separate company/personal menu rows back into one entry:
 *    - /attendance/me and /attendance -> unified /attendance ('Bảng chấm công')
 *    - /violations/me and /violations -> unified /violations ('Vi phạm')
 * 2. Filters out temporary split rows (attendance_all, violations_all).
 */
function sanitizeMenuItems(items: MenuConfig): MenuConfig {
  return items
    .filter(
      (item) =>
        item.path !== '/service-categories' &&
        item.key !== 'service_categories',
    )
    .map((group) => {
      if (group.key === 'service_catalog' || group.path === '/services') {
        return {
          ...group,
          key: 'service_catalog',
          title: 'Danh mục Dịch vụ',
          path: '/services',
          children: undefined,
        };
      }
      if (!group.children || group.children.length === 0) return group;

      const seenPaths = new Set<string>();
      const cleanedChildren = group.children
        .filter((child) => {
          // Exclude redundant split rows from database
          if (
            child.key === 'attendance_all' ||
            child.key === 'violations_all'
          ) {
            return false;
          }
          return true;
        })
        .map((child) => {
          if (child.path === '/attendance/me') {
            return { ...child, path: '/attendance', title: 'Bảng chấm công' };
          }
          if (child.path === '/violations/me') {
            return { ...child, path: '/violations', title: 'Vi phạm' };
          }
          return child;
        })
        .filter((child) => {
          if (!child.path) return true;
          if (seenPaths.has(child.path)) return false;
          seenPaths.add(child.path);
          return true;
        });

      return { ...group, children: cleanedChildren };
    });
}

/**
 * Custom hook to fetch dynamic menu from Backend with TanStack Query caching
 *
 * Uses MENU_SIDEBAR by default. Set VITE_MENU_API_ENABLED=true only when
 * the backend provides GET /menu (or the configured endpoint).
 * Cache:
 * - Scoped by userId to prevent session bleed when switching users
 * - staleTime: 5 minutes
 * - gcTime: 15 minutes
 * Fallback: If backend endpoint is not yet available, falls back to MENU_SIDEBAR automatically.
 */
export function useDynamicMenu(endpoint: string = '/menu') {
  const { user, isAdmin, hasRole, can } = useAuth();
  const isManager = hasRole('MANAGER');
  const userId = user?.id ?? 'guest';
  const menuApiEnabled = import.meta.env.VITE_MENU_API_ENABLED === 'true';

  const query = useApiQuery<MenuConfig>(
    queryKeys.menus.sidebar(userId, endpoint),
    endpoint,
    {
      enabled: menuApiEnabled && Boolean(user),
      staleTime: 5 * 60 * 1000, // 5 minutes fresh
      gcTime: 15 * 60 * 1000, // 15 minutes in cache
      retry: false, // Don't retry if endpoint does not exist yet
    },
  );

  // Return API data if available, otherwise graceful fallback to local MENU_SIDEBAR
  const menuItems: MenuConfig = useMemo(() => {
    const rawItems =
      menuApiEnabled &&
      query.data &&
      Array.isArray(query.data) &&
      query.data.length > 0
        ? query.data
        : MENU_SIDEBAR;
    return filterMenuByAccess(
      sanitizeMenuItems(
        rawItems.filter(
          (item) => item.key !== 'attendance' && item.title !== 'Chấm công',
        ),
      ),
      { isAdmin, isManager, can },
    );
  }, [query.data, menuApiEnabled, isAdmin, isManager, can]);

  return {
    ...query,
    menuItems,
    isDynamic: Boolean(
      menuApiEnabled &&
      query.data &&
      Array.isArray(query.data) &&
      query.data.length > 0,
    ),
  };
}
