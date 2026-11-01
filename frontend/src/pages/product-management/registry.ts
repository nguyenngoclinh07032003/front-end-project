import type { ComponentType } from 'react';
import { GPT_PRODUCT_CODE } from './constants';
import { GptPlusPanel } from './gp/gpt-plus-panel';

/**
 * Product modules, keyed by PRODUCT CODE (from GET /inventory/products).
 *
 * The "Quản lý mặt hàng" page lists every product from the API; a product
 * whose code is registered here renders its own panel, every other product
 * shows a "chưa có màn quản lý" placeholder until its API/module exists.
 *
 * ➜ Adding a new product line = build its panel, then add ONE entry here.
 *   The shared frame (tabs, routing, permissions) never needs to change.
 */
export interface SalesModule {
  /** Shell-less panel rendered under the product tabs. */
  Panel: ComponentType;
  /** Short line shown under the page title while this product is selected. */
  description: string;
}

export const SALES_MODULES: Record<string, SalesModule> = {
  [GPT_PRODUCT_CODE]: {
    Panel: GptPlusPanel,
    description:
      'Tài khoản GPT đã nhập và các chỗ đã bán cho khách. Giá vốn xem ở màn Nhập hàng.',
  },
};

export const getSalesModule = (productCode: string | undefined | null) =>
  productCode
    ? (SALES_MODULES[productCode.toUpperCase()] ??
       SALES_MODULES[productCode.toLowerCase()] ??
       null)
    : null;

