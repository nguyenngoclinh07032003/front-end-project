import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/auth/context/auth-context';
import { useMinDelay } from '@/hooks/use-min-delay';
import {
  Toolbar,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/partials/common/toolbar';
import { AccountListItem, AccountListSchema } from '@/schemas/resource.schemas';
import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  ColumnDef,
  getCoreRowModel,
  PaginationState,
  useReactTable,
} from '@tanstack/react-table';
import {
  AlertCircle,
  ClipboardList,
  Lock,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  UserCheck,
  UserPlus,
  UserX,
  X,
} from 'lucide-react';
import { parseApiError } from '@/lib/api-error';
import { hrmss } from '@/lib/axios.config';
import { queryKeys } from '@/lib/query-keys';
import { useDebounce } from '@/hooks/use-debounce';
import { usePermission } from '@/hooks/use-permission';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTable,
} from '@/components/ui/card';
import { DataGrid } from '@/components/ui/data-grid';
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
import { Container } from '@/components/common/container';
import { CustomerCreateDialog } from './components/customer-create-dialog';
import { CustomerDeleteDialog } from './components/customer-delete-dialog';
import { CustomerDetailsDialog } from './components/customer-details-dialog';
import { CustomerStatusDialog } from './components/customer-status-dialog';

function formatDateVN(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    return new Intl.DateTimeFormat('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  } catch {
    return dateStr;
  }
}

export function AdminCustomersPage() {
  const {
    canReadCustomers,
    canCreateCustomer,
    canLockUser,
    canUnlockOrEditUser,
    canDeleteAccount,
  } = usePermission();
  const { isAdmin, hasRole, can } = useAuth();
  const canViewOrderHistory =
    can('request.read.all') || can('request.manage') || can('request.read_all');
  const isManager = hasRole('MANAGER');
  const [createOpen, setCreateOpen] = useState(false);
  const [statusAction, setStatusAction] = useState<{
    account: AccountListItem;
    status: 'LOCKED' | 'ACTIVE';
  }>();
  const [detailsId, setDetailsId] = useState<string>();
  const [detailsTab, setDetailsTab] = useState<'info' | 'orders'>('info');
  const [deleteAccount, setDeleteAccount] = useState<AccountListItem>();
  const qc = useQueryClient();

  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput.trim(), 350);
  const [statusFilter, setStatusFilter] = useState<
    'ALL' | 'ACTIVE' | 'INACTIVE' | 'LOCKED'
  >('ALL');

  const queryParams = useMemo(() => {
    return {
      role: 'CUSTOMER' as const,
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
      search: debouncedSearch || undefined,
      status: statusFilter === 'ALL' ? undefined : statusFilter,
    };
  }, [
    pagination.pageIndex,
    pagination.pageSize,
    debouncedSearch,
    statusFilter,
  ]);

  const { data, error, isLoading, isFetching, refetch } = useQuery({
    queryKey: queryKeys.customers.list(queryParams),
    queryFn: async ({ signal }) =>
      AccountListSchema.parse(
        await hrmss.get('/admin/accounts', { params: queryParams, signal }),
      ),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    enabled: canReadCustomers,
    retry: false,
    meta: { handleErrorLocally: true },
  });

  const { isTableLoading } = useMinDelay({
    isLoading,
    isFetching,
    hasData: Boolean(data),
    options: {
      initialDelay: 800,
      subsequentDelay: 650,
    },
  });

  // Prefetch next page
  useEffect(() => {
    if (!data?.pagination) return;
    const { page, totalPages } = data.pagination;
    if (page < totalPages) {
      const nextParams = { ...queryParams, page: page + 1 };
      void qc.prefetchQuery({
        queryKey: queryKeys.customers.list(nextParams),
        queryFn: async () =>
          AccountListSchema.parse(
            await hrmss.get('/admin/accounts', { params: nextParams }),
          ),
        staleTime: 30_000,
      });
    }
  }, [data, queryParams, qc]);

  const columns = useMemo<ColumnDef<AccountListItem>[]>(
    () => [
      {
        accessorKey: 'full_name',
        header: 'Họ và tên',
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="flex flex-col">
              <span
                onClick={() => {
                  setDetailsId(item.user_id);
                  setDetailsTab('info');
                }}
                className="font-semibold text-foreground hover:text-primary transition-colors cursor-pointer"
                title="Bấm để xem chi tiết"
              >
                {item.full_name || 'Chưa cập nhật'}
              </span>
              <span className="text-xs text-muted-foreground">
                @{item.username}
              </span>
            </div>
          );
        },
      },
      {
        accessorKey: 'email',
        header: 'Liên hệ',
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="flex flex-col text-xs">
              <span className="text-foreground">{item.email || '—'}</span>
              <span className="text-muted-foreground">{item.phone || '—'}</span>
            </div>
          );
        },
      },
      {
        accessorKey: 'account_status',
        header: 'Trạng thái',
        cell: ({ row }) => {
          const status = row.original.account_status;
          if (status === 'ACTIVE') {
            return (
              <Badge
                variant="outline"
                className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
              >
                <UserCheck className="size-3 mr-1" /> Hoạt động
              </Badge>
            );
          }
          if (status === 'LOCKED') {
            return (
              <Badge
                variant="outline"
                className="bg-rose-500/10 text-rose-600 border-rose-500/20"
              >
                <Lock className="size-3 mr-1" /> Đã khóa
              </Badge>
            );
          }
          return (
            <Badge
              variant="outline"
              className="bg-amber-500/10 text-amber-600 border-amber-500/20"
            >
              <UserX className="size-3 mr-1" /> Không hoạt động
            </Badge>
          );
        },
      },
      {
        accessorKey: 'created_at',
        header: 'Ngày tạo (Giờ VN)',
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">
            {formatDateVN(row.original.created_at)}
          </span>
        ),
      },
      {
        id: 'actions',
        header: 'Lịch sử',
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div
              className="flex items-center gap-1.5"
              onClick={(e) => e.stopPropagation()}
            >
              {canViewOrderHistory && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 text-[11px] px-2 gap-1 text-primary hover:text-primary hover:bg-primary/10"
                  onClick={() => {
                    setDetailsId(item.user_id);
                    setDetailsTab('orders');
                  }}
                  title="Xem danh sách đơn dịch vụ của khách này"
                >
                  <ClipboardList className="size-3" />
                  Lịch sử dịch vụ
                </Button>
              )}
            </div>
          );
        },
      },
    ],
    [canViewOrderHistory],
  );

  const tableData = useMemo(() => data?.items ?? [], [data?.items]);
  const hasActiveFilters = Boolean(searchInput.trim()) || statusFilter !== 'ALL';

  const handleResetFilters = () => {
    setSearchInput('');
    setStatusFilter('ALL');
    setPagination((p) => ({ ...p, pageIndex: 0 }));
  };

  const table = useReactTable({
    data: tableData,
    columns,
    pageCount: data?.pagination?.totalPages ?? -1,
    state: {
      pagination,
    },
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
  });

  if (!canReadCustomers) {
    return (
      <Container width="fluid" className="flex flex-col gap-5 py-5">
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text="Quản lý khách hàng" />
            <ToolbarDescription>
              Xem danh sách tài khoản khách hàng trong hệ thống.
            </ToolbarDescription>
          </ToolbarHeading>
        </Toolbar>
        <Card className="border border-border">
          <CardContent className="flex flex-col items-center justify-center p-12 text-center">
            <div className="size-16 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mb-4">
              <ShieldAlert className="size-8" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-1">
              Truy cập bị từ chối
            </h3>
            <p className="text-sm text-muted-foreground max-w-md">
              Bạn chưa có quyền <code>customer.read</code> để xem danh sách khách
              hàng. Vui lòng liên hệ Quản trị viên để được cấp quyền.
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
          <ToolbarPageTitle text="Quản lý khách hàng" />
          <ToolbarDescription>
            Tra cứu tài khoản, lịch sử đặt dịch vụ, sổ địa chỉ và quản lý trạng thái truy cập khách hàng.
          </ToolbarDescription>
        </ToolbarHeading>
      </Toolbar>

      <Card className="overflow-hidden border border-border/80 shadow-xs">
        <CardHeader className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 py-4 border-b border-border/70">
          <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-0">
            <div className="relative flex-1 min-w-[220px] max-w-md">
              <Search className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  setPagination((p) => ({ ...p, pageIndex: 0 }));
                }}
                placeholder="Tìm theo họ tên, tên đăng nhập, email, SĐT..."
                className="h-9 ps-9 pe-8 text-xs"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput('')}
                  className="absolute end-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                  title="Xóa tìm kiếm"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>

            {/* Segmented Status Filter */}
            <div className="inline-flex items-center gap-1 rounded-lg border border-border/70 bg-muted/40 p-1">
              {(
                [
                  { value: 'ALL', label: 'Tất cả' },
                  { value: 'ACTIVE', label: 'Hoạt động' },
                  { value: 'LOCKED', label: 'Đã khóa' },
                ] as const
              ).map((opt) => (
                <Button
                  key={opt.value}
                  type="button"
                  variant={statusFilter === opt.value ? 'primary' : 'ghost'}
                  size="sm"
                  className="h-7 px-2.5 text-xs"
                  onClick={() => {
                    setStatusFilter(opt.value);
                    setPagination((p) => ({ ...p, pageIndex: 0 }));
                  }}
                >
                  {opt.label}
                </Button>
              ))}
            </div>

            {hasActiveFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleResetFilters}
                className="h-9 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
              >
                <RotateCcw className="size-3.5" />
                Đặt lại
              </Button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              className="h-9 gap-1.5 text-xs"
              onClick={() => void refetch()}
              disabled={isTableLoading}
              title="Làm mới"
            >
              <RefreshCw
                className={`size-3.5 ${isTableLoading ? 'animate-spin' : ''}`}
              />
              Làm mới
            </Button>
            {canCreateCustomer && (
              <Button
                variant="primary"
                size="sm"
                className="h-9 gap-1.5 text-xs font-medium shadow-xs shrink-0"
                onClick={() => setCreateOpen(true)}
              >
                <UserPlus className="size-3.5" />
                Thêm tài khoản
              </Button>
            )}
          </div>
        </CardHeader>

        {error && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 border-b border-destructive/25 bg-destructive/10 px-4 py-3 text-xs text-destructive"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="size-4 shrink-0" />
              <span>{parseApiError(error).message}</span>
            </div>
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-xs border-destructive/30 text-destructive hover:bg-destructive/10"
              onClick={() => void refetch()}
            >
              Thử lại
            </Button>
          </div>
        )}
        <DataGrid
          table={table}
          recordCount={data?.pagination?.total ?? 0}
          isLoading={isLoading}
          onRowClick={(row) => {
            setDetailsId(row.user_id);
            setDetailsTab('info');
          }}
          emptyMessage={
            error
              ? 'Không tải được danh sách khách hàng.'
              : 'Chưa có khách hàng phù hợp.'
          }
          tableLayout={{
            cellBorder: true,
            rowBorder: true,
            headerBorder: true,
            headerBackground: true,
          }}
          tableClassNames={{
            headerRow: 'text-xs uppercase tracking-wider bg-muted',
          }}
        >
          <CardTable>
            <ScrollArea>
              <DataGridTable />
              <ScrollBar orientation="horizontal" />
            </ScrollArea>
          </CardTable>

          {data?.pagination && data.pagination.total > 0 && (
            <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t p-4 text-xs text-muted-foreground">
              <div className="flex flex-wrap items-center gap-3">
                <span>{data.pagination.total} khách hàng</span>
                <label
                  htmlFor="customers-page-size"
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
                    id="customers-page-size"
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
                  {Math.max(1, data.pagination.totalPages)}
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
        </DataGrid>
      </Card>
      {deleteAccount && (
        <CustomerDeleteDialog
          account={deleteAccount}
          onClose={() => setDeleteAccount(undefined)}
          onSuccess={() => {
            if (tableData.length <= 1)
              setPagination((previous) => ({
                ...previous,
                pageIndex: Math.max(0, previous.pageIndex - 1),
              }));
          }}
          onRequestLock={() => {
            setStatusAction({ account: deleteAccount, status: 'LOCKED' });
            setDeleteAccount(undefined);
          }}
        />
      )}
      {detailsId !== undefined && (
        <CustomerDetailsDialog
          id={detailsId}
          initialTab={detailsTab}
          onClose={() => {
            setDetailsId(undefined);
            setDetailsTab('info');
          }}
          onToggleStatus={(account, status) => {
            setStatusAction({ account, status });
          }}
          onDeleteAccount={(account) => {
            setDeleteAccount(account);
          }}
          canLock={canLockUser && (isAdmin || isManager)}
          canUnlock={canUnlockOrEditUser && isAdmin}
          canDelete={canDeleteAccount && isAdmin}
        />
      )}
      {statusAction && (
        <CustomerStatusDialog
          account={statusAction.account}
          status={statusAction.status}
          onClose={() => setStatusAction(undefined)}
          onSuccess={() => {
            if (statusFilter !== 'ALL')
              setPagination((previous) => ({ ...previous, pageIndex: 0 }));
          }}
        />
      )}
      <CustomerCreateDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
      />
    </Container>
  );
}
