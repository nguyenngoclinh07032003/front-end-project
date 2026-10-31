/**
 * "Quản lý mặt hàng" — a standalone page, deliberately OUTSIDE the inventory
 * (Kho hàng) module. Kho hàng = sổ nhập/chi tiền; this page = bán/quản lý
 * từng mặt hàng sau khi nhập.
 */

/** Frontend routes — send these to backend when adding `menus` rows. */
export const PRODUCT_MGMT_ROUTES = {
  root: '/product-management',
} as const;

/** `/product-management/gp` */
export const productMgmtRoute = (productCode: string) =>
  `${PRODUCT_MGMT_ROUTES.root}/${productCode.toLowerCase()}`;

/** Product code of the GPT Plus line in the catalogue. */
export const GPT_PRODUCT_CODE = 'GP';

/** `/product-management/gp/123` — GPT account detail. */
export const gptAccountRoute = (id: number | string) =>
  `${productMgmtRoute(GPT_PRODUCT_CODE)}/${id}`;
