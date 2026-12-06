import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import { usePermission } from '@/hooks/use-permission';
import {
  Toolbar,
  ToolbarActions,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/partials/common/toolbar';
import { ListTree, Plus, RefreshCw, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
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
  const qc = useQueryClient();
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

  const handleRefresh = async () => {
    await Promise.all([
      refetchTree(),
      qc.invalidateQueries({ queryKey: queryKeys.menus.all }),
      qc.refetchQueries({ queryKey: queryKeys.menus.all }),
    ]);
  };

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
    await Promise.all([
      qc.invalidateQueries({ queryKey: queryKeys.menus.all }),
      qc.refetchQueries({ queryKey: queryKeys.menus.all }),
    ]);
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
    items: { id: string | number; parentId: string | number | null; sortOrder: number }[],
  ) => {
    try {
      await reorderMutation.mutateAsync(items as any);
      toast.success('Cập nhật thứ tự menu thành công.');
    } catch (err: any) {
      const code = err?.response?.data?.code;
      if (code === 'MENU_TOO_DEEP') {
        toast.error('Không thể di chuyển: Menu hỗ trợ tối đa 3 cấp.');
      } else if (code === 'MENU_CYCLE') {
        toast.error('Không thể thả mục vào nhánh con của chính nó.');
      } else {
        toast.error('Không thể cập nhật thứ tự menu. Vui lòng thử lại.');
      }
      throw err;
    }
  };

  const handleConfirmDelete = async (item: AdminMenuItem) => {
    try {
      await deleteMutation.mutateAsync(item.id);
      toast.success(`Đã xóa mục "${item.title || item.key}" thành công.`);
      if (selectedId === item.id) {
        setSelectedId(null);
      }
    } catch (err: any) {
      const code = err?.response?.data?.code;
      if (code === 'MENU_HAS_CHILDREN') {
        toast.error('Không thể xóa vì mục này vẫn còn các mục con bên trong.');
      } else {
        toast.error('Không thể xóa mục menu. Vui lòng thử lại.');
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
      <Container width="fluid" className="flex flex-col gap-5 py-5">
        <Toolbar>
          <ToolbarHeading>
            <div className="flex items-center gap-2">
              <ListTree className="size-5 text-primary" />
              <ToolbarPageTitle text="Quản lý Menu" />
            </div>
            <ToolbarDescription>
              Cấu hình các mục menu trên thanh bên, phân cấp tối đa 3 cấp và
              phân quyền hiển thị.
            </ToolbarDescription>
          </ToolbarHeading>
        </Toolbar>

        <Card className="border border-border">
          <CardContent className="flex flex-col items-center justify-center p-12 text-center gap-3">
            <div className="size-16 rounded-full bg-destructive/10 text-destructive flex items-center justify-center">
              <ShieldAlert className="size-8" />
            </div>
            <h2 className="text-base font-bold text-foreground">
              Truy cập bị từ chối
            </h2>
            <p className="text-sm text-muted-foreground max-w-md leading-relaxed">
              Bạn cần quyền{' '}
              <code className="px-1.5 py-0.5 rounded bg-muted font-mono text-xs text-destructive">
                menus:manage
              </code>{' '}
              để xem và quản lý menu điều hướng hệ thống.
            </p>
          </CardContent>
        </Card>
      </Container>
    );
  }

  return (
    <Container width="fluid" className="flex flex-col gap-4 py-4">
      <Toolbar>
        <ToolbarHeading>
          <div className="flex items-center gap-2">
            <ListTree className="size-5 text-primary" />
            <ToolbarPageTitle text="Quản lý Menu" />
          </div>
          <ToolbarDescription>
            Cấu hình các mục menu trên thanh bên, phân cấp tối đa 3 cấp, thứ tự
            hiển thị và phân quyền theo tuyến đường.
          </ToolbarDescription>
        </ToolbarHeading>
        <ToolbarActions>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5 h-9 text-xs"
            onClick={handleRefresh}
            disabled={isPageRefreshing}
            title="Làm mới dữ liệu menu từ máy chủ"
          >
            <RefreshCw
              className={cn('size-3.5', isPageRefreshing && 'animate-spin')}
            />
            <span className="hidden sm:inline">Làm mới</span>
          </Button>

          <Button
            type="button"
            variant="primary"
            size="sm"
            className="h-9 text-xs font-semibold gap-1.5 shadow-xs"
            onClick={() => handleOpenCreate(null)}
          >
            <Plus className="size-4" />
            Thêm mục menu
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
          <div className="lg:col-span-5 lg:sticky lg:top-4 lg:h-[calc(100vh-165px)]">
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
