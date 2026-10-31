import { useSearchParams } from 'react-router';
import { INVENTORY_PERMS } from '../constants';
import { InventoryShell } from '../components/inventory-shell';
import { ItemTable, ItemTableMode } from './components/item-table';

/**
 * Kho hàng (main) and Sắp hết hạn share one table; the expiring mode pins
 * `status=active` + `expiringBefore=today+30`.
 *
 * Deep-link filters: `?productId=1`, `?identityId=12&email=abc@gmail.com`.
 */
export function InventoryItemsPage({ mode = 'all' }: { mode?: ItemTableMode }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const productId = Number(searchParams.get('productId')) || undefined;
  const identityId = Number(searchParams.get('identityId')) || null;
  const identityEmail = searchParams.get('email') ?? `#${identityId}`;
  const initialSearch = searchParams.get('search') ?? undefined;

  const clearIdentity = () =>
    setSearchParams((prev) => {
      const p = new URLSearchParams(prev);
      p.delete('identityId');
      p.delete('email');
      return p;
    });

  const isExpiring = mode === 'expiring';

  return (
    <InventoryShell
      title={isExpiring ? 'Sắp hết hạn' : 'Nhập hàng'}
      description={
        isExpiring
          ? 'Các gói đang chạy sẽ hết hạn trong 30 ngày tới — cần gia hạn hoặc báo khách.'
          : 'Mỗi dòng là một lần nhập hàng tài khoản số về kho.'
      }
      permission={INVENTORY_PERMS.view}
    >
      <ItemTable
        // Remount on mode switch so filter state doesn't leak between screens
        key={mode}
        mode={mode}
        initialProductId={productId}
        initialSearch={initialSearch}
        identityFilter={
          identityId ? { id: identityId, email: identityEmail } : null
        }
        onClearIdentityFilter={clearIdentity}
      />
    </InventoryShell>
  );
}
