import { useMutation } from '@tanstack/react-query';
import { LOCAL_ERROR_META, useInvalidate } from '@/hooks/use-invalidate';
import { queryKeys } from '@/lib/query-keys';
import type {
  CreateCollaboratorDto,
  CreateCollaboratorOrderDto,
  UpdateCollaboratorDto,
  UpdateCollaboratorOrderDto,
} from '../types';
import { collaboratorOrdersApi, collaboratorsApi } from './collaborator-orders.api';

/*
 * Dependency map:
 * - collaborators      → collaborators table + active dropdown
 * - collaboratorOrders → orders table (shows collaborator name / account)
 * - customerAccounts   → order create may create/reuse a shared account (orderCount)
 *
 * Coursera screens render their own error UI → LOCAL_ERROR_META.
 */

const ordersAndAccounts = () => [
  queryKeys.collaboratorOrders.all,
  queryKeys.customerAccounts.all,
];

// ── Collaborators ───────────────────────────────────────────────────────

export function useCreateCollaborator() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (dto: CreateCollaboratorDto) => collaboratorsApi.create(dto),
    onSuccess: () => invalidate(queryKeys.collaborators.all),
    meta: LOCAL_ERROR_META,
  });
}

export function useUpdateCollaborator() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: UpdateCollaboratorDto }) =>
      collaboratorsApi.update(id, dto),
    // Renaming / deactivating shows up on every collaborator order row
    onSuccess: () => invalidate(queryKeys.collaborators.all, queryKeys.collaboratorOrders.all),
    meta: LOCAL_ERROR_META,
  });
}

// ── Collaborator orders ─────────────────────────────────────────────────

export function useCreateCollaboratorOrder() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (dto: CreateCollaboratorOrderDto) => collaboratorOrdersApi.create(dto),
    onSuccess: () => invalidate(...ordersAndAccounts()),
    meta: LOCAL_ERROR_META,
  });
}

export function useUpdateCollaboratorOrder() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: UpdateCollaboratorOrderDto }) =>
      collaboratorOrdersApi.update(id, dto),
    onSuccess: () => invalidate(...ordersAndAccounts()),
    meta: LOCAL_ERROR_META,
  });
}

export function useImportCollaboratorOrdersPreview() {
  return useMutation({
    mutationFn: (file: File) => collaboratorOrdersApi.importPreview(file),
    meta: LOCAL_ERROR_META,
  });
}

export function useImportCollaboratorOrdersConfirm() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (importId: string) => collaboratorOrdersApi.importConfirm(importId),
    onSuccess: () => invalidate(...ordersAndAccounts()),
    meta: LOCAL_ERROR_META,
  });
}
