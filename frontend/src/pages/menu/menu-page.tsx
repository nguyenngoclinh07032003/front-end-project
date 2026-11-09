import { useEffect, useState } from 'react';
import { usePermission } from '@/hooks/use-permission';
import {
  Toolbar,
  ToolbarActions,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/partials/common/toolbar';
import { Plus, RefreshCw, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Container } from '@/components/common/container';
import { MenuDeleteDialog } from './components/menu-delete-dialog';
import { MenuFormSkeleton } from './components/menu-form-skeleton';
import { MenuItemForm } from './components/menu-item-form';
import { MenuTree } from './components/menu-tree';
import { MenuTreeSkeleton } from './components/menu-tree-skeleton';
import { useMinDelay } from '@/hooks/use-min-delay';
import { findItemInTree } from './tree-utils';
import {
  AdminMenuItem,
  CreateMenuItemDto,
  UpdateMenuItemDto,
} from './types';
import {
  useAdminMenuTree,
  useCreateMenuItem,
  useDeleteMenuItem,
  useMenuPermissionOptions,
  useReorderMenu,
  useUpdateMenuItem,
} from './api';

export function MenuPage() {
  const { canManageMenu } = usePermission();
  const createMutation = useCreateMenuItem();
  const updateMutation = useUpdateMenuItem();
  const reorderMutation = useReorderMenu();
  const deleteMutation = useDeleteMenuItem();

  const canManage = canManageMenu;

  const [selectedId, setSelectedId] = useState<any>(null);
  const [isCreateMode, setIsCreateMode] = useState(false);
  const [createParentId, setCreateParentId] = useState<any>(null);
  const [deleteItem, setDeleteItem] = useState<any>(null);

  const {
    data: menuTree = [],
    isLoading: isTreeLoading,
    isFetching: isTreeFetching,
    refetch: refetchTree,
  } = useAdminMenuTree();

  const { data: permissions = [], isLoading: isPermsLoading } =
    useMenuPermissionOptions();

  // Minimum duration skeleton handling (initial load: 800ms, refresh: 650ms)
  const { showInitialSkeleton, isTableLoading: isPageRefreshing } = useMinDelay({
    isLoading: isTreeLoading || isPermsLoading,
    isFetching: isTreeFetching,
    hasData: menuTree.length > 0,
    options: {
      initialDelay: 800,
      subsequentDelay: 650,
    },
  });

  const selectedItem = selectedId
    ? findItemInTree(menuTree as any, selectedId)
    : null;

  useEffect(() => {
    if (!selectedId && menuTree.length > 0 && !isCreateMode) {
      setSelectedId((menuTree[0] as any).id);
    }
  }, [menuTree, selectedId, isCreateMode]);

  const handleSelectItem = (item: any) => {
    setSelectedId(item.id);
    setIsCreateMode(false);
  };

  const handleOpenCreate = (targetParentId?: any) => {
    setIsCreateMode(true);
    setCreateParentId(
      targetParentId ?? (selectedItem ? (selectedItem as any).parentId : null),
    );
  };

  const handleCancelCreate = () => {
    setIsCreateMode(false);
  };

  const handleSaveCreate = async (dto: CreateMenuItemDto) => {
    const payload = {
      menu_key: dto.key,
      parent_id: dto.parentId != null ? String(dto.parentId) : null,
      type: dto.type,
      title: dto.title ?? null,
      path: dto.path ?? null,
      icon: dto.icon ?? null,
      permission_id: dto.permissionId != null ? String(dto.permissionId) : null,
      sort_order: dto.sortOrder,
      is_active: dto.isActive ?? true,
      is_external: dto.isExternal ?? false,
      is_collapse: dto.isCollapse ?? false,
      collapse_title: dto.collapseTitle ?? null,
      expand_title: dto.expandTitle ?? null,
    };
    const res = await createMutation.mutateAsync(payload);
    toast.success('Đã tạo mục menu thành công.');
    setIsCreateMode(false);
    if (res?.id) {
      setSelectedId(res.id as any);
    }
  };

  const handleSaveUpdate = async (id: number, dto: UpdateMenuItemDto) => {
    const payload = {
      parent_id:
        dto.parentId !== undefined
          ? dto.parentId != null
            ? String(dto.parentId)
            : null
          : undefined,
      type: dto.type,
      title: dto.title,
      path: dto.path,
      icon: dto.icon,
      permission_id:
        dto.permissionId !== undefined
          ? dto.permissionId != null
            ? String(dto.permissionId)
            : null
          : undefined,
      is_active: dto.isActive,
      is_external: dto.isExternal,
      is_collapse: dto.isCollapse,
      collapse_title: dto.collapseTitle,
      expand_title: dto.expandTitle,
    };
    await updateMutation.mutateAsync({ id, dto: payload });
    toast.success('Đã lưu thay đổi mục menu.');
  };

  const handleToggleActive = async (item: AdminMenuItem) => {
    const nextActive = !item.isActive;
    await updateMutation.mutateAsync({
      id: item.id,
      dto: { is_active: nextActive },
    });
    toast.success(
      nextActive
        ? `Đã bật hiển thị cho "${item.title || item.key}".`
        : `Đã tắt hiển thị cho "${item.title || item.key}".`,
    );
  };

  const handleReorder = async (
    items: { id: number; parentId: number | null; sortOrder: number }[],
  ) => {
    try {
      await reorderMutation.mutateAsync(items);
      toast.success('Menu order updated successfully.');
    } catch (err: any) {
      const code = err?.response?.data?.code;
      if (code === 'MENU_TOO_DEEP') {
        toast.error('Cannot move: Menu supports a maximum of 3 levels.');
      } else if (code === 'MENU_CYCLE') {
        toast.error('Cannot drop an item into its own descendant branch.');
      } else {
        toast.error('Failed to update menu order. Please try again.');
      }
      throw err;
    }
  };

  const handleConfirmDelete = async (item: AdminMenuItem) => {
    try {
      await deleteMutation.mutateAsync(item.id);
      toast.success(`Deleted item "${item.title || item.key}" successfully.`);
      if (selectedId === item.id) {
        setSelectedId(null);
      }
    } catch (err: any) {
      const code = err?.response?.data?.code;
      if (code === 'MENU_HAS_CHILDREN') {
        toast.error('Cannot delete because this item still has child items.');
      } else {
        toast.error('Failed to delete menu item. Please try again.');
      }
      throw err;
    }
  };

  const handleSwitchToDeactivate = async (item: AdminMenuItem) => {
    await updateMutation.mutateAsync({ id: item.id, dto: { is_active: false } });
    toast.success(`Đã ẩn "${item.title || item.key}" khỏi menu.`);
  };

  if (!canManage) {
    return (
      <Container width="fluid" className="py-12">
        <Card className="max-w-md mx-auto border-destructive/30">
          <CardContent className="flex flex-col items-center justify-center p-8 text-center gap-3">
            <div className="size-12 rounded-full bg-destructive/10 text-destructive flex items-center justify-center">
              <ShieldAlert className="size-6" />
            </div>
            <h2 className="text-base font-semibold text-foreground">
              Access Denied
            </h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              You need the{' '}
              <code className="font-mono text-destructive">menus:manage</code>{' '}
              permission to view and manage system navigation menus.
            </p>
          </CardContent>
        </Card>
      </Container>
    );
  }

  return (
    <Container width="fluid" className="flex flex-col gap-5 py-5">
      <Toolbar>
        <ToolbarHeading>
          <ToolbarPageTitle text="Menu Management" />
          <ToolbarDescription>
            Configure sidebar navigation items, hierarchy up to 3 levels, order,
            and route permissions.
          </ToolbarDescription>
        </ToolbarHeading>
        <ToolbarActions>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={() => refetchTree()}
            disabled={isPageRefreshing}
            title="Refresh menu data from server"
          >
            <RefreshCw
              className={`size-3.5 ${isPageRefreshing ? 'animate-spin' : ''}`}
            />
            Refresh
          </Button>

          <Button
            type="button"
            size="sm"
            className="font-medium gap-1.5 shadow-xs"
            onClick={() => handleOpenCreate(null)}
          >
            <Plus className="size-3.5" />
            Add Menu Item
          </Button>
        </ToolbarActions>
      </Toolbar>

      {showInitialSkeleton ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5">
            <MenuTreeSkeleton />
          </div>
          <div className="lg:col-span-7">
            <MenuFormSkeleton />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5">
            <MenuTree
              items={menuTree as any}
              selectedItem={selectedItem as any}
              onSelect={handleSelectItem}
              onOpenCreate={handleOpenCreate}
              onReorder={handleReorder as any}
              isReordering={isTreeFetching}
            />
          </div>
          <div className="lg:col-span-7">
            <MenuItemForm
              key={
                isCreateMode
                  ? `create-${createParentId ?? 'root'}`
                  : `edit-${selectedId ?? 'none'}`
              }
              item={selectedItem as any}
              treeData={menuTree as any}
              permissions={permissions as any}
              isCreateMode={isCreateMode}
              createParentId={createParentId}
              onSaveCreate={handleSaveCreate}
              onSaveUpdate={handleSaveUpdate}
              onToggleActive={handleToggleActive}
              onOpenDelete={(it) => setDeleteItem(it)}
              onCancelCreate={handleCancelCreate}
              isLoading={isTreeFetching}
            />
          </div>
        </div>
      )}

      <MenuDeleteDialog
        item={deleteItem}
        open={Boolean(deleteItem)}
        onOpenChange={(open) => !open && setDeleteItem(null)}
        onConfirmDelete={handleConfirmDelete as any}
        onSwitchToDeactivate={handleSwitchToDeactivate as any}
      />
    </Container>
  );
}
