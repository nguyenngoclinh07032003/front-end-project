import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import { servicesApi } from './services.api';

export function useServices(
  admin = false,
  page = 1,
  filters: { search?: string; category_id?: string } = {},
) {
  return useQuery({
    queryKey: queryKeys.services.list({ admin, page, ...filters }),
    queryFn: async ({ signal }) =>
      admin
        ? servicesApi.adminList(page, filters, signal)
        : servicesApi.list(signal).then((items) => ({
            items,
            pagination: {
              page: 1,
              limit: items.length,
              total: items.length,
              totalPages: 1,
            },
          })),
    staleTime: 60_000,
    retry: false,
    meta: { handleErrorLocally: true },
  });
}

export function useServiceCategories(enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.serviceCategories.list(),
    queryFn: ({ signal }) => servicesApi.categories(signal),
    enabled,
    staleTime: 60_000,
    retry: false,
    meta: { handleErrorLocally: true },
  });
}
