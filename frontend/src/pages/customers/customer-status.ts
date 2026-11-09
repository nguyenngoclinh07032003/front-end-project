import type { AccountListItem } from '@/schemas/resource.schemas';

export interface CustomerStatusAccess {
  currentUserId?: number | string;
  isAdmin: boolean;
  isManager: boolean;
  canLock: boolean;
  canUnlock: boolean;
}
export function customerStatusTarget(
  account: AccountListItem,
  access: CustomerStatusAccess,
): 'LOCKED' | 'ACTIVE' | null {
  if (
    access.currentUserId == null ||
    String(account.user_id) === String(access.currentUserId) ||
    account.role.role_code !== 'CUSTOMER'
  )
    return null;
  if (account.account_status === 'ACTIVE')
    return access.canLock && (access.isAdmin || access.isManager)
      ? 'LOCKED'
      : null;
  return account.account_status === 'LOCKED' &&
    access.canUnlock &&
    access.isAdmin
    ? 'ACTIVE'
    : null;
}

export function canDeleteCustomer(
  account: AccountListItem,
  access: {
    currentUserId?: number | string;
    isAdmin: boolean;
    canDelete: boolean;
  },
): boolean {
  return (
    access.isAdmin &&
    access.canDelete &&
    access.currentUserId != null &&
    String(account.user_id) !== String(access.currentUserId) &&
    account.role.role_code === 'CUSTOMER'
  );
}
