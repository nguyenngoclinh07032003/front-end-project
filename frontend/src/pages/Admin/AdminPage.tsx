import { useState, useEffect, useMemo, useCallback, Fragment } from 'react';
import Icon from '../../components/Icon';
import type {
  UserAccount,
  Role,
  Permission,
  CreateUserData,
  UpdateUserData,
  CreateRoleData,
  UpdateRoleData,
  UserStatus,
} from '../../types/admin';
import {
  getAdminUsers,
  createAdminUser,
  ACCOUNT_ROLE_OPTIONS,
  updateAdminUser,
  toggleUserLock,
  assignUserRole,
  getAdminRoles,
  createAdminRole,
  updateAdminRole,
  deleteAdminRole,
  getAdminPermissions,
  updateRolePermissions,
  MODULE_GROUPS,
} from '../../services/adminRbac';
import ManagerWorkspace, { MANAGER_NAV, type ManagerTab } from './ManagerWorkspace';
import { getManagerBadges, type ManagerBadges } from '../../services/managerOps';
import '../../styles/admin.css';
import { getCurrentAdmin, logoutAdmin } from '../../services/adminAuth';

type ActiveTab = 'users' | 'roles' | 'permissions';

interface ToastState {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

export default function AdminPage() {
  const adminUser = getCurrentAdmin();
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    setLogoutError('');
    try {
      await logoutAdmin();
      window.location.replace('/admin/login');
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : 'Không thể đăng xuất. Vui lòng thử lại.');
      setLoggingOut(false);
    }
  }
  const [activeTab, setActiveTab] = useState<ActiveTab>('users');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [workspace, setWorkspaceState] = useState<'admin' | 'manager'>(() => {
    try {
      return localStorage.getItem('hrmss_manage_workspace') === 'manager' ? 'manager' : 'admin';
    } catch {
      return 'admin';
    }
  });
  const [managerTab, setManagerTab] = useState<ManagerTab>('receivables');
  const [managerTick, setManagerTick] = useState(0);
  const [managerBadges, setManagerBadges] = useState<ManagerBadges>({
    receivables: 0,
    dispatch: 0,
    jobs: 0,
    warranty: 0,
    schedule: 0,
    reports: 0,
  });
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [, setLoading] = useState(true);

  // Filters for User Accounts
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRoleFilter, setSelectedRoleFilter] = useState('all');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('all');

  // Modal states
  const [isCreateUserModalOpen, setIsCreateUserModalOpen] = useState(false);
  const [creatingUser, setCreatingUser] = useState(false);
  const [createUserError, setCreateUserError] = useState('');
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);
  const [lockingUser, setLockingUser] = useState<UserAccount | null>(null);
  const [lockReason, setLockReason] = useState('');
  const [assigningUser, setAssigningUser] = useState<UserAccount | null>(null);
  const [assignRoleId, setAssignRoleId] = useState('');

  // Role Modals
  const [isCreateRoleModalOpen, setIsCreateRoleModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);

  // Permissions Matrix Local State
  const [matrixState, setMatrixState] = useState<Record<string, string[]>>({});
  const [hasUnsavedMatrixChanges, setHasUnsavedMatrixChanges] = useState(false);

  // Toast notifications
  const [toasts, setToasts] = useState<ToastState[]>([]);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const setWorkspace = (next: 'admin' | 'manager') => {
    setWorkspaceState(next);
    localStorage.setItem('hrmss_manage_workspace', next);
    setSidebarOpen(false);
  };

  useEffect(() => {
    if (workspace !== 'manager') return;
    let cancelled = false;
    getManagerBadges()
      .then((badges) => {
        if (!cancelled) setManagerBadges(badges);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [workspace, managerTick]);

  // Load initial data
  const loadData = async () => {
    try {
      setLoading(true);
      const [usersData, rolesData, permsData] = await Promise.all([
        getAdminUsers(),
        getAdminRoles(),
        getAdminPermissions(),
      ]);
      setUsers(usersData);
      setRoles(rolesData);
      setPermissions(permsData);

      // Initialize matrix state
      const initialMatrix: Record<string, string[]> = {};
      rolesData.forEach((r) => {
        initialMatrix[r.id] = [...r.permissionIds];
      });
      setMatrixState(initialMatrix);
      setHasUnsavedMatrixChanges(false);
    } catch (err) {
      console.error(err);
      showToast('Có lỗi xảy ra khi tải dữ liệu!', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Filtered users list
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const matchSearch =
        !searchQuery ||
        u.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.phone.includes(searchQuery) ||
        (u.department && u.department.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchRole = selectedRoleFilter === 'all' || u.roleId === selectedRoleFilter;
      const matchStatus = selectedStatusFilter === 'all' || u.status === selectedStatusFilter;

      return matchSearch && matchRole && matchStatus;
    });
  }, [users, searchQuery, selectedRoleFilter, selectedStatusFilter]);

  // Statistics
  const metrics = useMemo(() => {
    const totalUsers = users.length;
    const activeUsers = users.filter((u) => u.status === 'active').length;
    const lockedUsers = users.filter((u) => u.status === 'locked').length;
    const totalRoles = roles.length;
    return { totalUsers, activeUsers, lockedUsers, totalRoles };
  }, [users, roles]);

  // ==========================================================================
  // HANDLERS: USER MANAGEMENT
  // ==========================================================================

  const handleCreateUser = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (creatingUser) return;
    const formData = new FormData(e.currentTarget);
    const newUserData: CreateUserData = {
      username: String(formData.get('username') || ''),
      password: String(formData.get('password') || ''),
      confirmPassword: String(formData.get('confirmPassword') || ''),
      fullName: String(formData.get('fullName') || ''),
      email: String(formData.get('email') || ''),
      phone: String(formData.get('phone') || ''),
      roleId: String(formData.get('roleId') || ''),
    };
    setCreatingUser(true);
    setCreateUserError('');
    try {
      const created = await createAdminUser(newUserData);
      setUsers(prev => [created, ...prev]);
      setIsCreateUserModalOpen(false);
      showToast('Đã tạo tài khoản trên máy chủ cho ' + created.fullName + '!', 'success');
    } catch (err: unknown) {
      setCreateUserError(err instanceof Error ? err.message : 'Tạo tài khoản thất bại!');
    } finally {
      setCreatingUser(false);
    }
  };

  const handleUpdateUser = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingUser) return;

    const formData = new FormData(e.currentTarget);
    const updateData: UpdateUserData = {
      fullName: String(formData.get('fullName') || ''),
      email: String(formData.get('email') || ''),
      phone: String(formData.get('phone') || ''),
      roleId: String(formData.get('roleId') || editingUser.roleId),
      department: String(formData.get('department') || ''),
      status: (formData.get('status') as UserStatus) || editingUser.status,
    };

    try {
      const updated = await updateAdminUser(editingUser.id, updateData);
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      setEditingUser(null);
      showToast(`Đã cập nhật thông tin tài khoản ${updated.fullName}!`, 'success');
      const updatedRoles = await getAdminRoles();
      setRoles(updatedRoles);
    } catch (err: unknown) {
      showToast((err as Error).message || 'Cập nhật thất bại!', 'error');
    }
  };

  const handleConfirmToggleLock = async () => {
    if (!lockingUser) return;
    try {
      const updated = await toggleUserLock(lockingUser.id, lockReason);
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      const actionText = updated.status === 'locked' ? 'Khóa' : 'Mở khóa';
      showToast(`${actionText} tài khoản ${updated.fullName} thành công!`, 'success');
      setLockingUser(null);
      setLockReason('');
    } catch (err: unknown) {
      showToast((err as Error).message || 'Thao tác thất bại!', 'error');
    }
  };

  const handleConfirmAssignRole = async () => {
    if (!assigningUser || !assignRoleId) return;
    try {
      const updated = await assignUserRole(assigningUser.id, assignRoleId);
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      showToast(`Đã gán vai trò mới cho ${updated.fullName}!`, 'success');
      setAssigningUser(null);
      const updatedRoles = await getAdminRoles();
      setRoles(updatedRoles);
    } catch (err: unknown) {
      showToast((err as Error).message || 'Gán vai trò thất bại!', 'error');
    }
  };

  // ==========================================================================
  // HANDLERS: ROLE MANAGEMENT
  // ==========================================================================

  const handleCreateRole = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data: CreateRoleData = {
      name: String(formData.get('name') || ''),
      code: String(formData.get('code') || ''),
      description: String(formData.get('description') || ''),
      permissionIds: ['perm_user_view', 'perm_order_view'],
    };

    if (!data.name || !data.code) {
      showToast('Vui lòng nhập tên và mã vai trò!', 'error');
      return;
    }

    try {
      const newRole = await createAdminRole(data);
      setRoles((prev) => [...prev, newRole]);
      setMatrixState((prev) => ({ ...prev, [newRole.id]: newRole.permissionIds }));
      setIsCreateRoleModalOpen(false);
      showToast(`Đã tạo vai trò "${newRole.name}" thành công!`, 'success');
    } catch (err: unknown) {
      showToast((err as Error).message || 'Tạo vai trò thất bại!', 'error');
    }
  };

  const handleUpdateRole = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingRole) return;

    const formData = new FormData(e.currentTarget);
    const data: UpdateRoleData = {
      name: String(formData.get('name') || editingRole.name),
      description: String(formData.get('description') || ''),
    };

    try {
      const updated = await updateAdminRole(editingRole.id, data);
      setRoles((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setEditingRole(null);
      showToast(`Đã cập nhật vai trò "${updated.name}"!`, 'success');
    } catch (err: unknown) {
      showToast((err as Error).message || 'Cập nhật vai trò thất bại!', 'error');
    }
  };

  const handleDeleteRole = async (role: Role) => {
    if (role.isSystem) {
      showToast('Không thể xóa vai trò mặc định của hệ thống!', 'error');
      return;
    }

    if (role.userCount > 0) {
      showToast(`Vai trò "${role.name}" đang có ${role.userCount} tài khoản sử dụng!`, 'error');
      return;
    }

    if (!window.confirm(`Bạn có chắc chắn muốn xóa vai trò "${role.name}"?`)) {
      return;
    }

    try {
      await deleteAdminRole(role.id);
      setRoles((prev) => prev.filter((r) => r.id !== role.id));
      setMatrixState((prev) => {
        const copy = { ...prev };
        delete copy[role.id];
        return copy;
      });
      showToast(`Đã xóa vai trò "${role.name}"!`, 'success');
    } catch (err: unknown) {
      showToast((err as Error).message || 'Xóa vai trò thất bại!', 'error');
    }
  };

  // ==========================================================================
  // HANDLERS: PERMISSIONS MATRIX
  // ==========================================================================

  const togglePermission = (roleId: string, permId: string) => {
    const targetRole = roles.find((r) => r.id === roleId);
    if (targetRole?.code === 'SUPER_ADMIN') {
      showToast('Super Admin mặc định sở hữu toàn bộ quyền hạn hệ thống!', 'info');
      return;
    }

    setMatrixState((prev) => {
      const rolePerms = prev[roleId] || [];
      const hasPerm = rolePerms.includes(permId);
      const newPerms = hasPerm ? rolePerms.filter((p) => p !== permId) : [...rolePerms, permId];
      return {
        ...prev,
        [roleId]: newPerms,
      };
    });
    setHasUnsavedMatrixChanges(true);
  };

  const toggleAllRolePermissions = (roleId: string, checkAll: boolean) => {
    const targetRole = roles.find((r) => r.id === roleId);
    if (targetRole?.code === 'SUPER_ADMIN') return;

    setMatrixState((prev) => ({
      ...prev,
      [roleId]: checkAll ? permissions.map((p) => p.id) : [],
    }));
    setHasUnsavedMatrixChanges(true);
  };

  const handleSavePermissionsMatrix = async () => {
    try {
      for (const role of roles) {
        if (role.code === 'SUPER_ADMIN') continue;
        const perms = matrixState[role.id] || [];
        await updateRolePermissions(role.id, perms);
      }
      const updatedRoles = await getAdminRoles();
      setRoles(updatedRoles);
      setHasUnsavedMatrixChanges(false);
      showToast('Đã lưu cấu hình ma trận phân quyền thành công!', 'success');
    } catch (err: unknown) {
      showToast((err as Error).message || 'Lưu phân quyền thất bại!', 'error');
    }
  };

  return (
    <div className="admin-layout">
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          className="admin-sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ================================================================== */}
      {/* LEFT SIDEBAR: TAB NAVIGATION & BRANDING */}
      {/* ================================================================== */}
      <aside className={`admin-sidebar ${sidebarOpen ? 'open' : ''}`}>
        {/* Brand */}
        <div className="admin-sidebar-brand">
          <a href="/" className="admin-brand-link" title="Về trang chủ HRMSS">
            <img src="/LogoHRMSS.png" alt="HRMSS Minh Đức" className="admin-brand-logo" />
          </a>
          <div className="admin-brand-badge">
            <Icon name={workspace === 'manager' ? 'manage_accounts' : 'verified_user'} style={{ fontSize: 13 }} />
            <span>{workspace === 'manager' ? 'QUẢN LÝ VẬN HÀNH' : 'HỆ THỐNG QUẢN TRỊ'}</span>
          </div>
        </div>

        {/* Tab Navigation Menu */}
        <nav className="admin-sidebar-nav">
          {workspace === 'manager' ? (
            MANAGER_NAV.map((item, index) => {
              const showGroup = index === 0 || item.group !== MANAGER_NAV[index - 1].group;
              const count = managerBadges[item.id];
              return (
                <Fragment key={item.id}>
                  {showGroup && (
                    <div className={`admin-nav-group-title ${index === 0 ? '' : 'spaced'}`}>{item.group}</div>
                  )}
                  <button
                    type="button"
                    className={`admin-nav-item ${managerTab === item.id ? 'active' : ''}`}
                    onClick={() => {
                      setManagerTab(item.id);
                      setSidebarOpen(false);
                    }}
                  >
                    <div className="admin-nav-item-content">
                      <Icon name={item.icon} />
                      <span>{item.label}</span>
                    </div>
                    {count > 0 && <span className="admin-nav-badge">{count}</span>}
                  </button>
                </Fragment>
              );
            })
          ) : (
          <>
          <div className="admin-nav-group-title">QUẢN LÝ & PHÂN QUYỀN</div>

          {/* Tab 1 */}
          <button
            type="button"
            className={`admin-nav-item ${activeTab === 'users' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('users');
              setSidebarOpen(false);
            }}
          >
            <div className="admin-nav-item-content">
              <Icon name="manage_accounts" />
              <span>Tài khoản người dùng</span>
            </div>
            <span className="admin-nav-badge">{users.length}</span>
          </button>

          {/* Tab 2 */}
          <button
            type="button"
            className={`admin-nav-item ${activeTab === 'roles' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('roles');
              setSidebarOpen(false);
            }}
          >
            <div className="admin-nav-item-content">
              <Icon name="shield" />
              <span>Quản lý Vai trò (Roles)</span>
            </div>
            <span className="admin-nav-badge">{roles.length}</span>
          </button>

          {/* Tab 3 */}
          <button
            type="button"
            className={`admin-nav-item ${activeTab === 'permissions' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('permissions');
              setSidebarOpen(false);
            }}
          >
            <div className="admin-nav-item-content">
              <Icon name="lock_person" />
              <span>Ma trận Phân quyền</span>
            </div>
            {hasUnsavedMatrixChanges ? (
              <span className="admin-unsaved-dot" title="Có thay đổi chưa lưu">●</span>
            ) : (
              <span className="admin-nav-badge muted">{permissions.length}</span>
            )}
          </button>
          </>
          )}
        </nav>

        {/* Sidebar Bottom / Quick Actions */}
        <div className="admin-sidebar-footer">
          <div className="admin-role-switch" role="group" aria-label="Vai trò trên trang quản lý">
            <span className="admin-role-switch-label">Cùng trang quản lý</span>
            <div className="admin-role-switch-row">
              <button type="button" className={`admin-role-switch-btn ${workspace === 'admin' ? 'active' : ''}`} onClick={() => setWorkspace('admin')}>
                Admin
              </button>
              <button type="button" className={`admin-role-switch-btn ${workspace === 'manager' ? 'active' : ''}`} onClick={() => setWorkspace('manager')}>
                Manager
              </button>
            </div>
          </div>
          <div className="admin-sidebar-quick-links">
            <a href="/" className="admin-footer-link" title="Về trang website khách hàng">
              <Icon name="storefront" />
              <span>Trang chủ website</span>
            </a>
            <a href="/profile" className="admin-footer-link" title="Xem hồ sơ cá nhân">
              <Icon name="account_circle" />
              <span>Hồ sơ cá nhân</span>
            </a>
          </div>

          <div className="admin-user-card-mini">
            <div className="admin-mini-avatar">{workspace === 'manager' ? 'QL' : 'AD'}</div>
            <div className="admin-mini-info">
              <div className="admin-mini-name">{adminUser?.username || 'Quản trị viên'}</div>
              <div className="admin-mini-role">ADMIN</div>
            </div>
            <button type="button" className="admin-mini-logout" title="Đăng xuất" aria-label="Đăng xuất" disabled={loggingOut} onClick={handleLogout}>
              <Icon name="logout" />
            </button>
          </div>
          {logoutError && <p role="alert">{logoutError}</p>}
        </div>
      </aside>

      {/* ================================================================== */}
      {/* MAIN CONTENT AREA */}
      {/* ================================================================== */}
      <div className="admin-main-wrapper">
        {/* Topbar */}
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button
              type="button"
              className="admin-mobile-toggle"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              aria-label="Mở menu quản trị"
            >
              <Icon name={sidebarOpen ? "close" : "menu"} />
            </button>

            <div className="admin-topbar-breadcrumb">
              <span className="admin-crumb-parent">{workspace === 'manager' ? 'HRMSS Manager' : 'HRMSS Admin'}</span>
              <Icon name="chevron_right" style={{ fontSize: 16, color: '#94a3b8' }} />
              <span className="admin-crumb-active">
                {workspace === 'manager'
                  ? MANAGER_NAV.find((item) => item.id === managerTab)?.label
                  : activeTab === 'users'
                  ? 'Quản lý Tài khoản Người dùng'
                  : activeTab === 'roles'
                  ? 'Danh mục & Cấu hình Vai trò'
                  : 'Ma trận Phân quyền Chi tiết'}
              </span>
            </div>
          </div>

          <div className="admin-topbar-actions">
            {workspace === 'admin' && activeTab === 'users' && (
              <button
                type="button"
                className="admin-btn admin-btn-primary admin-btn-sm"
                onClick={() => setIsCreateUserModalOpen(true)}
              >
                <Icon name="person_add" />
                <span>Thêm tài khoản mới</span>
              </button>
            )}

            {workspace === 'admin' && activeTab === 'roles' && (
              <button
                type="button"
                className="admin-btn admin-btn-primary admin-btn-sm"
                onClick={() => setIsCreateRoleModalOpen(true)}
              >
                <Icon name="add_moderator" />
                <span>Tạo vai trò mới</span>
              </button>
            )}

            {workspace === 'admin' && activeTab === 'permissions' && (
              <button
                type="button"
                className="admin-btn admin-btn-primary admin-btn-sm"
                onClick={handleSavePermissionsMatrix}
                disabled={!hasUnsavedMatrixChanges}
                style={{
                  opacity: hasUnsavedMatrixChanges ? 1 : 0.7,
                  cursor: hasUnsavedMatrixChanges ? 'pointer' : 'default',
                }}
              >
                <Icon name="save" />
                <span>{hasUnsavedMatrixChanges ? 'Lưu thay đổi phân quyền *' : 'Đã lưu cấu hình'}</span>
              </button>
            )}
          </div>
        </header>

        {/* Content Body */}
        <main className="admin-main-content">
          <p role="status" style={{ padding: '12px', background: '#fff7ed', color: '#9a3412', borderRadius: '8px' }}>
            Đăng nhập và tạo tài khoản dùng API thật. Các danh sách chưa nối API hiện để trống; đây chưa phải dữ liệu toàn hệ thống. Tài khoản vừa tạo hiển thị trong lần mở trang hiện tại.
          </p>
          {workspace === 'manager' ? (
            <ManagerWorkspace
              tab={managerTab}
              refreshKey={managerTick}
              onToast={showToast}
              onChanged={() => setManagerTick((value) => value + 1)}
            />
          ) : (
          <>
          {/* Header Bar */}
          <div className="admin-header-bar">
            <div className="admin-title-wrap">
              <div className="admin-title-icon">
                <Icon
                  name={
                    activeTab === 'users'
                      ? 'manage_accounts'
                      : activeTab === 'roles'
                      ? 'shield'
                      : 'lock_person'
                  }
                />
              </div>
              <div className="admin-title-text">
                <h1>
                  {activeTab === 'users'
                    ? 'Danh sách Tài khoản & Phân quyền Người dùng'
                    : activeTab === 'roles'
                    ? 'Quản lý Danh mục Vai trò (Roles)'
                    : 'Cấu hình Ma trận Phân quyền (RBAC)'}
                </h1>
                <p>
                  {activeTab === 'users'
                    ? 'Xem danh sách, tạo mới, chỉnh sửa, gán chức danh và khóa tài khoản nhân sự/khách hàng.'
                    : activeTab === 'roles'
                    ? 'Thiết lập các nhóm chức vụ, định nghĩa trách nhiệm và giới hạn quyền trong hệ thống.'
                    : 'Phân quyền chi tiết cho từng vai trò trên các phân hệ chức năng HRMSS.'}
                </p>
              </div>
            </div>
          </div>

          {/* Overview Metric Cards */}
          <div className="admin-metrics-grid">
            <div className="admin-metric-card">
              <div className="admin-metric-info">
                <span>Tổng tài khoản</span>
                <div className="admin-metric-value">{metrics.totalUsers}</div>
              </div>
              <div className="admin-metric-icon blue">
                <Icon name="group" />
              </div>
            </div>

            <div className="admin-metric-card">
              <div className="admin-metric-info">
                <span>Đang hoạt động</span>
                <div className="admin-metric-value">{metrics.activeUsers}</div>
              </div>
              <div className="admin-metric-icon green">
                <Icon name="check_circle" />
              </div>
            </div>

            <div className="admin-metric-card">
              <div className="admin-metric-info">
                <span>Đang bị khóa</span>
                <div className="admin-metric-value">{metrics.lockedUsers}</div>
              </div>
              <div className="admin-metric-icon red">
                <Icon name="lock" />
              </div>
            </div>

            <div className="admin-metric-card">
              <div className="admin-metric-info">
                <span>Tổng vai trò</span>
                <div className="admin-metric-value">{metrics.totalRoles}</div>
              </div>
              <div className="admin-metric-icon purple">
                <Icon name="security" />
              </div>
            </div>
          </div>

          {/* ================================================================ */}
          {/* TAB 1: USERS LIST & FILTER */}
          {/* ================================================================ */}
          {activeTab === 'users' && (
            <>
              {/* Filter Bar */}
              <div className="admin-filter-bar">
                <div className="admin-filter-inputs">
                  <div className="admin-search-box">
                    <Icon name="search" />
                    <input
                      type="text"
                      className="admin-search-input"
                      placeholder="Tìm theo họ tên, email, SĐT hoặc phòng ban..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        className="admin-search-clear"
                        onClick={() => setSearchQuery('')}
                        aria-label="Xóa tìm kiếm"
                      >
                        <Icon name="close" />
                      </button>
                    )}
                  </div>

                  <select
                    className="admin-select"
                    value={selectedRoleFilter}
                    onChange={(e) => setSelectedRoleFilter(e.target.value)}
                  >
                    <option value="all">Tất cả vai trò</option>
                    {roles.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>

                  <select
                    className="admin-select"
                    value={selectedStatusFilter}
                    onChange={(e) => setSelectedStatusFilter(e.target.value)}
                  >
                    <option value="all">Tất cả trạng thái</option>
                    <option value="active">Đang hoạt động</option>
                    <option value="locked">Đã khóa</option>
                  </select>
                </div>

                {(searchQuery || selectedRoleFilter !== 'all' || selectedStatusFilter !== 'all') && (
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary admin-btn-sm"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedRoleFilter('all');
                      setSelectedStatusFilter('all');
                    }}
                  >
                    <Icon name="refresh" />
                    <span>Đặt lại bộ lọc</span>
                  </button>
                )}
              </div>

              {/* Table */}
              <div className="admin-table-card">
                <div className="admin-table-responsive">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Tài khoản / Người dùng</th>
                        <th>Số điện thoại</th>
                        <th>Phòng ban / Nhóm</th>
                        <th>Vai trò (Role)</th>
                        <th>Trạng thái</th>
                        <th>Đăng nhập gần nhất</th>
                        <th style={{ textAlign: 'right' }}>Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredUsers.length === 0 ? (
                        <tr>
                          <td colSpan={7}>
                            <div className="admin-empty-state">
                              <Icon name="person_search" className="admin-empty-icon" />
                              <h3>Không tìm thấy tài khoản phù hợp</h3>
                              <p>Hãy thử tìm kiếm với từ khóa khác hoặc điều chỉnh bộ lọc vai trò/trạng thái.</p>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        filteredUsers.map((user) => {
                          const initials = user.fullName
                            .split(' ')
                            .filter(Boolean)
                            .slice(-2)
                            .map((n) => n[0])
                            .join('')
                            .toUpperCase() || 'U';

                          return (
                            <tr key={user.id}>
                              <td>
                                <div className="admin-user-cell">
                                  <div
                                    className={`admin-user-avatar ${user.status === 'locked' ? 'locked' : ''}`}
                                  >
                                    {initials}
                                  </div>
                                  <div className="admin-user-info">
                                    <div className="admin-user-name">
                                      {user.fullName}
                                      {user.status === 'locked' && (
                                        <Icon
                                          name="lock"
                                          className="text-red-500"
                                          style={{ fontSize: 16 }}
                                        />
                                      )}
                                    </div>
                                    <div className="admin-user-email">{user.email}</div>
                                  </div>
                                </div>
                              </td>

                              <td>
                                <span className="admin-user-phone">
                                  <Icon name="phone" style={{ fontSize: 15, color: '#94a3b8' }} />
                                  {user.phone}
                                </span>
                              </td>

                              <td>
                                <span className="admin-dept-tag">
                                  {user.department || 'Chung'}
                                </span>
                              </td>

                              <td>
                                <span className="admin-role-badge">
                                  <Icon name="badge" style={{ fontSize: 15 }} />
                                  {user.roleName}
                                </span>
                              </td>

                              <td>
                                {user.status === 'active' ? (
                                  <span className="admin-badge admin-badge-active" title="Tài khoản hoạt động bình thường">
                                    <span className="admin-badge-dot" />
                                    <span>Hoạt động</span>
                                  </span>
                                ) : (
                                  <span
                                    className="admin-badge admin-badge-locked"
                                    title={user.lockReason || 'Tài khoản đang bị khóa'}
                                  >
                                    <span className="admin-badge-dot" />
                                    <span>Đã khóa</span>
                                  </span>
                                )}
                              </td>

                              <td style={{ fontSize: 12.5, color: '#64748b' }}>
                                {user.lastLogin
                                  ? new Date(user.lastLogin).toLocaleDateString('vi-VN', {
                                      day: '2-digit',
                                      month: '2-digit',
                                      year: 'numeric',
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    })
                                  : 'Chưa đăng nhập'}
                              </td>

                              <td style={{ textAlign: 'right' }}>
                                <div className="admin-table-actions" style={{ justifyContent: 'flex-end' }}>
                                  {/* Update */}
                                  <button
                                    type="button"
                                    className="admin-icon-btn primary"
                                    title="Chỉnh sửa thông tin"
                                    onClick={() => setEditingUser(user)}
                                  >
                                    <Icon name="edit" />
                                  </button>

                                  {/* Assign Role */}
                                  <button
                                    type="button"
                                    className="admin-icon-btn warning"
                                    title="Gán / Đổi vai trò"
                                    onClick={() => {
                                      setAssigningUser(user);
                                      setAssignRoleId(user.roleId);
                                    }}
                                  >
                                    <Icon name="manage_history" />
                                  </button>

                                  {/* Lock/Unlock */}
                                  <button
                                    type="button"
                                    className={`admin-icon-btn ${user.status === 'active' ? 'danger' : 'primary'}`}
                                    title={user.status === 'active' ? 'Khóa tài khoản này' : 'Mở khóa tài khoản'}
                                    onClick={() => {
                                      setLockingUser(user);
                                      setLockReason(user.lockReason || '');
                                    }}
                                  >
                                    <Icon name={user.status === 'active' ? 'lock' : 'lock_open'} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* ================================================================ */}
          {/* TAB 2: ROLES */}
          {/* ================================================================ */}
          {activeTab === 'roles' && (
            <div className="admin-roles-grid">
              {roles.map((role) => {
                const assignedPermCount = matrixState[role.id]?.length ?? role.permissionIds.length;
                return (
                  <div key={role.id} className="admin-role-card">
                    <div>
                      <div className="admin-role-card-top">
                        <div>
                          <h2 className="admin-role-name">{role.name}</h2>
                          <span className="admin-role-code">{role.code}</span>
                        </div>
                        {role.isSystem ? (
                          <span
                            className="admin-badge"
                            style={{ background: '#f1f5f9', color: '#475569', fontSize: 11 }}
                            title="Vai trò cốt lõi của hệ thống, không thể xóa"
                          >
                            <Icon name="lock" style={{ fontSize: 13 }} />
                            <span>Hệ thống</span>
                          </span>
                        ) : (
                          <span
                            className="admin-badge"
                            style={{ background: '#ecfdf5', color: '#059669', fontSize: 11 }}
                          >
                            Tùy chỉnh
                          </span>
                        )}
                      </div>

                      <p className="admin-role-desc">{role.description}</p>
                    </div>

                    <div>
                      <div className="admin-role-stats">
                        <div className="admin-role-stat-item">
                          <Icon name="group" style={{ fontSize: 18, color: '#3b82f6' }} />
                          <span>
                            <strong>{role.userCount}</strong> tài khoản
                          </span>
                        </div>
                        <div className="admin-role-stat-item">
                          <Icon name="key" style={{ fontSize: 18, color: '#f59e0b' }} />
                          <span>
                            <strong>{assignedPermCount}</strong> / {permissions.length} quyền
                          </span>
                        </div>
                      </div>

                      <div className="admin-role-card-actions">
                        <button
                          type="button"
                          className="admin-btn admin-btn-secondary admin-btn-sm"
                          style={{ flex: 1 }}
                          onClick={() => setEditingRole(role)}
                        >
                          <Icon name="edit" />
                          <span>Sửa thông tin</span>
                        </button>

                        <button
                          type="button"
                          className="admin-btn admin-btn-secondary admin-btn-sm"
                          onClick={() => {
                            setActiveTab('permissions');
                          }}
                          title="Xem và sửa quyền trong ma trận"
                        >
                          <Icon name="tune" />
                          <span>Phân quyền</span>
                        </button>

                        {!role.isSystem && (
                          <button
                            type="button"
                            className="admin-btn admin-btn-danger admin-btn-sm"
                            onClick={() => handleDeleteRole(role)}
                            title="Xóa vai trò này"
                          >
                            <Icon name="delete" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ================================================================ */}
          {/* TAB 3: PERMISSIONS MATRIX */}
          {/* ================================================================ */}
          {activeTab === 'permissions' && (
            <div className="admin-matrix-card">
              <div className="admin-matrix-toolbar">
                <div>
                  <h3>Ma trận Phân quyền vai trò (Role-Based Access Control)</h3>
                  <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748b' }}>
                    Nhấp vào ô checkbox để cấp hoặc thu hồi quyền truy cập của từng vai trò vào phân hệ chức năng.
                  </p>
                </div>

                <div style={{ display: 'flex', gap: 10 }}>
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary admin-btn-sm"
                    onClick={loadData}
                  >
                    <Icon name="refresh" />
                    <span>Hoàn tác thay đổi</span>
                  </button>

                  <button
                    type="button"
                    className="admin-btn admin-btn-primary admin-btn-sm"
                    onClick={handleSavePermissionsMatrix}
                    disabled={!hasUnsavedMatrixChanges}
                  >
                    <Icon name="save" />
                    <span>Lưu phân quyền</span>
                  </button>
                </div>
              </div>

              <div className="admin-matrix-table-wrap">
                <table className="admin-matrix-table">
                  <thead>
                    <tr>
                      <th>Chức năng & Phân hệ quyền</th>
                      {roles.map((r) => (
                        <th key={r.id}>
                          <div className="admin-matrix-role-header">
                            <span style={{ fontSize: 13.5 }}>{r.name.split('(')[0]}</span>
                            <span className="admin-role-code">{r.code}</span>
                            {r.code !== 'SUPER_ADMIN' && (
                              <div style={{ display: 'flex', gap: 4, marginTop: 4 }}>
                                <button
                                  type="button"
                                  style={{
                                    fontSize: 10.5,
                                    padding: '2px 5px',
                                    border: '1px solid #cbd5e1',
                                    borderRadius: 4,
                                    background: '#f8fafc',
                                    cursor: 'pointer',
                                  }}
                                  onClick={() => toggleAllRolePermissions(r.id, true)}
                                >
                                  Tất cả
                                </button>
                                <button
                                  type="button"
                                  style={{
                                    fontSize: 10.5,
                                    padding: '2px 5px',
                                    border: '1px solid #cbd5e1',
                                    borderRadius: 4,
                                    background: '#f8fafc',
                                    cursor: 'pointer',
                                  }}
                                  onClick={() => toggleAllRolePermissions(r.id, false)}
                                >
                                  Bỏ hết
                                </button>
                              </div>
                            )}
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody>
                    {MODULE_GROUPS.map((group) => (
                      <Fragment key={`group_wrapper_${group.id}`}>
                        {/* Tiêu đề nhóm quyền; Fragment không tạo thẻ bọc trong bảng. */}
                        <tr className="admin-matrix-module-row">
                          <td colSpan={roles.length + 1}>
                            <div className="admin-matrix-module-title">
                              <Icon name={group.icon} style={{ fontSize: 19, color: '#2563eb' }} />
                              <span>{group.name}</span>
                              <span style={{ fontSize: 12, fontWeight: 400, color: '#64748b', marginLeft: 8 }}>
                                ({group.description})
                              </span>
                            </div>
                          </td>
                        </tr>

                        {/* Các quyền trong nhóm */}
                        {group.permissions.map((perm) => (
                          <tr key={perm.id} className="admin-matrix-row">
                            <td>
                              <div className="admin-matrix-perm-title">{perm.name}</div>
                              <div className="admin-matrix-perm-desc">{perm.description}</div>
                              <span
                                style={{
                                  fontSize: 10.5,
                                  fontFamily: 'monospace',
                                  color: '#94a3b8',
                                  display: 'inline-block',
                                  marginTop: 2,
                                }}
                              >
                                {perm.code}
                              </span>
                            </td>

                            {roles.map((r) => {
                              const isSuperAdmin = r.code === 'SUPER_ADMIN';
                              const isChecked = isSuperAdmin || (matrixState[r.id] || []).includes(perm.id);

                              return (
                                <td key={`${r.id}_${perm.id}`}>
                                  <div
                                    className={`admin-checkbox-custom ${isChecked ? 'checked' : ''} ${
                                      isSuperAdmin ? 'disabled' : ''
                                    }`}
                                    onClick={() => togglePermission(r.id, perm.id)}
                                    title={
                                      isSuperAdmin
                                        ? 'Super Admin có đầy đủ mọi quyền'
                                        : `${isChecked ? 'Bỏ cấp' : 'Cấp'} quyền ${perm.name} cho ${r.name}`
                                    }
                                  >
                                    {isChecked && (
                                      <Icon
                                        name="check"
                                        style={{ fontSize: 15, fontWeight: 'bold' }}
                                      />
                                    )}
                                  </div>
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          </>
          )}
        </main>
      </div>

      {/* ================================================================== */}
      {/* MODAL 2: CREATE USER ACCOUNT */}
      {/* ================================================================== */}
      {isCreateUserModalOpen && (
        <div className="admin-modal-overlay" onClick={() => { if (!creatingUser) { setIsCreateUserModalOpen(false); setCreateUserError(''); } }}>
          <div className="admin-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3>
                <Icon name="person_add" />
                <span>Tạo tài khoản người dùng mới</span>
              </h3>
              <button
                type="button"
                className="admin-modal-close"
                onClick={() => { if (!creatingUser) { setIsCreateUserModalOpen(false); setCreateUserError(''); } }}
              >
                <Icon name="close" />
              </button>
            </div>

            <form onSubmit={handleCreateUser}>
              <fieldset disabled={creatingUser} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
              <div className="admin-modal-body">
                <p>Tài khoản sẽ được tạo trên máy chủ. Các trường có dấu * là bắt buộc.</p>
                <div className="admin-form-group">
                  <label htmlFor="create-username" className="admin-form-label">Tên đăng nhập *</label>
                  <input id="create-username" name="username" className="admin-form-input" autoComplete="off" required />
                </div>
                <div className="admin-form-row">
                  <div className="admin-form-group">
                    <label htmlFor="create-password" className="admin-form-label">Mật khẩu *</label>
                    <input id="create-password" name="password" type="password" className="admin-form-input" autoComplete="new-password" required />
                  </div>
                  <div className="admin-form-group">
                    <label htmlFor="create-confirm-password" className="admin-form-label">Xác nhận mật khẩu *</label>
                    <input id="create-confirm-password" name="confirmPassword" type="password" className="admin-form-input" autoComplete="new-password" required />
                  </div>
                </div>
                {createUserError && <p role="alert" style={{ color: '#b91c1c' }}>{createUserError}</p>}
                <div className="admin-form-group">
                  <label className="admin-form-label">Họ và tên *</label>
                  <input
                    name="fullName"
                    type="text"
                    className="admin-form-input"
                    placeholder="VD: Trần Đình Trọng"
                    required
                  />
                </div>

                <div className="admin-form-row">
                  <div className="admin-form-group">
                    <label className="admin-form-label">Số điện thoại *</label>
                    <input
                      name="phone"
                      type="tel"
                      className="admin-form-input"
                      placeholder="VD: 0912345678"
                      required
                    />
                  </div>

                  <div className="admin-form-group">
                    <label className="admin-form-label">Email *</label>
                    <input
                      required name="email"
                      type="email"
                      className="admin-form-input"
                      placeholder="VD: trong.tran@minhduc-hrmss.vn"
                    />
                  </div>
                </div>

                <div className="admin-form-group">
                  <label htmlFor="create-role" className="admin-form-label">Vai trò *</label>
                  <select id="create-role" name="roleId" className="admin-form-select" defaultValue="TECHNICIAN" required>
                    {ACCOUNT_ROLE_OPTIONS.map(role => (
                      <option key={role.code} value={role.code}>{role.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="admin-modal-footer">
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  onClick={() => { if (!creatingUser) { setIsCreateUserModalOpen(false); setCreateUserError(''); } }}
                >
                  Hủy
                </button>
                <button type="submit" className="admin-btn admin-btn-primary">
                  <Icon name="check" />
                  <span>{creatingUser ? 'Đang tạo tài khoản…' : 'Lưu tài khoản'}</span>
                </button>
              </div>

              </fieldset>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* MODAL 3: UPDATE USER ACCOUNT */}
      {/* ================================================================== */}
      {editingUser && (
        <div className="admin-modal-overlay" onClick={() => setEditingUser(null)}>
          <div className="admin-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3>
                <Icon name="edit" />
                <span>Cập nhật tài khoản ({editingUser.fullName})</span>
              </h3>
              <button type="button" className="admin-modal-close" onClick={() => setEditingUser(null)}>
                <Icon name="close" />
              </button>
            </div>

            <form onSubmit={handleUpdateUser}>
              <div className="admin-modal-body">
                <div className="admin-form-group">
                  <label className="admin-form-label">Họ và tên *</label>
                  <input
                    name="fullName"
                    type="text"
                    className="admin-form-input"
                    defaultValue={editingUser.fullName}
                    required
                  />
                </div>

                <div className="admin-form-row">
                  <div className="admin-form-group">
                    <label className="admin-form-label">Số điện thoại *</label>
                    <input
                      name="phone"
                      type="tel"
                      className="admin-form-input"
                      defaultValue={editingUser.phone}
                      required
                    />
                  </div>

                  <div className="admin-form-group">
                    <label className="admin-form-label">Email</label>
                    <input
                      name="email"
                      type="email"
                      className="admin-form-input"
                      defaultValue={editingUser.email}
                    />
                  </div>
                </div>

                <div className="admin-form-row">
                  <div className="admin-form-group">
                    <label className="admin-form-label">Vai trò *</label>
                    <select name="roleId" className="admin-form-select" defaultValue={editingUser.roleId}>
                      {roles.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="admin-form-group">
                    <label className="admin-form-label">Phòng ban / Đơn vị</label>
                    <input
                      name="department"
                      type="text"
                      className="admin-form-input"
                      defaultValue={editingUser.department}
                    />
                  </div>
                </div>

                <div className="admin-form-group">
                  <label className="admin-form-label">Trạng thái hoạt động</label>
                  <select name="status" className="admin-form-select" defaultValue={editingUser.status}>
                    <option value="active">Đang hoạt động</option>
                    <option value="locked">Đã khóa</option>
                  </select>
                </div>
              </div>

              <div className="admin-modal-footer">
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  onClick={() => setEditingUser(null)}
                >
                  Hủy
                </button>
                <button type="submit" className="admin-btn admin-btn-primary">
                  <Icon name="save" />
                  <span>Lưu cập nhật</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* MODAL 4: LOCK/UNLOCK ACCOUNT CONFIRMATION */}
      {/* ================================================================== */}
      {lockingUser && (
        <div className="admin-modal-overlay" onClick={() => setLockingUser(null)}>
          <div className="admin-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3>
                <Icon
                  name={lockingUser.status === 'active' ? 'lock' : 'lock_open'}
                  className={lockingUser.status === 'active' ? 'text-red-600' : 'text-green-600'}
                />
                <span>
                  {lockingUser.status === 'active' ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
                </span>
              </h3>
              <button type="button" className="admin-modal-close" onClick={() => setLockingUser(null)}>
                <Icon name="close" />
              </button>
            </div>

            <div className="admin-modal-body">
              <p style={{ marginTop: 0, fontSize: 14 }}>
                Bạn đang thực hiện {lockingUser.status === 'active' ? 'khóa' : 'mở khóa'} cho tài khoản:
              </p>
              <div
                style={{
                  padding: 12,
                  background: '#f8fafc',
                  borderRadius: 8,
                  marginBottom: 16,
                  border: '1px solid #e2e8f0',
                }}
              >
                <div style={{ fontWeight: 700, color: '#0f172a' }}>{lockingUser.fullName}</div>
                <div style={{ fontSize: 13, color: '#64748b' }}>
                  SĐT: {lockingUser.phone} | Email: {lockingUser.email}
                </div>
              </div>

              {lockingUser.status === 'active' && (
                <div className="admin-form-group">
                  <label className="admin-form-label">Lý do khóa tài khoản (Tùy chọn)</label>
                  <textarea
                    className="admin-form-textarea"
                    rows={3}
                    placeholder="VD: Nghỉ việc tạm thời, vi phạm chính sách bảo mật..."
                    value={lockReason}
                    onChange={(e) => setLockReason(e.target.value)}
                  />
                  <div className="admin-form-hint">
                    Tài khoản bị khóa sẽ không thể đăng nhập vào ứng dụng di động hoặc cổng HRMSS.
                  </div>
                </div>
              )}

              {lockingUser.status === 'locked' && (
                <div style={{ fontSize: 13.5, color: '#475569' }}>
                  Sau khi mở khóa, người dùng này có thể đăng nhập bình thường và truy cập các dịch vụ tương ứng với vai trò của mình.
                </div>
              )}
            </div>

            <div className="admin-modal-footer">
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => setLockingUser(null)}
              >
                Đóng
              </button>
              <button
                type="button"
                className={`admin-btn ${lockingUser.status === 'active' ? 'admin-btn-danger' : 'admin-btn-primary'}`}
                onClick={handleConfirmToggleLock}
              >
                <Icon name={lockingUser.status === 'active' ? 'lock' : 'check'} />
                <span>Xác nhận {lockingUser.status === 'active' ? 'Khóa tài khoản' : 'Mở khóa'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* MODAL 5: ASSIGN ROLE MODAL */}
      {/* ================================================================== */}
      {assigningUser && (
        <div className="admin-modal-overlay" onClick={() => setAssigningUser(null)}>
          <div className="admin-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3>
                <Icon name="manage_history" />
                <span>Gán vai trò cho {assigningUser.fullName}</span>
              </h3>
              <button type="button" className="admin-modal-close" onClick={() => setAssigningUser(null)}>
                <Icon name="close" />
              </button>
            </div>

            <div className="admin-modal-body">
              <div className="admin-form-group">
                <label className="admin-form-label">Chọn vai trò mới</label>
                <select
                  className="admin-form-select"
                  value={assignRoleId}
                  onChange={(e) => setAssignRoleId(e.target.value)}
                >
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Role Description Card */}
              {(() => {
                const selectedRole = roles.find((r) => r.id === assignRoleId);
                if (!selectedRole) return null;
                return (
                  <div
                    style={{
                      padding: 14,
                      background: '#eff6ff',
                      borderRadius: 10,
                      border: '1px solid #bfdbfe',
                      fontSize: 13,
                      color: '#1e3a8a',
                      marginTop: 12,
                    }}
                  >
                    <div style={{ fontWeight: 700, marginBottom: 4 }}>Mô tả vai trò:</div>
                    <div>{selectedRole.description}</div>
                    <div style={{ marginTop: 8, fontSize: 12, color: '#2563eb' }}>
                      Vai trò này sở hữu {selectedRole.permissionIds.length} quyền hạn trong hệ thống.
                    </div>
                  </div>
                );
              })()}
            </div>

            <div className="admin-modal-footer">
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => setAssigningUser(null)}
              >
                Hủy
              </button>
              <button
                type="button"
                className="admin-btn admin-btn-primary"
                onClick={handleConfirmAssignRole}
              >
                <Icon name="check" />
                <span>Xác nhận gán vai trò</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* MODAL 6: CREATE ROLE MODAL */}
      {/* ================================================================== */}
      {isCreateRoleModalOpen && (
        <div className="admin-modal-overlay" onClick={() => setIsCreateRoleModalOpen(false)}>
          <div className="admin-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3>
                <Icon name="add_moderator" />
                <span>Tạo vai trò mới</span>
              </h3>
              <button
                type="button"
                className="admin-modal-close"
                onClick={() => setIsCreateRoleModalOpen(false)}
              >
                <Icon name="close" />
              </button>
            </div>

            <form onSubmit={handleCreateRole}>
              <div className="admin-modal-body">
                <div className="admin-form-group">
                  <label className="admin-form-label">Tên vai trò *</label>
                  <input
                    name="name"
                    type="text"
                    className="admin-form-input"
                    placeholder="VD: Kiểm toán viên nội bộ (Auditor)"
                    required
                  />
                </div>

                <div className="admin-form-group">
                  <label className="admin-form-label">Mã vai trò (Code) *</label>
                  <input
                    name="code"
                    type="text"
                    className="admin-form-input"
                    placeholder="VD: INTERNAL_AUDITOR"
                    required
                    style={{ textTransform: 'uppercase' }}
                  />
                  <div className="admin-form-hint">
                    Mã định danh viết hoa không dấu, ngăn cách bằng dấu gạch dưới.
                  </div>
                </div>

                <div className="admin-form-group">
                  <label className="admin-form-label">Mô tả chức năng & phạm vi</label>
                  <textarea
                    name="description"
                    className="admin-form-textarea"
                    rows={3}
                    placeholder="Mô tả phạm vi trách nhiệm và quyền hạn của vai trò này..."
                  />
                </div>
              </div>

              <div className="admin-modal-footer">
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  onClick={() => setIsCreateRoleModalOpen(false)}
                >
                  Hủy
                </button>
                <button type="submit" className="admin-btn admin-btn-primary">
                  <Icon name="check" />
                  <span>Tạo vai trò</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* MODAL 6b: EDIT ROLE MODAL */}
      {/* ================================================================== */}
      {editingRole && (
        <div className="admin-modal-overlay" onClick={() => setEditingRole(null)}>
          <div className="admin-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3>
                <Icon name="edit" />
                <span>Sửa vai trò ({editingRole.name})</span>
              </h3>
              <button type="button" className="admin-modal-close" onClick={() => setEditingRole(null)}>
                <Icon name="close" />
              </button>
            </div>

            <form onSubmit={handleUpdateRole}>
              <div className="admin-modal-body">
                <div className="admin-form-group">
                  <label className="admin-form-label">Mã vai trò (Code)</label>
                  <input
                    type="text"
                    className="admin-form-input"
                    defaultValue={editingRole.code}
                    disabled
                    style={{ background: '#f1f5f9', cursor: 'not-allowed' }}
                  />
                </div>

                <div className="admin-form-group">
                  <label className="admin-form-label">Tên vai trò *</label>
                  <input
                    name="name"
                    type="text"
                    className="admin-form-input"
                    defaultValue={editingRole.name}
                    required
                  />
                </div>

                <div className="admin-form-group">
                  <label className="admin-form-label">Mô tả vai trò</label>
                  <textarea
                    name="description"
                    className="admin-form-textarea"
                    rows={3}
                    defaultValue={editingRole.description}
                  />
                </div>
              </div>

              <div className="admin-modal-footer">
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  onClick={() => setEditingRole(null)}
                >
                  Hủy
                </button>
                <button type="submit" className="admin-btn admin-btn-primary">
                  <Icon name="save" />
                  <span>Lưu thay đổi</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Floating Toast Notification */}
      <div className="admin-toast-container">
        {toasts.map((toast) => (
          <div key={toast.id} className={`admin-toast ${toast.type}`}>
            <Icon
              name={
                toast.type === 'success'
                  ? 'check_circle'
                  : toast.type === 'error'
                  ? 'error'
                  : 'info'
              }
            />
            <span>{toast.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
