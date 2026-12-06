import { useState } from 'react';
import { useAuth } from '@/auth/context/auth-context';
import {
  Toolbar,
  ToolbarActions,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/partials/common/toolbar';
import { AlertCircle, Lock, Plus, RefreshCw, Shield } from 'lucide-react';
import { PERMISSIONS } from '@/config/permissions';
import { useMinDelay } from '@/hooks/use-min-delay';
import { usePermission } from '@/hooks/use-permission';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Container } from '@/components/common/container';
import { useRolePermissions, useRoles } from './api';
import { PermissionMatrix } from './components/permission-matrix';
import { RoleCreateDialog } from './components/role-create-dialog';
import { RoleDeleteDialog } from './components/role-delete-dialog';
import { RoleEditDialog } from './components/role-edit-dialog';
import { RoleItem } from './types';

export function RolesPage() {
  const { can, roles: userRoles, permissions: userPermissions } = useAuth();
  const { canEditPermissionMatrix } = usePermission();

  const canView = can(PERMISSIONS.ROLE_READ);
  const canManageMatrix =
    canEditPermissionMatrix || can(PERMISSIONS.ROLE_PERMISSION_MANAGE);
  const canManageRole = can(PERMISSIONS.ROLE_MANAGE);

  // Dialog states
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  // Selected role for editing/deleting
  const [selectedRole, setSelectedRole] = useState<RoleItem | null>(null);

  // Fetch all roles
  const {
    data: roles = [],
    isLoading: isLoadingRoles,
    isFetching: isFetchingRoles,
    refetch: refetchRoles,
    isError: isRolesError,
  } = useRoles({ enabled: canView });

  // Fetch all available permissions in the system
  const {
    data: allPermissions = [],
    isLoading: isLoadingPermissions,
    isFetching: isFetchingPermissions,
    refetch: refetchPermissions,
    isError: isPermsError,
  } = useRolePermissions({
    enabled: canView && can(PERMISSIONS.PERMISSION_READ),
  });

  const isLoadError = isRolesError || isPermsError;
  const isRefreshing = isFetchingRoles || isFetchingPermissions;

  // Minimum duration skeleton handling (initial load: 600ms)
  const { showInitialSkeleton } = useMinDelay({
    isLoading: isLoadingRoles || isLoadingPermissions,
    isFetching: isFetchingRoles,
    hasData: roles.length > 0 && allPermissions.length > 0,
    options: {
      initialDelay: 600,
    },
  });

  const handleEditRole = (role: RoleItem) => {
    setSelectedRole(role);
    setEditDialogOpen(true);
  };

  const handleDeleteRole = (role: RoleItem) => {
    setSelectedRole(role);
    setDeleteDialogOpen(true);
  };

  const handleRefreshAll = () => {
    void refetchRoles();
    void refetchPermissions();
  };

  if (canView && !can(PERMISSIONS.PERMISSION_READ)) {
    return (
      <Container width="fluid" className="flex flex-col gap-5 py-5">
        <Toolbar>
          <ToolbarHeading>
            <div className="flex items-center gap-2">
              <Shield className="size-5 text-primary" />
              <ToolbarPageTitle text="Vai trò & phân quyền" />
            </div>
            <ToolbarDescription>
              Quản lý vai trò truy cập và ma trận phân quyền.
            </ToolbarDescription>
          </ToolbarHeading>
        </Toolbar>

        <Card className="border border-border">
          <CardContent className="flex flex-col items-center justify-center p-12 text-center">
            <div className="size-16 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-4">
              <Lock className="size-8" />
            </div>
            <h3 className="text-base font-bold text-foreground mb-1">
              Thiếu quyền xem danh mục quyền
            </h3>
            <p className="text-sm text-muted-foreground max-w-md">
              Bạn cần quyền{' '}
              <code className="px-1.5 py-0.5 rounded bg-muted font-mono text-xs">
                permission.read
              </code>{' '}
              để tải danh mục quyền và xem ma trận phân quyền.
            </p>
          </CardContent>
        </Card>
      </Container>
    );
  }

  // Error Loading Screen
  if (isLoadError && !showInitialSkeleton) {
    return (
      <Container width="fluid" className="flex flex-col gap-5 py-5">
        <Toolbar>
          <ToolbarHeading>
            <div className="flex items-center gap-2">
              <Shield className="size-5 text-primary" />
              <ToolbarPageTitle text="Vai trò & phân quyền" />
            </div>
            <ToolbarDescription>
              Quản lý vai trò truy cập và ma trận phân quyền.
            </ToolbarDescription>
          </ToolbarHeading>
        </Toolbar>

        <Card className="border border-border">
          <CardContent className="flex flex-col items-center justify-center p-12 text-center">
            <div className="size-16 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mb-4">
              <AlertCircle className="size-8" />
            </div>
            <h3 className="text-base font-bold text-foreground mb-1">
              Không thể tải dữ liệu vai trò & phân quyền
            </h3>
            <p className="text-sm text-muted-foreground max-w-md mb-4">
              Đã xảy ra lỗi khi kết nối với máy chủ. Vui lòng kiểm tra kết nối
              mạng và thử lại.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefreshAll}
              className="gap-2 h-9 text-xs"
            >
              <RefreshCw className="size-3.5" />
              <span>Thử lại</span>
            </Button>
          </CardContent>
        </Card>
      </Container>
    );
  }

  // Access Denied Screen
  if (!canView) {
    return (
      <Container width="fluid" className="flex flex-col gap-5 py-5">
        <Toolbar>
          <ToolbarHeading>
            <div className="flex items-center gap-2">
              <Shield className="size-5 text-primary" />
              <ToolbarPageTitle text="Vai trò & phân quyền" />
            </div>
            <ToolbarDescription>
              Quản lý vai trò truy cập và ma trận phân quyền.
            </ToolbarDescription>
          </ToolbarHeading>
        </Toolbar>

        <Card className="border border-border">
          <CardContent className="flex flex-col items-center justify-center p-12 text-center">
            <div className="size-16 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mb-4">
              <Lock className="size-8" />
            </div>
            <h3 className="text-base font-bold text-foreground mb-1">
              Truy cập bị từ chối
            </h3>
            <p className="text-sm text-muted-foreground max-w-md">
              Bạn chưa có quyền{' '}
              <code className="px-1.5 py-0.5 rounded bg-muted font-mono text-xs">
                role.read
              </code>{' '}
              để xem vai trò và phân quyền. Vui lòng liên hệ quản trị viên để
              được cấp quyền.
            </p>
          </CardContent>
        </Card>
      </Container>
    );
  }

  return (
    <Container
      width="fluid"
      className="flex flex-col gap-4 py-4 h-[calc(100vh-70px)]"
    >
      {/* Top Toolbar */}
      <Toolbar>
        <ToolbarHeading>
          <div className="flex items-center gap-2">
            <Shield className="size-5 text-primary" />
            <ToolbarPageTitle text="Vai trò & phân quyền" />
          </div>
          <ToolbarDescription>
            Ma trận 2 chiều cấu hình quyền hạn cho từng vai trò và các nhóm chức
            năng trong hệ thống.
          </ToolbarDescription>
        </ToolbarHeading>

        <ToolbarActions>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleRefreshAll}
            disabled={isRefreshing}
            className="gap-1.5 h-9 text-xs"
            title="Làm mới dữ liệu"
          >
            <RefreshCw
              className={cn('size-3.5', isRefreshing && 'animate-spin')}
            />
            <span className="hidden sm:inline">Làm mới</span>
          </Button>
          {canManageRole && (
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => setCreateDialogOpen(true)}
              className="gap-1.5 h-9 text-xs font-semibold"
            >
              <Plus className="size-4" />
              <span>Thêm vai trò mới</span>
            </Button>
          )}
        </ToolbarActions>
      </Toolbar>

      {/* Main Full-Width Matrix Table */}
      <div className="flex-1 min-h-0 flex flex-col">
        <PermissionMatrix
          roles={roles}
          allPermissions={allPermissions}
          canManage={canManageMatrix}
          canManageRole={canManageRole}
          currentUserRoles={userRoles}
          currentUserPermissions={userPermissions}
          onEditRole={handleEditRole}
          onDeleteRole={handleDeleteRole}
          isLoading={showInitialSkeleton}
        />
      </div>

      {/* Role Dialogs */}
      <RoleCreateDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        allPermissions={allPermissions}
      />

      <RoleEditDialog
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        role={selectedRole}
      />

      <RoleDeleteDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        role={selectedRole}
      />
    </Container>
  );
}
