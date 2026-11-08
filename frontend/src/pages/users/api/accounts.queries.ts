import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import type { AccountFilterParams } from './accounts-response';
import { accountsApi } from './accounts.api';

export function useAccounts(params: AccountFilterParams) {
  return useQuery({
    queryKey: queryKeys.accounts.list(params),
    queryFn: ({ signal }) => accountsApi.list(params, signal),
    placeholderData: keepPreviousData,
    retry: false,
    meta: { handleErrorLocally: true },
  });
}
