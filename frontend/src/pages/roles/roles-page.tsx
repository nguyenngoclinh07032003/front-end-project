import { useEffect, useState } from 'react';
import { Container } from '@/components/common/container';
import {
  Toolbar,
  ToolbarHeading,
  ToolbarPageTitle,
  ToolbarDescription,
} from '@/partials/common/toolbar';
import { useAuth } from '@/auth/context/auth-context';
import { Card, CardContent } from '@/components/ui/card';
import { Lock } from 'lucide-react';
import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
import {
  useRoleDetail,
  useRolePermissions,
  useRoles,
  useUpdateRolePermissions,
} from './api';
import { RoleList } from './components/role-list';
import { PermissionMatrix } from './components/permission-matrix';
import { RolesSkeleton } from './components/roles-skeleton';
import { RoleCreateDialog } from './components/role-create-dialog';
import { RoleEditDialog } from './components/role-edit-dialog';
import { RoleDeleteDialog } from './components/role-delete-dialog';
import { useMinDelay } from '@/hooks/use-min-delay';

export function RolesPage() {
  const { can, isAdmin, hasRole, roles: userRoles, refreshProfile } = useAuth();

  const canView = can('roles:view') || hasRole('admin') || isAdmin;
  const canManage = can('roles:manage') || hasRole('admin') || isAdmin;

  // Selected active role
  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null);

  // Dialog states
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const updatePermissions = useUpdateRolePermissions();
  const isSavingPermissions = updatePermissions.isPending;

  // Fetch all roles
  const {
    data: roles = [],
    isLoading: isLoadingRoles,
    isFetching: isFetchingRoles,
  } = useRoles({ enabled: canView });

  // Fetch all available permissions in the system
  const { data: allPermissions = [] } = useRolePermissions({
    enabled: canView,
  });

  // Auto-select first role when loaded or if current selected is gone
  useEffect(() => {
    if (roles.length > 0) {
      if (!selectedRoleId || !roles.some((r) => r.id === selectedRoleId)) {
        setSelectedRoleId(roles[0].id);
      }
    }
  }, [roles, selectedRoleId]);

  // Fetch detailed permissions for the active role
  const {
    data: roleDetail = null,
    isLoading: isLoadingRoleDetail,
    isFetching: isFetchingRoleDetail,
  } = useRoleDetail(selectedRoleId, { enabled: canView });

  // Minimum duration skeleton handling (initial load: 800ms)
  const { showInitialSkeleton } = useMinDelay({
    isLoading:
      isLoadingRoles ||
      (roles.length > 0 && selectedRoleId !== null && isLoadingRoleDetail),
    isFetching: isFetchingRoles,
    hasData: roles.length > 0 && (selectedRoleId === null || roleDetail !== null),
    options: {
      initialDelay: 800,
    },
  });

  // Minimum duration skeleton when switching active role (650ms)
  const { isTableLoading: isMatrixLoading } = useMinDelay({
    isLoading: isLoadingRoleDetail,
    isFetching: isFetchingRoleDetail,
    hasData: !!roleDetail,
    triggerKey: selectedRoleId,
    options: {
      initialDelay: 800,
      subsequentDelay: 650,
    },
  });

  // Handler: Save permissions matrix for active role
  const handleSavePermissions = async (permissionIds: number[]) => {
    if (!selectedRoleId || !roleDetail) return;

    try {
      // Cache update + roles/menus invalidation are handled by the mutation hook
      await updatePermissions.mutateAsync({ id: selectedRoleId, permissionIds });

      // If logged in user holds this role, refresh profile permissions
      if (userRoles.includes(roleDetail.name)) {
        await refreshProfile();
      }

      toast.success(
        `Permissions updated successfully for "${roleDetail.name}"!`,
      );
    } catch (e) {
      const { code: serverCode, message } = parseApiError(
        e,
        'An error occurred while updating permissions.',
      );
      if (serverCode === 'ROLE_SELF_LOCKOUT') {
        toast.error(
          'Cannot remove roles:manage permission from your own role to prevent system lockout.',
        );
      } else if (serverCode === 'ROLE_IS_SYSTEM') {
        toast.error('System roles cannot be modified.');
      } else {
        toast.error(message);
      }
    }
  };

  // Handler: After role deletion, select another role
  const handleDeleteSuccess = () => {
    const remaining = roles.filter((r) => r.id !== selectedRoleId);
    if (remaining.length > 0) {
      setSelectedRoleId(remaining[0].id);
    } else {
      setSelectedRoleId(null);
    }
  };

  // Handler: After role creation, select the new role
  const handleCreateSuccess = (newRoleId: number) => {
    setSelectedRoleId(newRoleId);
  };

  // Access Denied Screen
  if (!canView) {
    return (
      <Container width="fluid" className="flex flex-col gap-5 py-5">
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text="Vai trò & phân quyền" />
            <ToolbarDescription>
              Manage system access roles and permission matrices.
            </ToolbarDescription>
          </ToolbarHeading>
        </Toolbar>

        <Card className="border border-border">
          <CardContent className="flex flex-col items-center justify-center p-12 text-center">
            <div className="size-16 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mb-4">
              <Lock className="size-8" />
            </div>
            <h3 className="text-lg font-bold text-foreground mb-1">
              Access Denied
            </h3>
            <p className="text-sm text-muted-foreground max-w-md">
              You do not have permission (<code>roles:view</code>) to view the roles and permissions management console. Please contact your system administrator.
            </p>
          </CardContent>
        </Card>
      </Container>
    );
  }

  return (
    <Container width="fluid" className="flex flex-col gap-4 py-4 h-[calc(100vh-70px)]">
      {/* Top Toolbar */}
      <Toolbar>
        <ToolbarHeading>
          <ToolbarPageTitle text="Vai trò & phân quyền" />
          <ToolbarDescription>
            Quản lý các vai trò truy cập, cấu hình ma trận phân quyền và bảo mật hệ thống.
          </ToolbarDescription>
        </ToolbarHeading>
      </Toolbar>

      {/* Main 2-Column Content or Skeleton */}
      {showInitialSkeleton ? (
        <RolesSkeleton />
      ) : (
        <div className="grid grid-cols-12 gap-4 flex-1 min-h-0">
          {/* Left Column: Role List (4 cols on lg, 3 cols on xl) */}
          <div className="col-span-12 lg:col-span-4 xl:col-span-3 h-full min-h-0">
            <RoleList
              roles={roles}
              selectedRoleId={selectedRoleId}
              onSelectRole={setSelectedRoleId}
              onAddRole={() => setCreateDialogOpen(true)}
              canManage={canManage}
              isLoading={isLoadingRoles}
            />
          </div>

          {/* Right Column: Permission Matrix (8 cols on lg, 9 cols on xl) */}
          <div className="col-span-12 lg:col-span-8 xl:col-span-9 h-full min-h-0">
            <PermissionMatrix
              roleDetail={roleDetail}
              allPermissions={allPermissions}
              currentUserRoles={userRoles}
              canManage={canManage}
              isLoading={isMatrixLoading}
              onEditRole={() => setEditDialogOpen(true)}
              onDeleteRole={() => setDeleteDialogOpen(true)}
              onSavePermissions={handleSavePermissions}
              isSaving={isSavingPermissions}
            />
          </div>
        </div>
      )}

      {/* Role Dialogs */}
      <RoleCreateDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        allPermissions={allPermissions}
        onSuccess={handleCreateSuccess}
      />

      <RoleEditDialog
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        role={roleDetail}
      />

      <RoleDeleteDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        role={roleDetail}
        onSuccess={handleDeleteSuccess}
      />
    </Container>
  );
}
