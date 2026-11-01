import { useMutation } from '@tanstack/react-query';
import { LOCAL_ERROR_META, useInvalidate } from '@/hooks/use-invalidate';
import { queryKeys } from '@/lib/query-keys';
import type {
  CreateAttendancePeriodDto,
  UpdateAttendancePeriodDto,
} from '../types';
import { attendancePeriodsApi } from './attendance-periods.api';

/*
 * Dependency map:
 * - attendancePeriods → periods screen + salary config KPI / period filters
 * - payroll           → payroll is computed from period rules (bonus thresholds, dates)
 *
 * Period dialogs render their own error UI → LOCAL_ERROR_META.
 */

const affected = () => [queryKeys.attendancePeriods.all, queryKeys.payroll.all];

export function useCreateAttendancePeriod() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (dto: CreateAttendancePeriodDto) =>
      attendancePeriodsApi.create(dto),
    onSuccess: () => invalidate(...affected()),
    meta: LOCAL_ERROR_META,
  });
}

export function useUpdateAttendancePeriod() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: UpdateAttendancePeriodDto }) =>
      attendancePeriodsApi.update(id, dto),
    onSuccess: () => invalidate(...affected()),
    meta: LOCAL_ERROR_META,
  });
}

export function useDeleteAttendancePeriod() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (id: number) => attendancePeriodsApi.remove(id),
    // onSettled: a 404 means our list is stale as well
    onSettled: () => invalidate(...affected()),
    meta: LOCAL_ERROR_META,
  });
}
