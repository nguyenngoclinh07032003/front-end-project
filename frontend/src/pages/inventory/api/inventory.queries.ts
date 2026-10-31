import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { DEFAULT_QUERY_OPTIONS } from '@/hooks/use-api-query';
import { queryKeys } from '@/lib/query-keys';
import type { IdentityListParams, ItemListParams } from '../types';
import {
  inventoryIdentitiesApi,
  inventoryItemsApi,
  inventoryProductsApi,
} from './inventory.api';

// ── Products ────────────────────────────────────────────────────────────

/** Whole catalogue (~16 rows, rarely changes) — cached for dropdowns. */
export function useInventoryProducts(
  options: { includeInactive?: boolean; enabled?: boolean } = {},
) {
  const includeInactive = options.includeInactive ?? false;
  return useQuery({
    queryKey: queryKeys.inventoryProducts.list({ includeInactive }),
    queryFn: ({ signal }) =>
      inventoryProductsApi.list(
        includeInactive ? { includeInactive: true } : {},
        signal,
      ),
    ...DEFAULT_QUERY_OPTIONS,
    enabled: options.enabled ?? true,
  });
}

// ── Identities ──────────────────────────────────────────────────────────

export function useInventoryIdentities(
  params: IdentityListParams,
  options: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: queryKeys.inventoryIdentities.list(params),
    queryFn: ({ signal }) => inventoryIdentitiesApi.list(params, signal),
    ...DEFAULT_QUERY_OPTIONS,
    placeholderData: keepPreviousData,
    staleTime: 0,
    enabled: options.enabled ?? true,
  });
}

/**
 * Identity detail — may contain `credential`.
 * - staleTime 0 + gcTime 0: secrets are not kept in the query cache after the
 *   panel closes, and every open is a fresh (audited) read.
 * - No retry: don't silently double the audit log on a transient failure.
 */
export function useInventoryIdentity(id: number | null) {
  return useQuery({
    queryKey: queryKeys.inventoryIdentities.detail(id ?? 0),
    queryFn: ({ signal }) => inventoryIdentitiesApi.detail(id as number, signal),
    enabled: id !== null,
    staleTime: 0,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

// ── Items ───────────────────────────────────────────────────────────────

export function useInventoryItems(
  params: ItemListParams,
  options: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: queryKeys.inventoryItems.list(params),
    queryFn: ({ signal }) => inventoryItemsApi.list(params, signal),
    ...DEFAULT_QUERY_OPTIONS,
    placeholderData: keepPreviousData,
    staleTime: 0,
    enabled: options.enabled ?? true,
  });
}

/**
 * Suggested next item code for a product.
 * NOTE: Gợi ý ≠ giữ chỗ. Used for display preview only, NOT sent on submit!
 */
export function useNextItemCode(
  productId: number | null,
  options: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: queryKeys.inventoryItems.nextCode(productId ?? 0),
    queryFn: ({ signal }) =>
      inventoryItemsApi.nextCode(productId as number, signal),
    enabled: Boolean(productId && productId > 0) && (options.enabled ?? true),
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
}
