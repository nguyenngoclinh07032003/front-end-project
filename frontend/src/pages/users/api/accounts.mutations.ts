import { useMutation } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import { LOCAL_ERROR_META, useInvalidate } from '@/hooks/use-invalidate';
import { usersApi } from './users.api';
import type { CreateUserDto } from '../types';

export function useCreateInternalAccount() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (dto: CreateUserDto) => usersApi.create(dto),
    onSuccess: () => {
      invalidate(queryKeys.users.all);
      invalidate(queryKeys.accounts.all);
    },
    meta: LOCAL_ERROR_META,
  });
}

