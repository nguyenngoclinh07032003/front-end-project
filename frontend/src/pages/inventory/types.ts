/**
 * Inventory (Kho hàng) — types mirror the backend contract exactly.
 *
 * ⚠ Three rules encoded in these types:
 * - `costPrice` is a decimal STRING in đồng, and `null` (unknown) ≠ `"0.00"` (gifted).
 * - `credential` is OPTIONAL (absent key = no permission), never typed as nullable-to-mean-hidden.
 * - `purchasedAt` / `expiresAt` are date-only strings `YYYY-MM-DD` — never pass to `new Date()`.
 */

// ── Shared ──────────────────────────────────────────────────────────────

export interface InventoryPaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface InventoryListResponse<T> {
  items: T[];
  meta: InventoryPaginationMeta;
}

/** Date-only string `YYYY-MM-DD`. Do NOT feed into `new Date()`. */
export type DateOnly = string;
/** Decimal string in đồng, e.g. `"114000.00"`. `null` = unknown price. */
export type MoneyString = string;

// ── Enums ───────────────────────────────────────────────────────────────

export type ItemStatus =
  | 'in_stock'
  | 'active'
  | 'sold'
  | 'warranty'
  | 'expired'
  | 'dead'
  | 'error'
  | 'cancelled'
  | 'sponsored'
  | 'consumed';

export type ProductKind =
  | 'standalone'
  | 'shared'
  | 'family'
  | 'team'
  | 'code'
  | 'supply'
  | 'other';

export type IdentityProvider =
  | 'gmail'
  | 'hotmail'
  | 'outlook'
  | 'edu'
  | 'temp_domain'
  | 'other';

export type IdentityStatus = 'alive' | 'locked' | 'password_changed' | 'dead';

export type ItemOrigin = 'stock_sheet' | 'backfill' | 'manual';

// ── Products (Mặt hàng) ─────────────────────────────────────────────────

export interface ProductSetup {
  id: number;
  hasMembers: boolean;
  defaultSlots: number | null;
  requiresHotmail: boolean;
  /**
   * `false` = this product is NOT tied to an email account (CDK, ĐƠN KHÁC).
   * Then `identityId` is forbidden and `title` is required on items.
   * Treat missing (older API / null setup) as `true`.
   */
  hasIdentity?: boolean;
  hasExternalUid: boolean;
  hasStoragePlan: boolean;
  hasProfiles: boolean;
  defaultDurationMonths: number | null;
  note: string | null;
}

export interface InventoryProduct {
  id: number;
  code: string;
  name: string;
  kind: ProductKind;
  isSellable: boolean;
  isActive: boolean;
  sortOrder: number;
  itemCount: number;
  /** May be `null` for SQL-seeded products; first PATCH creates it. */
  setup: ProductSetup | null;
  createdAt: string;
  updatedAt: string;
}

export type ProductSetupInput = Partial<Omit<ProductSetup, 'id'>>;

export interface CreateProductDto {
  code: string;
  name: string;
  kind: ProductKind;
  isSellable?: boolean;
  sortOrder?: number;
  setup?: ProductSetupInput;
}

/** Everything except `code`, plus `isActive`. */
export interface UpdateProductDto {
  name?: string;
  kind?: ProductKind;
  isSellable?: boolean;
  isActive?: boolean;
  sortOrder?: number;
  setup?: ProductSetupInput;
}

// ── Identities (Danh tính — tài khoản đem bán, KHÔNG phải user hệ thống) ─

export interface IdentityAlias {
  id: number;
  code: string;
  sourceTab: string | null;
}

export interface IdentityCredential {
  password: string | null;
  totpSecret: string | null;
  recoveryCode: string | null;
  refreshToken: string | null;
  sessionToken: string | null;
}

export interface InventoryIdentity {
  id: number;
  email: string;
  provider: IdentityProvider;
  status: IdentityStatus;
  clientId: string | null;
  note: string | null;
  aliases: IdentityAlias[];
  itemCount: number;
  createdAt: string;
  updatedAt: string;
  /**
   * Present ONLY on `GET /inventory/identities/:id` AND only when the actor has
   * `inventory:view_credential`. Check with `'credential' in identity`.
   */
  credential?: IdentityCredential;
}

export type CredentialField = keyof IdentityCredential;

export interface CreateIdentityDto {
  email: string;
  provider: IdentityProvider;
  status?: IdentityStatus;
  clientId?: string | null;
  note?: string | null;
  password?: string | null;
  totpSecret?: string | null;
  recoveryCode?: string | null;
  refreshToken?: string | null;
  sessionToken?: string | null;
}

/** `email` cannot be changed. */
export type UpdateIdentityDto = Partial<Omit<CreateIdentityDto, 'email'>>;

// ── Items (Món hàng) ────────────────────────────────────────────────────

export interface ItemProductRef {
  id: number;
  code: string;
  name: string;
  kind: ProductKind;
  isSellable: boolean;
}

export interface ItemIdentityRef {
  id: number;
  email: string;
  provider: IdentityProvider;
  status: IdentityStatus;
}

export interface InventoryItem {
  id: number;
  code: string;
  product: ItemProductRef;
  identity: ItemIdentityRef | null;
  /**
   * "Nội dung" — the identity of the row when the product has no email
   * (ĐƠN KHÁC: who was paid & why; CDK: which key). NOT the same as `note`.
   */
  title?: string | null;
  purchasedAt: DateOnly | null;
  durationLabel: string | null;
  durationMonths: number | null;
  costPrice: MoneyString | null;
  status: ItemStatus;
  note: string | null;
  expiresAt: DateOnly | null;
  origin: ItemOrigin;
  sourceTab: string | null;
  sourceRow: number | null;
  createdBy: { id: number; username: string; fullName: string | null } | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateItemDto {
  /** Optional: if omitted, server generates code automatically */
  code?: string;
  productId: number;
  identityId?: number | null;
  /** Required when `product.setup.hasIdentity === false`. */
  title?: string | null;
  purchasedAt?: DateOnly | null;
  durationLabel?: string | null;
  durationMonths?: number | null;
  /** Full đồng amount (114000, not 114). `null` = unknown, `0` = gifted. */
  costPrice?: number | null;
  status?: ItemStatus;
  note?: string | null;
  expiresAt?: DateOnly | null;
}

/** `code` and `productId` cannot be changed. */
export type UpdateItemDto = Partial<Omit<CreateItemDto, 'code' | 'productId'>>;

/** Only `purchased_at` is documented by the backend — add more once confirmed. */
export type ItemSortBy = 'purchased_at';

export interface ItemListParams {
  page?: number;
  limit?: number;
  order?: 'asc' | 'desc';
  sortBy?: ItemSortBy;
  search?: string;
  productId?: number;
  identityId?: number;
  status?: ItemStatus;
  origin?: ItemOrigin;
  purchasedFrom?: DateOnly;
  purchasedTo?: DateOnly;
  expiringBefore?: DateOnly;
  sellableOnly?: boolean;
  /** Filter items by whether they are assigned to a product account (e.g. GPT account). */
  unassigned?: boolean;
}

export interface ProductLinkResponse {
  itemId: number;
  itemCode: string;
  productCode: string;
  target: string;
  targetId: number;
  created: boolean;
}

export interface ProductLinkBulkFailedItem {
  itemId: number;
  itemCode: string | null;
  code: string;
  message: string;
}

export interface ProductLinkBulkResponse {
  requested: number;
  created: number;
  alreadyLinked: number;
  failed: ProductLinkBulkFailedItem[];
  items: ProductLinkResponse[];
  remaining: number;
}

export interface IdentityListParams {
  page?: number;
  limit?: number;
  order?: 'asc' | 'desc';
  sortBy?: string;
  search?: string;
  provider?: IdentityProvider;
  status?: IdentityStatus;
}
