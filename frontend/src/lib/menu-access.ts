import type { MenuConfig, MenuItem } from '@/config/types';
import { serviceAccess } from './service-access';

interface MenuAccess {
  isAdmin: boolean;
  isManager: boolean;
  can: (permission: string) => boolean;
}
function canView(item: MenuItem, access: MenuAccess): boolean {
  const { isAdmin, isManager, can } = access;
  const path = item.path?.split(/[?#]/)[0].replace(/\/$/, '') || item.path;
  const services = serviceAccess(can);
  if (
    path === '/service-categories' ||
    path === '/admin/service-categories' ||
    item.key === 'service_categories'
  )
    return services.canReadCategories;
  if (
    path === '/services' ||
    path === '/admin/services' ||
    item.key === 'service_catalog'
  )
    return services.canReadServices || services.canReadCategories;
  if (path === '/accounts' || item.key === 'user_accounts') return isAdmin;
  if (
    path === '/users' ||
    path === '/users/list' ||
    item.key === 'hr_employees'
  )
    return isAdmin || isManager || can('user.read.all') || can('users:view');
  if (path === '/roles' || item.key === 'hr_roles')
    return isAdmin || can('role.read');
  if (path === '/settings/menus' || item.key === 'sys_menus')
    return isAdmin || can('menus:manage');

  // Chấm công (kiểm tra quyền chính xác theo backend, ADMIN không chấm công)
  if (path === '/attendance/me' || item.key === 'attendance_me')
    return can('attendance.clock.own');
  if (path === '/attendance' || item.key === 'attendance_all')
    return can('attendance.read.all');
  if (
    path === '/attendance/shift-templates' ||
    item.key === 'attendance_shift_templates'
  )
    return can('attendance.config.manage');
  if (path === '/admin/schedule' || item.key === 'technician_schedule')
    return can('request.read.all') || can('request.manage');

  // TODO(payroll): bật lại khi có docs/FE_HANDOFF_PAYROLL.md
  if (path?.startsWith('/payroll') || path?.startsWith('/salaries'))
    return false;

  const permission = (item as MenuItem & { permission?: string | null })
    .permission;
  return !permission || isAdmin || can(permission);
}
export function filterMenuByAccess(
  items: MenuConfig,
  access: MenuAccess,
): MenuConfig {
  const visible: MenuConfig = [];
  for (const item of items) {
    if (!canView(item, access)) continue;
    if (item.children) {
      const children = filterMenuByAccess(item.children, access);
      if (children.length === 0 && !item.path) continue;
      visible.push({ ...item, children });
    } else visible.push({ ...item });
  }
  return visible.filter((item, index) => {
    if (item.heading) {
      for (let next = index + 1; next < visible.length; next++) {
        if (visible[next].heading) return false;
        if (!visible[next].separator) return true;
      }
      return false;
    }
    if (item.separator)
      return (
        index > 0 &&
        index < visible.length - 1 &&
        !visible[index - 1].heading &&
        !visible[index - 1].separator &&
        !visible[index + 1].heading
      );
    return true;
  });
}
