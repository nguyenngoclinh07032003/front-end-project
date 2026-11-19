import { useQuery } from '@tanstack/react-query';
import { DEFAULT_QUERY_OPTIONS } from '@/hooks/use-api-query';
import { queryKeys } from '@/lib/query-keys';
import type { AttendanceGridResponse, AttendanceRow } from '../types';
import {
  attendanceApi,
  type AttendanceGridParams,
  type AttendancePendingParams,
} from './attendance.api';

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
export function usePendingApprovals(params?: AttendancePendingParams) {
  return useQuery({
    queryKey: queryKeys.attendance.list({ scope: 'pending', ...params }),
    queryFn: ({ signal }) => attendanceApi.pending(params, signal),
    ...DEFAULT_QUERY_OPTIONS,
    staleTime: 15 * 1000,
  });
}

/** Shift options for current user today */
export function useShiftOptionsMe(enabled: boolean = true) {
  return useQuery({
    queryKey: ['attendance', 'shift-options-me'],
    queryFn: ({ signal }) => attendanceApi.shiftOptionsMe(signal),
    ...DEFAULT_QUERY_OPTIONS,
    enabled,
    staleTime: 30 * 1000,
  });
}

/** Shift options for manager recording attendance */
export function useShiftOptions(
  params: { userId: number; workDate: string } | null,
  enabled: boolean = true,
) {
  return useQuery({
    queryKey: ['attendance', 'shift-options', params?.userId, params?.workDate],
    queryFn: ({ signal }) =>
      attendanceApi.shiftOptions(params!, signal),
    ...DEFAULT_QUERY_OPTIONS,
    enabled: enabled && !!params && !!params.userId && !!params.workDate,
    staleTime: 30 * 1000,
  });
}
