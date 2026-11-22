import {
  keepPreviousData,
  useMutation,
  useQuery,
} from '@tanstack/react-query';
// eslint-disable-next-line no-restricted-imports
import { api } from '@/lib/axios.config';
import { DEFAULT_QUERY_OPTIONS } from '@/hooks/use-api-query';
import { LOCAL_ERROR_META, useInvalidate } from '@/hooks/use-invalidate';
import { queryKeys } from '@/lib/query-keys';
import type {
  CreateShopCustomerDto,
  ShopCustomer,
  ShopCustomerListParams,
  ShopCustomerListResponse,
  UpdateShopCustomerDto,
} from './types';

export const shopCustomersApi = {
  list: (params: ShopCustomerListParams, signal?: AbortSignal) =>
    api.get<ShopCustomerListResponse>('/customers', { params, signal }),
  detail: (id: number, signal?: AbortSignal) =>
    api.get<ShopCustomer>(`/customers/${id}`, { signal }),
  /** 409 DUPLICATE_RESOURCE when phone already used. */
  create: (dto: CreateShopCustomerDto) =>
    api.post<ShopCustomer>('/customers', dto),
  update: (id: number, dto: UpdateShopCustomerDto) =>
    api.patch<ShopCustomer>(`/customers/${id}`, dto),
  /** 422 CUSTOMER_IN_USE when still holding slots. */
  remove: (id: number) => api.delete<void>(`/customers/${id}`),
};

export function useShopCustomers(
  params: ShopCustomerListParams,
  options: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: queryKeys.shopCustomers.list(params),
    queryFn: ({ signal }) => shopCustomersApi.list(params, signal),
    ...DEFAULT_QUERY_OPTIONS,
    placeholderData: keepPreviousData,
    staleTime: 0,
    enabled: options.enabled ?? true,
  });
}

// Customer names are embedded in GPT slots → refresh accounts too.
const customerChange = () => [
  queryKeys.shopCustomers.all,
  queryKeys.gptAccounts.all,
];

export function useCreateShopCustomer() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (dto: CreateShopCustomerDto) => shopCustomersApi.create(dto),
    onSuccess: () => invalidate(queryKeys.shopCustomers.all),
    meta: LOCAL_ERROR_META,
  });
}

export function useUpdateShopCustomer() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: UpdateShopCustomerDto }) =>
      shopCustomersApi.update(id, dto),
    onSuccess: () => invalidate(...customerChange()),
    meta: LOCAL_ERROR_META,
  });
}

export function useDeleteShopCustomer() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (id: number) => shopCustomersApi.remove(id),
    onSuccess: () => invalidate(...customerChange()),
    meta: LOCAL_ERROR_META,
  });
}
