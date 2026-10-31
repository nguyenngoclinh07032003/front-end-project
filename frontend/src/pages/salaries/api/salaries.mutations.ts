import { useMutation } from '@tanstack/react-query';
import { LOCAL_ERROR_META, useInvalidate } from '@/hooks/use-invalidate';
import { queryKeys } from '@/lib/query-keys';
import type {
  CreateAllowanceDto,
  UpdateAllowanceDto,
} from '../allowances/types';
import type {
  CreateAttendanceBonusDto,
  UpdateAttendanceBonusDto,
} from '../attendance_bonuses/types';
import type {
  CreateShiftRateDto,
  UpdateShiftRateDto,
} from '../shift_rates/types';
import {
  allowancesApi,
  attendanceBonusesApi,
  shiftRatesApi,
} from './salaries.api';

/*
 * Dependency map — every salary config feeds the payroll computation:
 * - allowances        → allowances.* + payroll
 * - attendanceBonuses → attendanceBonuses.* + payroll
 * - shiftRates        → shiftRates.* + payroll
 *
 * All salary dialogs render their own error UI (payroll-locked dialog, toasts) → LOCAL_ERROR_META.
 * Deletes use onSettled: a 404 means our list is stale as well.
 */

// ---------------------------------------------------------------------------
// Allowances
// ---------------------------------------------------------------------------

const allowanceKeys = () => [queryKeys.allowances.all, queryKeys.payroll.all];

export function useCreateAllowance() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (dto: CreateAllowanceDto) => allowancesApi.create(dto),
    onSuccess: () => invalidate(...allowanceKeys()),
    meta: LOCAL_ERROR_META,
  });
}

export function useUpdateAllowance() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: UpdateAllowanceDto }) =>
      allowancesApi.update(id, dto),
    onSuccess: () => invalidate(...allowanceKeys()),
    meta: LOCAL_ERROR_META,
  });
}

export function useDeleteAllowance() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (id: number) => allowancesApi.remove(id),
    onSettled: () => invalidate(...allowanceKeys()),
    meta: LOCAL_ERROR_META,
  });
}

// ---------------------------------------------------------------------------
// Attendance bonuses
// ---------------------------------------------------------------------------

const bonusKeys = () => [queryKeys.attendanceBonuses.all, queryKeys.payroll.all];

export function useCreateAttendanceBonus() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (dto: CreateAttendanceBonusDto) =>
      attendanceBonusesApi.create(dto),
    onSuccess: () => invalidate(...bonusKeys()),
    meta: LOCAL_ERROR_META,
  });
}

export function useUpdateAttendanceBonus() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: UpdateAttendanceBonusDto }) =>
      attendanceBonusesApi.update(id, dto),
    onSuccess: () => invalidate(...bonusKeys()),
    meta: LOCAL_ERROR_META,
  });
}

export function useDeleteAttendanceBonus() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (id: number) => attendanceBonusesApi.remove(id),
    onSettled: () => invalidate(...bonusKeys()),
    meta: LOCAL_ERROR_META,
  });
}

// ---------------------------------------------------------------------------
// Shift rates
// ---------------------------------------------------------------------------

const shiftRateKeys = () => [queryKeys.shiftRates.all, queryKeys.payroll.all];

/**
 * Creates one or more rates (weekday and/or sunday) sequentially.
 * Resolves with the number of rates created; on failure the error carries
 * `createdCount` so the caller can report a partial success.
 */
export function useCreateShiftRates() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async (dtos: CreateShiftRateDto[]) => {
      let createdCount = 0;
      for (const dto of dtos) {
        try {
          await shiftRatesApi.create(dto);
          createdCount++;
        } catch (err) {
          Object.assign(err as object, { createdCount, failedDto: dto });
          throw err;
        }
      }
      return createdCount;
    },
    // onSettled: a partial failure still created some rates
    onSettled: () => invalidate(...shiftRateKeys()),
    meta: LOCAL_ERROR_META,
  });
}

export function useUpdateShiftRate() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: UpdateShiftRateDto }) =>
      shiftRatesApi.update(id, dto),
    onSuccess: () => invalidate(...shiftRateKeys()),
    meta: LOCAL_ERROR_META,
  });
}

export function useDeleteShiftRate() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (id: number) => shiftRatesApi.remove(id),
    onSettled: () => invalidate(...shiftRateKeys()),
    meta: LOCAL_ERROR_META,
  });
}
