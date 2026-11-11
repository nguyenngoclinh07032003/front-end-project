import { PERMISSIONS } from '../config/permissions';

/** Capabilities, independent of role names. Existing managers retain read access. */
export function serviceAccess(can: (permission: string) => boolean) {
  const canManageServices = can(PERMISSIONS.SERVICE_MANAGE);
  const canManageCategories = can(PERMISSIONS.CATEGORY_MANAGE);
  return {
    canManageServices,
    canManageCategories,
    canReadServices: canManageServices || can(PERMISSIONS.SERVICE_READ),
    canReadCategories: canManageCategories || can(PERMISSIONS.CATEGORY_READ),
  };
}
