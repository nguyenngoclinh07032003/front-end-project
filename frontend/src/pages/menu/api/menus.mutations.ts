import { useMutation } from '@tanstack/react-query';
import { LOCAL_ERROR_META, useInvalidate } from '@/hooks/use-invalidate';
import { queryKeys } from '@/lib/query-keys';
import type { CreateMenuItemDto, UpdateMenuItemDto } from '../types';
import { menusApi, type MenuOrderItem } from './menus.api';

/*
 * Dependency map:
 * - menus.all → admin tree + sidebar (['menus','sidebar',...]) + permission options
 *
 * The menu page renders its own error toasts → LOCAL_ERROR_META.
 */

export function useCreateMenuItem() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (dto: CreateMenuItemDto) => menusApi.create(dto),
    onSuccess: () => invalidate(queryKeys.menus.all),
    meta: LOCAL_ERROR_META,
  });
}

export function useUpdateMenuItem() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: UpdateMenuItemDto | { isActive: boolean } }) =>
      menusApi.update(id, dto),
    onSuccess: () => invalidate(queryKeys.menus.all),
    meta: LOCAL_ERROR_META,
  });
}

export function useReorderMenu() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (items: MenuOrderItem[]) => menusApi.reorder(items),
    // onSettled: on a rejected drop the tree must snap back to server order
    onSettled: () => invalidate(queryKeys.menus.all),
    meta: LOCAL_ERROR_META,
  });
}

export function useDeleteMenuItem() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (id: number) => menusApi.remove(id),
    onSettled: () => invalidate(queryKeys.menus.all),
    meta: LOCAL_ERROR_META,
  });
}
