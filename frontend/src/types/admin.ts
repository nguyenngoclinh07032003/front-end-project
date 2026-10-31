export type UserStatus = 'active' | 'locked';

export interface UserAccount {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  avatar?: string;
  roleId: string;
  roleName: string;
  status: UserStatus;
  createdAt: string;
  lastLogin?: string;
  department?: string;
  lockReason?: string;
}

export interface Role {
  id: string;
  code: string;
  name: string;
  description: string;
  userCount: number;
  permissionIds: string[];
  isSystem?: boolean; // Các vai trò hệ thống mặc định (không cho phép xóa)
  badgeColor?: string;
}

export interface Permission {
  id: string;
  code: string;
  name: string;
  module: PermissionModule;
  description: string;
}

export type PermissionModule = 
  | 'user_management'
  | 'role_permission'
  | 'service_orders'
  | 'technicians'
  | 'customers'
  | 'reports_analytics'
  | 'system_settings';

export interface ModuleGroup {
  id: PermissionModule;
  name: string;
  description: string;
  icon: string;
  permissions: Permission[];
}

export interface CreateUserData {
  username: string;
  password: string;
  confirmPassword: string;
  fullName: string;
  email: string;
  phone: string;
  roleId: string;
  department?: string;
  status?: UserStatus;
}

export interface UpdateUserData {
  fullName: string;
  email: string;
  phone: string;
  roleId: string;
  department?: string;
  status: UserStatus;
}

export interface CreateRoleData {
  name: string;
  code: string;
  description: string;
  permissionIds?: string[];
}

export interface UpdateRoleData {
  name: string;
  description: string;
  permissionIds?: string[];
}

