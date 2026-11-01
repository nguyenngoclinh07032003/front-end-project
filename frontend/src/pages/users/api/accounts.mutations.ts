import { useMutation } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import { LOCAL_ERROR_META, useInvalidate } from '@/hooks/use-invalidate';
import { accountsApi } from './accounts.api';

export function useCreateInternalAccount() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: accountsApi.create,
    onSuccess: () => invalidate(queryKeys.accounts.all),
    meta: LOCAL_ERROR_META,
  });
}
