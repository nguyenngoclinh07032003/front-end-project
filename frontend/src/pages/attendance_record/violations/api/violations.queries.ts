import { useQuery } from '@tanstack/react-query';
import { DEFAULT_QUERY_OPTIONS } from '@/hooks/use-api-query';
import { queryKeys } from '@/lib/query-keys';
import type { ViolationFilterParams } from '../types';
import { violationsApi, type ViolationScope } from './violations.api';

export function useViolations(
  scope: ViolationScope,
  params: ViolationFilterParams,
  options: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: queryKeys.violations.list({ scope, ...params }),
    queryFn: ({ signal }) => violationsApi.list(scope, params, signal),
    ...DEFAULT_QUERY_OPTIONS,
    staleTime: 30 * 1000,
    enabled: options.enabled ?? true,
  });
}
