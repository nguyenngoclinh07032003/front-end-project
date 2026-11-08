import { api } from '@/lib/axios.config';
import {
  adminServicesSchema,
  categoriesSchema,
  categoryDetailSchema,
  parseServiceCatalog,
  serviceDetailSchema,
} from './services-response';

export interface CategoryInput {
  type_icon?: string | null;
  color_icon?: string | null;
  category_name: string;
  description: string | null;
  is_active: boolean;
}
export interface ServiceInput {
  category_id: string;
  service_name: string;
  description: string | null;
  base_price: string;
  is_active: boolean;
}
export const servicesApi = {
  list: async (signal?: AbortSignal) =>
    parseServiceCatalog(await api.get<unknown>('/services', { signal })),
  adminList: async (
    page: number,
    filters: { search?: string; category_id?: string; limit?: number },
    signal?: AbortSignal,
  ) =>
    adminServicesSchema.parse(
      await api.get<unknown>('/admin/services', {
        signal,
        params: { page, limit: 20, ...filters },
      }),
    ).data,
  detail: async (id: string | number) =>
    serviceDetailSchema.parse(await api.get<unknown>('/admin/services/' + id))
      .data.service,
  save: (body: ServiceInput, id?: string | number) =>
    id === undefined
      ? api.post('/admin/services', {
          ...body,
          description: body.description ?? undefined,
        })
      : api.patch('/admin/services/' + id, body),
  status: (id: string | number, is_active: boolean) =>
    api.patch('/admin/services/' + id + '/status', { is_active }),
  categories: async (signal?: AbortSignal) => {
    const items = [];
    for (let page = 1; ; page++) {
      const result = categoriesSchema.parse(
        await api.get<unknown>('/admin/service-categories', {
          signal,
          params: { page, limit: 100 },
        }),
      ).data;
      items.push(...result.items);
      if (page >= result.pagination.totalPages) return items;
    }
  },
  categoryDetail: async (id: string | number) =>
    categoryDetailSchema.parse(
      await api.get<unknown>('/admin/service-categories/' + id),
    ).data.category,
  saveCategory: (body: CategoryInput, id?: string | number) =>
    id === undefined
      ? api.post('/admin/service-categories', {
          ...body,
          description: body.description ?? undefined,
        })
      : api.patch('/admin/service-categories/' + id, body),
  categoryStatus: (id: string | number, is_active: boolean) =>
    api.patch('/admin/service-categories/' + id + '/status', {
      is_active,
    }),
};
