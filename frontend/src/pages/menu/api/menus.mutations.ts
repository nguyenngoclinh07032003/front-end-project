import { useMutation, useQueryClient } from '@tanstack/react-query';
import { LOCAL_ERROR_META, useInvalidate } from '@/hooks/use-invalidate';
import { queryKeys } from '@/lib/query-keys';
import {
  MenuAdminNode,
  MenuAdminRow,
  MenuFormValues,
} from '@/schemas/menu.schemas';
import { menusApi, type MenuOrderItem, type MenuPayload } from './menus.api';

/** Helper map: Form values -> Backend snake_case payload */
export function toMenuPayload(form: MenuFormValues): MenuPayload {
  return {
    menu_key: form.menu_key,
    type: form.type,
    title: form.title,
    path: form.path,
    icon: form.icon,
    permission_id: form.permission_id,
    parent_id: form.parent_id,
    sort_order: form.sort_order,
    is_active: form.is_active,
    is_external: form.is_external,
    is_collapse: form.is_collapse,
  };
}

/** Helper map: Backend node -> Form values */
export function toMenuForm(row: MenuAdminNode | MenuAdminRow): MenuFormValues {
  return {
    menu_key: row.key,
    type: row.type,
    title: row.title,
    path: row.path,
    icon: row.icon,
    permission_id: row.permissionId,
    parent_id: row.parentId,
    sort_order: row.sortOrder,
    is_active: row.isActive,
    is_external: row.isExternal,
    is_collapse: row.isCollapse,
  };
}

export function useCreateMenuItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: MenuPayload) => menusApi.create(dto),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: queryKeys.menus.all });
      await qc.refetchQueries({ queryKey: queryKeys.menus.all });
    },
    meta: LOCAL_ERROR_META,
  });
}

export function useUpdateMenuItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      dto,
    }: {
      id: string | number;
      dto: MenuPayload;
    }) => menusApi.update(id, dto),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: queryKeys.menus.all });
      await qc.refetchQueries({ queryKey: queryKeys.menus.all });
    },
    meta: LOCAL_ERROR_META,
  });
}

export function useReorderMenu() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (items: MenuOrderItem[]) => menusApi.reorder(items),
    onMutate: async () => {
      await qc.cancelQueries({ queryKey: queryKeys.menus.list({ scope: 'admin' }) });
    },
    onSettled: async () => {
      await qc.invalidateQueries({ queryKey: queryKeys.menus.all });
      await qc.refetchQueries({ queryKey: queryKeys.menus.all });
    },
    meta: LOCAL_ERROR_META,
  });
}

export function useDeleteMenuItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string | number) => menusApi.remove(id),
    onSettled: async () => {
      await qc.invalidateQueries({ queryKey: queryKeys.menus.all });
      await qc.refetchQueries({ queryKey: queryKeys.menus.all });
    },
    meta: LOCAL_ERROR_META,
  });
}
