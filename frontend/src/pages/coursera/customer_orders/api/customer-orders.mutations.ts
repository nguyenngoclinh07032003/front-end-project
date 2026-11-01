import { useMutation } from '@tanstack/react-query';
import { LOCAL_ERROR_META, useInvalidate } from '@/hooks/use-invalidate';
import { queryKeys } from '@/lib/query-keys';
import type {
  CreateCustomerAccountDto,
  CreateCustomerOrderDto,
  UpdateCustomerAccountDto,
  UpdateCustomerOrderDto,
} from '../types';
import { customerAccountsApi, customerOrdersApi } from './customer-orders.api';

/*
 * Dependency map (1 account ↔ N orders):
 * - customerOrders   → orders table
 * - customerAccounts → accounts table (orderCount) + account dropdowns
 * - collaboratorOrders → collaborator orders show the linked account / credential status
 *
 * Order create/update can create or modify the shared account, and account edits are
 * reflected on every order row → both directions invalidate both resources.
 *
 * Coursera screens render their own error UI → LOCAL_ERROR_META.
 */

const ordersAndAccounts = () => [
  queryKeys.customerOrders.all,
  queryKeys.customerAccounts.all,
];

const accountChange = () => [
  queryKeys.customerAccounts.all,
  queryKeys.customerOrders.all,
  queryKeys.collaboratorOrders.all,
];

// ── Orders ──────────────────────────────────────────────────────────────

export function useCreateCustomerOrder() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (dto: CreateCustomerOrderDto) => customerOrdersApi.create(dto),
    onSuccess: () => invalidate(...ordersAndAccounts()),
    meta: LOCAL_ERROR_META,
  });
}

export function useUpdateCustomerOrder() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({
      id,
      dto,
    }: {
      id: number;
      dto: UpdateCustomerOrderDto | { note: string | null };
    }) => customerOrdersApi.update(id, dto),
    onSuccess: () => invalidate(...ordersAndAccounts()),
    meta: LOCAL_ERROR_META,
  });
}

export function useImportCustomerOrdersPreview() {
  return useMutation({
    mutationFn: (file: File) => customerOrdersApi.importPreview(file),
    meta: LOCAL_ERROR_META,
  });
}

export function useImportCustomerOrdersConfirm() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (importId: string) => customerOrdersApi.importConfirm(importId),
    onSuccess: () => invalidate(...ordersAndAccounts()),
    meta: LOCAL_ERROR_META,
  });
}

// ── Accounts ────────────────────────────────────────────────────────────

export function useCreateCustomerAccount() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (dto: CreateCustomerAccountDto) => customerAccountsApi.create(dto),
    onSuccess: () => invalidate(queryKeys.customerAccounts.all),
    meta: LOCAL_ERROR_META,
  });
}

export function useUpdateCustomerAccount() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: UpdateCustomerAccountDto }) =>
      customerAccountsApi.update(id, dto),
    onSuccess: () => invalidate(...accountChange()),
    meta: LOCAL_ERROR_META,
  });
}

export function useCustomerAccountCredentialCheck() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: 'ok' | 'invalid' }) =>
      customerAccountsApi.credentialCheck(id, { status }),
    onSuccess: () => invalidate(...accountChange()),
    meta: LOCAL_ERROR_META,
  });
}
