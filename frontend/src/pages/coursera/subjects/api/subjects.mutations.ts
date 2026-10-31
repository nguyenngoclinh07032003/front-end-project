import { useMutation } from '@tanstack/react-query';
import { LOCAL_ERROR_META, useInvalidate } from '@/hooks/use-invalidate';
import { queryKeys } from '@/lib/query-keys';
import type { CreateSubjectDto, UpdateSubjectDto } from '../types';
import { subjectsApi } from './subjects.api';

/*
 * Dependency map:
 * - subjects            → subjects table + course dropdowns
 * - customerOrders /
 *   collaboratorOrders  → order rows display the course code (edit/delete only)
 *
 * Subject dialogs render their own error UI → LOCAL_ERROR_META.
 */

const affectedByChange = () => [
  queryKeys.subjects.all,
  queryKeys.customerOrders.all,
  queryKeys.collaboratorOrders.all,
];

export function useCreateSubject() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (dto: CreateSubjectDto) => subjectsApi.create(dto),
    onSuccess: () => invalidate(queryKeys.subjects.all),
    meta: LOCAL_ERROR_META,
  });
}

export function useUpdateSubject() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: UpdateSubjectDto }) =>
      subjectsApi.update(id, dto),
    onSuccess: () => invalidate(...affectedByChange()),
    meta: LOCAL_ERROR_META,
  });
}

export function useDeleteSubject() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (id: number) => subjectsApi.remove(id),
    onSettled: () => invalidate(...affectedByChange()),
    meta: LOCAL_ERROR_META,
  });
}

export function useImportSubjectsPreview() {
  return useMutation({
    mutationFn: (file: File) => subjectsApi.importPreview(file),
    meta: LOCAL_ERROR_META,
  });
}

export function useImportSubjectsConfirm() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (importId: string) => subjectsApi.importConfirm(importId),
    onSuccess: () => invalidate(queryKeys.subjects.all),
    meta: LOCAL_ERROR_META,
  });
}
