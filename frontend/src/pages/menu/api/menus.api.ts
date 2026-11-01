import { api } from '@/lib/axios.config';
import type {
  AdminMenuItem,
  CreateMenuItemDto,
  PermissionOption,
  UpdateMenuItemDto,
} from '../types';

export interface MenuOrderItem {
  id: number;
  parentId: number | null;
  sortOrder: number;
}

/** Pure HTTP layer for menu administration. */
export const menusApi = {
  adminTree: (signal?: AbortSignal) =>
    api.get<AdminMenuItem[]>('/menu/admin', { signal }),

  permissions: (signal?: AbortSignal) =>
    api.get<PermissionOption[]>('/menu/admin/permissions', { signal }),

  create: (dto: CreateMenuItemDto) => api.post<AdminMenuItem>('/menu/admin', dto),

  update: (id: number, dto: UpdateMenuItemDto | { isActive: boolean }) =>
    api.patch<AdminMenuItem>(`/menu/admin/${id}`, dto),

  /** 422 MENU_TOO_DEEP / MENU_CYCLE */
  reorder: (items: MenuOrderItem[]) => api.patch<void>('/menu/admin/order', { items }),

  /** 422 MENU_HAS_CHILDREN */
  remove: (id: number) => api.delete<void>(`/menu/admin/${id}`),
};
