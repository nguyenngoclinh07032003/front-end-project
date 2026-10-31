/**
 * GPT Plus — types mirror the backend contract.
 *
 * ⚠ Rules encoded here:
 * - This is a SALES screen. There is NO cost price anywhere in these types, on
 *   purpose. The only money fields are `slot.soldPrice` and
 *   `type.defaultSalePrice` — both decimal STRINGS in đồng.
 * - `null` money ≠ `"0.00"`: null = not decided/unknown, "0.00" = free.
 * - `usedSlots` / `freeSlots` are DERIVED by the server. Never recompute them
 *   on the client — always overwrite with the account the API returns.
 */
import type {
  DateOnly,
  IdentityStatus,
  InventoryListResponse,
  ItemStatus,
  MoneyString,
} from '@/pages/inventory/types';

// ── GPT types (Loại GPT) ────────────────────────────────────────────────

export interface GptType {
  id: number;
  /** Immutable after creation. */
  code: string;
  name: string;
  maxSlots: number;
  /** ⚠ SALE price to customers. NEVER use it to prefill a purchase/cost field. */
  defaultSalePrice: MoneyString | null;
  hasCodex: boolean;
  note: string | null;
  isActive: boolean;
  sortOrder: number;
  accountCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateGptTypeDto {
  code: string;
  name: string;
  maxSlots: number;
  defaultSalePrice?: number | null;
  hasCodex?: boolean;
  note?: string | null;
  isActive?: boolean;
  sortOrder?: number;
}

export type UpdateGptTypeDto = Partial<Omit<CreateGptTypeDto, 'code'>>;

// ── Accounts ────────────────────────────────────────────────────────────

export interface GptIdentityRef {
  id: number;
  email: string;
  status: IdentityStatus;
}

export interface GptAccountItemRef {
  id: number;
  code: string;
  status: ItemStatus;
  purchasedAt: DateOnly | null;
  /** When the ACCOUNT dies. */
  expiresAt: DateOnly | null;
  identity: GptIdentityRef | null;
}

export interface GptAccountTypeRef {
  id: number;
  code: string;
  name?: string;
  maxSlots: number;
  hasCodex: boolean;
  defaultSalePrice?: MoneyString | null;
}

export type GptSlotKind = 'sold' | 'warranty' | 'gift';

export interface GptSlotCustomerRef {
  id: number;
  fullName: string;
  phone: string | null;
}

export interface GptSlot {
  id: number;
  slotNo: number;
  kind: GptSlotKind;
  /** Only meaningful when kind === 'warranty'. May be null even then (origin deleted / legacy). */
  replacesSlotId: number | null;
  /** Present when the replaced slot still exists — backend may include it. */
  replacesSlot?: {
    id: number;
    slotNo: number;
    accountId?: number;
    itemCode?: string;
  } | null;
  customer: GptSlotCustomerRef | null;
  customerEmail: string | null;
  /** Name written AT SALE TIME. Do not read it when `customer` exists. */
  customerName: string | null;
  soldPrice: MoneyString | null;
  soldAt: DateOnly | null;
  /** Until when THIS CUSTOMER can use it. */
  expiresAt: DateOnly | null;
  /** Until when the SHOP guarantees it. */
  warrantyUntil: DateOnly | null;
  note: string | null;
}

export interface GptAccount {
  id: number;
  item: GptAccountItemRef;
  type: GptAccountTypeRef | null;
  externalOrderCode: string | null;
  note: string | null;
  maxSlots: number;
  usedSlots: number;
  freeSlots: number;
  slots: GptSlot[];
  createdAt: string;
  updatedAt: string;
}

export interface GptAccountListParams {
  page?: number;
  limit?: number;
  gptTypeId?: number;
  /** ⚠ Filtered AFTER pagination server-side → pages can be short, meta.total counts all. */
  hasFreeSlot?: boolean;
  search?: string;
}

export type GptAccountListResponse = InventoryListResponse<GptAccount>;

export interface CreateGptAccountDto {
  itemId: number;
  gptTypeId?: number;
  externalOrderCode?: string | null;
  note?: string | null;
}

/** `itemId` cannot be changed. */
export type UpdateGptAccountDto = Partial<Omit<CreateGptAccountDto, 'itemId'>>;

// ── Slots ───────────────────────────────────────────────────────────────

export interface CreateGptSlotDto {
  kind?: GptSlotKind;
  replacesSlotId?: number | null;
  customerId?: number | null;
  customerName?: string | null;
  customerEmail?: string | null;
  soldPrice?: number | null;
  soldAt?: DateOnly | null;
  expiresAt?: DateOnly | null;
  warrantyUntil?: DateOnly | null;
  note?: string | null;
}

export type UpdateGptSlotDto = Partial<CreateGptSlotDto>;

export interface BulkGptSlotDto {
  /** Number of slots to ADD — not the total. */
  count: number;
}
