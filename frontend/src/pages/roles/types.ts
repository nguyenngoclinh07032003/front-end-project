export interface RoleItem {
  id: string | number;
  name?: string;
  role_name?: string;
  code?: string;
  role_code?: string;
  description?: string | null;
  permissionCount?: number;
  permission_count?: number;
  userCount?: number;
  user_count?: number;
  isSystem?: boolean;
  is_system?: boolean;
  permissionsLocked?: boolean;
  permissions_locked?: boolean;
  permission_ids?: string[];
}

export interface PermissionItem {
  id: string | number;
  code: string;
  module: string;
  name?: string;
  description?: string;
  action?: string;
}

export interface RoleDetail extends RoleItem {
  permissions?: PermissionItem[];
  permission_ids?: string[];
}

export interface CreateRoleDto {
  role_code: string;
  role_name: string;
  description?: string | null;
  permission_ids?: string[];
}

export interface UpdateRoleDto {
  role_name?: string;
  description?: string | null;
}

export interface UpdateRolePermissionsDto {
  permission_ids: string[];
}

export function formatRoleName(name?: string | null): string {
  if (!name) return '';
  return name
    .replace(/[_-]+/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/**
 * 5 Module chuẩn backend (§1.4, §2.6, §7)
 */
export const BACKEND_MODULE_CONFIG: Record<
  string,
  { label: string; iconName: string; description: string }
> = {
  user_management: {
    label: 'Quản lý người dùng & Nhân sự',
    iconName: 'users',
    description: 'Tài khoản nhân viên, khách hàng, hồ sơ và phân quyền quản trị',
  },
  role_permission: {
    label: 'Vai trò & Phân quyền',
    iconName: 'shield-check',
    description: 'Cấu hình vai trò và ma trận quyền hạn truy cập',
  },
  system_settings: {
    label: 'Cài đặt hệ thống & Dịch vụ',
    iconName: 'settings',
    description: 'Danh mục dịch vụ, loại dịch vụ và cấu hình menu điều hướng',
  },
  service_orders: {
    label: 'Đơn hàng & Yêu cầu dịch vụ',
    iconName: 'shopping-bag',
    description: 'Xử lý các yêu cầu sửa chữa, đơn dịch vụ và đơn hàng',
  },
  technicians: {
    label: 'Kỹ thuật viên & Chuyên môn',
    iconName: 'wrench',
    description: 'Chuyên môn thợ, ca làm việc, định vị và lịch phân công',
  },
};

/**
 * Generates a valid role business key from a human description.
 */
export function generateRoleKeyFromDescription(desc: string): string {
  if (!desc) return '';
  const normalized = desc
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase();

  const slug = normalized
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

  if (!slug) return '';
  if (/^[0-9]/.test(slug)) {
    return `role_${slug}`;
  }
  return slug;
}

/**
 * Danh sách quyền nhạy cảm cao cần cảnh báo thị giác đặc biệt
 */
export const SENSITIVE_PERMISSIONS: string[] = [
  'role.permission.manage',
  'roles:manage',
  'user.role.assign',
  'account.delete',
  'user.manage',
  'menu.manage',
  'menus:manage',
  'customer_orders:view_credential',
  'collaborator_orders:view_credential',
];

export interface PermissionMeta {
  title: string;
  description?: string;
}

/**
 * Việt hóa tên quyền người dùng dễ hiểu
 */
export const PERMISSION_METADATA: Record<string, PermissionMeta> = {
  'user.read.all': {
    title: 'Xem danh sách nhân sự',
    description: 'Xem toàn bộ danh sách nhân viên nội bộ',
  },
  'account.read': {
    title: 'Xem tài khoản khách hàng',
    description: 'Xem danh sách và chi tiết tài khoản khách hàng',
  },
  'user.create': {
    title: 'Tạo tài khoản',
    description: 'Tạo tài khoản nhân viên mới hoặc tài khoản quản trị',
  },
  'user.update': {
    title: 'Cập nhật tài khoản',
    description: 'Khóa / vô hiệu hóa hoặc chỉnh sửa trạng thái tài khoản',
  },
  'user.manage': {
    title: 'Quản lý toàn diện tài khoản',
    description: 'Sửa tài khoản, mở khóa, reset mật khẩu',
  },
  'user.role.assign': {
    title: 'Gán vai trò cho tài khoản',
    description: 'Phân quyền và chỉ định vai trò cho người dùng',
  },
  'account.delete': {
    title: 'Xóa vĩnh viễn tài khoản',
    description: 'Xóa hoàn toàn tài khoản khỏi cơ sở dữ liệu',
  },
  'position.manage': {
    title: 'Quản lý chức vụ',
    description: 'Thêm, sửa, xóa danh mục chức vụ làm việc',
  },
  'role.read': {
    title: 'Xem danh sách vai trò',
    description: 'Xem các vai trò hiện có trong hệ thống',
  },
  'permission.read': {
    title: 'Xem danh mục quyền',
    description: 'Xem toàn bộ danh mục quyền hạn của hệ thống',
  },
  'role.manage': {
    title: 'Quản lý vai trò',
    description: 'Tạo mới, đổi tên và xóa vai trò',
  },
  'role.permission.manage': {
    title: 'Sửa ma trận phân quyền',
    description: 'Cấp hoặc thu hồi quyền hạn cho từng vai trò',
  },
  'menu.manage': {
    title: 'Quản trị menu điều hướng',
    description: 'Cấu hình cây menu sidebar và quyền xem menu',
  },
  'service.manage': {
    title: 'Quản lý dịch vụ',
    description: 'Thêm, sửa giá, ẩn/hiện danh mục dịch vụ sửa chữa',
  },
  'category.manage': {
    title: 'Quản lý loại dịch vụ',
    description: 'Quản trị các nhóm phân loại dịch vụ',
  },
  'specialty.read': {
    title: 'Xem chuyên môn thợ',
    description: 'Xem danh sách kỹ thuật viên theo dịch vụ',
  },
  'specialty.manage': {
    title: 'Quản lý chuyên môn thợ',
    description: 'Gán và phân loại chuyên môn cho thợ',
  },
  'profile.read.own': {
    title: 'Xem hồ sơ cá nhân',
    description: 'Đọc thông tin hồ sơ của chính mình',
  },
  'profile.update.own': {
    title: 'Cập nhật hồ sơ cá nhân',
    description: 'Chỉnh sửa thông tin liên hệ của chính mình',
  },
  'location.update.own': {
    title: 'Cập nhật vị trí làm việc',
    description: 'Chia sẻ tọa độ GPS khi nhận việc ngoài thực địa',
  },
  'location.read.all': {
    title: 'Xem vị trí kỹ thuật viên',
    description: 'Giám sát vị trí của đội ngũ thợ trên bản đồ',
  },
  'shift.manage': {
    title: 'Quản lý ca làm việc',
    description: 'Cấu hình các ca làm việc của nhân sự',
  },
  'schedule.manage': {
    title: 'Lịch và phân công',
    description: 'Điều phối và xếp lịch thực hiện công việc',
  },
  'request.read.own': {
    title: 'Xem yêu cầu của mình',
    description: 'Xem các yêu cầu sửa chữa do chính mình tạo',
  },
  'request.create.own': {
    title: 'Tạo yêu cầu sửa chữa',
    description: 'Tạo mới phiếu yêu cầu dịch vụ sửa chữa',
  },
  'request.read.assigned': {
    title: 'Xem yêu cầu được giao',
    description: 'Kỹ thuật viên xem các yêu cầu được điều phối',
  },
  'visit.update.assigned': {
    title: 'Cập nhật lịch hẹn khảo sát',
    description: 'Ghi nhận tiến độ và thời gian kiểm tra',
  },
  'request.read.all': {
    title: 'Xem tất cả yêu cầu',
    description: 'Xem toàn bộ danh sách phiếu yêu cầu trên hệ thống',
  },
  'request.manage': {
    title: 'Quản lý yêu cầu sửa chữa',
    description: 'Duyệt, hủy, điều phối và xử lý đơn yêu cầu',
  },
};

export const MODULE_NAMES: Record<string, string> = {
  user_management: 'Quản lý người dùng & Nhân sự',
  role_permission: 'Vai trò & Phân quyền',
  system_settings: 'Cài đặt hệ thống & Dịch vụ',
  service_orders: 'Đơn hàng & Dịch vụ',
  technicians: 'Kỹ thuật viên & Chuyên môn',
  attendance: 'Chấm công & Ca làm việc',
  salaries: 'Lương & Phụ cấp',
  inventory: 'Kho & Mặt hàng',
  customers: 'Khách hàng',
};

export function getModuleLabel(moduleKey: string): string {
  if (BACKEND_MODULE_CONFIG[moduleKey]) {
    return BACKEND_MODULE_CONFIG[moduleKey].label;
  }
  if (MODULE_NAMES[moduleKey]) {
    return MODULE_NAMES[moduleKey];
  }
  return moduleKey
    .replace(/[_-]+/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export function formatActionTitle(action?: string | null, code?: string): string {
  if (code && PERMISSION_METADATA[code]?.title) {
    return PERMISSION_METADATA[code].title;
  }
  if (!action) return code || 'Quyền hệ thống';
  return action.charAt(0).toUpperCase() + action.slice(1).replace(/_/g, ' ');
}
