import { hrmss } from '@/lib/axios.config';
import {
  MenuAdminNode,
  MenuAdminRow,
  MenuAdminRowSchema,
  MenuAdminTreeSchema,
  MenuPermissionOption,
  MenuPermissionOptionSchema,
} from '@/schemas/menu.schemas';
import { z } from 'zod';

export interface MenuOrderItem {
  id: string | number;
  parentId: string | number | null;
  sortOrder: number;
}

export interface MenuPayload {
  menu_key?: string;
  type?: 'item' | 'heading' | 'separator';
  title?: string | null;
  path?: string | null;
  icon?: string | null;
  permission_id?: string | null;
  parent_id?: string | null;
  sort_order?: number;
  is_active?: boolean;
  is_external?: boolean;
  is_collapse?: boolean;
  collapse_title?: string | null;
  expand_title?: string | null;
}

/** Pure HTTP layer for menu administration using backend contract. */
export const menusApi = {
  adminTree: async (signal?: AbortSignal): Promise<MenuAdminNode[]> => {
    const raw = await hrmss.get<unknown>('/menu/admin', { signal });
    return MenuAdminTreeSchema.parse(raw);
  },

  detail: async (
    id: string | number,
    signal?: AbortSignal,
  ): Promise<MenuAdminRow> => {
    const raw = await hrmss.get<unknown>(`/menu/admin/${id}`, { signal });
    return MenuAdminRowSchema.parse(raw);
  },

  permissions: async (
    signal?: AbortSignal,
  ): Promise<MenuPermissionOption[]> => {
    const raw = await hrmss.get<unknown>('/menu/admin/permissions', { signal });
    return z.array(MenuPermissionOptionSchema).parse(raw);
  },

  create: async (dto: MenuPayload): Promise<MenuAdminRow> => {
    const raw = await hrmss.post<unknown>('/menu/admin', dto);
    return MenuAdminRowSchema.parse(raw);
  },

  update: async (
    id: string | number,
    dto: MenuPayload,
  ): Promise<MenuAdminRow> => {
    const raw = await hrmss.patch<unknown>(`/menu/admin/${id}`, dto);
    return MenuAdminRowSchema.parse(raw);
  },

  /** 422 MENU_TOO_DEEP / MENU_CYCLE */
  reorder: async (items: MenuOrderItem[]): Promise<{ updated: number }> => {
    const payload = {
      items: items.map((i) => ({
        id: String(i.id),
        parent_id: i.parentId != null ? String(i.parentId) : null,
        sort_order: i.sortOrder,
      })),
    };
    return await hrmss.patch<{ updated: number }>('/menu/admin/order', payload);
  },

  /** 422 MENU_HAS_CHILDREN */
  remove: async (
    id: string | number,
  ): Promise<{ menu_id: string; deleted: boolean }> => {
    return await hrmss.delete<{ menu_id: string; deleted: boolean }>(
      `/menu/admin/${id}`,
    );
  },
};
