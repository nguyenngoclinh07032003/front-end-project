import { useEffect, useMemo, useState } from 'react';
import { UniversalIcon } from '@/layouts/demo1/components/universal-icon';
import {
  formatActionTitle,
  getModuleLabel,
  getPermissionTitle,
  PERMISSION_MODULE_MAP,
  PERMISSION_ORDER_MAP,
} from '@/pages/roles/types';
import {
  AlertCircle,
  Check,
  Eye,
  EyeOff,
  HelpCircle,
  Info,
  Loader2,
  Lock,
  Plus,
  Save,
  Search,
  Shield,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardHeading,
  CardToolbar,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { normalizeMenuIcon } from '../menu-icons';
import { createMenuItemSchema, updateMenuItemSchema } from '../schemas';
import { flattenTree } from '../tree-utils';
import {
  AdminMenuItem,
  BadgeVariant,
  CreateMenuItemDto,
  MenuItemType,
  PermissionOption,
  UpdateMenuItemDto,
} from '../types';
import { IconPickerModal } from './icon-picker-modal';
import { MenuFormSkeleton } from './menu-form-skeleton';

interface MenuItemFormProps {
  item: AdminMenuItem | null;
  treeData: AdminMenuItem[];
  permissions: PermissionOption[];
  isCreateMode: boolean;
  createParentId?: number | null;
  onSaveCreate: (dto: CreateMenuItemDto) => Promise<void>;
  onSaveUpdate: (id: number, dto: UpdateMenuItemDto) => Promise<void>;
  onToggleActive: (item: AdminMenuItem) => Promise<void>;
  onOpenDelete: (item: AdminMenuItem) => void;
  onCancelCreate: () => void;
  isLoading?: boolean;
}

const getVietnameseActionBadge = (action?: string) => {
  switch ((action || '').toLowerCase()) {
    case 'view':
    case 'read':
      return {
        label: 'XEM',
        className:
          'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20',
      };
    case 'create':
      return {
        label: 'TẠO',
        className:
          'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
      };
    case 'update':
    case 'edit':
      return {
        label: 'SỬA',
        className:
          'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
      };
    case 'delete':
      return {
        label: 'XÓA',
        className:
          'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
      };
    case 'approve':
      return {
        label: 'DUYỆT',
        className:
          'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20',
      };
    case 'manage':
      return {
        label: 'QUẢN LÝ',
        className:
          'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20',
      };
    default:
      return action
        ? {
            label: action.toUpperCase(),
            className: 'bg-muted text-muted-foreground border-border/60',
          }
        : null;
  }
};

const toMenuKey = (input: string) =>
  input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .replace(/^[0-9]+/, '');

const resolveItemPermissionId = (
  targetItem: AdminMenuItem | null,
  perms: PermissionOption[],
): number | null => {
  if (!targetItem) return null;
  if (
    targetItem.permissionId !== null &&
    targetItem.permissionId !== undefined
  ) {
    return Number(targetItem.permissionId);
  }
  if (
    (targetItem as any).permission_id !== null &&
    (targetItem as any).permission_id !== undefined
  ) {
    return Number((targetItem as any).permission_id);
  }
  if (targetItem.permission && perms && perms.length > 0) {
    const found = perms.find(
      (p) =>
        p.code === targetItem.permission || p.name === targetItem.permission,
    );
    if (found) return found.id;
  }
  return null;
};

export function MenuItemForm({
  item,
  treeData,
  permissions,
  isCreateMode,
  createParentId = null,
  onSaveCreate,
  onSaveUpdate,
  onToggleActive,
  onOpenDelete,
  onCancelCreate,
  isLoading = false,
}: MenuItemFormProps) {
  // Form values
  const [key, setKey] = useState('');
  const [parentId, setParentId] = useState<number | null>(null);
  const [type, setType] = useState<MenuItemType>('item');
  const [title, setTitle] = useState('');
  const [path, setPath] = useState('');
  const [icon, setIcon] = useState('');
  const [badge, setBadge] = useState('');
  const [badgeVariant, setBadgeVariant] = useState<BadgeVariant>('primary');
  const [permissionId, setPermissionId] = useState<number | null>(null);
  const [isActive, setIsActive] = useState(true);
  const [isExternal, setIsExternal] = useState(false);
  const [isCollapse, setIsCollapse] = useState(false);
  const [collapseTitle, setCollapseTitle] = useState('');
  const [expandTitle, setExpandTitle] = useState('');

  // Form field errors
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [permSearch, setPermSearch] = useState('');

  // Sync state when selected item or mode changes
  useEffect(() => {
    setErrors({});
    if (isCreateMode) {
      setKey('');
      setParentId(createParentId);
      setType('item');
      setTitle('');
      setPath('');
      setIcon('');
      setBadge('');
      setBadgeVariant('primary');
      setPermissionId(null);
      setIsActive(true);
      setIsExternal(false);
      setIsCollapse(false);
      setCollapseTitle('');
      setExpandTitle('');
    } else if (item) {
      setKey(item.key || '');
      setParentId(item.parentId);
      setType(item.type || 'item');
      setTitle(item.title || '');
      setPath(item.path || '');
      setIcon(item.icon || '');
      setBadge(item.badge || '');
      setBadgeVariant((item.badgeVariant as BadgeVariant) || 'primary');
      setPermissionId(resolveItemPermissionId(item, permissions));
      setIsActive(item.isActive);
      setIsExternal(item.isExternal);
      setIsCollapse(item.isCollapse);
      setCollapseTitle(item.collapseTitle || '');
      setExpandTitle(item.expandTitle || '');
    }
  }, [item, isCreateMode, createParentId, permissions]);

  // Re-sync permissionId when permissions finish loading if item has permission info
  useEffect(() => {
    if (
      !isCreateMode &&
      item &&
      permissions.length > 0 &&
      permissionId === null
    ) {
      const resolved = resolveItemPermissionId(item, permissions);
      if (resolved !== null) {
        setPermissionId(resolved);
      }
    }
  }, [permissions, item, isCreateMode, permissionId]);

  // Group permissions by module using the same logical order as Roles & Permissions
  const sortedModuleEntries = useMemo(() => {
    const preferredOrder = [
      'customer_management',
      'employee_management',
      'role_permission',
      'system_settings',
      'service_orders',
      'technicians',
      'attendance',
      'salaries',
      'inventory',
    ];
    const groups: Record<string, PermissionOption[]> = {};
    for (const perm of permissions) {
      const mod = PERMISSION_MODULE_MAP[perm.code] || perm.module || 'other';
      if (!groups[mod]) groups[mod] = [];
      groups[mod].push(perm);
    }
    for (const mod of Object.keys(groups)) {
      groups[mod].sort((a, b) => {
        const orderA = PERMISSION_ORDER_MAP[a.code] ?? 999;
        const orderB = PERMISSION_ORDER_MAP[b.code] ?? 999;
        if (orderA !== orderB) return orderA - orderB;
        return a.code.localeCompare(b.code);
      });
    }
    const entries: Array<[string, PermissionOption[]]> = [];
    for (const mod of preferredOrder) {
      if (groups[mod]?.length) entries.push([mod, groups[mod]]);
    }
    for (const [mod, perms] of Object.entries(groups)) {
      if (!preferredOrder.includes(mod) && perms.length) {
        entries.push([mod, perms]);
      }
    }
    return entries;
  }, [permissions]);

  const filteredPermissionEntries = useMemo(() => {
    const term = permSearch.trim().toLowerCase();
    if (!term) return sortedModuleEntries;

    return sortedModuleEntries
      .map(([moduleName, perms]) => {
        const modLabel = getModuleLabel(moduleName).toLowerCase();
        if (modLabel.includes(term)) {
          return [moduleName, perms] as [string, PermissionOption[]];
        }
        const matched = perms.filter((p) => {
          const label = (
            p.name ||
            getPermissionTitle({ code: p.code, name: p.name }) ||
            formatActionTitle(p.action, p.code)
          ).toLowerCase();
          return (
            label.includes(term) ||
            (p.code || '').toLowerCase().includes(term) ||
            (p.description || '').toLowerCase().includes(term)
          );
        });
        return [moduleName, matched] as [string, PermissionOption[]];
      })
      .filter(([, perms]) => perms.length > 0);
  }, [sortedModuleEntries, permSearch]);

  const selectedPermissionObj = useMemo(
    () =>
      permissionId !== null
        ? permissions.find((p) => String(p.id) === String(permissionId)) || null
        : null,
    [permissions, permissionId],
  );

  const isSelectedPermMissing =
    permissionId !== null &&
    permissions.length > 0 &&
    !permissions.some((p) => String(p.id) === String(permissionId));

  // List of potential parents (up to depth 2 so children don't exceed depth 3)
  const potentialParents = useMemo(() => {
    const flat = flattenTree(treeData, 1);
    // When editing, exclude current item and all its descendants to prevent cycles
    return flat.filter((f) => {
      if (f.depth > 2) return false; // depth 3 cannot have children
      if (f.item.type === 'separator') return false; // separator cannot have children
      if (!isCreateMode && item && f.item.id === item.id) return false;
      return true;
    });
  }, [treeData, isCreateMode, item]);

  // Client-side validation using Zod
  const validateForm = (): boolean => {
    const formData = {
      key,
      type,
      title,
      path,
      icon,
      badge,
      badgeVariant,
      permissionId,
      parentId,
      isExternal,
      isCollapse,
      collapseTitle,
      expandTitle,
    };

    const result = isCreateMode
      ? createMenuItemSchema.safeParse(formData)
      : updateMenuItemSchema.safeParse(formData);

    if (!result.success) {
      const newErrors: Record<string, string> = {};
      result.error.issues.forEach((issue) => {
        const field = issue.path[0] as string;
        if (!newErrors[field]) {
          newErrors[field] = issue.message;
        }
      });
      setErrors(newErrors);
      return false;
    }

    setErrors({});
    return true;
  };

  // Handle server error code mapping
  const handleServerErrorCode = (code?: string, defaultMsg?: string) => {
    switch (code) {
      case 'MENU_DUPLICATE':
      case 'DUPLICATE_RESOURCE':
        setErrors((prev) => ({
          ...prev,
          key: 'Mã định danh hoặc đường dẫn này đã tồn tại trong hệ thống. Vui lòng chọn mã khác.',
        }));
        toast.error('Trùng lặp mã định danh hoặc đường dẫn menu.');
        break;
      case 'MENU_ITEM_NEEDS_TITLE':
        setErrors((prev) => ({
          ...prev,
          title: 'Mục liên kết bắt buộc phải có tiêu đề hiển thị.',
        }));
        break;
      case 'MENU_NONITEM_HAS_PATH':
        setErrors((prev) => ({
          ...prev,
          path: 'Tiêu đề nhóm hoặc Dải phân cách không thể có đường dẫn.',
        }));
        break;
      case 'MENU_COLLAPSE_HAS_PATH':
        setErrors((prev) => ({
          ...prev,
          path: 'Mục gom nhóm không thể có đường dẫn.',
        }));
        break;
      case 'MENU_EXTERNAL_NEEDS_PATH':
        setErrors((prev) => ({
          ...prev,
          path: 'Liên kết ngoài phải có URL đầy đủ (https://...).',
        }));
        break;
      case 'MENU_TOO_DEEP':
        toast.error('Menu chỉ hỗ trợ tối đa 3 cấp bậc.');
        break;
      case 'MENU_CYCLE':
        toast.error('Không thể đặt mục vào bên trong chính nó hoặc mục con.');
        break;
      case 'RESOURCE_NOT_FOUND':
        toast.error('Mục menu này không còn tồn tại trên máy chủ.');
        break;
      default:
        toast.error(defaultMsg || 'Không thể lưu mục menu. Vui lòng thử lại.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSaving(true);
    try {
      if (isCreateMode) {
        const dto: CreateMenuItemDto = {
          key: key.trim(),
          parentId: parentId || null,
          type,
          title: type !== 'separator' ? title.trim() || null : null,
          path: type === 'item' && !isCollapse ? path.trim() || null : null,
          icon: type === 'item' ? normalizeMenuIcon(icon) : null,
          badge: type === 'item' ? badge.trim() || null : null,
          badgeVariant: type === 'item' && badge.trim() ? badgeVariant : null,
          permissionId: type === 'item' ? permissionId : null,
          isActive,
          isExternal: type === 'item' ? isExternal : false,
          isCollapse: type === 'item' ? isCollapse : false,
          collapseTitle:
            type === 'item' && isCollapse ? collapseTitle.trim() || null : null,
          expandTitle:
            type === 'item' && isCollapse ? expandTitle.trim() || null : null,
        };
        await onSaveCreate(dto);
      } else if (item) {
        // Compute DIRTY FIELDS only
        const patchDto: UpdateMenuItemDto = {};

        if (type !== item.type) patchDto.type = type;
        if (parentId !== item.parentId) patchDto.parentId = parentId || null;

        const newTitle = type !== 'separator' ? title.trim() || null : null;
        if (newTitle !== item.title) patchDto.title = newTitle;

        const newPath =
          type === 'item' && !isCollapse ? path.trim() || null : null;
        if (newPath !== item.path) patchDto.path = newPath;

        const newIcon = type === 'item' ? normalizeMenuIcon(icon) : null;
        if (newIcon !== item.icon) patchDto.icon = newIcon;

        const newBadge = type === 'item' ? badge.trim() || null : null;
        if (newBadge !== item.badge) patchDto.badge = newBadge;

        const newBadgeVariant =
          type === 'item' && badge.trim() ? badgeVariant : null;
        if (newBadgeVariant !== item.badgeVariant)
          patchDto.badgeVariant = newBadgeVariant;

        const originalPermId = resolveItemPermissionId(item, permissions);
        const newPermId = type === 'item' ? permissionId : null;
        if (newPermId !== originalPermId) patchDto.permissionId = newPermId;

        if (isActive !== item.isActive) patchDto.isActive = isActive;

        const newExternal = type === 'item' ? isExternal : false;
        if (newExternal !== item.isExternal) patchDto.isExternal = newExternal;

        const newCollapse = type === 'item' ? isCollapse : false;
        if (newCollapse !== item.isCollapse) patchDto.isCollapse = newCollapse;

        const newCollapseTitle =
          type === 'item' && isCollapse ? collapseTitle.trim() || null : null;
        if (newCollapseTitle !== item.collapseTitle)
          patchDto.collapseTitle = newCollapseTitle;

        const newExpandTitle =
          type === 'item' && isCollapse ? expandTitle.trim() || null : null;
        if (newExpandTitle !== item.expandTitle)
          patchDto.expandTitle = newExpandTitle;

        if (Object.keys(patchDto).length === 0) {
          toast.info('Không có thay đổi nào để lưu.');
          return;
        }

        await onSaveUpdate(item.id, patchDto);
      }
    } catch (err: unknown) {
      const error = parseApiError(err);
      if (error.errors?.icon) {
        setErrors((previous) => ({ ...previous, icon: error.errors!.icon }));
      }
      handleServerErrorCode(error.code, error.errors?.icon || error.message);
    } finally {
      setIsSaving(false);
    }
  };

  if (!item && !isCreateMode) {
    if (isLoading) {
      return (
        <Card className="flex flex-col h-full border border-border">
          <MenuFormSkeleton />
        </Card>
      );
    }

    return (
      <Card className="flex flex-col h-full border border-border">
        <CardContent className="flex flex-col items-center justify-center p-12 text-center text-muted-foreground my-auto">
          <Info className="size-8 text-muted-foreground/60 mb-2 stroke-1" />
          <p className="text-sm font-medium text-foreground">
            Chưa chọn mục menu nào
          </p>
          <p className="text-sm text-muted-foreground mt-1 max-w-xs">
            Chọn một mục từ cây menu bên trái để chỉnh sửa, hoặc bấm &ldquo;Thêm
            mục mới&rdquo; để tạo mục mới.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="flex flex-col h-full border border-border overflow-hidden shadow-xs">
      <form onSubmit={handleSubmit} className="flex flex-col h-full">
        {/* Header */}
        <CardHeader className="py-3.5 px-5 border-b border-border flex items-center justify-between gap-3">
          <CardHeading className="flex items-center gap-3 min-w-0">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0">
              {isCreateMode ? (
                <Plus className="size-4.5" />
              ) : (
                <UniversalIcon
                  icon={icon || 'lucide:Folder'}
                  className="size-4.5"
                />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-foreground truncate">
                  {isCreateMode
                    ? 'Thêm mục menu mới'
                    : `Chỉnh sửa: ${title || key}`}
                </h2>
                {isLoading && (
                  <Loader2 className="size-3.5 animate-spin text-muted-foreground shrink-0" />
                )}
              </div>
              {!isCreateMode ? (
                <p className="text-[11px] text-muted-foreground font-mono truncate">
                  ID: {item?.id} • Mã: {key}
                </p>
              ) : (
                <p className="text-[11px] text-muted-foreground">
                  Điền thông tin để tạo mục điều hướng mới trên thanh bên.
                </p>
              )}
            </div>
          </CardHeading>

          <CardToolbar className="flex items-center gap-1.5 shrink-0">
            {isCreateMode && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 text-xs gap-1"
                onClick={onCancelCreate}
                disabled={isSaving || isLoading}
              >
                <X className="size-3.5" />
                Hủy
              </Button>
            )}

            {!isCreateMode && item && (
              <>
                <Button
                  type="button"
                  variant={isActive ? 'outline' : 'secondary'}
                  size="sm"
                  className={cn(
                    'h-8 px-2.5 text-xs font-medium gap-1',
                    isActive
                      ? 'text-muted-foreground hover:text-foreground'
                      : 'text-primary',
                  )}
                  onClick={() => onToggleActive(item)}
                  disabled={isSaving || isLoading}
                  title={isActive ? 'Ẩn khỏi menu' : 'Hiển thị trên menu'}
                >
                  {isActive ? (
                    <>
                      <EyeOff className="size-3.5" />
                      Ẩn mục
                    </>
                  ) : (
                    <>
                      <Eye className="size-3.5" />
                      Hiện mục
                    </>
                  )}
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  mode="icon"
                  size="sm"
                  className="size-8 text-destructive hover:bg-destructive/10"
                  onClick={() => onOpenDelete(item)}
                  disabled={isSaving || isLoading}
                  title="Xóa mục này"
                >
                  <Trash2 className="size-4" />
                </Button>
              </>
            )}
          </CardToolbar>
        </CardHeader>

        {/* Body */}
        <CardContent className="p-5 space-y-4 overflow-y-auto grow text-xs">
          {/* Notice Banner */}
          <div className="flex items-start gap-2.5 p-3 rounded-xl border border-border/70 bg-muted/30 text-muted-foreground text-xs leading-relaxed">
            <HelpCircle className="size-4 text-primary shrink-0 mt-0.5" />
            <span>
              Màn hình này cấu hình các liên kết hiển thị trên thanh bên.{' '}
              <strong className="text-foreground">
                Ẩn một mục chỉ ẩn liên kết hiển thị
              </strong>
              , người dùng có quyền API vẫn có thể truy cập qua URL trực tiếp.
            </span>
          </div>

          {/* Section 1: Thông tin cơ bản */}
          <div className="rounded-xl border border-border/70 bg-muted/20 p-4 space-y-3.5">
            <div className="flex items-center gap-2">
              <span className="size-5 rounded-full bg-primary/15 text-primary text-[11px] font-bold flex items-center justify-center">
                1
              </span>
              <h3 className="text-xs font-bold uppercase tracking-wide text-foreground">
                Thông tin cơ bản
              </h3>
            </div>

            {/* Type Selector (Tabs) */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Loại mục</Label>
              <Tabs
                value={type}
                onValueChange={(val) => {
                  const nextType = val as MenuItemType;
                  setType(nextType);
                  if (nextType === 'separator' || nextType === 'heading') {
                    setPath('');
                    setIcon('');
                    setPermissionId(null);
                  }
                }}
              >
                <TabsList className="grid grid-cols-3 h-9 w-full">
                  <TabsTrigger value="item" className="text-xs">
                    Mục liên kết
                  </TabsTrigger>
                  <TabsTrigger value="heading" className="text-xs">
                    Tiêu đề nhóm
                  </TabsTrigger>
                  <TabsTrigger value="separator" className="text-xs">
                    Dải phân cách
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            {/* Title (for item & heading) */}
            {type !== 'separator' && (
              <div className="space-y-1.5">
                <Label htmlFor="menu-title" className="text-xs font-semibold">
                  Tiêu đề hiển thị{' '}
                  {type === 'item' && (
                    <span className="text-destructive">*</span>
                  )}
                </Label>
                <Input
                  id="menu-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  disabled={isSaving || isLoading}
                  placeholder={
                    type === 'heading'
                      ? 'vd: QUẢN LÝ HỆ THỐNG'
                      : 'vd: Quản lý Nhân sự, Bảng điều khiển'
                  }
                  className={cn(
                    'h-9 text-xs bg-background',
                    errors.title &&
                      'border-destructive focus-visible:ring-destructive',
                  )}
                />
                {errors.title && (
                  <p className="text-[11px] text-destructive flex items-center gap-1">
                    <AlertCircle className="size-3.5" />
                    {errors.title}
                  </p>
                )}
              </div>
            )}

            {/* Key & Parent row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start">
              {/* Key */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label
                    htmlFor="menu-key"
                    className="text-xs font-semibold flex items-center gap-1"
                  >
                    Mã định danh (Key)
                    {!isCreateMode && (
                      <Lock className="size-3 text-muted-foreground" />
                    )}
                  </Label>
                  {isCreateMode ? (
                    <button
                      type="button"
                      onClick={() => {
                        const generated = toMenuKey(title);
                        if (generated) setKey(generated);
                      }}
                      disabled={!title.trim() || isSaving || isLoading}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline disabled:opacity-40 disabled:no-underline"
                    >
                      <Sparkles className="size-3" />
                      Tự tạo từ tiêu đề
                    </button>
                  ) : (
                    <Badge
                      variant="outline"
                      size="xs"
                      className="text-[10px] py-0 text-muted-foreground"
                    >
                      Chỉ đọc
                    </Badge>
                  )}
                </div>

                <Input
                  id="menu-key"
                  value={key}
                  onChange={(e) => setKey(e.target.value.toLowerCase().trim())}
                  disabled={!isCreateMode || isSaving || isLoading}
                  placeholder="vd: hr_employees, service_orders"
                  className={cn(
                    'h-9 text-xs font-mono',
                    isCreateMode ? 'bg-background' : 'bg-muted',
                    errors.key &&
                      'border-destructive focus-visible:ring-destructive',
                  )}
                />
                {errors.key ? (
                  <p className="text-[11px] text-destructive flex items-center gap-1">
                    <AlertCircle className="size-3.5 shrink-0" />
                    {errors.key}
                  </p>
                ) : isCreateMode ? (
                  <p className="text-[11px] text-muted-foreground">
                    Chữ thường, số, gạch dưới; bắt đầu bằng chữ. Không thể sửa
                    sau khi tạo.
                  </p>
                ) : (
                  <p className="text-[11px] text-muted-foreground">
                    Khóa cố định để đồng bộ hệ thống, không thể chỉnh sửa.
                  </p>
                )}
              </div>

              {/* Parent selector */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">
                  Mục cha (Cấp bậc)
                </Label>
                <Select
                  value={parentId === null ? 'root' : String(parentId)}
                  onValueChange={(val) =>
                    setParentId(val === 'root' ? null : Number(val))
                  }
                  disabled={isSaving || isLoading}
                >
                  <SelectTrigger className="h-9 text-xs bg-background">
                    <SelectValue placeholder="Chọn mục cha" />
                  </SelectTrigger>
                  <SelectContent className="max-h-60 text-xs">
                    <SelectItem value="root">
                      <span className="font-semibold text-primary">
                        — Cấp 1 (Thư mục gốc) —
                      </span>
                    </SelectItem>
                    {potentialParents.map((p) => (
                      <SelectItem key={p.item.id} value={String(p.item.id)}>
                        {p.depth === 2 ? '　↳ ' : ''}
                        {p.item.title || p.item.key} (Cấp {p.depth})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-[11px] text-muted-foreground">
                  Hỗ trợ tối đa 3 cấp bậc lồng nhau.
                </p>
              </div>
            </div>
          </div>

          {/* Section 2: Điều hướng & Biểu tượng */}
          {type === 'item' && (
            <div className="rounded-xl border border-border/70 bg-muted/20 p-4 space-y-3.5">
              <div className="flex items-center gap-2">
                <span className="size-5 rounded-full bg-primary/15 text-primary text-[11px] font-bold flex items-center justify-center">
                  2
                </span>
                <h3 className="text-xs font-bold uppercase tracking-wide text-foreground">
                  Điều hướng & Biểu tượng
                </h3>
              </div>

              {/* Path & Icon */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label
                      htmlFor="menu-path"
                      className="text-xs font-semibold"
                    >
                      Đường dẫn (Path / URL)
                    </Label>
                    {isCollapse && (
                      <Badge
                        variant="outline"
                        size="xs"
                        className="text-[10px] text-muted-foreground"
                      >
                        Không áp dụng
                      </Badge>
                    )}
                  </div>

                  <Input
                    id="menu-path"
                    value={path}
                    onChange={(e) => setPath(e.target.value)}
                    disabled={isCollapse || isSaving || isLoading}
                    placeholder={
                      isExternal
                        ? 'https://example.com'
                        : isCollapse
                          ? 'Mục gom nhóm không có đường dẫn'
                          : '/admin/services'
                    }
                    className={cn(
                      'h-9 text-xs font-mono',
                      isCollapse ? 'bg-muted' : 'bg-background',
                      errors.path &&
                        'border-destructive focus-visible:ring-destructive',
                    )}
                  />
                  {errors.path && (
                    <p className="text-[11px] text-destructive flex items-center gap-1">
                      <AlertCircle className="size-3.5" />
                      {errors.path}
                    </p>
                  )}
                </div>

                {/* Icon selector */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <Label
                      htmlFor="menu-icon"
                      className="text-xs font-semibold"
                    >
                      Biểu tượng
                    </Label>
                    {icon && (
                      <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                        <span>Xem trước:</span>
                        <div className="p-0.5 bg-background rounded border border-border">
                          <UniversalIcon
                            icon={icon}
                            className="size-3.5 text-primary"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <Input
                      id="menu-icon"
                      value={icon}
                      onChange={(e) => setIcon(e.target.value)}
                      disabled={isSaving || isLoading}
                      placeholder="vd: layout-dashboard hoặc users"
                      className="h-9 text-xs font-mono grow bg-background"
                    />
                    <IconPickerModal value={icon} onChange={setIcon} />
                  </div>
                  {errors.icon && (
                    <p role="alert" className="text-[11px] text-destructive">
                      {errors.icon}
                    </p>
                  )}
                </div>
              </div>

              {/* Toggles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {!isCollapse && (
                  <div className="flex items-center justify-between gap-3 p-3 rounded-lg border border-border/60 bg-background">
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground text-xs">
                        Liên kết ngoài
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        Mở tab mới với URL đầy đủ (https://...)
                      </p>
                    </div>
                    <Switch
                      checked={isExternal}
                      onCheckedChange={(checked) => setIsExternal(checked)}
                      disabled={isSaving || isLoading}
                    />
                  </div>
                )}

                <div
                  className={cn(
                    'flex items-center justify-between gap-3 p-3 rounded-lg border border-border/60 bg-background',
                    isCollapse && 'sm:col-span-2',
                  )}
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground text-xs">
                      Mục gom nhóm &ldquo;Xem thêm&rdquo;
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Gom các mục con có nút Xem thêm / Thu gọn (không có đường
                      dẫn)
                    </p>
                  </div>
                  <Switch
                    checked={isCollapse}
                    onCheckedChange={(checked) => {
                      setIsCollapse(checked);
                      if (checked) {
                        setPath('');
                        setIsExternal(false);
                      }
                    }}
                    disabled={isSaving || isLoading}
                  />
                </div>
              </div>

              {/* Collapse Titles */}
              {isCollapse && (
                <div className="grid grid-cols-2 gap-3 p-3 rounded-lg border border-primary/30 bg-primary/5">
                  <div className="space-y-1">
                    <Label className="text-[11px] font-semibold">
                      Nhãn khi thu gọn
                    </Label>
                    <Input
                      value={collapseTitle}
                      onChange={(e) => setCollapseTitle(e.target.value)}
                      disabled={isSaving || isLoading}
                      placeholder="vd: Thu gọn"
                      className="h-8 text-xs bg-background"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px] font-semibold">
                      Nhãn khi mở rộng
                    </Label>
                    <Input
                      value={expandTitle}
                      onChange={(e) => setExpandTitle(e.target.value)}
                      disabled={isSaving || isLoading}
                      placeholder="vd: Xem thêm"
                      className="h-8 text-xs bg-background"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Section 3: Quyền hiển thị (Phân nhóm trực quan giống Tạo vai trò mới) */}
          {type === 'item' && (
            <div className="space-y-3 rounded-xl border border-border/70 bg-muted/20 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="size-5 rounded-full bg-primary/15 text-primary text-[11px] font-bold flex items-center justify-center shrink-0">
                    3
                  </span>
                  <ShieldCheck className="size-3.5 text-primary shrink-0" />
                  <h3 className="text-xs font-bold uppercase tracking-wide text-foreground">
                    Quyền hiển thị
                  </h3>
                  {permissionId !== null ? (
                    <span className="rounded-full bg-primary/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-primary truncate max-w-[200px]">
                      {selectedPermissionObj?.code ||
                        item?.permission ||
                        `#${permissionId}`}
                    </span>
                  ) : (
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                      Mọi vai trò
                    </span>
                  )}
                </div>

                {permissionId !== null && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setPermissionId(null)}
                    disabled={isSaving || isLoading}
                    className="h-7 px-2 text-[11px] text-muted-foreground hover:text-destructive"
                  >
                    Bỏ chọn
                  </Button>
                )}
              </div>

              <p className="text-[11px] text-muted-foreground">
                Chọn 1 quyền để giới hạn người được thấy mục này trên thanh bên,
                hoặc bỏ chọn để hiển thị với mọi vai trò.
              </p>

              {/* Search permission */}
              <div className="relative">
                <Search className="pointer-events-none size-3.5 text-muted-foreground absolute start-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={permSearch}
                  onChange={(e) => setPermSearch(e.target.value)}
                  placeholder="Tìm nhanh quyền theo tên, nhóm hoặc mã (VD: request, user)..."
                  className="h-8.5 bg-background ps-8 pe-8 text-xs"
                  disabled={isSaving || isLoading}
                />
                {permSearch && (
                  <button
                    type="button"
                    onClick={() => setPermSearch('')}
                    className="absolute end-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                    title="Xóa tìm kiếm"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>

              {/* Legacy / missing permission notice */}
              {isSelectedPermMissing && (
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-amber-500/10 border border-amber-500/25 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <Shield className="size-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                    <span className="font-mono text-amber-700 dark:text-amber-300 truncate">
                      {item?.permission || `Quyền #${permissionId}`} (Đang gán)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPermissionId(null)}
                    className="text-[11px] text-amber-700 dark:text-amber-300 hover:underline shrink-0"
                  >
                    Gỡ bỏ
                  </button>
                </div>
              )}

              {/* Module-grouped permission cards */}
              <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                {filteredPermissionEntries.length === 0 ? (
                  <div className="rounded-lg border border-dashed bg-background p-6 text-center text-xs text-muted-foreground">
                    Không tìm thấy quyền nào khớp với từ khóa &ldquo;
                    {permSearch}&rdquo;.
                  </div>
                ) : (
                  filteredPermissionEntries.map(([moduleName, perms]) => {
                    const hasSelectedInMod = perms.some(
                      (p) => String(p.id) === String(permissionId),
                    );

                    return (
                      <div
                        key={moduleName}
                        className={cn(
                          'rounded-lg border bg-background p-3 space-y-2 transition-colors',
                          hasSelectedInMod
                            ? 'border-primary/40'
                            : 'border-border/70',
                        )}
                      >
                        <div className="flex items-center justify-between gap-2 border-b border-border/50 pb-1.5">
                          <h4 className="text-[11px] font-semibold text-primary uppercase tracking-wide flex items-center gap-1.5">
                            <span>{getModuleLabel(moduleName)}</span>
                            <span className="font-mono text-muted-foreground font-normal tabular-nums">
                              ({perms.length})
                            </span>
                          </h4>
                          {hasSelectedInMod && (
                            <span className="text-[10px] font-medium text-primary">
                              Đang chọn
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {perms.map((p) => {
                            const isChecked =
                              String(permissionId) === String(p.id);
                            const label =
                              p.name ||
                              getPermissionTitle({
                                code: p.code,
                                name: p.name,
                              }) ||
                              formatActionTitle(p.action, p.code);
                            const actionBadge = getVietnameseActionBadge(
                              p.action,
                            );

                            return (
                              <button
                                key={p.id}
                                type="button"
                                disabled={isSaving || isLoading}
                                onClick={() =>
                                  setPermissionId(
                                    isChecked ? null : Number(p.id),
                                  )
                                }
                                className={cn(
                                  'flex items-start gap-2 p-2 rounded-lg border text-left transition-colors cursor-pointer text-xs disabled:opacity-50',
                                  isChecked
                                    ? 'border-primary/50 bg-primary/5'
                                    : 'border-transparent hover:bg-muted/50',
                                )}
                              >
                                <span
                                  className={cn(
                                    'mt-0.5 size-4 rounded-full border flex items-center justify-center shrink-0 transition-colors',
                                    isChecked
                                      ? 'border-primary bg-primary text-primary-foreground'
                                      : 'border-muted-foreground/40 bg-background',
                                  )}
                                >
                                  {isChecked && <Check className="size-2.5" />}
                                </span>
                                <div className="flex flex-col min-w-0 flex-1">
                                  <div className="flex items-center justify-between gap-1.5">
                                    <span className="font-medium text-foreground leading-snug truncate">
                                      {label}
                                    </span>
                                    {actionBadge && (
                                      <span
                                        className={cn(
                                          'text-[9px] px-1 py-0 rounded border font-mono font-bold shrink-0',
                                          actionBadge.className,
                                        )}
                                      >
                                        {actionBadge.label}
                                      </span>
                                    )}
                                  </div>
                                  <span className="text-[10px] font-mono text-muted-foreground truncate">
                                    {p.code}
                                  </span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* Section 4 (or 2): Nhãn hiển thị & Trạng thái */}
          <div className="rounded-xl border border-border/70 bg-muted/20 p-4 space-y-3.5">
            <div className="flex items-center gap-2">
              <span className="size-5 rounded-full bg-primary/15 text-primary text-[11px] font-bold flex items-center justify-center">
                {type === 'item' ? 4 : 2}
              </span>
              <h3 className="text-xs font-bold uppercase tracking-wide text-foreground">
                {type === 'item'
                  ? 'Nhãn hiển thị & Trạng thái'
                  : 'Trạng thái hiển thị'}
              </h3>
            </div>

            {type === 'item' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <Label
                      htmlFor="menu-badge"
                      className="text-xs font-semibold"
                    >
                      Văn bản nhãn (Badge)
                    </Label>
                    {badge.trim() && (
                      <Badge
                        variant={badgeVariant}
                        appearance="light"
                        size="xs"
                        className="text-[10px]"
                      >
                        {badge.trim()}
                      </Badge>
                    )}
                  </div>
                  <Input
                    id="menu-badge"
                    value={badge}
                    onChange={(e) => setBadge(e.target.value)}
                    disabled={isSaving || isLoading}
                    placeholder="vd: Mới, Beta, v2"
                    className="h-9 text-xs bg-background"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label className="text-xs font-semibold">Màu nhãn</Label>
                  <Select
                    value={badgeVariant}
                    onValueChange={(val) =>
                      setBadgeVariant(val as BadgeVariant)
                    }
                    disabled={!badge.trim() || isSaving || isLoading}
                  >
                    <SelectTrigger className="h-9 text-xs bg-background">
                      <SelectValue placeholder="Chọn màu nhãn" />
                    </SelectTrigger>
                    <SelectContent className="text-xs">
                      <SelectItem value="primary">
                        Chính (Xanh dương)
                      </SelectItem>
                      <SelectItem value="success">
                        Thành công (Xanh lá)
                      </SelectItem>
                      <SelectItem value="warning">Cảnh báo (Vàng)</SelectItem>
                      <SelectItem value="destructive">Nguy hiểm (Đỏ)</SelectItem>
                      <SelectItem value="info">
                        Thông tin (Xanh nhạt)
                      </SelectItem>
                      <SelectItem value="secondary">Phụ (Xám)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            {/* Active Status Toggle */}
            <div className="flex items-center justify-between gap-3 p-3 rounded-lg border border-border/60 bg-background">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-foreground text-xs">
                    {isActive ? 'Hiển thị trên menu' : 'Ẩn khỏi menu'}
                  </p>
                  <Badge
                    variant={isActive ? 'success' : 'destructive'}
                    appearance="light"
                    size="xs"
                    className="text-[10px]"
                  >
                    {isActive ? 'Hoạt động' : 'Đã ẩn'}
                  </Badge>
                </div>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {isActive
                    ? 'Mục này (và các mục con) sẽ xuất hiện trên thanh bên với người dùng có đủ quyền.'
                    : 'Mục này (và các mục con) sẽ bị ẩn khỏi thanh bên với tất cả mọi người.'}
                </p>
              </div>
              <Switch
                checked={isActive}
                onCheckedChange={(checked) => setIsActive(checked)}
                disabled={isSaving || isLoading}
              />
            </div>
          </div>
        </CardContent>

        {/* Footer */}
        <CardFooter className="py-3.5 px-5 border-t border-border bg-muted/20 flex items-center justify-end gap-2">
          {isCreateMode ? (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 text-xs"
                onClick={onCancelCreate}
                disabled={isSaving || isLoading}
              >
                Hủy
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                className="h-9 text-xs font-semibold gap-1.5 shadow-xs"
                disabled={isSaving || isLoading}
              >
                {isSaving || isLoading ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Check className="size-3.5" />
                )}
                {isSaving
                  ? 'Đang tạo...'
                  : isLoading
                    ? 'Đang xử lý...'
                    : 'Tạo mục menu'}
              </Button>
            </>
          ) : (
            <Button
              type="submit"
              variant="primary"
              size="sm"
              className="h-9 text-xs font-semibold gap-1.5 shadow-xs"
              disabled={isSaving || isLoading}
            >
              {isSaving || isLoading ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Save className="size-3.5" />
              )}
              {isSaving
                ? 'Đang lưu...'
                : isLoading
                  ? 'Đang xử lý...'
                  : 'Lưu thay đổi'}
            </Button>
          )}
        </CardFooter>
      </form>
    </Card>
  );
}
