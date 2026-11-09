import { useState } from 'react';
import { Container } from '@/components/common/container';
import {
  Toolbar,
  ToolbarHeading,
  ToolbarPageTitle,
  ToolbarDescription,
  ToolbarActions,
} from '@/partials/common/toolbar';
import { useAuth } from '@/auth/context/auth-context';
import { usePermission } from '@/hooks/use-permission';
import { PERMISSIONS } from '@/config/permissions';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Lock, Plus, Shield } from 'lucide-react';
import {
  useRolePermissions,
  useRoles,
} from './api';
import { PermissionMatrix } from './components/permission-matrix';
import { RoleCreateDialog } from './components/role-create-dialog';
import { RoleEditDialog } from './components/role-edit-dialog';
import { RoleDeleteDialog } from './components/role-delete-dialog';
import { useMinDelay } from '@/hooks/use-min-delay';
import { RoleItem } from './types';

export function RolesPage() {
  const { can, roles: userRoles, permissions: userPermissions } = useAuth();
  const { canEditPermissionMatrix } = usePermission();

  const canView = can(PERMISSIONS.ROLE_READ);
  const canManageMatrix = canEditPermissionMatrix || can(PERMISSIONS.ROLE_PERMISSION_MANAGE);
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
  } = useRoles({ enabled: canView });

  // Fetch all available permissions in the system
  const {
    data: allPermissions = [],
    isLoading: isLoadingPermissions,
  } = useRolePermissions({
    enabled: canView,
  });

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

  // Access Denied Screen
  if (!canView) {
    return (
      <Container width="fluid" className="flex flex-col gap-5 py-5">
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text="Vai trò & phân quyền" />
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
            <h3 className="text-lg font-bold text-foreground mb-1">
              Truy cập bị từ chối
            </h3>
            <p className="text-sm text-muted-foreground max-w-md">
              Bạn chưa có quyền <code>role.read</code> để xem vai trò và phân quyền.
              Vui lòng liên hệ quản trị viên để được cấp quyền.
            </p>
          </CardContent>
        </Card>
      </Container>
    );
  }

  return (
    <Container width="fluid" className="flex flex-col gap-3 py-3 h-[calc(100vh-70px)]">
      {/* Top Toolbar */}
      <Toolbar className="shrink-0">
        <ToolbarHeading>
          <div className="flex items-center gap-2">
            <Shield className="size-5 text-primary" />
            <ToolbarPageTitle text="Vai trò & phân quyền" />
          </div>
          <ToolbarDescription>
            Bảng ma trận 2 chiều cấu hình quyền hạn cho từng vai trò và các module chức năng.
          </ToolbarDescription>
        </ToolbarHeading>

        {canManageRole && (
          <ToolbarActions>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => setCreateDialogOpen(true)}
              className="gap-1.5 h-8 text-xs font-semibold"
            >
              <Plus className="size-4" />
              <span>Thêm vai trò mới</span>
            </Button>
          </ToolbarActions>
        )}
      </Toolbar>

      {/* Main Full-Width Matrix Table */}
      <div className="flex-1 min-h-0 flex flex-col">
        <PermissionMatrix
          roles={roles as RoleItem[]}
          allPermissions={allPermissions as any}
          canManage={canManageMatrix}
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
        allPermissions={allPermissions as any}
      />

      <RoleEditDialog
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        role={selectedRole as any}
      />

      <RoleDeleteDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        role={selectedRole as any}
      />
    </Container>
  );
}