import { api } from '@/lib/axios.config';
import type {
  CreateIdentityDto,
  CreateItemDto,
  CreateProductDto,
  IdentityListParams,
  InventoryIdentity,
  InventoryItem,
  InventoryListResponse,
  InventoryProduct,
  ItemListParams,
  ProductLinkBulkResponse,
  ProductLinkResponse,
  UpdateIdentityDto,
  UpdateItemDto,
  UpdateProductDto,
} from '../types';

/** Pure HTTP layer for the inventory module. */

export const inventoryProductsApi = {
  /** NOT paginated — returns a bare array. Default: only active products. */
  list: (params: { includeInactive?: boolean } = {}, signal?: AbortSignal) =>
    api.get<InventoryProduct[]>('/inventory/products', { params, signal }),

  detail: (id: number, signal?: AbortSignal) =>
    api.get<InventoryProduct>(`/inventory/products/${id}`, { signal }),

  create: (dto: CreateProductDto) =>
    api.post<InventoryProduct>('/inventory/products', dto),

  update: (id: number, dto: UpdateProductDto) =>
    api.patch<InventoryProduct>(`/inventory/products/${id}`, dto),

  /** 204 · 422 INVENTORY_PRODUCT_HAS_ITEMS */
  remove: (id: number) => api.delete<void>(`/inventory/products/${id}`),
};

export const inventoryIdentitiesApi = {
  /** List NEVER includes `credential`, even for privileged actors. */
  list: (params: IdentityListParams, signal?: AbortSignal) =>
    api.get<InventoryListResponse<InventoryIdentity>>('/inventory/identities', {
      params,
      signal,
    }),

  /**
   * The ONLY endpoint that returns `credential` (if permitted).
   * Each call writes an audit log entry on the backend — by design.
   */
  detail: (id: number, signal?: AbortSignal) =>
    api.get<InventoryIdentity>(`/inventory/identities/${id}`, { signal }),

  create: (dto: CreateIdentityDto) =>
    api.post<InventoryIdentity>('/inventory/identities', dto),

  update: (id: number, dto: UpdateIdentityDto) =>
    api.patch<InventoryIdentity>(`/inventory/identities/${id}`, dto),

  /** 204 · 422 INVENTORY_IDENTITY_HAS_ITEMS */
  remove: (id: number) => api.delete<void>(`/inventory/identities/${id}`),
};

export const inventoryItemsApi = {
  list: (params: ItemListParams, signal?: AbortSignal) =>
    api.get<InventoryListResponse<InventoryItem>>('/inventory/items', {
      params,
      signal,
    }),

  detail: (id: number, signal?: AbortSignal) =>
    api.get<InventoryItem>(`/inventory/items/${id}`, { signal }),

  /** Suggests next available code for a product. Gợi ý ≠ giữ chỗ. */
  nextCode: (productId: number, signal?: AbortSignal) =>
    api.get<{ code: string }>('/inventory/items/next-code', {
      params: { productId },
      signal,
    }),

  /** 422 INVENTORY_ITEM_CODE_PREFIX_MISMATCH. code is optional (auto-generated if omitted) */
  create: (dto: CreateItemDto) => api.post<InventoryItem>('/inventory/items', dto),

  update: (id: number, dto: UpdateItemDto) =>
    api.patch<InventoryItem>(`/inventory/items/${id}`, dto),

  remove: (id: number) => api.delete<void>(`/inventory/items/${id}`),
};

export const inventoryProductLinkApi = {
  /**
   * POST /inventory/product-link/:itemId
   * Links an inventory item to its sales module (e.g. GPT account).
   * Safe to call multiple times (idempotent 201).
   */
  link: (itemId: number) =>
    api.post<ProductLinkResponse>(`/inventory/product-link/${itemId}`),

  /**
   * POST /inventory/product-link/bulk
   * Links up to 200 items in bulk.
   */
  linkBulk: (itemIds: number[]) =>
    api.post<ProductLinkBulkResponse>('/inventory/product-link/bulk', {
      itemIds,
    }),

  /**
   * POST /inventory/product-link/all
   * Links up to 200 unassigned items of a specific product.
   */
  linkAll: (productId: number) =>
    api.post<ProductLinkBulkResponse>('/inventory/product-link/all', {
      productId,
    }),
};
