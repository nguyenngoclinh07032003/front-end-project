import { useMutation } from '@tanstack/react-query';
import { LOCAL_ERROR_META, useInvalidate } from '@/hooks/use-invalidate';
import { queryKeys } from '@/lib/query-keys';
import type { PayrollCloseRequest } from '../types';
import { payrollApi, type PayrollPeriodParams } from './payroll.api';

/*
 * Dependency map:
 * - payroll    → payroll caches
 * - attendance → close locks / unlock re-opens the attendance days of the period
 *
 * The payroll page renders its own error UI → LOCAL_ERROR_META.
 */

const affected = () => [queryKeys.payroll.all, queryKeys.attendance.all];

/** Preview never writes to the DB → nothing to invalidate. */
export function usePayrollPreview() {
  return useMutation({
    mutationFn: (dto: PayrollPeriodParams) => payrollApi.preview(dto),
    meta: LOCAL_ERROR_META,
  });
}

export function useClosePayroll() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (dto: PayrollCloseRequest) => payrollApi.close(dto),
    onSuccess: () => invalidate(...affected()),
    meta: LOCAL_ERROR_META,
  });
}

export function useUnlockPayroll() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (dto: PayrollPeriodParams & { reason: string }) => payrollApi.unlock(dto),
    onSuccess: () => invalidate(...affected()),
    meta: LOCAL_ERROR_META,
  });
}
