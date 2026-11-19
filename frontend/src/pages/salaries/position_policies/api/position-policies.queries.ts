import { useQuery } from '@tanstack/react-query';
import { DEFAULT_QUERY_OPTIONS } from '@/hooks/use-api-query';
import { positionPoliciesApi } from './position-policies.api';

export function usePositionCurrentPolicies(asOf?: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ['salaries', 'position-policies', 'current', asOf],
    queryFn: ({ signal }) => positionPoliciesApi.current(asOf, signal),
    ...DEFAULT_QUERY_OPTIONS,
    enabled: options?.enabled ?? true,
    staleTime: 60 * 1000,
  });
}

export function usePositionPolicyHistory(positionId?: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ['salaries', 'position-policies', 'history', positionId],
    queryFn: ({ signal }) => positionPoliciesApi.history(positionId!, signal),
    ...DEFAULT_QUERY_OPTIONS,
    enabled: Boolean(positionId && (options?.enabled ?? true)),
    staleTime: 30 * 1000,
  });
}
