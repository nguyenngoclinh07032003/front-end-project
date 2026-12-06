import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '@/auth/context/auth-context';
import {
  AlertTriangle,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Edit3,
  Filter,
  Flame,
  Lock,
  RotateCcw,
  Save,
  Search,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Square,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { EmptyState } from '@/components/common/empty-state';
import { useSetRolePermissionsMutation } from '../api';
import {
  mergePermissionGrants,
  samePermissionIds,
} from '../permission-selection';
import {
  BACKEND_MODULE_CONFIG,
  formatRoleName,
  getModuleLabel,
  getPermissionDescription,
  getPermissionTitle,
  PERMISSION_MODULE_MAP,
  PERMISSION_ORDER_MAP,
  PermissionItem,
  RoleItem,
  SENSITIVE_PERMISSIONS,
} from '../types';
import { RolePermissionsConfirmDialog } from './role-permissions-confirm-dialog';

interface PermissionMatrixProps {
  roles: RoleItem[];
  allPermissions: PermissionItem[];
  canManage: boolean;
  canManageRole?: boolean;
  currentUserRoles: string[];
  currentUserPermissions: string[];
  onEditRole: (role: RoleItem) => void;
  onDeleteRole: (role: RoleItem) => void;
  isLoading?: boolean;
}

/**
 * 3 Loại màu hành động chuẩn Metronic / Clean UX:
 * 1. Xanh lam (Sky / Blue): Xem (view, read)
 * 2. Xanh lục (Emerald / Green): Quản lý / Nghiệp vụ (manage, create, update, assign, approve...)
 * 3. Đỏ (Rose / Red): Xóa & Nhạy cảm (delete, role.permission.manage, account.delete...)
 */
function getActionBadge(code: string, isSensitive: boolean) {
  if (isSensitive || code.includes('delete')) {
    return {
      label: code.includes('delete') ? 'XÓA' : 'NHẠY CẢM',
      className:
        'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25',
    };
  }

  if (code.includes('read') || code.includes('view')) {
    return {
      label: 'XEM',
      className:
        'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/25',
    };
  }

  return {
    label: 'QUẢN LÝ',
    className:
      'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
  };
}

export function PermissionMatrix({
  roles: savedRoles,
  allPermissions,
  canManage,
  canManageRole,
  currentUserRoles,
  currentUserPermissions,
  onEditRole,
  onDeleteRole,
  isLoading,
}: PermissionMatrixProps) {
  const allowManageRole = canManageRole ?? canManage;
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedModule, setSelectedModule] = useState<string>('all');
  const [onlySensitive, setOnlySensitive] = useState(false);
  const [collapsedModules, setCollapsedModules] = useState<
    Record<string, boolean>
  >({});
  const [pendingRoleId, setPendingRoleId] = useState<string | number | null>(
    null,
  );

  const setRolePermissions = useSetRolePermissionsMutation();
  const { refreshSession } = useAuth();
  const saving = useRef(false);
  const [drafts, setDrafts] = useState<
    Record<string, { ids: string[]; baseline: string[] }>
  >({});
  const [confirmId, setConfirmId] = useState<string | null>(null);
  useEffect(() => {
    if (!Object.keys(drafts).length) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [drafts]);
  const roles = savedRoles.map((role) => ({
    ...role,
    permission_ids: drafts[String(role.id)]?.ids ?? role.permission_ids,
  }));
  const confirmRole = roles.find((r) => String(r.id) === confirmId) ?? null;
  const originalRole = savedRoles.find((r) => String(r.id) === confirmId);
  const added = allPermissions.filter(
    (p) =>
      confirmRole?.permission_ids?.includes(String(p.id)) &&
      !originalRole?.permission_ids?.includes(String(p.id)),
  );
  const removed = allPermissions.filter(
    (p) =>
      originalRole?.permission_ids?.includes(String(p.id)) &&
      !confirmRole?.permission_ids?.includes(String(p.id)),
  );
  const stage = (role: RoleItem, ids: string[]) => {
    if (
      saving.current ||
      !canManage ||
      role.permissions_locked ||
      role.permissionsLocked
    )
      return;
    setDrafts((prev) => {
      const key = String(role.id);
      const baseline =
        prev[key]?.baseline ??
        savedRoles.find((r) => String(r.id) === key)?.permission_ids ??
        [];
      const next = { ...prev };
      if (samePermissionIds(ids, baseline)) delete next[key];
      else next[key] = { ids, baseline };
      return next;
    });
  };
  const discard = (id: string) =>
    setDrafts((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  const discardAllDrafts = () => setDrafts({});

  const savedRolePermMap = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const r of savedRoles) {
      map.set(String(r.id), new Set((r.permission_ids || []).map(String)));
    }
    return map;
  }, [savedRoles]);
  const saveDraft = async () => {
    if (
      !confirmRole ||
      !confirmId ||
      saving.current ||
      !canManage ||
      confirmRole.permissions_locked ||
      confirmRole.permissionsLocked
    )
      return;
    const draft = drafts[confirmId];
    if (!draft) return;
    if (
      !samePermissionIds(draft.baseline, originalRole?.permission_ids ?? [])
    ) {
      toast.error(
        'Quyền trên máy chủ đã thay đổi. Hãy hủy bản nháp và chỉnh lại từ dữ liệu mới.',
      );
      return;
    }
    saving.current = true;
    setPendingRoleId(confirmRole.id);
    try {
      await setRolePermissions.mutateAsync({
        roleId: confirmRole.id,
        permissionIds: draft.ids,
      });
      discard(confirmId);
      setConfirmId(null);
      toast.success('Đã lưu phân quyền.');
      if (isCurrentUserRole(confirmRole)) {
        try {
          await refreshSession();
        } catch {
          toast.warning(
            'Đã lưu quyền, nhưng chưa đồng bộ được phiên đăng nhập. Vui lòng tải lại trang.',
          );
        }
      }
    } catch (err) {
      toast.error(
        parseApiError(err, 'Không thể lưu phân quyền. Bản nháp được giữ lại.')
          .message,
      );
    } finally {
      saving.current = false;
      setPendingRoleId(null);
    }
  };

  // Nhóm quyền theo module chuẩn và sắp xếp theo thứ tự logic
  const groupedPermissions = useMemo(() => {
    const groups: Record<string, PermissionItem[]> = {};

    // Thứ tự ưu tiên các module chức năng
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

    // Khởi tạo các nhóm ưu tiên trước
    for (const mod of preferredOrder) {
      groups[mod] = [];
    }

    // Phân bổ từng permission vào đúng module
    for (const perm of allPermissions) {
      const explicitMod = PERMISSION_MODULE_MAP[perm.code];
      const mod = explicitMod || perm.module || 'other';
      if (!groups[mod]) {
        groups[mod] = [];
      }
      groups[mod].push(perm);
    }

    // Sắp xếp các quyền bên trong từng module theo thứ tự logic chuẩn
    for (const mod of Object.keys(groups)) {
      groups[mod].sort((a, b) => {
        const orderA = PERMISSION_ORDER_MAP[a.code] ?? 999;
        const orderB = PERMISSION_ORDER_MAP[b.code] ?? 999;
        if (orderA !== orderB) return orderA - orderB;
        return a.code.localeCompare(b.code);
      });
    }

    // Lọc bỏ nhóm rỗng và giữ đúng thứ tự ưu tiên
    const result: Record<string, PermissionItem[]> = {};
    for (const mod of preferredOrder) {
      if (groups[mod] && groups[mod].length > 0) {
        result[mod] = groups[mod];
      }
    }
    for (const [mod, perms] of Object.entries(groups)) {
      if (!preferredOrder.includes(mod) && perms.length > 0) {
        result[mod] = perms;
      }
    }

    return result;
  }, [allPermissions]);

  const moduleList = useMemo(() => {
    return Object.keys(groupedPermissions);
  }, [groupedPermissions]);

  const filteredModuleEntries = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    const entries: Array<[string, PermissionItem[]]> = [];

    for (const [modKey, modulePerms] of Object.entries(groupedPermissions)) {
      if (selectedModule !== 'all' && selectedModule !== modKey) {
        continue;
      }

      const filteredPerms = modulePerms.filter((p) => {
        if (onlySensitive && !SENSITIVE_PERMISSIONS.includes(p.code)) {
          return false;
        }
        if (!term) return true;
        const codeMatch = (p.code || '').toLowerCase().includes(term);
        const titleMatch = getPermissionTitle(p).toLowerCase().includes(term);
        const descMatch = getPermissionDescription(p)
          .toLowerCase()
          .includes(term);
        return codeMatch || titleMatch || descMatch;
      });

      if (filteredPerms.length > 0) {
        entries.push([modKey, filteredPerms]);
      }
    }

    return entries;
  }, [groupedPermissions, selectedModule, onlySensitive, searchTerm]);

  const totalFilteredPermissions = useMemo(
    () =>
      filteredModuleEntries.reduce((sum, [, perms]) => sum + perms.length, 0),
    [filteredModuleEntries],
  );

  const hasActiveFilters =
    Boolean(searchTerm.trim()) || selectedModule !== 'all' || onlySensitive;

  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedModule('all');
    setOnlySensitive(false);
  };

  // Toggle thu gọn/mở rộng một module
  const toggleCollapseModule = (modKey: string) => {
    setCollapsedModules((prev) => ({
      ...prev,
      [modKey]: !prev[modKey],
    }));
  };

  const expandAllModules = () => {
    setCollapsedModules({});
  };

  const collapseAllModules = () => {
    const allCollapsed: Record<string, boolean> = {};
    for (const mod of moduleList) {
      allCollapsed[mod] = true;
    }
    setCollapsedModules(allCollapsed);
  };

  // Kiểm tra vai trò của người dùng hiện tại
  const isCurrentUserRole = (role: RoleItem) => {
    const rCode = role.role_code || role.code || role.name || '';
    const rName = role.role_name || role.name || '';
    return currentUserRoles.includes(rCode) || currentUserRoles.includes(rName);
  };

  // Xử lý toggle checkbox phân quyền
  const handleToggleCell = async (role: RoleItem, perm: PermissionItem) => {
    if (!canManage) return;

    const isLocked = Boolean(role.permissions_locked ?? role.permissionsLocked);
    if (isLocked) {
      toast.info(
        `Quyền hạn của vai trò "${role.role_name || role.name}" đã bị khóa bởi hệ thống.`,
      );
      return;
    }

    // Chống tự tước quyền quản trị phân quyền (ROLE_SELF_LOCKOUT)
    if (
      isCurrentUserRole(role) &&
      (perm.code === 'role.permission.manage' || perm.code === 'roles:manage')
    ) {
      toast.error(
        'Không thể tự gỡ quyền quản lý phân quyền khỏi vai trò của chính bạn.',
      );
      return;
    }

    // Chống leo thang đặc quyền (PERMISSION_ESCALATION)
    const isEscalation =
      !(role.permission_ids ?? []).includes(String(perm.id)) &&
      !currentUserPermissions.includes(perm.code) &&
      !currentUserRoles.includes('ADMIN');
    if (isEscalation) {
      toast.error('Bạn không thể cấp quyền mà tài khoản của bạn không sở hữu.');
      return;
    }

    // Lấy danh sách ID quyền hiện tại của vai trò này
    const currentPermissionIds = (role.permission_ids || []).map(String);
    const permIdStr = String(perm.id);

    const nextPermissionIds = currentPermissionIds.includes(permIdStr)
      ? currentPermissionIds.filter((id) => id !== permIdStr)
      : [...currentPermissionIds, permIdStr];

    stage(role, nextPermissionIds);
  };

  // Tiện ích: Chọn tất cả quyền của 1 module cho 1 vai trò
  const handleToggleModuleForRole = async (
    role: RoleItem,
    modulePerms: PermissionItem[],
    shouldGrantAll: boolean,
  ) => {
    if (!canManage) return;
    const isLocked = Boolean(role.permissions_locked ?? role.permissionsLocked);
    if (isLocked) return;

    const currentPermissionIds = new Set(
      (role.permission_ids || []).map(String),
    );
    const isSelf = isCurrentUserRole(role);

    for (const p of modulePerms) {
      const pIdStr = String(p.id);
      if (shouldGrantAll) {
        // Chỉ cấp nếu người dùng hiện tại có quyền đó hoặc là ADMIN
        if (
          currentUserPermissions.includes(p.code) ||
          currentUserRoles.includes('ADMIN')
        ) {
          currentPermissionIds.add(pIdStr);
        }
      } else {
        // Bỏ chọn nhưng giữ lại role.permission.manage nếu là role của chính mình
        if (
          isSelf &&
          (p.code === 'role.permission.manage' || p.code === 'roles:manage')
        ) {
          continue;
        }
        currentPermissionIds.delete(pIdStr);
      }
    }

    stage(role, Array.from(currentPermissionIds));
  };

  // Tiện ích: Chọn tất cả toàn bộ quyền trong hệ thống cho 1 vai trò
  const handleToggleAllPermissionsForRole = async (
    role: RoleItem,
    selectAll: boolean,
  ) => {
    if (!canManage) return;
    const isLocked = Boolean(role.permissions_locked ?? role.permissionsLocked);
    if (isLocked) return;

    let nextIds: string[] = [];
    if (selectAll) {
      nextIds = mergePermissionGrants(
        role.permission_ids ?? [],
        allPermissions
          .filter(
            (p) =>
              currentUserPermissions.includes(p.code) ||
              currentUserRoles.includes('ADMIN'),
          )
          .map((p) => String(p.id)),
      );
    } else {
      if (isCurrentUserRole(role)) {
        const selfManagePerm = allPermissions.find(
          (p) =>
            p.code === 'role.permission.manage' || p.code === 'roles:manage',
        );
        nextIds = selfManagePerm ? [String(selfManagePerm.id)] : [];
      } else {
        nextIds = [];
      }
    }

    stage(role, nextIds);
  };

  if (isLoading) {
    return (
      <div className="flex flex-col flex-1 h-full min-h-0 bg-card rounded-xl border border-border overflow-hidden">
        <div className="p-3 border-b border-border bg-muted/20 flex flex-wrap items-center justify-between gap-3">
          <Skeleton className="h-9 w-72 rounded-md" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-9 w-52 rounded-md" />
            <Skeleton className="h-9 w-32 rounded-md" />
            <Skeleton className="h-9 w-28 rounded-md" />
          </div>
        </div>
        <div className="p-4 space-y-3 overflow-hidden">
          <div className="grid grid-cols-5 gap-4 pb-3 border-b border-border">
            <Skeleton className="h-14 col-span-2 rounded-lg" />
            <Skeleton className="h-14 rounded-lg" />
            <Skeleton className="h-14 rounded-lg" />
            <Skeleton className="h-14 rounded-lg" />
          </div>
          {Array.from({ length: 7 }).map((_, idx) => (
            <div key={idx} className="grid grid-cols-5 gap-4 items-center py-1">
              <div className="col-span-2 space-y-1.5">
                <Skeleton className="h-3.5 w-48" />
                <Skeleton className="h-3 w-32" />
              </div>
              <Skeleton className="size-4.5 mx-auto rounded" />
              <Skeleton className="size-4.5 mx-auto rounded" />
              <Skeleton className="size-4.5 mx-auto rounded" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const draftCount = Object.keys(drafts).length;

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 bg-card rounded-xl border border-border overflow-hidden shadow-xs">
      {draftCount > 0 && (
        <div
          role="status"
          className="px-4 py-2.5 border-b border-amber-500/25 bg-amber-500/10 flex flex-wrap items-center justify-between gap-2 shrink-0"
        >
          <div className="flex items-center gap-2 text-xs text-amber-800 dark:text-amber-300 font-medium">
            <AlertTriangle className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>
              Có <strong className="font-semibold">{draftCount} vai trò</strong>{' '}
              đang có thay đổi chưa lưu. Bấm <strong>Lưu</strong> trên cột vai
              trò tương ứng để áp dụng.
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pendingRoleId !== null}
            onClick={discardAllDrafts}
            className="h-7 px-2.5 text-[11px] gap-1 bg-background border-amber-500/30 text-amber-800 dark:text-amber-300 hover:bg-amber-500/15"
          >
            <RotateCcw className="size-3" />
            Hủy tất cả nháp
          </Button>
        </div>
      )}

      {/* 1. Header Toolbar của Ma trận */}
      <div className="p-3 border-b border-border bg-muted/20 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5 shrink-0">
        {/* Tìm kiếm quyền */}
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <div className="relative flex-1 max-w-sm">
            <Search className="size-3.5 text-muted-foreground absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm theo mã, tên hoặc mô tả quyền..."
              className="h-9 text-xs ps-8 pe-8 bg-background"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute end-2.5 top-1/2 -translate-y-1/2 p-0.5 text-muted-foreground hover:text-foreground"
                aria-label="Xóa từ khóa tìm kiếm"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          {hasActiveFilters && (
            <Badge
              variant="secondary"
              size="xs"
              className="hidden sm:inline-flex font-mono text-[10px] px-2 py-1 shrink-0 tabular-nums"
            >
              {totalFilteredPermissions}/{allPermissions.length} quyền
            </Badge>
          )}
        </div>

        {/* Bộ lọc Module và Trạng thái */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Lọc theo Module */}
          <Select value={selectedModule} onValueChange={setSelectedModule}>
            <SelectTrigger
              size="sm"
              className="h-9 text-xs font-medium bg-background border-border min-w-[210px] max-w-[280px] gap-2 px-3"
            >
              <div className="flex items-center gap-1.5 truncate">
                <Filter className="size-3.5 text-muted-foreground shrink-0" />
                <SelectValue placeholder="Chọn nhóm chức năng" />
              </div>
            </SelectTrigger>
            <SelectContent align="end" className="text-xs">
              <SelectItem value="all">
                Tất cả nhóm ({allPermissions.length} quyền)
              </SelectItem>
              {moduleList.map((modKey) => (
                <SelectItem key={modKey} value={modKey}>
                  {getModuleLabel(modKey)} (
                  {groupedPermissions[modKey]?.length || 0})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Lọc quyền nhạy cảm */}
          <Button
            type="button"
            variant={onlySensitive ? 'destructive' : 'outline'}
            size="sm"
            onClick={() => setOnlySensitive(!onlySensitive)}
            className={cn(
              'h-9 text-xs gap-1.5 px-3',
              onlySensitive && 'bg-rose-600 hover:bg-rose-700 text-white',
            )}
          >
            <Flame className="size-3.5" />
            <span>Quyền nhạy cảm</span>
          </Button>

          {/* Thu gọn / Mở rộng tất cả */}
          <div className="flex items-center border border-border rounded-lg overflow-hidden bg-background h-9">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={expandAllModules}
              className="h-full px-2.5 text-xs text-muted-foreground hover:text-foreground rounded-none"
              title="Mở rộng tất cả nhóm"
            >
              Mở rộng
            </Button>
            <span className="w-px h-4 bg-border" />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={collapseAllModules}
              className="h-full px-2.5 text-xs text-muted-foreground hover:text-foreground rounded-none"
              title="Thu gọn tất cả nhóm"
            >
              Thu gọn
            </Button>
          </div>

          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleResetFilters}
              className="h-9 px-2.5 text-xs text-muted-foreground hover:text-foreground gap-1"
            >
              <RotateCcw className="size-3.5" />
              <span>Đặt lại</span>
            </Button>
          )}
        </div>
      </div>

      {/* 2. Bảng Ma trận 2 Chiều (Full scroll container) */}
      <div className="flex-1 overflow-auto min-h-0 relative">
        <table className="w-full text-left border-collapse text-xs">
          {/* Header Bảng: Role Columns (Sticky Top) */}
          <thead className="sticky top-0 z-20 bg-card shadow-sm">
            <tr className="border-b border-border bg-muted/40">
              {/* Cột 1: Cố định góc trên bên trái */}
              <th className="sticky left-0 z-30 bg-muted border-r border-border p-3 min-w-[320px] max-w-[380px] align-bottom shadow-[2px_0_6px_-2px_rgba(0,0,0,0.08)]">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="size-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                      <SlidersHorizontal className="size-4" />
                    </div>
                    <div>
                      <span className="font-bold text-foreground text-xs uppercase tracking-wide block">
                        Chức năng & Quyền hạn
                      </span>
                      <span className="text-[11px] text-muted-foreground font-normal">
                        {roles.length} vai trò • {moduleList.length} nhóm
                      </span>
                    </div>
                  </div>
                  <Badge
                    variant="secondary"
                    size="xs"
                    className="font-mono text-[10px] px-1.5 tabular-nums"
                  >
                    {allPermissions.length} quyền
                  </Badge>
                </div>
              </th>

              {/* Các cột Role */}
              {roles.map((role) => {
                const roleKey = String(role.id);
                const isDirty = Boolean(drafts[roleKey]);
                const isLocked = Boolean(
                  role.permissions_locked ?? role.permissionsLocked,
                );
                const isSystem = Boolean(role.is_system ?? role.isSystem);
                const rCode = role.role_code || role.code || role.name || '';
                const rName = role.role_name || role.name || rCode;
                const userCount = Number(
                  role.user_count ?? role.userCount ?? 0,
                );
                const assignedPermCount = (role.permission_ids || []).length;
                const coveragePct =
                  allPermissions.length > 0
                    ? Math.round(
                        (assignedPermCount / allPermissions.length) * 100,
                      )
                    : 0;

                return (
                  <th
                    key={role.id}
                    className={cn(
                      'p-3 border-r border-border min-w-[205px] max-w-[240px] align-top bg-card transition-colors',
                      isDirty &&
                        'bg-amber-500/5 border-t-2 border-t-amber-500',
                    )}
                  >
                    <div className="flex flex-col gap-1.5">
                      {isDirty && (
                        <div className="flex items-center gap-1.5 pb-1">
                          <Button
                            size="sm"
                            variant="primary"
                            disabled={pendingRoleId !== null}
                            onClick={() => setConfirmId(roleKey)}
                            className="h-7 px-2 text-[11px] flex-1 gap-1"
                          >
                            <Save className="size-3" />
                            Lưu
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={pendingRoleId !== null}
                            onClick={() => discard(roleKey)}
                            className="h-7 px-2 text-[11px]"
                          >
                            Hủy
                          </Button>
                        </div>
                      )}
                      {/* Tiêu đề vai trò & Mã */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span
                              className="font-bold text-foreground text-xs truncate"
                              title={rName}
                            >
                              {formatRoleName(rName)}
                            </span>
                            {isSystem && (
                              <Badge
                                variant="primary"
                                appearance="light"
                                size="xs"
                                className="text-[9px] py-0 px-1 font-medium gap-0.5"
                              >
                                <ShieldCheck className="size-2.5" />
                                Gốc
                              </Badge>
                            )}
                          </div>
                          <span className="font-mono text-[10px] text-muted-foreground block truncate">
                            @{rCode}
                          </span>
                        </div>

                        {/* Nút Sửa / Xóa */}
                        {allowManageRole && (
                          <div className="flex items-center gap-0.5 shrink-0">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              disabled={pendingRoleId !== null}
                              onClick={() => onEditRole(role)}
                              className="size-6 text-muted-foreground hover:text-foreground"
                              title="Chỉnh sửa thông tin vai trò"
                            >
                              <Edit3 className="size-3" />
                            </Button>
                            {!isSystem && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                disabled={pendingRoleId !== null}
                                onClick={() => onDeleteRole(role)}
                                className="size-6 text-muted-foreground hover:text-destructive"
                                title="Xóa vai trò này"
                              >
                                <Trash2 className="size-3" />
                              </Button>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Thông tin số lượng người dùng & Quyền hạn */}
                      <div className="space-y-1 pt-1 border-t border-border/50">
                        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                          <span className="flex items-center gap-1 font-mono text-[10px] tabular-nums">
                            <Users className="size-3" />
                            {userCount} người
                          </span>
                          <span className="font-mono text-[10px] font-semibold text-foreground tabular-nums">
                            {assignedPermCount}/{allPermissions.length}
                          </span>
                        </div>
                        <div className="h-1 w-full rounded-full bg-muted overflow-hidden">
                          <div
                            className={cn(
                              'h-full rounded-full transition-all duration-200',
                              isDirty ? 'bg-amber-500' : 'bg-primary/70',
                            )}
                            style={{ width: `${coveragePct}%` }}
                          />
                        </div>
                      </div>

                      {/* Thanh tiện ích nhanh cột nếu được phép */}
                      {canManage && !isLocked && (
                        <div className="flex items-center justify-between gap-1 pt-0.5">
                          <button
                            type="button"
                            onClick={() =>
                              handleToggleAllPermissionsForRole(role, true)
                            }
                            disabled={pendingRoleId !== null}
                            className="text-[10px] text-primary hover:underline font-medium flex items-center gap-0.5"
                          >
                            <CheckSquare className="size-2.5" />
                            Chọn hết
                          </button>
                          <span className="text-muted-foreground/40">•</span>
                          <button
                            type="button"
                            onClick={() =>
                              handleToggleAllPermissionsForRole(role, false)
                            }
                            disabled={pendingRoleId !== null}
                            className="text-[10px] text-muted-foreground hover:text-destructive hover:underline font-medium flex items-center gap-0.5"
                          >
                            <Square className="size-2.5" />
                            Bỏ hết
                          </button>
                        </div>
                      )}

                      {isLocked && (
                        <div className="flex items-center gap-1 text-[10px] text-muted-foreground bg-muted/60 px-1.5 py-0.5 rounded">
                          <Lock className="size-2.5 shrink-0 text-amber-500" />
                          <span className="truncate">Quyền hạn đã bị khóa</span>
                        </div>
                      )}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>

          {/* Body Bảng: Phân theo từng Module */}
          <tbody className="divide-y divide-border">
            {filteredModuleEntries.length === 0 ? (
              <tr>
                <td colSpan={roles.length + 1} className="p-8">
                  <EmptyState
                    icon={<Search className="size-6" />}
                    title="Không tìm thấy quyền phù hợp"
                    description="Không có quyền hạn nào khớp với từ khóa hoặc bộ lọc bạn đang chọn."
                    action={
                      hasActiveFilters ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={handleResetFilters}
                          className="h-8 text-xs gap-1.5"
                        >
                          <RotateCcw className="size-3.5" />
                          Đặt lại bộ lọc
                        </Button>
                      ) : undefined
                    }
                  />
                </td>
              </tr>
            ) : (
              filteredModuleEntries.map(([modKey, filteredPerms]) => {
                const isCollapsed = Boolean(collapsedModules[modKey]);
                const modMeta = BACKEND_MODULE_CONFIG[modKey];
                const modLabel = getModuleLabel(modKey);

                return (
                  <Fragment key={modKey}>
                    {/* HÀNG TIÊU ĐỀ MODULE (Module Group Header) */}
                    <tr className="bg-muted/70 hover:bg-muted transition-colors">
                      {/* Cột 1 tiêu đề module */}
                      <td
                        className="sticky left-0 z-10 bg-muted border-r border-border p-2.5 shadow-[2px_0_6px_-2px_rgba(0,0,0,0.08)]"
                        onClick={() => toggleCollapseModule(modKey)}
                      >
                        <div className="flex items-center gap-2 cursor-pointer select-none">
                          <button
                            type="button"
                            className="p-0.5 rounded hover:bg-background text-muted-foreground hover:text-foreground"
                          >
                            {isCollapsed ? (
                              <ChevronRight className="size-4" />
                            ) : (
                              <ChevronDown className="size-4" />
                            )}
                          </button>
                          <Shield className="size-4 text-primary shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold text-foreground text-xs">
                                {modLabel}
                              </span>
                              <Badge
                                variant="outline"
                                size="xs"
                                className="font-mono text-[9px] py-0 px-1 bg-background/70 tabular-nums"
                              >
                                {filteredPerms.length} quyền
                              </Badge>
                            </div>
                            {modMeta?.description && (
                              <p className="text-[10px] text-muted-foreground truncate">
                                {modMeta.description}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Các cột tương ứng của header module (thao tác nhanh theo module) */}
                      {roles.map((role) => {
                        const isLocked = Boolean(
                          role.permissions_locked ?? role.permissionsLocked,
                        );
                        const rolePermIds = (role.permission_ids || []).map(
                          String,
                        );
                        const modulePermIds = filteredPerms.map((p) =>
                          String(p.id),
                        );
                        const grantedCount = modulePermIds.filter((id) =>
                          rolePermIds.includes(id),
                        ).length;
                        const isAllModuleGranted =
                          modulePermIds.length > 0 &&
                          grantedCount === modulePermIds.length;

                        return (
                          <td
                            key={role.id}
                            className="p-2 border-r border-border text-center align-middle bg-muted/40"
                          >
                            <div className="flex items-center justify-center gap-1.5">
                              <span
                                className={cn(
                                  'font-mono text-[10px] font-semibold tabular-nums',
                                  isAllModuleGranted
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : grantedCount > 0
                                      ? 'text-foreground'
                                      : 'text-muted-foreground',
                                )}
                              >
                                {grantedCount}/{modulePermIds.length}
                              </span>

                              {canManage && !isLocked && (
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <button
                                      type="button"
                                      disabled={pendingRoleId !== null}
                                      onClick={() =>
                                        handleToggleModuleForRole(
                                          role,
                                          filteredPerms,
                                          !isAllModuleGranted,
                                        )
                                      }
                                      className="p-0.5 rounded text-muted-foreground hover:text-primary hover:bg-background"
                                    >
                                      {isAllModuleGranted ? (
                                        <CheckSquare className="size-3.5 text-primary" />
                                      ) : (
                                        <Square className="size-3.5" />
                                      )}
                                    </button>
                                  </TooltipTrigger>
                                  <TooltipContent side="top">
                                    {isAllModuleGranted
                                      ? 'Bỏ chọn toàn bộ nhóm này'
                                      : 'Chọn toàn bộ nhóm này'}
                                  </TooltipContent>
                                </Tooltip>
                              )}
                            </div>
                          </td>
                        );
                      })}
                    </tr>

                    {/* CÁC HÀNG QUYỀN TRONG MODULE */}
                    {!isCollapsed &&
                      filteredPerms.map((perm) => {
                        const isSensitive = SENSITIVE_PERMISSIONS.includes(
                          perm.code,
                        );
                        const actionBadge = getActionBadge(
                          perm.code,
                          isSensitive,
                        );
                        const permTitle = getPermissionTitle(perm);
                        const permDesc = getPermissionDescription(perm);

                        return (
                          <tr
                            key={perm.id}
                            className="hover:bg-muted/20 transition-colors group"
                          >
                            {/* Cột 1: Thông tin quyền (Sticky Left) */}
                            <td className="sticky left-0 z-10 bg-card group-hover:bg-muted/30 border-r border-border p-2.5 shadow-[2px_0_6px_-2px_rgba(0,0,0,0.08)]">
                              <div className="flex items-start gap-2">
                                <span
                                  className={cn(
                                    'font-mono text-[9px] px-1.5 py-0.5 rounded border font-bold shrink-0 mt-0.5',
                                    actionBadge.className,
                                  )}
                                >
                                  {actionBadge.label}
                                </span>

                                <div className="min-w-0 flex-1 leading-snug">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span
                                      className="font-semibold text-xs text-foreground"
                                      title={permTitle}
                                    >
                                      {permTitle}
                                    </span>
                                    {isSensitive && (
                                      <Tooltip>
                                        <TooltipTrigger asChild>
                                          <Flame className="size-3 text-rose-500 shrink-0 cursor-help" />
                                        </TooltipTrigger>
                                        <TooltipContent side="right">
                                          Quyền nhạy cảm cao, cần cân nhắc kỹ
                                          trước khi cấp
                                        </TooltipContent>
                                      </Tooltip>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground mt-0.5">
                                    <span className="font-mono">
                                      {perm.code}
                                    </span>
                                    {permDesc && (
                                      <>
                                        <span>•</span>
                                        <span
                                          className="truncate max-w-[220px]"
                                          title={permDesc}
                                        >
                                          {permDesc}
                                        </span>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </td>

                            {/* Các cột Checkbox tương ứng từng Role */}
                            {roles.map((role) => {
                              const roleKey = String(role.id);
                              const permIdStr = String(perm.id);
                              const isLocked = Boolean(
                                role.permissions_locked ??
                                  role.permissionsLocked,
                              );
                              const rolePermIds = (
                                role.permission_ids || []
                              ).map(String);
                              const isChecked = rolePermIds.includes(permIdStr);
                              const wasChecked =
                                savedRolePermMap
                                  .get(roleKey)
                                  ?.has(permIdStr) ?? false;
                              const isDraftAdded = isChecked && !wasChecked;
                              const isDraftRemoved = !isChecked && wasChecked;

                              const isSelf = isCurrentUserRole(role);
                              const isSelfLockoutProtected =
                                isSelf &&
                                (perm.code === 'role.permission.manage' ||
                                  perm.code === 'roles:manage');

                              // Người dùng hiện tại có quyền này không? (để kiểm tra leo thang)
                              const canGrantThisPerm =
                                currentUserPermissions.includes(perm.code) ||
                                currentUserRoles.includes('ADMIN');

                              const isDisabled =
                                pendingRoleId !== null ||
                                !canManage ||
                                isLocked ||
                                isSelfLockoutProtected ||
                                (!isChecked && !canGrantThisPerm);

                              return (
                                <td
                                  key={role.id}
                                  className={cn(
                                    'p-2 border-r border-border text-center align-middle transition-colors',
                                    isDraftAdded && 'bg-emerald-500/10',
                                    isDraftRemoved && 'bg-rose-500/10',
                                  )}
                                >
                                  <div className="flex items-center justify-center">
                                    {isLocked ? (
                                      /* Khóa hoàn toàn bởi hệ thống */
                                      <Tooltip>
                                        <TooltipTrigger asChild>
                                          <div className="size-5 rounded flex items-center justify-center bg-muted border border-border text-muted-foreground cursor-not-allowed">
                                            <Checkbox
                                              checked={isChecked}
                                              disabled
                                              aria-label={`${perm.name || perm.code}: ${isChecked ? 'đã cấp' : 'chưa cấp'}`}
                                            />
                                          </div>
                                        </TooltipTrigger>
                                        <TooltipContent side="top">
                                          Vai trò này bị khóa phân quyền bởi hệ
                                          thống
                                        </TooltipContent>
                                      </Tooltip>
                                    ) : isSelfLockoutProtected ? (
                                      /* Chống tự tước quyền */
                                      <Tooltip>
                                        <TooltipTrigger asChild>
                                          <div className="size-5 rounded flex items-center justify-center bg-amber-500/15 border border-amber-500/40 text-amber-700 dark:text-amber-300 cursor-not-allowed">
                                            <Lock className="size-3" />
                                          </div>
                                        </TooltipTrigger>
                                        <TooltipContent side="top">
                                          Không thể gỡ quyền này khỏi vai trò
                                          của chính bạn
                                        </TooltipContent>
                                      </Tooltip>
                                    ) : (
                                      /* Checkbox thông thường */
                                      <Checkbox
                                        checked={isChecked}
                                        onCheckedChange={() =>
                                          handleToggleCell(role, perm)
                                        }
                                        disabled={isDisabled}
                                        className={cn(
                                          'size-4.5 transition-transform duration-100 active:scale-95',
                                          isChecked &&
                                            'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500',
                                          isDisabled &&
                                            'cursor-not-allowed opacity-50',
                                        )}
                                      />
                                    )}
                                  </div>
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                  </Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      <RolePermissionsConfirmDialog
        open={confirmId !== null}
        onOpenChange={(open) => {
          if (!saving.current && !open) setConfirmId(null);
        }}
        role={confirmRole}
        addedPermissions={added}
        removedPermissions={removed}
        newSelectedCount={confirmRole?.permission_ids?.length ?? 0}
        onConfirm={saveDraft}
        isSubmitting={pendingRoleId !== null}
      />
    </div>
  );
}
