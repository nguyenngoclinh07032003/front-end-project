import type {
  UserAccount,
  Role,
  Permission,
  ModuleGroup,
  CreateUserData,
  UpdateUserData,
  CreateRoleData,
  UpdateRoleData,
} from '../types/admin';

// ============================================================================
// DỮ LIỆU MẶC ĐỊNH (DEFAULT SEED DATA)
// ============================================================================

export const DEFAULT_PERMISSIONS: Permission[] = [
  // Quản lý người dùng
  { id: 'perm_user_view', code: 'user:view', name: 'Xem danh sách tài khoản', module: 'user_management', description: 'Xem danh sách, tìm kiếm và chi tiết tài khoản' },
  { id: 'perm_user_create', code: 'user:create', name: 'Tạo tài khoản mới', module: 'user_management', description: 'Thêm tài khoản nhân viên hoặc khách hàng mới' },
  { id: 'perm_user_update', code: 'user:update', name: 'Chỉnh sửa tài khoản', module: 'user_management', description: 'Cập nhật thông tin liên hệ, phòng ban của tài khoản' },
  { id: 'perm_user_lock', code: 'user:lock', name: 'Khóa / Mở khóa tài khoản', module: 'user_management', description: 'Thay đổi trạng thái hoạt động của tài khoản người dùng' },

  // Quản lý vai trò & Phân quyền
  { id: 'perm_role_view', code: 'role:view', name: 'Xem danh mục vai trò', module: 'role_permission', description: 'Xem danh sách các vai trò và quyền hạn được gán' },
  { id: 'perm_role_create', code: 'role:create', name: 'Tạo vai trò mới', module: 'role_permission', description: 'Tạo nhóm vai trò chức danh mới trong hệ thống' },
  { id: 'perm_role_update', code: 'role:update', name: 'Chỉnh sửa vai trò', module: 'role_permission', description: 'Sửa tên, mô tả và phạm vi của vai trò' },
  { id: 'perm_role_delete', code: 'role:delete', name: 'Xóa vai trò tùy chỉnh', module: 'role_permission', description: 'Xóa các vai trò tự tạo không còn sử dụng' },
  { id: 'perm_role_assign', code: 'role:assign', name: 'Gán vai trò cho người dùng', module: 'role_permission', description: 'Thay đổi chức vụ/vai trò của tài khoản' },
  { id: 'perm_permission_matrix', code: 'permission:matrix', name: 'Cấu hình ma trận phân quyền', module: 'role_permission', description: 'Gán hoặc thu hồi quyền hạn đối với từng vai trò' },

  // Quản lý đơn dịch vụ & Đặt lịch
  { id: 'perm_order_view', code: 'order:view', name: 'Xem đơn đặt dịch vụ', module: 'service_orders', description: 'Xem danh sách các yêu cầu sửa chữa, bảo dưỡng' },
  { id: 'perm_order_create', code: 'order:create', name: 'Tạo đơn dịch vụ mới', module: 'service_orders', description: 'Tạo phiếu sửa chữa bảo trì cho khách hàng' },
  { id: 'perm_order_assign', code: 'order:assign', name: 'Điều phối & Phân công kỹ thuật viên', module: 'service_orders', description: 'Giao ca, giao địa bàn cho kỹ thuật viên' },
  { id: 'perm_order_status', code: 'order:status', name: 'Cập nhật tiến độ đơn', module: 'service_orders', description: 'Chuyển trạng thái đơn: Tiếp nhận, Đang xử lý, Hoàn thành' },

  // Quản lý Kỹ thuật viên
  { id: 'perm_tech_view', code: 'tech:view', name: 'Xem danh sách kỹ thuật viên', module: 'technicians', description: 'Xem hồ sơ, tay nghề và lịch làm việc của thợ' },
  { id: 'perm_tech_schedule', code: 'tech:schedule', name: 'Quản lý lịch ca trực', module: 'technicians', description: 'Sắp xếp ca làm việc và khu vực phụ trách' },
  { id: 'perm_tech_rating', code: 'tech:rating', name: 'Quản lý đánh giá kỹ thuật viên', module: 'technicians', description: 'Xem phản hồi và điểm chất lượng dịch vụ' },

  // Quản lý Khách hàng
  { id: 'perm_customer_view', code: 'customer:view', name: 'Xem danh sách khách hàng', module: 'customers', description: 'Xem lịch sử bảo hành, hợp đồng bảo trì của khách hàng' },
  { id: 'perm_customer_edit', code: 'customer:edit', name: 'Quản lý điểm & thông tin khách', module: 'customers', description: 'Cập nhật hạng thành viên, tích điểm HRMSS Rewards' },

  // Báo cáo & Thống kê
  { id: 'perm_report_view', code: 'report:view', name: 'Xem báo cáo doanh số & vận hành', module: 'reports_analytics', description: 'Xem biểu đồ thống kê đơn hoàn thành, năng suất' },
  { id: 'perm_report_export', code: 'report:export', name: 'Xuất dữ liệu Excel/PDF', module: 'reports_analytics', description: 'Tải về báo cáo định kỳ' },
];

export const MODULE_GROUPS: ModuleGroup[] = [
  {
    id: 'user_management',
    name: 'Quản lý Tài khoản (User Accounts)',
    description: 'Kiểm soát tài khoản nhân sự nội bộ và khách hàng',
    icon: 'manage_accounts',
    permissions: DEFAULT_PERMISSIONS.filter((p) => p.module === 'user_management'),
  },
  {
    id: 'role_permission',
    name: 'Vai trò & Phân quyền (Roles & Permissions)',
    description: 'Định nghĩa quyền hạn truy cập các phân hệ nghiệp vụ',
    icon: 'security',
    permissions: DEFAULT_PERMISSIONS.filter((p) => p.module === 'role_permission'),
  },
  {
    id: 'service_orders',
    name: 'Đơn Dịch vụ & Điều phối (Orders)',
    description: 'Tiếp nhận, xử lý và phân bổ công việc sửa chữa',
    icon: 'assignment',
    permissions: DEFAULT_PERMISSIONS.filter((p) => p.module === 'service_orders'),
  },
  {
    id: 'technicians',
    name: 'Kỹ thuật viên (Technicians)',
    description: 'Quản lý đội ngũ thợ máy lạnh, điện dân dụng, công nghiệp',
    icon: 'engineering',
    permissions: DEFAULT_PERMISSIONS.filter((p) => p.module === 'technicians'),
  },
  {
    id: 'customers',
    name: 'Khách hàng & Hậu mãi (CRM)',
    description: 'Hồ sơ khách hàng, bảo hành điện tử, chính sách thành viên',
    icon: 'group',
    permissions: DEFAULT_PERMISSIONS.filter((p) => p.module === 'customers'),
  },
  {
    id: 'reports_analytics',
    name: 'Báo cáo & Thống kê (Reports)',
    description: 'Doanh thu, chỉ số SLA xử lý sự cố, tỷ lệ hài lòng',
    icon: 'bar_chart',
    permissions: DEFAULT_PERMISSIONS.filter((p) => p.module === 'reports_analytics'),
  },
];

export const DEFAULT_ROLES: Role[] = [
  {
    id: 'role_super_admin',
    code: 'SUPER_ADMIN',
    name: 'Quản trị viên hệ thống (Super Admin)',
    description: 'Toàn quyền cấu hình hệ thống, quản lý tài khoản, phân quyền và dữ liệu vận hành',
    userCount: 2,
    isSystem: true,
    badgeColor: '#7c3aed',
    permissionIds: DEFAULT_PERMISSIONS.map((p) => p.id),
  },
  {
    id: 'role_manager',
    code: 'SERVICE_MANAGER',
    name: 'Quản lý dịch vụ (Manager)',
    description: 'Giám sát hoạt động điều phối kỹ thuật, báo cáo doanh thu và chăm sóc khách hàng',
    userCount: 3,
    isSystem: true,
    badgeColor: '#2563eb',
    permissionIds: [
      'perm_user_view',
      'perm_role_view',
      'perm_order_view',
      'perm_order_create',
      'perm_order_assign',
      'perm_order_status',
      'perm_tech_view',
      'perm_tech_schedule',
      'perm_tech_rating',
      'perm_customer_view',
      'perm_customer_edit',
      'perm_report_view',
      'perm_report_export',
    ],
  },
  {
    id: 'role_dispatcher',
    code: 'DISPATCHER',
    name: 'Điều phối viên (Dispatcher)',
    description: 'Tiếp nhận cuộc gọi/yêu cầu đặt lịch, sắp xếp kỹ thuật viên phù hợp địa bàn',
    userCount: 4,
    isSystem: true,
    badgeColor: '#d97706',
    permissionIds: [
      'perm_user_view',
      'perm_order_view',
      'perm_order_create',
      'perm_order_assign',
      'perm_order_status',
      'perm_tech_view',
      'perm_tech_schedule',
      'perm_customer_view',
    ],
  },
  {
    id: 'role_technician',
    code: 'TECHNICIAN',
    name: 'Kỹ thuật viên (Technician)',
    description: 'Nhận ca làm việc, cập nhật tiến độ bảo dưỡng sửa chữa thiết bị tại hiện trường',
    userCount: 8,
    isSystem: true,
    badgeColor: '#0891b2',
    permissionIds: [
      'perm_order_view',
      'perm_order_status',
      'perm_tech_view',
    ],
  },
  {
    id: 'role_customer',
    code: 'CUSTOMER',
    name: 'Khách hàng (Customer)',
    description: 'Tài khoản khách hàng cá nhân hoặc doanh nghiệp sử dụng dịch vụ của Minh Đức',
    userCount: 15,
    isSystem: true,
    badgeColor: '#059669',
    permissionIds: [
      'perm_order_view',
      'perm_order_create',
    ],
  },
];

export const DEFAULT_USERS: UserAccount[] = [
  {
    id: 'usr_001',
    fullName: 'Lê Minh Đức',
    email: 'duc.le@minhduc-hrmss.vn',
    phone: '0903123456',
    roleId: 'role_super_admin',
    roleName: 'Quản trị viên hệ thống (Super Admin)',
    status: 'active',
    department: 'Ban Giám Đốc',
    createdAt: '2025-01-10T08:00:00Z',
    lastLogin: '2026-10-30T02:45:00Z',
  },
  {
    id: 'usr_002',
    fullName: 'Nguyễn Văn Duy',
    email: 'duy.admin@minhduc-hrmss.vn',
    phone: '0912888999',
    roleId: 'role_super_admin',
    roleName: 'Quản trị viên hệ thống (Super Admin)',
    status: 'active',
    department: 'Phòng Kỹ Thuật & CNTT',
    createdAt: '2025-02-15T09:30:00Z',
    lastLogin: '2026-10-30T03:20:00Z',
  },
  {
    id: 'usr_003',
    fullName: 'Trần Thị Thu Hà',
    email: 'ha.tran@minhduc-hrmss.vn',
    phone: '0934567890',
    roleId: 'role_manager',
    roleName: 'Quản lý dịch vụ (Manager)',
    status: 'active',
    department: 'Phòng Vận Hành Dịch Vụ',
    createdAt: '2025-03-01T10:15:00Z',
    lastLogin: '2026-10-29T16:10:00Z',
  },
  {
    id: 'usr_004',
    fullName: 'Phạm Hoàng Long',
    email: 'long.pham@minhduc-hrmss.vn',
    phone: '0988776655',
    roleId: 'role_dispatcher',
    roleName: 'Điều phối viên (Dispatcher)',
    status: 'active',
    department: 'Bộ phận Tiếp Nhận & CSKH',
    createdAt: '2025-04-12T14:20:00Z',
    lastLogin: '2026-10-29T11:05:00Z',
  },
  {
    id: 'usr_005',
    fullName: 'Võ Minh Trí',
    email: 'tri.vo@minhduc-hrmss.vn',
    phone: '0977112233',
    roleId: 'role_technician',
    roleName: 'Kỹ thuật viên (Technician)',
    status: 'active',
    department: 'Đội Điện Lạnh Công Nghiệp',
    createdAt: '2025-05-18T08:45:00Z',
    lastLogin: '2026-10-28T17:30:00Z',
  },
  {
    id: 'usr_006',
    fullName: 'Đặng Tuấn Kiệt',
    email: 'kiet.dang@minhduc-hrmss.vn',
    phone: '0908990011',
    roleId: 'role_technician',
    roleName: 'Kỹ thuật viên (Technician)',
    status: 'locked',
    lockReason: 'Nghỉ việc tạm thời / Chờ bàn giao trang thiết bị',
    department: 'Đội Điều Hòa Dân Dụng',
    createdAt: '2025-06-20T11:00:00Z',
    lastLogin: '2026-09-15T09:20:00Z',
  },
  {
    id: 'usr_007',
    fullName: 'Bùi Gia Phúc (Cty Đại Nam)',
    email: 'giaphuc@dainam-corp.com',
    phone: '0903777888',
    roleId: 'role_customer',
    roleName: 'Khách hàng (Customer)',
    status: 'active',
    department: 'Khách Hàng Doanh Nghiệp',
    createdAt: '2025-07-05T15:00:00Z',
    lastLogin: '2026-10-25T14:00:00Z',
  },
  {
    id: 'usr_008',
    fullName: 'Nguyễn Thị Kim Oanh',
    email: 'kimoanh.nguyen@gmail.com',
    phone: '0918223344',
    roleId: 'role_customer',
    roleName: 'Khách hàng (Customer)',
    status: 'locked',
    lockReason: 'Tạm khóa theo yêu cầu của khách hàng (bảo mật SĐT)',
    department: 'Khách Hàng Cá Nhân',
    createdAt: '2025-08-11T13:40:00Z',
    lastLogin: '2026-08-30T10:15:00Z',
  },
];

// ============================================================================
// STORAGE HELPERS (PERSIST DEMO STATE)
// ============================================================================

const STORAGE_KEY_USERS = 'hrmss_admin_users_v1';
const STORAGE_KEY_ROLES = 'hrmss_admin_roles_v1';

function getStoredUsers(): UserAccount[] {
  if (typeof window === 'undefined') return DEFAULT_USERS;
  try {
    const data = localStorage.getItem(STORAGE_KEY_USERS);
    if (!data) {
      localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(DEFAULT_USERS));
      return DEFAULT_USERS;
    }
    return JSON.parse(data);
  } catch {
    return DEFAULT_USERS;
  }
}

function saveStoredUsers(users: UserAccount[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(users));
  } catch (err) {
    console.error('Failed to save users into localStorage', err);
  }
}

function getStoredRoles(): Role[] {
  if (typeof window === 'undefined') return DEFAULT_ROLES;
  try {
    const data = localStorage.getItem(STORAGE_KEY_ROLES);
    if (!data) {
      localStorage.setItem(STORAGE_KEY_ROLES, JSON.stringify(DEFAULT_ROLES));
      return DEFAULT_ROLES;
    }
    return JSON.parse(data);
  } catch {
    return DEFAULT_ROLES;
  }
}

function saveStoredRoles(roles: Role[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_ROLES, JSON.stringify(roles));
  } catch (err) {
    console.error('Failed to save roles into localStorage', err);
  }
}

// ============================================================================
// API METHODS (READY FOR BACKEND HOOKUP)
// ============================================================================

/**
 * 1. View User Accounts
 * BACKEND HOOK: GET /api/admin/users?search=...&role=...&status=...
 */
export async function getAdminUsers(params?: {
  search?: string;
  roleId?: string;
  status?: string;
}): Promise<UserAccount[]> {
  // Giả lập network delay ngắn cho trải nghiệm mượt mà
  await new Promise((res) => setTimeout(res, 80));

  let users = getStoredUsers();

  if (params?.search) {
    const q = params.search.toLowerCase().trim();
    users = users.filter(
      (u) =>
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.phone.includes(q) ||
        (u.department && u.department.toLowerCase().includes(q))
    );
  }

  if (params?.roleId && params.roleId !== 'all') {
    users = users.filter((u) => u.roleId === params.roleId);
  }

  if (params?.status && params.status !== 'all') {
    users = users.filter((u) => u.status === params.status);
  }

  return users;
}

/**
 * 2. Create User Account
 * BACKEND HOOK: POST /api/admin/users
 */
export async function createAdminUser(data: CreateUserData): Promise<UserAccount> {
  await new Promise((res) => setTimeout(res, 120));

  const roles = getStoredRoles();
  const matchedRole = roles.find((r) => r.id === data.roleId) || roles[0];

  const newUser: UserAccount = {
    id: `usr_${Date.now()}`,
    fullName: data.fullName.trim(),
    email: data.email.trim().toLowerCase(),
    phone: data.phone.trim(),
    roleId: matchedRole.id,
    roleName: matchedRole.name,
    department: data.department?.trim() || 'Nhân sự HRMSS',
    status: data.status || 'active',
    createdAt: new Date().toISOString(),
    lastLogin: undefined,
  };

  const currentUsers = getStoredUsers();
  const updatedUsers = [newUser, ...currentUsers];
  saveStoredUsers(updatedUsers);

  // Cập nhật đếm user của vai trò
  updateRoleUserCounts(updatedUsers);

  return newUser;
}

/**
 * 3. Update User Account
 * BACKEND HOOK: PUT /api/admin/users/:id
 */
export async function updateAdminUser(id: string, data: UpdateUserData): Promise<UserAccount> {
  await new Promise((res) => setTimeout(res, 120));

  const currentUsers = getStoredUsers();
  const index = currentUsers.findIndex((u) => u.id === id);
  if (index === -1) {
    throw new Error('Không tìm thấy tài khoản người dùng!');
  }

  const roles = getStoredRoles();
  const matchedRole = roles.find((r) => r.id === data.roleId) || roles[0];

  const updated: UserAccount = {
    ...currentUsers[index],
    fullName: data.fullName.trim(),
    email: data.email.trim().toLowerCase(),
    phone: data.phone.trim(),
    roleId: matchedRole.id,
    roleName: matchedRole.name,
    department: data.department?.trim() || currentUsers[index].department,
    status: data.status,
  };

  currentUsers[index] = updated;
  saveStoredUsers(currentUsers);
  updateRoleUserCounts(currentUsers);

  return updated;
}

/**
 * 4. Lock/Unlock Account
 * BACKEND HOOK: PATCH /api/admin/users/:id/status
 */
export async function toggleUserLock(id: string, reason?: string): Promise<UserAccount> {
  await new Promise((res) => setTimeout(res, 100));

  const currentUsers = getStoredUsers();
  const target = currentUsers.find((u) => u.id === id);
  if (!target) {
    throw new Error('Không tìm thấy tài khoản!');
  }

  const nextStatus = target.status === 'active' ? 'locked' : 'active';
  target.status = nextStatus;
  target.lockReason = nextStatus === 'locked' ? (reason || 'Tài khoản bị khóa bởi Quản trị viên') : undefined;

  saveStoredUsers(currentUsers);
  return { ...target };
}

/**
 * 5. Assign Role to User
 * BACKEND HOOK: PATCH /api/admin/users/:id/role
 */
export async function assignUserRole(userId: string, roleId: string): Promise<UserAccount> {
  await new Promise((res) => setTimeout(res, 100));

  const currentUsers = getStoredUsers();
  const target = currentUsers.find((u) => u.id === userId);
  if (!target) {
    throw new Error('Không tìm thấy tài khoản!');
  }

  const roles = getStoredRoles();
  const matchedRole = roles.find((r) => r.id === roleId);
  if (!matchedRole) {
    throw new Error('Vai trò không hợp lệ!');
  }

  target.roleId = matchedRole.id;
  target.roleName = matchedRole.name;

  saveStoredUsers(currentUsers);
  updateRoleUserCounts(currentUsers);

  return { ...target };
}

/**
 * 6. Manage Roles (Get, Create, Update, Delete)
 * BACKEND HOOK: GET /api/admin/roles
 */
export async function getAdminRoles(): Promise<Role[]> {
  await new Promise((res) => setTimeout(res, 60));
  return getStoredRoles();
}

export async function createAdminRole(data: CreateRoleData): Promise<Role> {
  await new Promise((res) => setTimeout(res, 100));

  const currentRoles = getStoredRoles();
  const newRole: Role = {
    id: `role_${Date.now()}`,
    code: data.code.toUpperCase().replace(/\s+/g, '_'),
    name: data.name.trim(),
    description: data.description.trim(),
    userCount: 0,
    permissionIds: data.permissionIds || [],
    isSystem: false,
    badgeColor: '#475569',
  };

  const updatedRoles = [...currentRoles, newRole];
  saveStoredRoles(updatedRoles);
  return newRole;
}

export async function updateAdminRole(id: string, data: UpdateRoleData): Promise<Role> {
  await new Promise((res) => setTimeout(res, 100));

  const currentRoles = getStoredRoles();
  const index = currentRoles.findIndex((r) => r.id === id);
  if (index === -1) {
    throw new Error('Không tìm thấy vai trò cần sửa!');
  }

  const updated: Role = {
    ...currentRoles[index],
    name: data.name.trim(),
    description: data.description.trim(),
    permissionIds: data.permissionIds ?? currentRoles[index].permissionIds,
  };

  currentRoles[index] = updated;
  saveStoredRoles(currentRoles);
  return updated;
}

export async function deleteAdminRole(id: string): Promise<void> {
  await new Promise((res) => setTimeout(res, 100));

  const currentRoles = getStoredRoles();
  const target = currentRoles.find((r) => r.id === id);
  if (!target) {
    throw new Error('Vai trò không tồn tại!');
  }
  if (target.isSystem) {
    throw new Error('Không thể xóa vai trò mặc định của hệ thống!');
  }

  const users = getStoredUsers();
  const hasAssignedUsers = users.some((u) => u.roleId === id);
  if (hasAssignedUsers) {
    throw new Error('Không thể xóa vai trò đang có tài khoản sử dụng! Vui lòng chuyển vai trò của người dùng trước.');
  }

  const updatedRoles = currentRoles.filter((r) => r.id !== id);
  saveStoredRoles(updatedRoles);
}

/**
 * 7. Manage Permissions (Get all, Update permissions per role)
 * BACKEND HOOK: GET /api/admin/permissions
 * BACKEND HOOK: PUT /api/admin/roles/:roleId/permissions
 */
export async function getAdminPermissions(): Promise<Permission[]> {
  await new Promise((res) => setTimeout(res, 50));
  return DEFAULT_PERMISSIONS;
}

export async function updateRolePermissions(roleId: string, permissionIds: string[]): Promise<Role> {
  await new Promise((res) => setTimeout(res, 120));

  const currentRoles = getStoredRoles();
  const index = currentRoles.findIndex((r) => r.id === roleId);
  if (index === -1) {
    throw new Error('Không tìm thấy vai trò để cập nhật quyền hạn!');
  }

  currentRoles[index].permissionIds = permissionIds;
  saveStoredRoles(currentRoles);
  return currentRoles[index];
}

// Cập nhật lại số lượng người dùng cho mỗi vai trò
function updateRoleUserCounts(users: UserAccount[]): void {
  const currentRoles = getStoredRoles();
  const countMap: Record<string, number> = {};
  for (const u of users) {
    countMap[u.roleId] = (countMap[u.roleId] || 0) + 1;
  }
  for (const r of currentRoles) {
    r.userCount = countMap[r.id] || 0;
  }
  saveStoredRoles(currentRoles);
}

