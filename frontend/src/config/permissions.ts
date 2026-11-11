export const PERMISSIONS = {
  ACCOUNT_READ: 'account.read',
  ACCOUNT_DELETE: 'account.delete',
  CUSTOMER_READ: 'customer.read',
  USER_READ_ALL: 'user.read.all',
  USER_CREATE: 'user.create',
  USER_UPDATE: 'user.update',
  USER_MANAGE: 'user.manage',
  USER_ROLE_ASSIGN: 'user.role.assign',
  POSITION_MANAGE: 'position.manage',
  ROLE_READ: 'role.read',
  PERMISSION_READ: 'permission.read',
  ROLE_MANAGE: 'role.manage',
  ROLE_PERMISSION_MANAGE: 'role.permission.manage',
  MENU_MANAGE: 'menu.manage',
  SERVICE_MANAGE: 'service.manage',
  SERVICE_READ: 'service.read',
  CATEGORY_MANAGE: 'category.manage',
  CATEGORY_READ: 'category.read',
  SPECIALTY_READ: 'specialty.read',
  SPECIALTY_MANAGE: 'specialty.manage',
} as const;

export type PermissionCode = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];
