import { AxiosError } from 'axios';
import { useQuery } from '@tanstack/react-query';
import { DEFAULT_QUERY_OPTIONS } from '@/hooks/use-api-query';
import { positionPoliciesApi } from './position-policies.api';
import type { PositionCurrentPolicyRow, PositionPolicy } from '../types';

const noRetryOn404 = (failureCount: number, error: unknown) =>
  error instanceof AxiosError && error.response?.status === 404
    ? false
    : failureCount < 1;

export function usePositionCurrentPolicies(asOf?: string, options?: { enabled?: boolean }) {
  return useQuery<PositionCurrentPolicyRow[]>({
    queryKey: ['salaries', 'position-policies', 'current', asOf],
    queryFn: ({ signal }) => positionPoliciesApi.current(asOf, signal),
    ...DEFAULT_QUERY_OPTIONS,
    retry: noRetryOn404,
    enabled: options?.enabled ?? true,
    staleTime: 60 * 1000,
  });
}

export function usePositionPolicyHistory(positionId?: number, options?: { enabled?: boolean }) {
  return useQuery<PositionPolicy[]>({
    queryKey: ['salaries', 'position-policies', 'history', positionId],
    queryFn: ({ signal }) => positionPoliciesApi.history(positionId!, signal),
    ...DEFAULT_QUERY_OPTIONS,
    retry: noRetryOn404,
    enabled: Boolean(positionId && (options?.enabled ?? true)),
    staleTime: 30 * 1000,
  });
}
