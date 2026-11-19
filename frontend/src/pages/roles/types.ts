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
 * Cấu hình các Module chức năng chuẩn của hệ thống
 */
export const BACKEND_MODULE_CONFIG: Record<
  string,
  { label: string; iconName: string; description: string }
> = {
  customer_management: {
    label: 'Quản lý khách hàng',
    iconName: 'contact',
    description: 'Tài khoản khách hàng, thông tin hồ sơ và sổ địa chỉ',
  },
  employee_management: {
    label: 'Quản lý nhân sự',
    iconName: 'users',
    description:
      'Tài khoản nhân viên, hồ sơ nhân sự, chức vụ và phân quyền nội bộ',
  },
  role_permission: {
    label: 'Vai trò & Phân quyền',
    iconName: 'shield-check',
    description: 'Cấu hình vai trò và ma trận quyền hạn truy cập hệ thống',
  },
  system_settings: {
    label: 'Cài đặt hệ thống & Dịch vụ',
    iconName: 'settings',
    description: 'Danh mục dịch vụ, loại dịch vụ và cấu hình menu điều hướng',
  },
  service_orders: {
    label: 'Đơn hàng & Yêu cầu dịch vụ',
    iconName: 'shopping-bag',
    description: 'Xử lý các yêu cầu sửa chữa, đơn dịch vụ và tệp đính kèm',
  },
  technicians: {
    label: 'Kỹ thuật viên & Chuyên môn',
    iconName: 'wrench',
    description:
      'Chuyên môn thợ, ca làm việc, định vị GPS và phân công công việc',
  },
  attendance: {
    label: 'Chấm công & Ca làm việc',
    iconName: 'calendar-check',
    description: 'Quản lý dữ liệu chấm công và điểm danh nhân viên',
  },
  salaries: {
    label: 'Lương & Phụ cấp',
    iconName: 'banknote',
    description: 'Cấu hình và duyệt bảng lương nhân sự',
  },
  inventory: {
    label: 'Kho & Mặt hàng',
    iconName: 'package',
    description: 'Quản lý thiết bị, linh kiện và phụ tùng vật tư',
  },
};

/**
 * Phân bổ quyền vào đúng mục chức năng
 */
export const PERMISSION_MODULE_MAP: Record<string, string> = {
  // 1. Quản lý khách hàng
  'customer.read': 'customer_management',
  'account.read': 'customer_management',
  'address.manage.own': 'customer_management',
  'account.delete': 'customer_management',

  // 2. Quản lý nhân sự
  'profile.read.own': 'employee_management',
  'profile.update.own': 'employee_management',
  'user.read.all': 'employee_management',
  'user.create': 'employee_management',
  'user.update': 'employee_management',
  'user.manage': 'employee_management',
  'user.role.assign': 'employee_management',
  'position.manage': 'employee_management',

  // 3. Vai trò & Phân quyền
  'role.read': 'role_permission',
  'permission.read': 'role_permission',
  'role.manage': 'role_permission',
  'role.permission.manage': 'role_permission',

  // 4. Cài đặt hệ thống & Dịch vụ
  'service.read': 'system_settings',
  'category.read': 'system_settings',
  'service.manage': 'system_settings',
  'category.manage': 'system_settings',
  'menu.manage': 'system_settings',

  // 5. Đơn hàng & Yêu cầu dịch vụ
  'request.read.own': 'service_orders',
  'request.create.own': 'service_orders',
  'request.read.all': 'service_orders',
  'request.manage': 'service_orders',
  'attachment.upload': 'service_orders',

  // 6. Kỹ thuật viên & Chuyên môn
  'request.read.assigned': 'technicians',
  'visit.update.assigned': 'technicians',
  'specialty.read': 'technicians',
  'specialty.manage': 'technicians',
  'location.update.own': 'technicians',
  'location.read.all': 'technicians',
  'shift.manage': 'technicians',
  'schedule.manage': 'technicians',

  // 7. Chấm công
  'attendance.clock.own': 'attendance',
  'attendance.record.own': 'attendance',
  'attendance.read.all': 'attendance',
  'attendance.review': 'attendance',
  'attendance.config.manage': 'attendance',
  'attendance.manage': 'attendance',

  // 8. Lương & Phụ cấp
  'salary.read.own': 'salaries',
  'salary.read.all': 'salaries',
  'salary.manage': 'salaries',

  // 9. Kho & Mặt hàng
  'inventory.read': 'inventory',
  'inventory.manage': 'inventory',
};

/**
 * Thứ tự hiển thị quyền logic bên trong từng module
 */
export const PERMISSION_ORDER_MAP: Record<string, number> = {
  // 1. Quản lý khách hàng
  'customer.read': 10,
  'account.read': 20,
  'address.manage.own': 30,
  'account.delete': 40,

  // 2. Quản lý nhân sự
  'profile.read.own': 10,
  'profile.update.own': 20,
  'user.read.all': 30,
  'user.create': 40,
  'user.update': 50,
  'user.manage': 60,
  'user.role.assign': 70,
  'position.manage': 80,

  // 3. Vai trò & Phân quyền
  'role.read': 10,
  'permission.read': 20,
  'role.manage': 30,
  'role.permission.manage': 40,

  // 4. Cài đặt hệ thống & Dịch vụ
  'service.read': 8,
  'category.read': 18,
  'service.manage': 10,
  'category.manage': 20,
  'menu.manage': 30,

  // 5. Đơn hàng & Yêu cầu dịch vụ
  'request.read.own': 10,
  'request.create.own': 20,
  'request.read.all': 30,
  'request.manage': 40,
  'attachment.upload': 50,

  // 6. Kỹ thuật viên & Chuyên môn
  'request.read.assigned': 10,
  'visit.update.assigned': 20,
  'specialty.read': 30,
  'specialty.manage': 40,
  'location.update.own': 50,
  'location.read.all': 60,
  'shift.manage': 70,
  'schedule.manage': 80,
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

  const slug = normalized.replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');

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
 * Việt hóa chuẩn xác và thân thiện tên các quyền hạn trong hệ thống
 */
export const PERMISSION_METADATA: Record<string, PermissionMeta> = {
  // --- 1. Quản lý Người dùng & Nhân sự ---
  'profile.read.own': {
    title: 'Xem hồ sơ cá nhân',
    description: 'Xem thông tin hồ sơ của chính mình',
  },
  'profile.update.own': {
    title: 'Cập nhật hồ sơ cá nhân',
    description: 'Chỉnh sửa thông tin liên hệ và chi tiết cá nhân',
  },
  'user.read.all': {
    title: 'Xem danh sách nhân viên',
    description: 'Xem toàn bộ danh sách nhân sự nội bộ công ty',
  },
  'account.read': {
    title: 'Xem tài khoản người dùng',
    description: 'Xem toàn bộ danh sách và chi tiết các tài khoản người dùng',
  },
  'customer.read': {
    title: 'Xem danh sách khách hàng',
    description: 'Xem danh sách và thông tin chi tiết khách hàng',
  },
  'user.create': {
    title: 'Tạo tài khoản nhân viên',
    description: 'Thêm tài khoản nhân viên hoặc quản trị mới',
  },
  'user.update': {
    title: 'Khóa / mở khóa tài khoản',
    description: 'Khóa, kích hoạt lại hoặc vô hiệu hóa tài khoản nhân viên',
  },
  'user.manage': {
    title: 'Quản trị toàn diện nhân viên',
    description: 'Chỉnh sửa thông tin tài khoản, mở khóa và đặt lại mật khẩu',
  },
  'user.role.assign': {
    title: 'Gán vai trò cho nhân viên',
    description: 'Phân quyền và chỉ định vai trò cho tài khoản',
  },
  'position.manage': {
    title: 'Quản lý chức vụ',
    description: 'Thêm, sửa, xóa danh mục vị trí và chức vụ làm việc',
  },
  'address.manage.own': {
    title: 'Quản lý địa chỉ cá nhân',
    description: 'Thêm, sửa và cập nhật sổ địa chỉ của bản thân',
  },
  'account.delete': {
    title: 'Xóa vĩnh viễn tài khoản',
    description: 'Xóa hoàn toàn tài khoản khỏi cơ sở dữ liệu hệ thống',
  },

  // --- 2. Vai trò & Phân quyền ---
  'role.read': {
    title: 'Xem danh sách vai trò',
    description: 'Xem toàn bộ các vai trò người dùng trong hệ thống',
  },
  'permission.read': {
    title: 'Xem danh mục quyền hạn',
    description: 'Xem bảng phân loại danh mục quyền hạn hệ thống',
  },
  'role.manage': {
    title: 'Quản lý vai trò',
    description: 'Tạo vai trò mới, chỉnh sửa thông tin hoặc xóa vai trò',
  },
  'role.permission.manage': {
    title: 'Chỉnh sửa ma trận phân quyền',
    description: 'Cấp hoặc thu hồi quyền hạn chi tiết cho từng vai trò',
  },

  // --- 3. Cài đặt Hệ thống & Dịch vụ ---
  'service.read': {
    title: 'Xem dịch vụ',
    description: 'Xem danh sách và chi tiết, bao gồm dịch vụ ngừng cung cấp.',
  },
  'category.read': {
    title: 'Xem loại dịch vụ',
    description:
      'Xem danh sách và chi tiết, bao gồm loại dịch vụ ngừng cung cấp.',
  },
  'service.manage': {
    title: 'Quản lý danh mục dịch vụ',
    description: 'Thêm, sửa, cập nhật giá, bật/tắt dịch vụ và xuất nhập Excel',
  },
  'category.manage': {
    title: 'Quản lý loại dịch vụ',
    description: 'Thêm, sửa icon, phân loại nhóm dịch vụ sửa chữa',
  },
  'menu.manage': {
    title: 'Quản trị menu điều hướng',
    description:
      'Cấu hình cây menu sidebar, thứ tự hiển thị và phân quyền menu',
  },

  // --- 4. Đơn hàng & Yêu cầu dịch vụ ---
  'request.read.own': {
    title: 'Xem yêu cầu của tôi',
    description: 'Xem các phiếu yêu cầu dịch vụ do chính mình tạo',
  },
  'request.create.own': {
    title: 'Tạo phiếu yêu cầu dịch vụ',
    description: 'Tạo mới phiếu yêu cầu dịch vụ sửa chữa',
  },
  'request.read.all': {
    title: 'Xem tất cả yêu cầu dịch vụ',
    description: 'Xem toàn bộ phiếu yêu cầu và đơn đặt dịch vụ trên hệ thống',
  },
  'request.manage': {
    title: 'Quản lý & điều phối yêu cầu',
    description: 'Tiếp nhận, duyệt, hủy và phân bổ đơn yêu cầu sửa chữa',
  },
  'attachment.upload': {
    title: 'Tải tệp & ảnh đính kèm',
    description: 'Đăng tải hình ảnh hiện trạng, biên bản lên đơn yêu cầu',
  },

  // --- 5. Kỹ thuật viên & Chuyên môn ---
  'request.read.assigned': {
    title: 'Xem công việc được phân công',
    description: 'Kỹ thuật viên theo dõi các đơn việc được điều phối trực tiếp',
  },
  'visit.update.assigned': {
    title: 'Cập nhật tiến độ khảo sát',
    description:
      'Ghi nhận kết quả kiểm tra, khảo sát và tiến độ xử lý ngoài thực tế',
  },
  'specialty.read': {
    title: 'Xem chuyên môn kỹ thuật',
    description: 'Xem danh sách kỹ thuật viên theo nhóm dịch vụ chuyên môn',
  },
  'specialty.manage': {
    title: 'Quản lý chuyên môn kỹ thuật',
    description: 'Cấu hình và chỉ định tay nghề, chuyên môn thợ sửa chữa',
  },
  'location.update.own': {
    title: 'Cập nhật vị trí công tác',
    description: 'Chia sẻ tọa độ GPS làm việc khi thợ di chuyển ngoài thực địa',
  },
  'location.read.all': {
    title: 'Giám sát vị trí kỹ thuật viên',
    description: 'Theo dõi vị trí thời gian thực của đội ngũ thợ trên bản đồ',
  },
  'shift.manage': {
    title: 'Quản lý ca làm việc',
    description: 'Thiết lập khung giờ, thời gian làm việc và ca trực',
  },
  'schedule.manage': {
    title: 'Lịch trực & Phân công ca',
    description: 'Xếp lịch làm việc và phân bổ nhân sự vào các ca',
  },

  // --- 6. Chấm công & Điểm danh ---
  'attendance.clock.own': {
    title: 'Chấm công cá nhân',
    description: 'Vào ca và kết thúc ca làm việc hàng ngày (GPS / Ghi chú)',
  },
  'attendance.record.own': {
    title: 'Chấm công cá nhân (cũ)',
    description: 'Điểm danh vào ca và kết thúc ca làm việc hàng ngày',
  },
  'attendance.read.all': {
    title: 'Xem dữ liệu chấm công',
    description: 'Xem lịch sử và bảng tổng hợp chấm công của toàn bộ nhân sự',
  },
  'attendance.review': {
    title: 'Duyệt & Xử lý chấm công',
    description: 'Phê duyệt hoặc từ chối yêu cầu chấm công của nhân viên',
  },
  'attendance.config.manage': {
    title: 'Quản lý ca mẫu văn phòng',
    description: 'Thêm, sửa, cấu hình các khung ca mẫu văn phòng cố định',
  },
  'attendance.manage': {
    title: 'Duyệt & Quản lý chấm công (cũ)',
    description: 'Duyệt giải trình đi trễ, về sớm và chỉnh sửa công nhật',
  },

  // --- 7. Lương & Phụ cấp ---
  'salary.read.own': {
    title: 'Xem phiếu lương cá nhân',
    description: 'Tra cứu bảng lương và thu nhập hàng tháng của bản thân',
  },
  'salary.read.all': {
    title: 'Xem bảng lương toàn công ty',
    description: 'Xem danh sách bảng thanh toán lương của tất cả nhân viên',
  },
  'salary.manage': {
    title: 'Quản lý chính sách & Bảng lương',
    description: 'Cấu hình bậc lương, phụ cấp, tiền thưởng và chốt kỳ lương',
  },

  // --- 8. Kho & Mặt hàng ---
  'inventory.read': {
    title: 'Xem kho và vật tư',
    description: 'Xem tồn kho thiết bị, linh kiện và phụ tùng thay thế',
  },
  'inventory.manage': {
    title: 'Quản lý nhập xuất kho',
    description: 'Lập phiếu nhập kho, xuất kho và điều chuyển linh kiện',
  },
};

export const MODULE_NAMES: Record<string, string> = {
  customer_management: 'Quản lý khách hàng',
  employee_management: 'Quản lý nhân sự',
  user_management: 'Quản lý nhân sự',
  role_permission: 'Vai trò & Phân quyền',
  system_settings: 'Cài đặt hệ thống & Dịch vụ',
  service_orders: 'Đơn hàng & Yêu cầu dịch vụ',
  technicians: 'Kỹ thuật viên & Chuyên môn',
  attendance: 'Chấm công & Ca làm việc',
  salaries: 'Lương & Phụ cấp',
  inventory: 'Kho & Mặt hàng',
  customers: 'Quản lý khách hàng',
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

/**
 * Lấy tiêu đề quyền ưu tiên tiếng Việt từ bảng metadata
 */
export function getPermissionTitle(perm: {
  code?: string;
  name?: string;
  action?: string;
}): string {
  if (perm.code && PERMISSION_METADATA[perm.code]?.title) {
    return PERMISSION_METADATA[perm.code].title;
  }
  return formatActionTitle(perm.action || perm.name, perm.code);
}

/**
 * Lấy mô tả chi tiết của quyền
 */
export function getPermissionDescription(perm: {
  code?: string;
  description?: string;
}): string {
  if (perm.code && PERMISSION_METADATA[perm.code]?.description) {
    return PERMISSION_METADATA[perm.code].description!;
  }
  return perm.description || '';
}

export function formatActionTitle(
  action?: string | null,
  code?: string,
): string {
  if (code && PERMISSION_METADATA[code]?.title) {
    return PERMISSION_METADATA[code].title;
  }
  if (!action) return code || 'Quyền hệ thống';
  return action.charAt(0).toUpperCase() + action.slice(1).replace(/_/g, ' ');
}
