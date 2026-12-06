import { useEffect, useMemo, useState } from 'react';
import type { StaffListItem } from '@/schemas/resource.schemas';
import { useAuth } from '@/auth/context/auth-context';
import { usePermission } from '@/hooks/use-permission';
import { useMinDelay } from '@/hooks/use-min-delay';
import {
  ColumnDef,
  getCoreRowModel,
  PaginationState,
  SortingState,
  useReactTable,
} from '@tanstack/react-table';
import {
  AlertTriangle,
  CheckSquare,
  KeyRound,
  Loader2,
  Mail,
  Phone,
  RefreshCw,
  Search,
  UserPlus,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardFooter, CardTable } from '@/components/ui/card';
import { DataGrid } from '@/components/ui/data-grid';
import { DataGridColumnHeader } from '@/components/ui/data-grid-column-header';
import { DataGridTable } from '@/components/ui/data-grid-table';
import { Input } from '@/components/ui/input';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useRoleOptions, useUsers } from '../api';
import { usersApi } from '../api/users.api';
import {
  formatRoleName,
  UserFilterParams,
  UserListItem,
  UserSortBy,
} from '../types';
import {
  isEmployee,
  UserBulkActions,
  useUserBulkSelection,
} from './user-bulk-actions';
import { UserCreateDialog } from './user-create-dialog';
import { UserDetailsDialog } from './user-details-dialog';
import { UserEditDialog } from './user-edit-dialog';
import { UserResetPasswordDialog } from './user-reset-password-dialog';
import { UserRolesDialog } from './user-roles-dialog';
import { UserStatusDialog } from './user-status-dialog';
import { EmployeeTableSkeleton } from './employee-table-skeleton';

function formatRelativeTime(dateString?: string | null): string {
  if (!dateString) return 'Never';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    const now = new Date();
    const diffSec = Math.floor((now.getTime() - d.getTime()) / 1000);

    if (diffSec < 60) return 'Just now';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`;

    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(d);
  } catch {
    return dateString;
  }
}

export function UserTable() {
  const { user: currentUser } = useAuth();
  const currentUserId = currentUser?.id != null ? String(currentUser.id) : undefined;

  const {
    canCreateUser: canCreate,
    canUnlockOrEditUser: canUpdate,
    canAssignRole: canAssignRoles,
  } = usePermission();

  // Dialog States
  const [createOpen, setCreateOpen] = useState(false);
  const [editUser, setEditUser] = useState<UserListItem | null>(null);
  const [statusUser, setStatusUser] = useState<UserListItem | null>(null);
  const [rolesUser, setRolesUser] = useState<UserListItem | null>(null);
  const [resetPasswordUser, setResetPasswordUser] =
    useState<UserListItem | null>(null);
  const [detailsUser, setDetailsUser] = useState<UserListItem | null>(null);

  // TanStack Table Pagination & Sorting
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });

  const [sorting, setSorting] = useState<SortingState>([
    { id: 'created_at', desc: true },
  ]);

  // Search input with 350ms debounce
  const [searchInputValue, setSearchInputValue] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = searchInputValue.trim();
      setDebouncedSearch(trimmed);
      setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    }, 350);

    return () => clearTimeout(timer);
  }, [searchInputValue]);

  // Filter States
  const [isActiveFilter, setIsActiveFilter] = useState<string>('all');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [unassignedOnly, setUnassignedOnly] = useState<boolean>(false);

  // Shared role options for the filter dropdown
  const { data: roleOptions = [] } = useRoleOptions();
  const availableRoles = roleOptions.filter(
    (role) => role.name?.trim().toUpperCase() !== 'CUSTOMER',
  );
  // When unassignedOnly is activated, clear roleFilter (submitting both causes 400)
  const handleToggleUnassigned = () => {
    setUnassignedOnly((prev) => {
      const next = !prev;
      if (next) {
        setRoleFilter('all');
      }
      setPagination((p) => ({ ...p, pageIndex: 0 }));
      return next;
    });
  };

  const handleRoleChange = (val: string) => {
    setRoleFilter(val);
    if (val !== 'all') {
      setUnassignedOnly(false);
    }
    setPagination((p) => ({ ...p, pageIndex: 0 }));
  };

  const handleResetFilters = () => {
    setSearchInputValue('');
    setDebouncedSearch('');
    setIsActiveFilter('all');
    setRoleFilter('all');
    setUnassignedOnly(false);
    setPagination((p) => ({ ...p, pageIndex: 0 }));
  };

  // Build query params for GET /users
  const queryParams: UserFilterParams = {
    page: pagination.pageIndex + 1,
    limit: pagination.pageSize,
  };

  // Only send search if non-empty
  if (debouncedSearch) {
    queryParams.search = debouncedSearch;
  }

  // Sort parameter (valid 7 columns)
  if (sorting.length > 0) {
    queryParams.sortBy = sorting[0].id as UserSortBy;
    queryParams.order = sorting[0].desc ? 'desc' : 'asc';
  } else {
    queryParams.sortBy = 'created_at';
    queryParams.order = 'desc';
  }

  // IsActive filter
  if (isActiveFilter === 'active') {
    queryParams.isActive = true;
  } else if (isActiveFilter === 'inactive') {
    queryParams.isActive = false;
  }

  // Role filter vs Unassigned (mutually exclusive)
  if (unassignedOnly) {
    queryParams.unassigned = true;
  } else if (roleFilter !== 'all') {
    queryParams.roleId = Number(roleFilter);
  }

  const { data, isLoading, refetch, isFetching } = useUsers(queryParams);

  const { showInitialSkeleton, isTableLoading } = useMinDelay({
    isLoading,
    isFetching,
    hasData: Boolean(data),
  });

  const items = useMemo(
    () =>
      (data?.items ?? []).filter(
        (user) =>
          !(user.roles ?? []).some(
            (role) => role.name?.trim().toUpperCase() === 'CUSTOMER',
          ),
      ),
    [data?.items],
  );
  const meta = data?.meta;

  const headerClass =
    'font-normal text-accent-foreground text-xs uppercase tracking-wider select-none';

  // Define Columns
  const baseColumns = useMemo<ColumnDef<StaffListItem>[]>(
    () => [
      {
        id: 'full_name',
        accessorFn: (row) => row.fullName,
        header: ({ column }) => (
          <DataGridColumnHeader
            title="Nhân viên"
            column={column}
            className={headerClass}
          />
        ),
        cell: ({ row }) => {
          const user = row.original;
          const isSelf = currentUserId != null && String(user.id) === currentUserId;

          return (
            <div className="flex items-center gap-2.5 py-1">
              <div className="size-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs shrink-0">
                {user.fullName.charAt(0) || user.username.charAt(0)}
              </div>
              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span
                    onClick={() => setDetailsUser(user as unknown as UserListItem)}
                    className="font-semibold text-xs text-foreground hover:text-primary transition-colors cursor-pointer truncate"
                    title="Nhấn để xem chi tiết"
                  >
                    {user.fullName}
                  </span>
                  {user.employeeCode && (
                    <Badge
                      variant="outline"
                      size="xs"
                      className="font-mono text-[10px]"
                    >
                      {user.employeeCode}
                    </Badge>
                  )}
                  {user.username === 'system' && (
                    <Badge
                      variant="outline"
                      size="xs"
                      className="text-[10px] bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/30"
                    >
                      Tài khoản hệ thống
                    </Badge>
                  )}
                  {isSelf && (
                    <Badge
                      variant="secondary"
                      size="xs"
                      className="text-[10px]"
                    >
                      You
                    </Badge>
                  )}
                </div>
                <span className="font-mono text-[11px] text-muted-foreground">
                  @{user.username}
                </span>
              </div>
            </div>
          );
        },
        enableSorting: true,
        size: 200,
        meta: {
          headerClassName: 'min-w-[200px]',
          cellClassName: 'min-w-[200px]',
          skeleton: <Skeleton className="h-4 w-28 rounded" />,
        },
      },
      {
        id: 'phone',
        accessorFn: (row) => row.phone,
        header: () => <span className={headerClass}>Số điện thoại</span>,
        cell: ({ row }) => (
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs">
            <Phone className="size-3 text-muted-foreground" />
            {row.original.phone || '—'}
          </span>
        ),
        enableSorting: false,
        size: 160,
        meta: {
          headerClassName: 'min-w-[160px]',
          cellClassName: 'min-w-[160px]',
          skeleton: <Skeleton className="h-4 w-24 rounded" />,
        },
      },
      {
        id: 'email',
        accessorFn: (row) => row.email,
        header: ({ column }) => (
          <DataGridColumnHeader
            title="Email"
            column={column}
            className={headerClass}
          />
        ),
        cell: ({ row }) => {
          const user = row.original;
          return (
            <div className="flex flex-col gap-0.5 py-1">
              <a
                href={`mailto:${user.email}`}
                className="text-xs text-foreground hover:text-primary transition-colors flex items-center gap-1 truncate"
                title={user.email}
              >
                <Mail className="size-3 text-muted-foreground shrink-0" />
                <span className="truncate">{user.email}</span>
              </a>
            </div>
          );
        },
        enableSorting: false,
        size: 180,
        meta: {
          headerClassName: 'min-w-[180px]',
          cellClassName: 'min-w-[180px]',
          skeleton: <Skeleton className="h-4 w-32 rounded" />,
        },
      },
      {
        id: 'roles',
        header: () => <span className={headerClass}>Vai trò</span>,
        cell: ({ row }) => {
          const user = row.original;
          const roles = user.roles || [];

          if (roles.length === 0) {
            return (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-muted/60 text-muted-foreground border border-border/60">
                <AlertTriangle className="size-3 text-muted-foreground shrink-0" />
                Chưa gán vai trò
              </span>
            );
          }

          return (
            <div className="flex flex-wrap gap-1 py-1">
              {roles.map((r) => (
                <Badge
                  key={r.id}
                  variant="secondary"
                  size="xs"
                  className="text-[10px] font-normal"
                >
                  {formatRoleName(r.name)}
                </Badge>
              ))}
            </div>
          );
        },
        enableSorting: false,
        size: 160,
        meta: {
          headerClassName: 'min-w-[160px]',
          cellClassName: 'min-w-[160px]',
          skeleton: <Skeleton className="h-5 w-24 rounded" />,
        },
      },
      {
        id: 'isActive',
        header: () => <span className={headerClass}>Trạng thái</span>,
        cell: ({ row }) => {
          const user = row.original;
          const active = Boolean(user.isActive);
          return (
            <div className="flex flex-col gap-1 py-1">
              {active ? (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 whitespace-nowrap w-fit">
                  <span className="size-1.5 rounded-full bg-emerald-500" />
                  Hoạt động
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground border border-border whitespace-nowrap w-fit">
                  <span className="size-1.5 rounded-full bg-muted-foreground/60" />
                  Đã khóa
                </span>
              )}
              {(user as { mustChangePassword?: boolean }).mustChangePassword && (
                <span
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 whitespace-nowrap w-fit"
                  title="Tài khoản chưa đổi mật khẩu lần đầu"
                >
                  <KeyRound className="size-2.5 text-amber-600 dark:text-amber-400" />
                  Chưa đổi MK lần đầu
                </span>
              )}
            </div>
          );
        },
        enableSorting: false,
        size: 130,
        meta: {
          headerClassName: 'w-[130px] min-w-[120px]',
          cellClassName: 'w-[130px] min-w-[120px]',
          skeleton: <Skeleton className="h-5 w-16 rounded-full" />,
        },
      },
      {
        id: 'last_login_at',
        accessorFn: (row) => row.lastLoginAt,
        header: ({ column }) => (
          <DataGridColumnHeader
            title="Đăng Nhập Gần Nhất"
            column={column}
            className={headerClass}
          />
        ),
        cell: (info) => (
          <span className="text-xs text-muted-foreground whitespace-nowrap">
            {formatRelativeTime(info.getValue() as string)}
          </span>
        ),
        enableSorting: true,
        size: 120,
        meta: {
          headerClassName: 'w-[120px] min-w-[110px]',
          cellClassName: 'w-[120px] min-w-[110px]',
          skeleton: <Skeleton className="h-4 w-16 rounded" />,
        },
      },
    ],
    [currentUserId],
  );

  const [showSelection, setShowSelection] = useState<boolean>(false);

  function toggleShowSelection(value?: boolean) {
    setShowSelection((prev) => (typeof value === 'boolean' ? value : !prev));
  }

  const bulkFilters = { ...queryParams, page: undefined, limit: undefined };
  const bulkScope = JSON.stringify({
    filters: bulkFilters,
    userId: currentUserId,
    enabled: canUpdate,
  });
  const bulkSelection = useUserBulkSelection(
    bulkScope,
    currentUserId,
    canUpdate,
    isFetching,
    showSelection,
    toggleShowSelection,
  );

  const handleToggleSelectAll = () => {
    if (!showSelection) {
      setShowSelection(true);
      const selectableRows = items.filter(bulkSelection.selectable) as unknown as UserListItem[];
      bulkSelection.replace(selectableRows);
    } else {
      bulkSelection.replace([]);
      setShowSelection(false);
    }
  };

  const columns =
    canUpdate && showSelection
      ? [bulkSelection.column as unknown as ColumnDef<StaffListItem>, ...baseColumns]
      : baseColumns;
  const table = useReactTable<StaffListItem>({
    columns,
    data: items,
    pageCount: meta?.totalPages || -1,
    getRowId: (row) => String(row.id),
    state: {
      pagination,
      sorting,
    },
    manualPagination: true,
    manualSorting: true,
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
  });

  const hasActiveFilters =
    debouncedSearch ||
    isActiveFilter !== 'all' ||
    roleFilter !== 'all' ||
    unassignedOnly;

  if (showInitialSkeleton) {
    return (
      <EmployeeTableSkeleton
        table={table}
        canCreate={canCreate}
        canUpdate={canUpdate}
        showResetFilters={Boolean(hasActiveFilters)}
      />
    );
  }

  return (
    <DataGrid
      table={table}
      recordCount={meta?.total || 0}
      isLoading={isTableLoading}
      onRowClick={(row) => setDetailsUser(row as unknown as UserListItem)}
      emptyMessage="Không tìm thấy nhân viên phù hợp."
      tableLayout={{
        cellBorder: true,
        rowBorder: true,
        headerBorder: true,
        headerBackground: true,
      }}
      tableClassNames={{
        headerRow: 'text-xs uppercase tracking-wider bg-muted/60',
        bodyRow: '[&>td]:py-3 [&>td]:px-4 cursor-pointer',
      }}
    >
      <Card className="overflow-hidden border border-border/80 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-border/70 p-4">
          <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-0">
            <div className="relative w-full sm:w-72">
              {isTableLoading || searchInputValue !== debouncedSearch ? (
                <Loader2 className="pointer-events-none size-4 text-primary animate-spin absolute start-3 top-1/2 -translate-y-1/2" />
              ) : (
                <Search className="pointer-events-none size-4 text-muted-foreground absolute start-3 top-1/2 -translate-y-1/2" />
              )}
              <Input
                placeholder="Tìm họ tên, tên đăng nhập, email, mã NV..."
                className="h-9 w-full ps-9 pe-8 text-xs"
                value={searchInputValue}
                onChange={(e) => setSearchInputValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    const trimmed = searchInputValue.trim();
                    setDebouncedSearch(trimmed);
                    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
                  }
                }}
              />
              {searchInputValue.length > 0 && (
                <Button
                  mode="icon"
                  variant="ghost"
                  className="absolute end-1 top-1/2 -translate-y-1/2 h-7 w-7 text-muted-foreground hover:text-foreground"
                  onClick={() => {
                    setSearchInputValue('');
                    setDebouncedSearch('');
                    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
                  }}
                >
                  <X className="size-3.5" />
                </Button>
              )}
            </div>

            {/* IsActive Login Filter */}
            <div className="w-full sm:w-44">
              <Select
                value={isActiveFilter}
                onValueChange={(val) => {
                  setIsActiveFilter(val);
                  setPagination((p) => ({ ...p, pageIndex: 0 }));
                }}
              >
                <SelectTrigger className="h-9 w-full text-xs">
                  <SelectValue placeholder="Trạng thái" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả trạng thái</SelectItem>
                  <SelectItem value="active">Đang hoạt động</SelectItem>
                  <SelectItem value="inactive">Đã khóa</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Role Filter */}
            <div className="w-full sm:w-44">
              <Select
                value={roleFilter}
                onValueChange={handleRoleChange}
                disabled={unassignedOnly}
              >
                <SelectTrigger className="h-9 w-full text-xs">
                  <SelectValue placeholder="Vai trò" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả vai trò</SelectItem>
                  {availableRoles.map((r) => (
                    <SelectItem key={r.id} value={String(r.id)}>
                      {formatRoleName(r.name)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Prominent Unassigned Toggle Button */}
            <Button
              type="button"
              variant={unassignedOnly ? 'primary' : 'outline'}
              size="sm"
              onClick={handleToggleUnassigned}
              className={`h-9 text-xs gap-1.5 transition-all ${
                unassignedOnly
                  ? 'bg-amber-600 hover:bg-amber-700 text-white border-amber-600 font-medium'
                  : 'text-amber-700 dark:text-amber-400 border-amber-500/30 hover:bg-amber-500/10'
              }`}
              title="Lọc tài khoản chưa được gán vai trò"
            >
              <AlertTriangle className="size-3.5" />
              Chưa gán vai trò
            </Button>

            {/* Reset Filters */}
            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleResetFilters}
                className="h-9 text-xs text-muted-foreground hover:text-foreground gap-1 px-2.5"
              >
                <X className="size-3.5" />
                Xóa bộ lọc
              </Button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {canUpdate && (
              <Button
                size="sm"
                variant={showSelection ? 'secondary' : 'outline'}
                onClick={handleToggleSelectAll}
                disabled={isTableLoading || items.length === 0}
                className="h-9 gap-1.5 text-xs"
                title={
                  showSelection
                    ? 'Bỏ chọn tất cả và ẩn cột tích'
                    : 'Chọn nhiều nhân viên để thao tác hàng loạt'
                }
              >
                {showSelection ? (
                  <>
                    <X className="size-3.5" />
                    Bỏ chọn
                  </>
                ) : (
                  <>
                    <CheckSquare className="size-3.5" />
                    Chọn nhiều
                  </>
                )}
              </Button>
            )}
            <Button
              size="sm"
              variant="outline"
              onClick={() => void refetch()}
              disabled={isTableLoading}
              className="h-9 gap-1.5 text-xs"
              title="Làm mới"
            >
              <RefreshCw
                className={`size-3.5 ${isTableLoading ? 'animate-spin' : ''}`}
              />
              Làm mới
            </Button>
            {canCreate && (
              <Button
                size="sm"
                variant="primary"
                onClick={() => setCreateOpen(true)}
                className="h-9 gap-1.5 text-xs font-medium shadow-xs"
                title="Thêm nhân viên mới"
              >
                <UserPlus className="size-3.5" />
                Thêm nhân viên
              </Button>
            )}
          </div>
        </div>

        {/* DataGrid Table */}
        {canUpdate && showSelection && (
          <UserBulkActions
            selection={bulkSelection}
            fetchPage={(page) =>
              usersApi.list({ ...queryParams, page, limit: 100 })
            }
            total={meta?.total ?? 0}
            loading={isFetching}
            currentUserId={currentUserId}
            accept={isEmployee}
            onClose={() => {
              bulkSelection.replace([]);
              setShowSelection(false);
            }}
          />
        )}
        <CardTable>
          <ScrollArea>
            <DataGridTable />
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </CardTable>

        {/* Pagination Footer */}
        {meta && meta.total > 0 && (
          <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t p-4 text-xs text-muted-foreground">
            <div className="flex flex-wrap items-center gap-3">
              <span>{meta.total} nhân viên</span>
              <label
                htmlFor="employees-page-size"
                className="text-xs font-medium text-muted-foreground"
              >
                Số dòng trên mỗi trang
              </label>
              <Select
                value={String(pagination.pageSize)}
                disabled={isFetching}
                onValueChange={(value) =>
                  setPagination({ pageIndex: 0, pageSize: Number(value) })
                }
              >
                <SelectTrigger
                  id="employees-page-size"
                  className="h-8 w-fit min-w-[70px] text-xs font-semibold"
                  size="sm"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent side="top">
                  {[10, 20, 50, 100].map((size) => (
                    <SelectItem key={size} value={String(size)}>
                      {size}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-3">
              <Button
                size="sm"
                variant="outline"
                disabled={isFetching || !table.getCanPreviousPage()}
                onClick={() => table.previousPage()}
              >
                Trước
              </Button>
              <span>
                Trang {pagination.pageIndex + 1} /{' '}
                {Math.max(1, meta.totalPages)}
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={isFetching || !table.getCanNextPage()}
                onClick={() => table.nextPage()}
              >
                Sau
              </Button>
            </div>
          </CardFooter>
        )}
      </Card>

      {/* Dialog Modals — cache refresh is handled by the mutation hooks */}
      <UserCreateDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSuccess={() => setPagination((p) => ({ ...p, pageIndex: 0 }))}
      />

      <UserEditDialog
        user={editUser}
        open={Boolean(editUser)}
        onOpenChange={(open) => !open && setEditUser(null)}
      />

      <UserStatusDialog
        user={statusUser}
        open={Boolean(statusUser)}
        onOpenChange={(open) => !open && setStatusUser(null)}
        isSelf={Boolean(statusUser && currentUserId != null && String(statusUser.id) === currentUserId)}
      />

      <UserRolesDialog
        user={rolesUser}
        open={Boolean(rolesUser)}
        onOpenChange={(open) => !open && setRolesUser(null)}
      />

      <UserResetPasswordDialog
        user={resetPasswordUser}
        open={Boolean(resetPasswordUser)}
        onOpenChange={(open) => !open && setResetPasswordUser(null)}
        isSelf={Boolean(resetPasswordUser && currentUserId != null && String(resetPasswordUser.id) === currentUserId)}
      />

      <UserDetailsDialog
        user={detailsUser}
        open={Boolean(detailsUser)}
        onOpenChange={(open) => !open && setDetailsUser(null)}
        onEdit={() => {
          if (detailsUser) setEditUser(detailsUser);
        }}
        onToggleStatus={() => {
          if (detailsUser) setStatusUser(detailsUser);
        }}
        onAssignRoles={() => {
          if (detailsUser) setRolesUser(detailsUser);
        }}
        onResetPassword={() => {
          if (detailsUser) setResetPasswordUser(detailsUser);
        }}
        canUpdate={canUpdate}
        canAssignRoles={canAssignRoles}
        canCreate={canCreate}
        isSelf={Boolean(detailsUser && currentUserId != null && String(detailsUser.id) === currentUserId)}
      />
    </DataGrid>
  );
}
