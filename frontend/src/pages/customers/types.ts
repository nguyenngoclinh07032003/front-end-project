/**
 * Shop customers (/customers) — buyers across the whole shop.
 * ⚠ NOT the Coursera customers (/coursera/customers). Separate table, separate code.
 */

export interface ShopCustomer {
  id: number;
  fullName: string;
  /** Unique when present; many customers may leave it empty. */
  phone: string | null;
  contact: string | null;
  note: string | null;
  isActive: boolean;
  /** Number of GPT slots currently held. */
  slotCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ShopCustomerListParams {
  page?: number;
  limit?: number;
  activeOnly?: boolean;
  search?: string;
}

export interface ShopCustomerListResponse {
  items: ShopCustomer[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export interface CreateShopCustomerDto {
  fullName: string;
  phone?: string | null;
  contact?: string | null;
  note?: string | null;
  isActive?: boolean;
}

export type UpdateShopCustomerDto = Partial<CreateShopCustomerDto>;

export const CUSTOMER_PERMS = {
  view: 'customers:view',
  create: 'customers:create',
  update: 'customers:update',
  delete: 'customers:delete',
} as const;
