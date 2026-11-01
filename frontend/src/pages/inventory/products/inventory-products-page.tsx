import { INVENTORY_PERMS } from '../constants';
import { InventoryShell } from '../components/inventory-shell';
import { ProductList } from './components/product-list';

/**
 * Danh mục mặt hàng (`/inventory/products`)
 * Administrative catalogue (~16 items): GPT PLUS, NETFLIX, ADOBE...
 */
export function InventoryProductsPage() {
  return (
    <InventoryShell
      title="Danh mục mặt hàng"
      description="Quản lý tiền tố mã (GP, NF...), quy cách và các cờ cấu hình đặc thù (bắt buộc Hotmail, gói dung lượng, profile/PIN...)."
      permission={INVENTORY_PERMS.productsView}
    >
      <ProductList />
    </InventoryShell>
  );
}
