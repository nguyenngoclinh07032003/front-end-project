import { useAuth } from '@/auth/context/auth-context';
import { PERMISSIONS } from '@/config/permissions';
import { serviceAccess } from '@/lib/service-access';

export function usePermission() {
  const { can } = useAuth();
  const P = PERMISSIONS;
  return {
    can,
    canReadEmployees: can(P.USER_READ_ALL),
    canReadAccounts: can(P.ACCOUNT_READ),
    canReadCustomers: can(P.CUSTOMER_READ),
    canCreateCustomer: can(P.CUSTOMER_CREATE),
    canCreateUser: can(P.USER_CREATE),
    canLockUser: can(P.USER_UPDATE),
    canUnlockOrEditUser: can(P.USER_MANAGE),
    canAssignRole: can(P.USER_ROLE_ASSIGN),
    canDeleteAccount: can(P.ACCOUNT_DELETE),
    ...serviceAccess(can),
    canManageRoles: can(P.ROLE_MANAGE),
    canEditPermissionMatrix: can(P.ROLE_PERMISSION_MANAGE),
    canManageMenu: can(P.MENU_MANAGE),
    canManageSpecialties: can(P.SPECIALTY_MANAGE),
    canReadSpecialties: can(P.SPECIALTY_READ),
  };
}
