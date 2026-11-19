import { AxiosError } from 'axios';
import { useQuery } from '@tanstack/react-query';
import { DEFAULT_QUERY_OPTIONS } from '@/hooks/use-api-query';
import { queryKeys } from '@/lib/query-keys';
import {
  allowancesApi,
  attendanceBonusesApi,
  shiftRatesApi,
  type CurrentConfigParams,
} from './salaries.api';

const FIFTEEN_SECONDS = 15 * 1000;

/*
 * Key layout (all under each resource root so one invalidate refreshes everything):
 *   current view → <root>.list({ scope: 'current', asOf, includeInactive })
 *   user history → <root>.list({ userId })
 */

const noRetryOn404 = (failureCount: number, error: unknown) =>
  error instanceof AxiosError && error.response?.status === 404
    ? false
    : failureCount < 1;

export function useAllowancesCurrent(
  params: CurrentConfigParams,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: queryKeys.allowances.list({ scope: 'current', ...params }),
    queryFn: ({ signal }) => allowancesApi.current(params, signal),
    ...DEFAULT_QUERY_OPTIONS,
    retry: noRetryOn404,
    staleTime: FIFTEEN_SECONDS,
    enabled: options?.enabled,
  });
}

export function useShiftRatesCurrent(
  params: CurrentConfigParams,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: queryKeys.shiftRates.list({ scope: 'current', ...params }),
    queryFn: ({ signal }) => shiftRatesApi.current(params, signal),
    ...DEFAULT_QUERY_OPTIONS,
    retry: noRetryOn404,
    staleTime: FIFTEEN_SECONDS,
    enabled: options?.enabled,
  });
}

/** All per-employee attendance bonus exceptions */
export function useAttendanceBonuses(options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: queryKeys.attendanceBonuses.list(),
    queryFn: ({ signal }) => attendanceBonusesApi.list(signal),
    ...DEFAULT_QUERY_OPTIONS,
    retry: noRetryOn404,
    staleTime: FIFTEEN_SECONDS,
    enabled: options.enabled ?? true,
  });
}

export type SalaryHistoryResource =
  | 'allowances'
  | 'shiftRates'
  | 'attendanceBonuses';

/** Fields common to every salary history row (allowance / shift rate / bonus) */
export interface SalaryHistoryRow {
  id: number;
  effectiveDate: string;
  note?: string | null;
  createdAt: string;
}

const historyFetchers: Record<
  SalaryHistoryResource,
  (userId: number, signal?: AbortSignal) => Promise<SalaryHistoryRow[]>
> = {
  allowances: allowancesApi.history,
  shiftRates: shiftRatesApi.history,
  attendanceBonuses: attendanceBonusesApi.history,
};

/** Effective-dated history of one employee for a salary resource */
export function useSalaryHistory(
  resource: SalaryHistoryResource,
  userId: number | undefined,
  options: { enabled?: boolean } = {},
) {
  return useQuery<SalaryHistoryRow[]>({
    queryKey: queryKeys[resource].list({ userId }),
    queryFn: ({ signal }) => historyFetchers[resource](userId as number, signal),
    ...DEFAULT_QUERY_OPTIONS,
    staleTime: 10 * 1000,
    enabled: (options.enabled ?? true) && Boolean(userId),
  });
}
