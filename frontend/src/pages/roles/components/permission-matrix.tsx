import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardDescription,
  CardHeader,
  CardHeading,
  CardTitle,
  CardToolbar,
} from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Shield,
  ShieldCheck,
  Edit3,
  Trash2,
  Lock,
  Search,
  Users,
  RotateCcw,
  Save,
  CheckCircle2,
  X,
  Flame,
  CheckSquare,
  Square,
  Calendar,
  Coins,
  Package,
  ShoppingBag,
  Settings,
  Layers,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  formatActionTitle,
  formatRoleName,
  MODULE_NAMES,
  PermissionItem,
  RoleDetail,
  SENSITIVE_PERMISSIONS,
} from '../types';
import { RolePermissionsConfirmDialog } from './role-permissions-confirm-dialog';

interface Props {
  roleDetail: RoleDetail | null;
  allPermissions: PermissionItem[];
  currentUserRoles: string[];
  canManage: boolean;
  isLoading?: boolean;
  onEditRole: () => void;
  onDeleteRole: () => void;
  onSavePermissions: (permissionIds: number[]) => Promise<void>;
  isSaving: boolean;
}

type FilterState = 'all' | 'granted' | 'revoked' | 'sensitive';

/**
 * EXACTLY 3 COLOR TYPES (Không dùng màu cầu vồng gây rối mắt):
 * 1. Xanh lam (Blue / Sky) - Quyền Xem (view)
 * 2. Xanh lục (Green / Emerald) - Quyền Quản lý / Nghiệp vụ (manage, create, update, approve...)
 * 3. Đỏ (Red / Rose) - Quyền Xóa & Nhạy cảm (delete, roles:manage, view_credential...)
 */
function getActionBadge(action: string = '', isSensitive: boolean) {
  if (action === 'delete' || isSensitive) {
    return {
      label: action === 'delete' ? 'XÓA' : 'NHẠY CẢM',
      className: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25',
    };
  }

  if (action === 'view' || action === 'view_private') {
    return {
      label: 'XEM',
      className: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/25',
    };
  }

  // Tất cả các quyền tác vụ / quản lý dùng màu Xanh lục (Green)
  const labelMap: Record<string, string> = {
    manage: 'QUẢN LÝ',
    approve: 'DUYỆT',
    create: 'TẠO MỚI',
    update: 'CẬP NHẬT',
    reject: 'TỪ CHỐI',
    assign: 'GÁN',
  };

  return {
    label: labelMap[action] || action.toUpperCase(),
    className: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
  };
}

// Module grouping to Category Tabs (giống "Quản lý mặt hàng")
const MODULE_CATEGORY_MAP: Record<string, string> = {
  attendance: 'attendance',
  shifts: 'attendance',
  attendance_config: 'attendance',
  violations: 'attendance',

  payroll: 'salaries',
  salaries: 'salaries',
  allowances: 'salaries',
  shift_rates: 'salaries',
  commissions: 'salaries',

  users: 'hr',
  roles: 'hr',
  positions: 'hr',
  user_profiles: 'hr',

  inventory: 'inventory',
  inventory_products: 'inventory',

  customer_orders: 'orders',
  collaborator_orders: 'orders',
  collaborators: 'orders',
  courses: 'orders',
  customers: 'orders',

  menus: 'system',
};

const CATEGORIES_CONFIG = [
  { id: 'all', name: 'Tất cả nhóm', icon: Layers },
  { id: 'attendance', name: 'Chấm công & Ca', icon: Calendar },
  { id: 'salaries', name: 'Lương & Phụ cấp', icon: Coins },
  { id: 'hr', name: 'Nhân sự', icon: Users },
  { id: 'orders', name: 'Đơn hàng & CTV', icon: ShoppingBag },
  { id: 'inventory', name: 'Kho & Mặt hàng', icon: Package },
  { id: 'system', name: 'Hệ thống', icon: Settings },
];

export function PermissionMatrix({
  roleDetail,
  allPermissions,
  currentUserRoles,
  canManage,
  isLoading,
  onEditRole,
  onDeleteRole,
  onSavePermissions,
  isSaving,
}: Props) {
  // Pending permission IDs (local state until saved)
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [lastRoleId, setLastRoleId] = useState<number | null>(null);
  const [searchFilter, setSearchFilter] = useState('');
  const [filterState, setFilterState] = useState<FilterState>('all');
  const [activeCategoryTab, setActiveCategoryTab] = useState<string>('all');
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  // Sync initial permissions whenever selected role changes
  if (roleDetail && roleDetail.id !== lastRoleId) {
    setLastRoleId(roleDetail.id);
    const initialIds = (roleDetail.permissions || []).map((p) => p.id);
    setSelectedIds(initialIds);
  }

  // Group permissions by module
  const groupedPermissions = useMemo(() => {
    const groups: Record<string, PermissionItem[]> = {};
    for (const perm of allPermissions) {
      if (!groups[perm.module]) {
        groups[perm.module] = [];
      }
      groups[perm.module].push(perm);
    }
    return groups;
  }, [allPermissions]);

  // Compute category counts for tab badges
  const categoryTabs = useMemo(() => {
    return CATEGORIES_CONFIG.map((cat) => {
      if (cat.id === 'all') {
        return {
          ...cat,
          totalCount: allPermissions.length,
          selectedCount: selectedIds.length,
        };
      }
      const catPerms = allPermissions.filter(
        (p) => MODULE_CATEGORY_MAP[p.module] === cat.id,
      );
      const selCount = catPerms.filter((p) => selectedIds.includes(p.id)).length;
      return {
        ...cat,
        totalCount: catPerms.length,
        selectedCount: selCount,
      };
    });
  }, [allPermissions, selectedIds]);

  // Compute Diff: added and removed
  const originalIds = useMemo(() => {
    return new Set((roleDetail?.permissions || []).map((p) => p.id));
  }, [roleDetail]);

  const addedPermissions = useMemo(() => {
    return allPermissions.filter(
      (p) => selectedIds.includes(p.id) && !originalIds.has(p.id),
    );
  }, [allPermissions, selectedIds, originalIds]);

  const removedPermissions = useMemo(() => {
    return allPermissions.filter(
      (p) => !selectedIds.includes(p.id) && originalIds.has(p.id),
    );
  }, [allPermissions, selectedIds, originalIds]);

  const hasChanges = addedPermissions.length > 0 || removedPermissions.length > 0;

  // Sensitive count
  const sensitivePermissions = useMemo(() => {
    return allPermissions.filter((p) => SENSITIVE_PERMISSIONS.includes(p.code));
  }, [allPermissions]);

  // Check if current user holds this role (used for self-lockout prevention)
  const isCurrentUserRole = Boolean(
    roleDetail && currentUserRoles.includes(roleDetail.name),
  );

  // Reset local state to current saved role permissions
  const handleReset = () => {
    if (!roleDetail) return;
    setSelectedIds((roleDetail.permissions || []).map((p) => p.id));
  };

  const isPermissionsLocked = Boolean(
    (roleDetail as any)?.permissions_locked ??
      (roleDetail as any)?.permissionsLocked,
  );

  // Toggle single permission
  const handleToggle = (perm: PermissionItem) => {
    if (!roleDetail || isPermissionsLocked || !canManage) return;

    // Self-lockout prevention: cannot uncheck 'role.permission.manage' if user holds this role
    if (
      isCurrentUserRole &&
      (perm.code === 'role.permission.manage' || perm.code === 'roles:manage')
    ) {
      return;
    }

    setSelectedIds((prev) =>
      prev.includes(perm.id)
        ? prev.filter((id) => id !== perm.id)
        : [...prev, perm.id],
    );
  };

  // Module level toggle: Select All / Deselect All within a single module
  const handleToggleModule = (_moduleKey: string, modulePerms: PermissionItem[]) => {
    if (!roleDetail || isPermissionsLocked || !canManage) return;

    const modulePermIds = modulePerms.map((p) => p.id);
    const isAllSelected = modulePermIds.every((id) => selectedIds.includes(id));

    if (isAllSelected) {
      setSelectedIds((prev) =>
        prev.filter((id) => {
          if (!modulePermIds.includes(id)) return true;
          if (isCurrentUserRole) {
            const perm = modulePerms.find((p) => p.id === id);
            if (
              perm?.code === 'role.permission.manage' ||
              perm?.code === 'roles:manage'
            ) {
              return true;
            }
          }
          return false;
        }),
      );
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...modulePermIds])));
    }
  };

  // Global toggle: Select All across all modules
  const handleSelectAllGlobal = () => {
    if (!roleDetail || isPermissionsLocked || !canManage) return;
    setSelectedIds(allPermissions.map((p) => p.id));
  };

  // Global toggle: Deselect All across all modules
  const handleDeselectAllGlobal = () => {
    if (!roleDetail || isPermissionsLocked || !canManage) return;
    if (isCurrentUserRole) {
      const managePerm = allPermissions.find(
        (p) =>
          p.code === 'role.permission.manage' || p.code === 'roles:manage',
      );
      setSelectedIds(managePerm ? [managePerm.id] : []);
    } else {
      setSelectedIds([]);
    }
  };

  const handleConfirmSave = async () => {
    setShowConfirmDialog(false);
    await onSavePermissions(selectedIds);
  };

  if (isLoading || !roleDetail) {
    return (
      <Card className="border border-border h-full flex flex-col">
        {/* Matrix Header Skeleton */}
        <CardHeader className="py-2.5 px-4 border-b border-border flex items-center justify-between gap-4 shrink-0">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <Skeleton className="size-4.5 rounded" />
              <Skeleton className="h-4.5 w-36 rounded" />
              <Skeleton className="h-3 w-16 rounded" />
            </div>
            <Skeleton className="h-3 w-56 rounded" />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Skeleton className="h-7 w-16 rounded-md" />
            <Skeleton className="h-7 w-20 rounded-md" />
          </div>
        </CardHeader>

        {/* Matrix Filter Bar Skeleton */}
        <div className="px-4 py-2 border-b border-border bg-muted/10 flex items-center justify-between gap-3 shrink-0">
          <Skeleton className="h-7 w-56 rounded-md" />
          <Skeleton className="h-4 w-32 rounded hidden sm:block" />
        </div>

        {/* Matrix Modules List Skeleton */}
        <div className="p-3.5 flex-1 overflow-hidden space-y-3">
          {[1, 2, 3].map((moduleIdx) => (
            <div
              key={moduleIdx}
              className="border border-border rounded-lg bg-card overflow-hidden"
            >
              <div className="py-2 px-3 bg-muted/30 border-b border-border flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Skeleton className="size-3.5 rounded" />
                  <Skeleton className="h-3.5 w-28 rounded" />
                </div>
                <Skeleton className="h-4 w-12 rounded" />
              </div>
              <div className="p-2.5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2">
                {[1, 2, 3].map((permIdx) => (
                  <Skeleton key={permIdx} className="h-10 rounded-md" />
                ))}
              </div>
            </div>
          ))}
        </div>
      </Card>
    );
  }

  const isSystemRole = (roleDetail as any).is_system ?? roleDetail.isSystem;
  const roleName =
    (roleDetail as any).role_name ||
    formatRoleName(roleDetail.name || (roleDetail as any).role_code);
  const roleCode =
    (roleDetail as any).role_code ||
    roleDetail.name ||
    (roleDetail as any).code;
  const userCount = (roleDetail as any).user_count ?? roleDetail.userCount ?? 0;

  return (
    <Card className="border border-border h-full flex flex-col overflow-hidden">
      {/* 1. Role Header - Clean & Compact */}
      <CardHeader className="py-2.5 px-4 border-b border-border flex items-center justify-between gap-3 shrink-0">
        <CardHeading className="flex flex-col gap-0.5 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <Shield className="size-4 text-primary shrink-0" />
            <CardTitle className="text-sm font-bold text-foreground truncate">
              {roleName}
            </CardTitle>
            <span className="font-mono text-[11px] text-muted-foreground">
              @{roleCode}
            </span>

            {isSystemRole && (
              <Badge
                variant="primary"
                appearance="light"
                size="xs"
                className="gap-0.5 text-[10px] py-0 px-1.5 font-medium shrink-0"
              >
                <ShieldCheck className="size-2.5" />
                Hệ thống
              </Badge>
            )}

            <Badge
              variant="secondary"
              size="xs"
              className="gap-1 font-mono text-[10px] py-0 px-1.5 shrink-0"
            >
              <Users className="size-2.5" />
              {userCount} người dùng
            </Badge>
          </div>

          {roleDetail.description && (
            <CardDescription className="text-[11px] text-muted-foreground line-clamp-1 leading-normal">
              {roleDetail.description}
            </CardDescription>
          )}
        </CardHeading>

        {/* Action Buttons */}
        {canManage && (
          <CardToolbar className="flex items-center gap-1.5 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={onEditRole}
              className="h-7 text-xs gap-1 px-2.5"
            >
              <Edit3 className="size-3" />
              <span>Chỉnh sửa</span>
            </Button>
            {!isSystemRole && (
              <Button
                variant="outline"
                size="sm"
                onClick={onDeleteRole}
                className="h-7 text-xs gap-1 px-2.5 text-destructive hover:bg-destructive/10 border-destructive/30"
              >
                <Trash2 className="size-3" />
                <span>Xóa vai trò</span>
              </Button>
            )}
          </CardToolbar>
        )}
      </CardHeader>

      {/* Permissions Locked Notice */}
      {isPermissionsLocked && (
        <div className="px-4 pt-2.5 shrink-0">
          <div className="p-2 rounded-lg bg-muted border border-border text-muted-foreground text-xs flex items-center gap-2">
            <ShieldCheck className="size-3.5 shrink-0 text-foreground" />
            <span className="text-[11px]">
              <strong>Khóa phân quyền:</strong> Vai trò này được bảo vệ bởi hệ thống để duy trì tính toàn vẹn và không thể sửa quyền trực tiếp.
            </span>
          </div>
        </div>
      )}

      {/* Read-Only Notice */}
      {!canManage && (
        <div className="px-4 pt-2.5 shrink-0">
          <div className="p-2 rounded-lg bg-muted/40 border border-border text-muted-foreground text-xs flex items-center gap-2">
            <Lock className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="text-[11px]">
              <strong>Chế độ chỉ xem:</strong> Bạn đang có quyền xem (<code>roles:view</code>). Cần quyền <code>roles:manage</code> để sửa đổi quyền hạn.
            </span>
          </div>
        </div>
      )}

      {/* 2. Category Tabs Bar (giống "Quản lý mặt hàng", phẳng, không đổ bóng, cuộn mượt) */}
      <ScrollArea className="w-full shrink-0 border-b border-border bg-muted/10">
        <div className="flex items-center gap-1.5 pb-2 pt-2.5 px-4 min-w-max">
          <Layers className="size-3.5 shrink-0 text-muted-foreground me-0.5" />
          {categoryTabs.map((cat) => {
            const isActive = activeCategoryTab === cat.id;
            const IconComponent = cat.icon;

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategoryTab(cat.id)}
                className={cn(
                  'group inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors select-none',
                  isActive
                    ? 'border-primary bg-primary text-primary-foreground font-semibold'
                    : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground',
                )}
              >
                <IconComponent className="size-3.5 shrink-0" />
                <span>{cat.name}</span>
                <span
                  className={cn(
                    'font-mono text-[10px] px-1.5 py-0.2 rounded-full font-bold',
                    isActive
                      ? 'bg-white/20 text-white'
                      : cat.selectedCount > 0
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-semibold'
                      : 'bg-muted text-muted-foreground',
                  )}
                >
                  {cat.selectedCount > 0 ? `${cat.selectedCount}/${cat.totalCount}` : cat.totalCount}
                </span>
              </button>
            );
          })}
        </div>
        <ScrollBar orientation="horizontal" className="h-1.5" />
      </ScrollArea>

      {/* 3. Search & Status Filter Toolbar */}
      <div className="px-4 py-2 border-b border-border bg-muted/5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 shrink-0">
        {/* Search input */}
        <div className="relative flex-1 max-w-xs">
          <Search className="size-3.5 text-muted-foreground absolute start-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            placeholder="Tìm theo mã hoặc tên quyền..."
            className="h-7 text-xs ps-8 pe-7 bg-background"
          />
          {searchFilter && (
            <button
              type="button"
              onClick={() => setSearchFilter('')}
              className="absolute end-2 top-1/2 -translate-y-1/2 p-0.5 text-muted-foreground hover:text-foreground"
            >
              <X className="size-3" />
            </button>
          )}
        </div>

        {/* Status Filter Buttons (Phẳng, không đổ bóng) */}
        <div className="flex items-center gap-1 flex-wrap text-xs">
          <button
            type="button"
            onClick={() => setFilterState('all')}
            className={cn(
              'px-2 py-0.5 rounded text-[11px] font-medium transition-colors border',
              filterState === 'all'
                ? 'bg-primary text-white border-primary font-semibold'
                : 'bg-muted/40 text-muted-foreground border-transparent hover:text-foreground hover:bg-muted',
            )}
          >
            Tất cả ({allPermissions.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterState('granted')}
            className={cn(
              'px-2 py-0.5 rounded text-[11px] font-medium transition-colors border',
              filterState === 'granted'
                ? 'bg-emerald-600 text-white border-emerald-600 font-semibold'
                : 'bg-muted/40 text-muted-foreground border-transparent hover:text-foreground hover:bg-muted',
            )}
          >
            Đã cấp ({selectedIds.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterState('revoked')}
            className={cn(
              'px-2 py-0.5 rounded text-[11px] font-medium transition-colors border',
              filterState === 'revoked'
                ? 'bg-zinc-700 text-white border-zinc-700 font-semibold'
                : 'bg-muted/40 text-muted-foreground border-transparent hover:text-foreground hover:bg-muted',
            )}
          >
            Chưa cấp ({allPermissions.length - selectedIds.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterState('sensitive')}
            className={cn(
              'px-2 py-0.5 rounded text-[11px] font-medium transition-colors border',
              filterState === 'sensitive'
                ? 'bg-rose-600 text-white border-rose-600 font-semibold'
                : 'bg-muted/40 text-muted-foreground border-transparent hover:text-foreground hover:bg-muted',
            )}
          >
            Nhạy cảm ({sensitivePermissions.length})
          </button>

          {/* Bulk quick actions if permitted */}
          {!isSystemRole && canManage && (
            <div className="hidden md:flex items-center gap-1 ps-2 border-s border-border">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleSelectAllGlobal}
                className="h-6 text-[11px] px-1.5 text-muted-foreground hover:text-foreground"
                title="Chọn tất cả quyền trong hệ thống"
              >
                <CheckSquare className="size-3 me-1" />
                Chọn hết
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleDeselectAllGlobal}
                className="h-6 text-[11px] px-1.5 text-muted-foreground hover:text-foreground"
                title="Bỏ chọn tất cả quyền"
              >
                <Square className="size-3 me-1" />
                Bỏ hết
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* 4. SCROLL AREA BODY: Phẳng, không đổ bóng, cuộn độc lập bên trong */}
      <ScrollArea className="flex-1 w-full min-h-0">
        <div className="p-3.5 space-y-3">
          {Object.entries(groupedPermissions).map(([moduleKey, modulePerms]) => {
            // Apply category tab filter
            if (
              activeCategoryTab !== 'all' &&
              MODULE_CATEGORY_MAP[moduleKey] !== activeCategoryTab
            ) {
              return null;
            }

            // Apply search filter and state filter
            const filteredPerms = modulePerms.filter((p) => {
              if (filterState === 'granted' && !selectedIds.includes(p.id)) return false;
              if (filterState === 'revoked' && selectedIds.includes(p.id)) return false;
              if (filterState === 'sensitive' && !SENSITIVE_PERMISSIONS.includes(p.code))
                return false;

              if (!searchFilter.trim()) return true;
              const term = searchFilter.toLowerCase().trim();
              return (
                (p.code ?? '').toLowerCase().includes(term) ||
                (p.action ?? '').toLowerCase().includes(term)
              );
            });

            if (filteredPerms.length === 0) return null;

            const moduleSelectedCount = modulePerms.filter((p) =>
              selectedIds.includes(p.id),
            ).length;
            const isAllSelected = moduleSelectedCount === modulePerms.length;
            const isIndeterminate =
              moduleSelectedCount > 0 && moduleSelectedCount < modulePerms.length;

            const moduleDisplayName =
              MODULE_NAMES[moduleKey] ||
              moduleKey.charAt(0).toUpperCase() + moduleKey.slice(1).replace(/_/g, ' ');

            return (
              <div
                key={moduleKey}
                className="rounded-lg border border-border bg-card overflow-hidden"
              >
                {/* UNIFORM CARD HEADER: Sạch sẽ, đồng nhất, không màu mè rối mắt */}
                <div className="py-2 px-3.5 bg-muted/40 border-b border-border flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Checkbox
                      checked={
                        isAllSelected ? true : isIndeterminate ? 'indeterminate' : false
                      }
                      onCheckedChange={() =>
                        handleToggleModule(moduleKey, modulePerms)
                      }
                      disabled={isSystemRole || !canManage}
                      className="size-4"
                    />

                    <span className="font-bold text-xs text-foreground truncate">
                      {moduleDisplayName}
                    </span>
                    <span className="font-mono text-[10px] text-muted-foreground hidden sm:inline px-1.5 py-0.2 rounded bg-background border border-border">
                      {moduleKey}
                    </span>
                  </div>

                  {/* Module Counter Badge & Action Button */}
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={cn(
                        'text-[11px] font-mono px-2 py-0.5 rounded border font-semibold',
                        moduleSelectedCount === modulePerms.length
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                          : moduleSelectedCount > 0
                          ? 'bg-primary/15 text-primary border-primary/30'
                          : 'bg-muted text-muted-foreground border-border',
                      )}
                    >
                      {moduleSelectedCount} / {modulePerms.length}
                    </span>

                    {!isPermissionsLocked && canManage && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleToggleModule(moduleKey, modulePerms)}
                        className="h-6 text-[11px] px-2 bg-background hover:bg-muted text-foreground border-border"
                      >
                        {isAllSelected ? 'Bỏ chọn hết' : 'Chọn tất cả'}
                      </Button>
                    )}
                  </div>
                </div>

                {/* CARD BODY: PERMISSIONS CHIPS GRID (Chỉ dùng 3 loại màu nhãn: Xanh lam, Xanh lục, Đỏ) */}
                <div className="p-2.5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2 bg-card">
                  {filteredPerms.map((perm) => {
                    const isChecked = selectedIds.includes(perm.id);
                    const isSensitive = SENSITIVE_PERMISSIONS.includes(perm.code);

                    const isSelfLockoutProtected =
                      isCurrentUserRole &&
                      (perm.code === 'role.permission.manage' ||
                        perm.code === 'roles:manage');

                    const actionTitle = formatActionTitle(perm.action, perm.code);
                    const badge = getActionBadge(perm.action, isSensitive);

                    return (
                      <div
                        key={perm.id}
                        onClick={() => {
                          if (
                            !isSelfLockoutProtected &&
                            !isPermissionsLocked &&
                            canManage
                          ) {
                            handleToggle(perm);
                          }
                        }}
                        className={cn(
                          'group flex items-center gap-2.5 px-3 py-2 rounded-lg border text-xs cursor-pointer select-none transition-colors',
                          isSelfLockoutProtected
                            ? 'bg-amber-500/10 border-amber-500/30 text-amber-700 cursor-not-allowed opacity-85'
                            : isPermissionsLocked || !canManage
                            ? isChecked
                              ? 'bg-emerald-500/10 dark:bg-emerald-950/20 border-emerald-500/40 text-foreground cursor-default'
                              : 'bg-muted/10 border-border cursor-default opacity-70'
                            : isChecked
                            ? isSensitive
                              ? 'bg-rose-500/10 dark:bg-rose-950/20 border-rose-500/40 text-foreground'
                              : 'bg-emerald-500/10 dark:bg-emerald-950/20 border-emerald-500/40 text-foreground'
                            : 'bg-card hover:bg-muted/30 border-border text-muted-foreground hover:text-foreground',
                        )}
                      >
                        <div className="shrink-0">
                          {isSelfLockoutProtected ? (
                            <div className="size-4 rounded flex items-center justify-center bg-amber-500 text-white cursor-not-allowed">
                              <Lock className="size-2.5" />
                            </div>
                          ) : (
                            <Checkbox
                              checked={isChecked}
                              onCheckedChange={() => handleToggle(perm)}
                              disabled={isPermissionsLocked || !canManage}
                              className={cn(
                                'size-4',
                                isChecked && 'border-emerald-600 bg-emerald-600 text-white',
                              )}
                            />
                          )}
                        </div>

                        <div className="flex flex-col min-w-0 flex-1 leading-tight gap-0.5">
                          <div className="flex items-center gap-1.5 justify-between">
                            {/* Nhãn hành động (Chỉ 3 màu chuẩn: Lam, Lục, Đỏ) */}
                            <span
                              className={cn(
                                'font-mono text-[9px] px-1 py-0 rounded border font-bold shrink-0',
                                badge.className,
                              )}
                            >
                              {badge.label}
                            </span>

                            <span className="font-semibold truncate text-xs text-foreground flex-1">
                              {actionTitle}
                            </span>

                            {isSensitive && (
                              <span title="Quyền nhạy cảm" className="shrink-0">
                                <Flame className="size-3 text-rose-500" />
                              </span>
                            )}
                          </div>

                          <span className="font-mono text-[10px] text-muted-foreground truncate">
                            {perm.code}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </ScrollArea>

      {/* 5. Sticky Bottom Action Bar (Phẳng, không đổ bóng) */}
      {!isSystemRole && canManage && (
        <div className="py-2.5 px-4 border-t border-border bg-card flex flex-col sm:flex-row items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-2 text-xs">
            {hasChanges ? (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-muted-foreground font-medium">Chưa lưu:</span>
                {addedPermissions.length > 0 && (
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    +{addedPermissions.length} cấp mới
                  </span>
                )}
                {removedPermissions.length > 0 && (
                  <span className="font-semibold text-rose-600 dark:text-rose-400">
                    -{removedPermissions.length} thu hồi
                  </span>
                )}
                <span className="text-muted-foreground/50">•</span>
                <span className="text-muted-foreground">
                  Ảnh hưởng{' '}
                  <strong className="text-foreground font-semibold">
                    {roleDetail.userCount}
                  </strong>{' '}
                  người dùng
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-muted-foreground text-[11px]">
                <CheckCircle2 className="size-3.5 text-emerald-500" />
                <span>Quyền hạn đã đồng bộ với máy chủ</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            {hasChanges && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleReset}
                disabled={isSaving}
                className="h-7 text-xs gap-1 px-2.5"
              >
                <RotateCcw className="size-3" />
                <span>Khôi phục</span>
              </Button>
            )}

            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => setShowConfirmDialog(true)}
              disabled={!hasChanges || isSaving}
              className="h-7 text-xs gap-1.5 px-3 bg-primary hover:bg-primary/90 text-white font-medium"
            >
              <Save className="size-3" />
              <span>Lưu quyền hạn</span>
            </Button>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      <RolePermissionsConfirmDialog
        open={showConfirmDialog}
        onOpenChange={setShowConfirmDialog}
        role={roleDetail}
        addedPermissions={addedPermissions}
        removedPermissions={removedPermissions}
        newSelectedCount={selectedIds.length}
        onConfirm={handleConfirmSave}
        isSubmitting={isSaving}
      />
    </Card>
  );
}
