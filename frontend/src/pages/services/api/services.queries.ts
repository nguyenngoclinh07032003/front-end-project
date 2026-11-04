import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import { servicesApi } from './services.api';

export function useServices() {
  return useQuery({
    queryKey: queryKeys.services.list(),
    queryFn: ({ signal }) => servicesApi.list(signal),
    staleTime: 60_000,
    retry: false,
    meta: { handleErrorLocally: true },
  });
}
