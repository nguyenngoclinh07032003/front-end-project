import { useMutation } from '@tanstack/react-query';
import { LOCAL_ERROR_META, useInvalidate } from '@/hooks/use-invalidate';
import { queryKeys } from '@/lib/query-keys';
import type {
  CreateIdentityDto,
  CreateItemDto,
  CreateProductDto,
  UpdateIdentityDto,
  UpdateItemDto,
  UpdateProductDto,
} from '../types';
import {
  inventoryIdentitiesApi,
  inventoryItemsApi,
  inventoryProductLinkApi,
  inventoryProductsApi,
} from './inventory.api';

/*
 * Dependency map:
 * - products   → product list (itemCount) + every item row embeds product name/code
 * - identities → identity list (itemCount) + every item row embeds identity email/status
 * - items      → item list + products.itemCount + identities.itemCount
 *
 * All dialogs render their own error UI → LOCAL_ERROR_META.
 */

const productChange = () => [
  queryKeys.inventoryProducts.all,
  queryKeys.inventoryItems.all,
];

const identityChange = () => [
  queryKeys.inventoryIdentities.all,
  queryKeys.inventoryItems.all,
];

const itemChange = () => [
  queryKeys.inventoryItems.all,
  queryKeys.inventoryProducts.all,
  queryKeys.inventoryIdentities.lists(),
];

// ── Products ────────────────────────────────────────────────────────────

export function useCreateInventoryProduct() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (dto: CreateProductDto) => inventoryProductsApi.create(dto),
    onSuccess: () => invalidate(queryKeys.inventoryProducts.all),
    meta: LOCAL_ERROR_META,
  });
}

export function useUpdateInventoryProduct() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: UpdateProductDto }) =>
      inventoryProductsApi.update(id, dto),
    onSuccess: () => invalidate(...productChange()),
    meta: LOCAL_ERROR_META,
  });
}

export function useDeleteInventoryProduct() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (id: number) => inventoryProductsApi.remove(id),
    onSuccess: () => invalidate(...productChange()),
    meta: LOCAL_ERROR_META,
  });
}

// ── Identities ──────────────────────────────────────────────────────────

export function useCreateInventoryIdentity() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (dto: CreateIdentityDto) => inventoryIdentitiesApi.create(dto),
    onSuccess: () => invalidate(queryKeys.inventoryIdentities.all),
    meta: LOCAL_ERROR_META,
  });
}

export function useUpdateInventoryIdentity() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: UpdateIdentityDto }) =>
      inventoryIdentitiesApi.update(id, dto),
    onSuccess: () => invalidate(...identityChange()),
    meta: LOCAL_ERROR_META,
  });
}

export function useDeleteInventoryIdentity() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (id: number) => inventoryIdentitiesApi.remove(id),
    onSuccess: () => invalidate(...identityChange()),
    meta: LOCAL_ERROR_META,
  });
}

// ── Items ───────────────────────────────────────────────────────────────

export function useCreateInventoryItem() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (dto: CreateItemDto) => inventoryItemsApi.create(dto),
    onSuccess: () => invalidate(...itemChange()),
    meta: LOCAL_ERROR_META,
  });
}

export function useUpdateInventoryItem() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: UpdateItemDto }) =>
      inventoryItemsApi.update(id, dto),
    onSuccess: () => invalidate(...itemChange()),
    meta: LOCAL_ERROR_META,
  });
}

export function useDeleteInventoryItem() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (id: number) => inventoryItemsApi.remove(id),
    onSuccess: () => invalidate(...itemChange()),
    meta: LOCAL_ERROR_META,
  });
}

export function useProductLink() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (itemId: number) => inventoryProductLinkApi.link(itemId),
    onSuccess: () =>
      invalidate(queryKeys.inventoryItems.all, queryKeys.gptAccounts.all),
    meta: LOCAL_ERROR_META,
  });
}

export function useProductLinkBulk() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (itemIds: number[]) => inventoryProductLinkApi.linkBulk(itemIds),
    onSuccess: () =>
      invalidate(queryKeys.inventoryItems.all, queryKeys.gptAccounts.all),
    meta: LOCAL_ERROR_META,
  });
}

export function useProductLinkAll() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (productId: number) => inventoryProductLinkApi.linkAll(productId),
    onSuccess: () =>
      invalidate(queryKeys.inventoryItems.all, queryKeys.gptAccounts.all),
    meta: LOCAL_ERROR_META,
  });
}
