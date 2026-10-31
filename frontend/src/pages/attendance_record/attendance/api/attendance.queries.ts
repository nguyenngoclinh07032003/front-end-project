import { useQuery } from '@tanstack/react-query';
import { DEFAULT_QUERY_OPTIONS } from '@/hooks/use-api-query';
import { queryKeys } from '@/lib/query-keys';
import type { AttendanceGridResponse, AttendanceRow } from '../types';
import { attendanceApi, type AttendanceGridParams } from './attendance.api';

/**
 * Company grid (GET /attendance) or personal row (GET /attendance/me).
 * Both live under `attendance.lists()` so every attendance mutation refreshes them.
 */
export function useAttendanceGrid(isMeMode: boolean, params: AttendanceGridParams) {
  return useQuery<AttendanceGridResponse | AttendanceRow | null>({
    queryKey: queryKeys.attendance.list({ scope: isMeMode ? 'me' : 'grid', ...params }),
    queryFn: ({ signal }) =>
      isMeMode ? attendanceApi.me(params, signal) : attendanceApi.grid(params, signal),
    ...DEFAULT_QUERY_OPTIONS,
    staleTime: 5 * 1000,
  });
}

/** Shifts waiting for approval (GET /attendance/pending) */
export function usePendingApprovals() {
  return useQuery({
    queryKey: queryKeys.attendance.list({ scope: 'pending' }),
    queryFn: ({ signal }) => attendanceApi.pending(signal),
    ...DEFAULT_QUERY_OPTIONS,
    staleTime: 15 * 1000,
  });
}
