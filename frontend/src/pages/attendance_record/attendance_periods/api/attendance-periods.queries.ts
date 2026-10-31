import { useQuery } from '@tanstack/react-query';
import { DEFAULT_QUERY_OPTIONS } from '@/hooks/use-api-query';
import { queryKeys } from '@/lib/query-keys';
import { attendancePeriodsApi } from './attendance-periods.api';

/** Periods of one pay year. Shared by the periods screen and salary config KPIs/filters. */
export function useAttendancePeriods(
  year: number,
  options: { enabled?: boolean; staleTime?: number } = {},
) {
  const params = { year };
  return useQuery({
    queryKey: queryKeys.attendancePeriods.list(params),
    queryFn: ({ signal }) => attendancePeriodsApi.list(params, signal),
    ...DEFAULT_QUERY_OPTIONS,
    staleTime: options.staleTime ?? 60 * 1000,
    enabled: options.enabled ?? true,
  });
}
