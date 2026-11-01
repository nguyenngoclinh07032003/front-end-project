import { useMutation } from '@tanstack/react-query';
import { LOCAL_ERROR_META, useInvalidate } from '@/hooks/use-invalidate';
import { queryKeys } from '@/lib/query-keys';
import type { CreateViolationDto, UpdateViolationDto } from '../types';
import { violationsApi } from './violations.api';

/**
 * Everything that must refresh when a violation changes.
 * - violations: the lists themselves
 * - payroll: fines are deducted from payroll, so payroll previews become stale
 */
const DEPENDENTS = [queryKeys.violations.all, queryKeys.payroll.all];

// All violation dialogs render their own error UI → LOCAL_ERROR_META disables the global toast.

export function useCreateViolation() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (dto: CreateViolationDto) => violationsApi.create(dto),
    onSuccess: () => invalidate(...DEPENDENTS),
    meta: LOCAL_ERROR_META,
  });
}

export function useUpdateViolation() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: UpdateViolationDto }) =>
      violationsApi.update(id, dto),
    onSuccess: () => invalidate(...DEPENDENTS),
    meta: LOCAL_ERROR_META,
  });
}

export function useDeleteViolation() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (id: number) => violationsApi.remove(id),
    // onSettled (not onSuccess): a 404 means the list is stale too, refresh either way
    onSettled: () => invalidate(...DEPENDENTS),
    meta: LOCAL_ERROR_META,
  });
}
