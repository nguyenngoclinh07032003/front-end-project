import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/auth/context/auth-context';
import { useMinDelay } from '@/hooks/use-min-delay';
import {
  ColumnDef,
  getCoreRowModel,
  PaginationState,
  useReactTable,
} from '@tanstack/react-table';
import {
  Eye,
  EyeOff,
  Loader2,
  MoreHorizontal,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
  UsersRound,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
import { useDebounce } from '@/hooks/use-debounce';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTable,
} from '@/components/ui/card';
import { Container } from '@/components/common/container';
import { DataGrid } from '@/components/ui/data-grid';
import { DataGridPagination } from '@/components/ui/data-grid-pagination';
import { DataGridTable } from '@/components/ui/data-grid-table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Switch } from '@/components/ui/switch';
import {
  Toolbar,
  ToolbarActions,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/partials/common/toolbar';
import { InventoryEmptyState } from '@/pages/inventory/components/common';
import { GuardedDeleteDialog } from '@/pages/inventory/components/guarded-delete-dialog';
import { formatTimestamp } from '@/pages/inventory/utils';
import {
  useDeleteShopCustomer,
  useShopCustomers,
  useUpdateShopCustomer,
} from './api';
import { CustomerFormDialog } from './components/customer-form-dialog';
import { CUSTOMER_PERMS, ShopCustomer } from './types';

/**
 * /customers — buyers of the whole shop.
 */
export function ShopCustomersPage() {
  const { can } = useAuth();
  const canView = can(CUSTOMER_PERMS.view);
  const canCreate = can(CUSTOMER_PERMS.create);
  const canUpdate = can(CUSTOMER_PERMS.update);
  const canDelete = can(CUSTOMER_PERMS.delete);

  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 20,
  });
  const [searchInput, setSearchInput] = useState('');
  const search = useDebounce(searchInput.trim(), 350);
  const [activeOnly, setActiveOnly] = useState(true);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ShopCustomer | null>(null);
  const [deleting, setDeleting] = useState<ShopCustomer | null>(null);

  const update = useUpdateShopCustomer();
  const remove = useDeleteShopCustomer();

  useEffect(() => {
    setPagination((p) => ({ ...p, pageIndex: 0 }));
  }, [search, activeOnly]);

  const params = useMemo(
    () => ({
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
      ...(search ? { search } : {}),
      ...(activeOnly ? { activeOnly: true } : {}),
    }),
    [pagination, search, activeOnly],
  );

  const { data, isLoading, isFetching, refetch } = useShopCustomers(params, {
    enabled: canView,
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
  const items = data?.items ?? [];
  const meta = data?.meta;
  const hasFilters = Boolean(search) || !activeOnly;

  const setActive = async (c: ShopCustomer, isActive: boolean) => {
    try {
      await update.mutateAsync({ id: c.id, dto: { isActive } });
      toast.success(
        isActive ? `Đã hiện lại khách ${c.fullName}` : `Đã ẩn khách ${c.fullName}`,
      );
    } catch (err) {
      toast.error(parseApiError(err).message);
    }
  };

  const columns = useMemo<ColumnDef<ShopCustomer>[]>(
    () => [
      {
        id: 'name',
        header: 'Khách hàng',
        size: 240,
        cell: ({ row }) => {
          const c = row.original;
          return (
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary/15 to-violet-500/15 text-xs font-bold text-primary">
                {c.fullName.trim().charAt(0).toUpperCase() || '?'}
              </div>
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-xs font-semibold text-foreground">
                  {c.fullName}
                </span>
                {!c.isActive && (
                  <span className="text-[10px] text-muted-foreground">Đã ẩn</span>
                )}
              </div>
            </div>
          );
        },
      },
      {
        id: 'phone',
        header: 'Số điện thoại',
        size: 150,
        cell: ({ row }) =>
          row.original.phone ? (
            <span className="inline-flex items-center gap-1.5 font-mono text-xs">
              <Phone className="size-3 text-muted-foreground" />
              {row.original.phone}
            </span>
          ) : (
            <span className="text-xs text-muted-foreground/50">—</span>
          ),
      },
      {
        id: 'contact',
        header: 'Liên hệ',
        size: 200,
        cell: ({ row }) => (
          <span
            className="block truncate text-xs text-muted-foreground"
            title={row.original.contact ?? undefined}
          >
            {row.original.contact || '—'}
          </span>
        ),
      },
      {
        id: 'slots',
        header: 'Đang giữ',
        size: 100,
        cell: ({ row }) =>
          row.original.slotCount > 0 ? (
            <Badge variant="primary" appearance="light" size="sm">
              {row.original.slotCount} chỗ
            </Badge>
          ) : (
            <span className="text-xs text-muted-foreground/50">0</span>
          ),
      },
      {
        id: 'status',
        header: 'Trạng thái',
        size: 120,
        cell: ({ row }) =>
          row.original.isActive ? (
            <Badge variant="success" appearance="light" size="sm">
              Hoạt động
            </Badge>
          ) : (
            <Badge variant="secondary" appearance="light" size="sm">
              Đã ẩn
            </Badge>
          ),
      },
      {
        id: 'created',
        header: 'Ngày tạo',
        size: 130,
        cell: ({ row }) => (
          <span className="font-mono text-[11px] text-muted-foreground">
            {formatTimestamp(row.original.createdAt)}
          </span>
        ),
      },
      {
        id: 'actions',
        header: '',
        size: 50,
        cell: ({ row }) => {
          const c = row.original;
          if (!canUpdate && !canDelete) return null;
          return (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  mode="icon"
                  size="sm"
                  aria-label={`Thao tác cho ${c.fullName}`}
                >
                  <MoreHorizontal className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                {canUpdate && (
                  <>
                    <DropdownMenuItem
                      onClick={() => {
                        setEditing(c);
                        setFormOpen(true);
                      }}
                    >
                      <Pencil className="size-4" /> Sửa
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setActive(c, !c.isActive)}>
                      {c.isActive ? (
                        <>
                          <EyeOff className="size-4" /> Ẩn khách này
                        </>
                      ) : (
                        <>
                          <Eye className="size-4" /> Hiện lại
                        </>
                      )}
                    </DropdownMenuItem>
                  </>
                )}
                {canUpdate && canDelete && <DropdownMenuSeparator />}
                {canDelete && (
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() => setDeleting(c)}
                  >
                    <Trash2 className="size-4" /> Xoá
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          );
        },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [canUpdate, canDelete],
  );

  const table = useReactTable({
    data: items,
    columns,
    pageCount: meta?.totalPages ?? -1,
    getRowId: (r) => String(r.id),
    state: { pagination },
    manualPagination: true,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
  });

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  return (
    <Container width="fluid" className="flex flex-col gap-5 py-5">
      <Toolbar>
        <ToolbarHeading>
          <ToolbarPageTitle text="Khách hàng" />
          <ToolbarDescription>
            Khách mua hàng của cả shop — dùng khi bán chỗ GPT Plus và các mặt
            hàng khác.
          </ToolbarDescription>
        </ToolbarHeading>
        {canView && canCreate && (
          <ToolbarActions>
            <Button
              id="shop-customer-create"
              size="sm"
              className="gap-1.5 text-xs"
              onClick={openCreate}
            >
              <Plus className="size-4" /> Thêm khách
            </Button>
          </ToolbarActions>
        )}
      </Toolbar>

      {!canView ? (
        <Card className="border border-destructive/20 bg-destructive/5">
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <ShieldAlert className="mb-3 size-12 text-destructive" />
            <h2 className="mb-1 text-base font-semibold text-foreground">
              Không có quyền truy cập
            </h2>
            <p className="max-w-md text-xs text-muted-foreground">
              Bạn cần quyền <code className="font-mono">{CUSTOMER_PERMS.view}</code>{' '}
              để xem màn hình này.
            </p>
          </CardContent>
        </Card>
      ) : (
        <DataGrid
          table={table}
          recordCount={meta?.total ?? 0}
          isLoading={isLoading || (isFetching && !data)}
          tableLayout={{
            cellBorder: true,
            rowBorder: true,
            headerBorder: true,
            headerBackground: true,
          }}
          emptyMessage={
            <InventoryEmptyState
              filtered={hasFilters}
              onResetFilters={() => {
                setSearchInput('');
                setActiveOnly(true);
              }}
              title="Chưa có khách hàng nào"
              description="Thêm khách để chọn nhanh khi bán chỗ GPT Plus. Cũng có thể gõ nhanh tên khách ngay trong form bán."
              action={
                canCreate ? (
                  <Button size="sm" className="gap-1.5 text-xs" onClick={openCreate}>
                    <Plus className="size-4" /> Thêm khách đầu tiên
                  </Button>
                ) : undefined
              }
            />
          }
          tableLayout={{ headerBackground: true, rowBorder: true, headerBorder: true }}
        >
          <Card className="border border-border shadow-xs">
            <CardHeader className="flex flex-col gap-3 border-b border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative w-full sm:w-80">
                  {isFetching || searchInput.trim() !== search ? (
                    <Loader2 className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 animate-spin text-primary" />
                  ) : (
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  )}
                  <Input
                    id="shop-customer-search"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Tìm theo tên, SĐT, liên hệ…"
                    className="h-9 bg-background pl-9 pr-8 text-xs"
                  />
                  {searchInput && (
                    <button
                      type="button"
                      aria-label="Xoá tìm kiếm"
                      onClick={() => setSearchInput('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      <X className="size-3.5" />
                    </button>
                  )}
                </div>
                <label className="flex h-9 cursor-pointer items-center gap-2 rounded-md border border-border bg-background px-2.5 text-xs">
                  <Switch size="sm" checked={activeOnly} onCheckedChange={setActiveOnly} />
                  Chỉ khách đang hoạt động
                </label>
              </div>
              <div className="flex items-center gap-2">
                {meta && (
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <UsersRound className="size-3.5" />
                    <strong className="text-foreground">{meta.total}</strong> khách
                  </span>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 px-2.5"
                  onClick={() => refetch()}
                  disabled={isTableLoading}
                  aria-label="Làm mới"
                  title="Làm mới"
                >
                  <RefreshCw className={`size-3.5 ${isTableLoading ? 'animate-spin' : ''}`} />
                </Button>
              </div>
            </CardHeader>

            <CardTable>
              <ScrollArea>
                <DataGridTable />
                <ScrollBar orientation="horizontal" />
              </ScrollArea>
            </CardTable>

            {meta && meta.total > 0 && (
              <CardFooter className="border-t border-border px-5 py-3">
                <DataGridPagination
                  sizesLabel="Hiện"
                  sizesDescription="dòng / trang"
                  info="{from} - {to} / {count}"
                />
              </CardFooter>
            )}
          </Card>
        </DataGrid>
      )}

      <CustomerFormDialog
        open={formOpen}
        onOpenChange={(v) => {
          setFormOpen(v);
          if (!v) setEditing(null);
        }}
        customer={editing}
      />

      {deleting && (
        <GuardedDeleteDialog
          open={!!deleting}
          onOpenChange={(v) => !v && setDeleting(null)}
          title="Xoá khách hàng?"
          subject={
            <>
              <strong>{deleting.fullName}</strong>
              {deleting.phone ? ` · ${deleting.phone}` : ''}
            </>
          }
          dependantCount={deleting.slotCount}
          dependantNoun="chỗ GPT đang giữ"
          blockedCode="CUSTOMER_IN_USE"
          fallback={{
            label: 'Ẩn khách này',
            description:
              'Khách còn đang giữ chỗ nên không xoá được. Ẩn khách để không hiện trong ô chọn khi bán — lịch sử bán hàng vẫn giữ nguyên.',
            run: () =>
              update.mutateAsync({ id: deleting.id, dto: { isActive: false } }),
            successMessage: `Đã ẩn khách ${deleting.fullName}`,
          }}
          onDelete={() => remove.mutateAsync(deleting.id)}
          successMessage={`Đã xoá khách ${deleting.fullName}`}
        />
      )}
    </Container>
  );
}
