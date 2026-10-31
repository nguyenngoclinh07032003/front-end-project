import { useQuery } from '@tanstack/react-query';
import { DEFAULT_QUERY_OPTIONS } from '@/hooks/use-api-query';
import { queryKeys } from '@/lib/query-keys';
import { shiftsApi } from './shifts.api';

/**
 * Shared by the shifts screen and every shift dropdown (attendance, check-in…),
 * so all of them refresh together after a shift mutation.
 */
export function useShifts(
  options: { enabled?: boolean; staleTime?: number } = {},
) {
  return useQuery({
    queryKey: queryKeys.shifts.list(),
    queryFn: ({ signal }) => shiftsApi.list(signal),
    ...DEFAULT_QUERY_OPTIONS,
    staleTime: options.staleTime ?? 30 * 1000,
    enabled: options.enabled ?? true,
  });
}
