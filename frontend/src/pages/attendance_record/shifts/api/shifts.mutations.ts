import { useMutation } from '@tanstack/react-query';
import { LOCAL_ERROR_META, useInvalidate } from '@/hooks/use-invalidate';
import { queryKeys } from '@/lib/query-keys';
import type { CreateShiftDto, UpdateShiftDto } from '../types';
import { shiftsApi } from './shifts.api';

/*
 * Dependency map:
 * - shifts      → shifts screen + every shift dropdown
 * - attendance  → attendance rows display shift code/name/hours
 *
 * Shift dialogs render their own error UI → LOCAL_ERROR_META.
 */

const affected = () => [queryKeys.shifts.all, queryKeys.attendance.all];

export function useCreateShift() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (dto: CreateShiftDto) => shiftsApi.create(dto),
    onSuccess: () => invalidate(queryKeys.shifts.all),
    meta: LOCAL_ERROR_META,
  });
}

export function useUpdateShift() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: UpdateShiftDto }) =>
      shiftsApi.update(id, dto),
    onSuccess: () => invalidate(...affected()),
    meta: LOCAL_ERROR_META,
  });
}

export function useDeleteShift() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (id: number) => shiftsApi.remove(id),
    // onSettled: a 404 means our list is stale as well
    onSettled: () => invalidate(...affected()),
    meta: LOCAL_ERROR_META,
  });
}
