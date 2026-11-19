import { useQuery, type Query } from '@tanstack/react-query';
import { DEFAULT_QUERY_OPTIONS } from '@/hooks/use-api-query';
import { queryKeys } from '@/lib/query-keys';
import type { TodayStatus } from '@/schemas/attendance.schemas';
import {
  attendanceApi,
  type GetAttendanceRecordsParams,
} from './attendance.api';

/**
 * Today status for current employee (GET /attendance/me/today)
 */
export function useTodayStatus(options?: {
  refetchInterval?: number | false | ((query: Query<TodayStatus, Error>) => number | false);
  enabled?: boolean;
}) {
  return useQuery({
    queryKey: queryKeys.attendance.today(),
    queryFn: ({ signal }) => attendanceApi.getTodayStatus(signal),
    ...DEFAULT_QUERY_OPTIONS,
    staleTime: 10 * 1000,
    refetchOnWindowFocus: true,
    refetchInterval: options?.refetchInterval,
    enabled: options?.enabled,
  });
}

/**
 * Personal attendance records within date range (GET /attendance/me?from&to)
 */
export function useMyAttendance(params: { from: string; to: string }) {
  return useQuery({
    queryKey: queryKeys.attendance.me(params.from, params.to),
    queryFn: ({ signal }) => attendanceApi.getMyAttendance(params, signal),
    ...DEFAULT_QUERY_OPTIONS,
    staleTime: 15 * 1000,
    enabled: Boolean(params.from && params.to),
  });
}

/**
 * Company attendance records with filters & pagination (GET /attendance/records)
 */
export function useAttendanceRecords(params: GetAttendanceRecordsParams) {
  return useQuery({
    queryKey: queryKeys.attendance.records(params),
    queryFn: ({ signal }) => attendanceApi.getAttendanceRecords(params, signal),
    ...DEFAULT_QUERY_OPTIONS,
    staleTime: 15 * 1000,
  });
}

/**
 * Office shift templates list (GET /attendance/shift-templates)
 */
export function useShiftTemplates(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: queryKeys.attendance.shiftTemplates(),
    queryFn: ({ signal }) => attendanceApi.getShiftTemplates(signal),
    ...DEFAULT_QUERY_OPTIONS,
    staleTime: 60 * 1000,
    enabled: options?.enabled,
  });
}

// ==========================================
// Deprecated stubs for unmounted legacy code
// ==========================================
/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
/** @deprecated */
export const useAttendanceGrid = (..._args: any[]) =>
  ({ data: null, isLoading: false, isError: false, refetch: () => {} }) as any;

/** @deprecated */
export const usePendingApprovals = () =>
  ({ data: [], isLoading: false, isError: false, refetch: () => {} }) as any;
