import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { DEFAULT_QUERY_OPTIONS } from '@/hooks/use-api-query';
import { queryKeys } from '@/lib/query-keys';
import { customerAccountsApi, customerOrdersApi } from './customer-orders.api';

/** Paginated customer orders — NO POLLING */
export function useCustomerOrders(params: Record<string, unknown>) {
  return useQuery({
    queryKey: queryKeys.customerOrders.list(params),
    queryFn: ({ signal }) => customerOrdersApi.list(params, signal),
    ...DEFAULT_QUERY_OPTIONS,
    placeholderData: keepPreviousData,
    staleTime: 0,
  });
}

/** Paginated customer accounts */
export function useCustomerAccounts(params: Record<string, unknown>) {
  return useQuery({
    queryKey: queryKeys.customerAccounts.list(params),
    queryFn: ({ signal }) => customerAccountsApi.list(params, signal),
    ...DEFAULT_QUERY_OPTIONS,
    placeholderData: keepPreviousData,
    staleTime: 0,
  });
}

/** Lightweight account dropdown (e.g. collaborator order form) */
export function useCustomerAccountOptions(options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: queryKeys.customerAccounts.options(),
    queryFn: ({ signal }) => customerAccountsApi.list({ limit: 100 }, signal),
    ...DEFAULT_QUERY_OPTIONS,
    staleTime: 5 * 60 * 1000,
    enabled: options.enabled ?? true,
  });
}
