import { ShieldCheck } from 'lucide-react';
import { useAuth } from '@/auth/context/auth-context';
import { INVENTORY_PERMS } from '../constants';
import { InventoryShell } from '../components/inventory-shell';
import { IdentityTable } from './components/identity-table';

/**
 * Tài khoản nguồn — email + password of accounts BOUGHT TO RESELL.
 * ⚠ Not system users (that's /users).
 */
export function InventoryIdentitiesPage() {
  const { can } = useAuth();
  const canViewCredential = can(INVENTORY_PERMS.viewCredential);

  return (
    <InventoryShell
      title="Tài khoản nguồn"
      description={
        <span className="inline-flex flex-wrap items-center gap-1.5">
          Email + mật khẩu của tài khoản mua về để bán cho khách — không phải
          người dùng hệ thống.
          {canViewCredential && (
            <span className="inline-flex items-center gap-1 rounded bg-amber-500/10 px-1.5 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
              <ShieldCheck className="size-3" /> Bạn có quyền xem mật khẩu —
              mỗi lần mở chi tiết đều được ghi log
            </span>
          )}
        </span>
      }
      permission={INVENTORY_PERMS.view}
    >
      <IdentityTable />
    </InventoryShell>
  );
}
