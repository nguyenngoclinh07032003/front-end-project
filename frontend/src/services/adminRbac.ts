import { apiRequest } from './httpClient';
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

export const DEFAULT_PERMISSIONS: Permission[] = [];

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

export const DEFAULT_ROLES: Role[] = [];

export const DEFAULT_USERS: UserAccount[] = [];

// ============================================================================
// STORAGE HELPERS (PERSIST DEMO STATE)
// ============================================================================

const STORAGE_KEY_USERS = 'hrmss_admin_users_empty_v2';
const STORAGE_KEY_ROLES = 'hrmss_admin_roles_empty_v2';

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

// Danh mục mã vai trò nội bộ theo hợp đồng backend, độc lập với vai trò demo.
export const ACCOUNT_ROLE_OPTIONS = [
  { code: 'ADMIN', name: 'Quản trị viên' },
  { code: 'MANAGER', name: 'Quản lý dịch vụ' },
  { code: 'OFFICE_STAFF', name: 'Nhân viên văn phòng' },
  { code: 'TECHNICIAN', name: 'Kỹ thuật viên' },
] as const;

interface CreatedAccountResponse {
  account: {
    user_id: string | number; username: string; email: string; account_status: string;
    role: { role_id: string | number; role_code: string; role_name: string };
    created_at: string;
  };
  profile?: { full_name?: string; phone?: string };
}

// Gọi API thật: không lưu mật khẩu hoặc tài khoản mới vào localStorage demo.
export async function createAdminUser(data: CreateUserData): Promise<UserAccount> {
  if (!ACCOUNT_ROLE_OPTIONS.some(role => role.code === data.roleId)) throw new Error('Vai trò nội bộ không hợp lệ.');
  if (!data.username.trim() || !data.email.trim() || !data.fullName.trim() || !data.phone.trim() || !data.password) {
    throw new Error('Vui lòng nhập đầy đủ thông tin tài khoản.');
  }
  if (data.password !== data.confirmPassword) throw new Error('Mật khẩu xác nhận không khớp.');
  const result = await apiRequest<CreatedAccountResponse>('/admin/accounts', {
    method: 'POST',
    json: {
      username: data.username.trim(), email: data.email.trim(),
      password: data.password, confirm_password: data.confirmPassword,
      full_name: data.fullName.trim(), phone: data.phone.trim(), role: data.roleId,
    },
  });
  const account = result?.account;
  if (!account || !['string', 'number'].includes(typeof account.user_id) || !account.role
    || !['ACTIVE', 'LOCKED'].includes(account.account_status)) {
    throw new Error('Máy chủ đã phản hồi nhưng dữ liệu tài khoản chưa đúng cấu trúc. Không gửi lại trước khi kiểm tra để tránh tạo trùng.');
  }
  return {
    id: String(account.user_id), fullName: result.profile?.full_name || data.fullName.trim(),
    email: account.email, phone: result.profile?.phone || data.phone.trim(),
    roleId: String(account.role.role_id), roleName: account.role.role_name,
    status: account.account_status === 'ACTIVE' ? 'active' : 'locked', createdAt: account.created_at,
  };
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

