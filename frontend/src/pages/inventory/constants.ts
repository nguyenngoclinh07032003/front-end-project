import type {
  IdentityProvider,
  IdentityStatus,
  ItemOrigin,
  ItemStatus,
  ProductKind,
} from './types';

/**
 * Single source of truth for Vietnamese labels in the inventory module.
 * Reuse these everywhere — never re-label enum values ad hoc in a component.
 */

export type BadgeTone =
  | 'primary'
  | 'secondary'
  | 'success'
  | 'warning'
  | 'info'
  | 'destructive';

interface EnumMeta {
  label: string;
  tone: BadgeTone;
  hint?: string;
}

export const ITEM_STATUS: Record<ItemStatus, EnumMeta> = {
  in_stock: { label: 'Còn trong kho', tone: 'primary' },
  active: { label: 'Đang chạy', tone: 'success' },
  sold: { label: 'Đã bán', tone: 'info' },
  warranty: { label: 'Bảo hành', tone: 'warning' },
  expired: { label: 'Hết hạn', tone: 'secondary' },
  dead: { label: 'Die', tone: 'destructive' },
  error: { label: 'Lỗi', tone: 'destructive' },
  cancelled: { label: 'Đã huỷ gói', tone: 'secondary' },
  sponsored: { label: 'Tài trợ', tone: 'info' },
  consumed: { label: 'Đã dùng làm nguyên liệu', tone: 'secondary' },
};

export const PRODUCT_KIND: Record<ProductKind, EnumMeta> = {
  standalone: { label: 'Bán nguyên tài khoản', tone: 'primary' },
  shared: { label: 'Dùng chung chia profile', tone: 'info' },
  family: { label: 'Family có ghế', tone: 'success' },
  team: { label: 'Team seat', tone: 'success' },
  code: { label: 'CDK/Key', tone: 'warning' },
  supply: { label: 'Nguyên liệu', tone: 'secondary' },
  other: { label: 'Khác', tone: 'secondary' },
};

export const IDENTITY_PROVIDER: Record<IdentityProvider, EnumMeta> = {
  gmail: { label: 'Gmail', tone: 'destructive' },
  hotmail: { label: 'Hotmail', tone: 'info' },
  outlook: { label: 'Outlook', tone: 'info' },
  edu: { label: 'Edu', tone: 'success' },
  temp_domain: {
    label: 'Tên miền lô',
    tone: 'warning',
    hint: 'Tên miền mua theo lô',
  },
  other: { label: 'Khác', tone: 'secondary' },
};

export const IDENTITY_STATUS: Record<IdentityStatus, EnumMeta> = {
  alive: { label: 'Sống', tone: 'success' },
  locked: { label: 'Bị khoá', tone: 'warning' },
  password_changed: { label: 'Bị đổi mật khẩu', tone: 'warning' },
  dead: { label: 'Chết', tone: 'destructive' },
};

export const ITEM_ORIGIN: Record<ItemOrigin, EnumMeta> = {
  stock_sheet: { label: 'Có chứng từ nhập', tone: 'success' },
  backfill: { label: 'Suy ngược từ tab sản phẩm', tone: 'warning' },
  manual: { label: 'Nhập tay', tone: 'secondary' },
};

export const entries = <K extends string, V>(record: Record<K, V>) =>
  Object.entries(record) as [K, V][];

/** Permission keys — keep in sync with backend seed. */
export const INVENTORY_PERMS = {
  view: 'inventory:view',
  create: 'inventory:create',
  update: 'inventory:update',
  delete: 'inventory:delete',
  viewCredential: 'inventory:view_credential',
  productsView: 'inventory_products:view',
  productsManage: 'inventory_products:manage',
  slotsManage: 'inventory_slots:manage',
} as const;

/** Frontend routes — send these to backend when adding `menus` rows. */
export const INVENTORY_ROUTES = {
  items: '/inventory/items',
  expiring: '/inventory/expiring',
  identities: '/inventory/identities',
  products: '/inventory/products',
} as const;

/** Window for the "Sắp hết hạn" screen. */
export const EXPIRING_WINDOW_DAYS = 30;
