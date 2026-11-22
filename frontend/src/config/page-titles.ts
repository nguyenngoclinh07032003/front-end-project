import { MENU_SIDEBAR } from './menu.config';
import { MenuItem } from './types';

export interface PageInfo {
  title: string;
  category: string;
}

/**
 * Route title and category dictionary for Vietnamese UI
 */
const ROUTE_TITLE_MAP: Record<string, PageInfo> = {
  // Dashboards
  '/': { title: 'Bảng điều khiển', category: 'Tổng quan' },
  '/dashboard': { title: 'Bảng điều khiển', category: 'Tổng quan' },
  '/dark-sidebar': { title: 'Bảng điều khiển (Dark)', category: 'Tổng quan' },

  // Profile & Account
  '/account/profile': { title: 'Hồ sơ cá nhân', category: 'Tài khoản' },
  '/account/home/user-profile': {
    title: 'Hồ sơ cá nhân',
    category: 'Tài khoản',
  },
  '/public-profile/profiles/default': {
    title: 'Hồ sơ cá nhân',
    category: 'Tài khoản',
  },
  '/account': { title: 'Tài khoản', category: 'Tài khoản' },

  // Kho hàng (Inventory)
  '/inventory': { title: 'Nhập hàng', category: 'Kho hàng' },
  '/inventory/items': { title: 'Nhập hàng', category: 'Kho hàng' },
  '/inventory/expiring': { title: 'Sắp hết hạn', category: 'Kho hàng' },
  '/inventory/identities': { title: 'Tài khoản nguồn', category: 'Kho hàng' },
  '/inventory/products': { title: 'Danh mục mặt hàng', category: 'Kho hàng' },
  '/product-management': {
    title: 'Quản lý mặt hàng',
    category: 'Quản lý mặt hàng',
  },
  '/customers': { title: 'Khách hàng', category: 'Khách hàng' },

  // HRMSS Admin Routes
  '/admin/employees': { title: 'Quản lý nhân viên', category: 'Quản lý' },
  '/admin/customers': { title: 'Quản lý khách hàng', category: 'Quản lý' },
  '/admin/services': { title: 'Quản lý dịch vụ', category: 'Quản lý' },
  '/admin/orders': { title: 'Yêu cầu dịch vụ', category: 'Quản lý' },
  '/admin/payments': { title: 'Quản lý thanh toán', category: 'Quản lý' },
  '/payments': { title: 'Quản lý thanh toán', category: 'Quản lý' },
  '/admin/handovers': { title: 'Bàn giao tiền mặt', category: 'Quản lý' },
  '/handovers': { title: 'Bàn giao tiền mặt', category: 'Quản lý' },
  '/admin/receivables': { title: 'Quản lý công nợ', category: 'Quản lý' },
  '/receivables': { title: 'Quản lý công nợ', category: 'Quản lý' },
  '/admin/warranties': { title: 'Quản lý bảo hành', category: 'Bảo hành' },
  '/warranties': { title: 'Quản lý bảo hành', category: 'Bảo hành' },
  '/admin/technicians': { title: 'Điều phối & Lịch hẹn', category: 'Quản lý' },
  '/admin/service-categories': {
    title: 'Loại dịch vụ',
    category: 'Quản lý dịch vụ',
  },
  '/admin/roles': { title: 'Vai trò & phân quyền', category: 'Hệ thống' },
  '/admin/menus': { title: 'Quản lý menu', category: 'Hệ thống' },

  // Orders & Requests
  '/orders': { title: 'Yêu cầu dịch vụ', category: 'Quản lý' },
  '/requests': { title: 'Yêu cầu dịch vụ', category: 'Quản lý' },
  '/admin/requests': { title: 'Yêu cầu dịch vụ', category: 'Quản lý' },
  '/service-requests': { title: 'Yêu cầu dịch vụ', category: 'Quản lý' },
  '/admin/service-requests': { title: 'Yêu cầu dịch vụ', category: 'Quản lý' },
  '/office/requests': { title: 'Yêu cầu dịch vụ', category: 'Quản lý' },
  '/admin/office/requests': { title: 'Yêu cầu dịch vụ', category: 'Quản lý' },

  // Nhân sự (HR)
  '/services': { title: 'Danh mục Dịch vụ', category: 'Quản lý' },
  '/service-categories': {
    title: 'Loại dịch vụ',
    category: 'Danh mục Dịch vụ',
  },
  '/services/manage': {
    title: 'Danh mục Dịch vụ',
    category: 'Chức năng & Phân Quyền',
  },
  '/accounts': { title: 'Tài khoản người dùng', category: 'Quản lý' },
  '/users': { title: 'Quản lý nhân sự', category: 'Nhân sự' },
  '/users/list': { title: 'Quản lý nhân sự', category: 'Nhân sự' },
  '/positions': { title: 'Chức vụ', category: 'Nhân sự' },
  '/roles': { title: 'Vai trò & phân quyền', category: 'Nhân sự' },

  // Chấm công
  '/attendance': { title: 'Bảng chấm công', category: 'Chấm công' },
  '/attendance/me': { title: 'Chấm công của tôi', category: 'Chấm công' },
  '/attendance/approvals': {
    title: 'Duyệt chấm công',
    category: 'Chấm công',
  },
  '/attendance/shift-templates': {
    title: 'Ca mẫu văn phòng',
    category: 'Chấm công',
  },
  '/shifts': { title: 'Ca mẫu văn phòng', category: 'Chấm công' },
  '/attendance/shifts': { title: 'Ca mẫu văn phòng', category: 'Chấm công' },
  '/attendance/periods': { title: 'Kỳ tính lương (Đang phát triển)', category: 'Chấm công' },
  '/violations': { title: 'Vi phạm (Đang phát triển)', category: 'Chấm công' },
  '/violations/me': { title: 'Vi phạm (Đang phát triển)', category: 'Chấm công' },

  // Lương (Payroll & Salaries - Coming soon)
  // TODO(payroll): bật lại khi có docs/FE_HANDOFF_PAYROLL.md
  '/payroll': { title: 'Bảng lương (Đang phát triển)', category: 'Lương' },
  '/salaries/config': {
    title: 'Cấu hình lương (Đang phát triển)',
    category: 'Lương',
  },
  '/salaries/config/periods': {
    title: 'Kỳ tính lương',
    category: 'Cấu hình lương',
  },
  '/salaries/config/attendance-bonuses': {
    title: 'Thưởng chuyên cần riêng',
    category: 'Cấu hình lương',
  },
  '/salaries/config/shift-rates': {
    title: 'Đơn giá ca',
    category: 'Cấu hình lương',
  },
  '/salaries/config/allowances': {
    title: 'Phụ cấp trách nhiệm',
    category: 'Cấu hình lương',
  },
  '/salaries/config/commissions': {
    title: 'Hoa hồng',
    category: 'Cấu hình lương',
  },
  // Backward compatibility routes
  '/payroll/config/shift-rates': {
    title: 'Đơn giá ca',
    category: 'Cấu hình lương',
  },
  '/payroll/config/allowances': {
    title: 'Phụ cấp trách nhiệm',
    category: 'Cấu hình lương',
  },
  '/payroll/config/commissions': {
    title: 'Hoa hồng',
    category: 'Cấu hình lương',
  },

  // Hệ thống
  '/settings/menus': { title: 'Quản lý menu', category: 'Hệ thống' },

  // Authentication
  '/auth/signin': { title: 'Đăng nhập', category: 'Xác thực' },
  '/auth/signup': { title: 'Đăng ký', category: 'Xác thực' },
  '/auth/2fa': { title: 'Xác thực hai lớp (2FA)', category: 'Xác thực' },
  '/auth/change-password': { title: 'Đổi mật khẩu', category: 'Xác thực' },
  '/auth/reset-password': { title: 'Đặt lại mật khẩu', category: 'Xác thực' },
  '/auth/onboarding': { title: 'Khởi tạo hồ sơ ban đầu', category: 'Xác thực' },
  '/auth/classic/signin': { title: 'Đăng nhập', category: 'Xác thực' },
  '/auth/classic/signup': { title: 'Đăng ký', category: 'Xác thực' },
  '/auth/classic/2fa': {
    title: 'Xác thực hai lớp (2FA)',
    category: 'Xác thực',
  },

  // Errors
  '/error/404': { title: 'Không tìm thấy trang', category: 'Lỗi' },
  '/error/500': { title: 'Lỗi máy chủ', category: 'Lỗi' },
};

/**
 * Recursively search a menu configuration for matching item title and category
 */
function findInMenu(
  items: MenuItem[],
  pathname: string,
  parentTitle?: string,
): PageInfo | null {
  for (const item of items) {
    if (
      item.path &&
      (item.path === pathname ||
        (item.path !== '/' && pathname.startsWith(item.path)))
    ) {
      return {
        title: item.title || 'Trang',
        category: parentTitle || 'Hệ thống',
      };
    }
    if (item.children && item.children.length > 0) {
      const match = findInMenu(
        item.children,
        pathname,
        item.title || parentTitle,
      );
      if (match) return match;
    }
  }
  return null;
}

/**
 * Resolves the PageInfo (title & category) for any given pathname
 */
export function getPageInfo(
  pathname: string,
  customMenu?: MenuItem[],
): PageInfo {
  const normalizedPath = pathname.replace(/\/+$/, '') || '/';

  // 1. Direct dictionary match
  if (ROUTE_TITLE_MAP[normalizedPath]) {
    return ROUTE_TITLE_MAP[normalizedPath];
  }

  // 2. Pattern matches for dynamic routes (e.g., /users/:id/profile)
  if (/^\/users\/[^/]+\/profile$/.test(normalizedPath)) {
    return { title: 'Hồ sơ nhân viên', category: 'Nhân sự' };
  }

  // 3. Prefix matching against known routes
  for (const [route, info] of Object.entries(ROUTE_TITLE_MAP)) {
    if (route !== '/' && normalizedPath.startsWith(route)) {
      return info;
    }
  }

  // 4. Menu configuration search
  const menuMatch = findInMenu(customMenu || MENU_SIDEBAR, normalizedPath);
  if (menuMatch) {
    return menuMatch;
  }

  // 5. Fallback formatting from path segments
  const parts = normalizedPath.split('/').filter(Boolean);
  if (parts.length === 0) {
    return { title: 'Bảng điều khiển', category: 'Tổng quan' };
  }

  const title = parts[parts.length - 1]
    .replace(/[-_]/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

  const category =
    parts.length > 1
      ? parts[0].replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
      : 'Hệ thống';

  return { title, category };
}

/**
 * Format full browser document title with application name suffix
 */
export function formatPageTitle(pageTitle?: string): string {
  const appName = import.meta.env.VITE_APP_NAME || 'HRMSS';
  if (!pageTitle) return appName;
  return `${pageTitle} - ${appName}`;
}
