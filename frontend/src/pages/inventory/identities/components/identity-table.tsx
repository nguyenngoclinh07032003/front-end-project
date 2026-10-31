import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/auth/context/auth-context';
import {
  ColumnDef,
  getCoreRowModel,
  PaginationState,
  useReactTable,
} from '@tanstack/react-table';
import {
  Eye,
  KeyRound,
  Loader2,
  MailPlus,
  MoreHorizontal,
  Package,
  Pencil,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { useDebounce } from '@/hooks/use-debounce';
import { Button } from '@/components/ui/button';
import { Card, CardFooter, CardHeader, CardTable } from '@/components/ui/card';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  useDeleteInventoryIdentity,
  useInventoryIdentities,
  useUpdateInventoryIdentity,
} from '../../api';
import {
  IDENTITY_PROVIDER,
  IDENTITY_STATUS,
  INVENTORY_PERMS,
  INVENTORY_ROUTES,
  entries,
} from '../../constants';
import type {
  IdentityListParams,
  IdentityProvider,
  IdentityStatus,
  InventoryIdentity,
} from '../../types';
import { formatTimestamp } from '../../utils';
import { IdentityStatusBadge, ProviderBadge } from '../../components/badges';
import { InventoryEmptyState } from '../../components/common';
import { GuardedDeleteDialog } from '../../components/guarded-delete-dialog';
import { IdentityDetailSheet } from './identity-detail-sheet';
import { IdentityFormDialog } from './identity-form-dialog';

const ALL = 'all';

/**
 * Identity list. NEVER shows credentials — the list endpoint doesn't return
 * them, and there is deliberately no "show all passwords" action.
 */
export function IdentityTable() {
  const { can } = useAuth();
  const canCreate = can(INVENTORY_PERMS.create);
  const canUpdate = can(INVENTORY_PERMS.update);
  const canDelete = can(INVENTORY_PERMS.delete);
  const canViewCredential = can(INVENTORY_PERMS.viewCredential);

  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 20,
  });
  const [searchInput, setSearchInput] = useState('');
  const search = useDebounce(searchInput.trim(), 350);
  const [provider, setProvider] = useState<string>(ALL);
  const [status, setStatus] = useState<string>(ALL);

  const [detailId, setDetailId] = useState<number | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<InventoryIdentity | null>(null);
  const [deleting, setDeleting] = useState<InventoryIdentity | null>(null);

  const del = useDeleteInventoryIdentity();
  const update = useUpdateInventoryIdentity();

  useEffect(() => {
    setPagination((p) => ({ ...p, pageIndex: 0 }));
  }, [search, provider, status]);

  const params = useMemo<IdentityListParams>(() => {
    const p: IdentityListParams = {
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
    };
    if (search) p.search = search;
    if (provider !== ALL) p.provider = provider as IdentityProvider;
    if (status !== ALL) p.status = status as IdentityStatus;
    return p;
  }, [pagination, search, provider, status]);

  const { data, isLoading, isFetching, refetch } = useInventoryIdentities(params);
  const items = data?.items ?? [];
  const meta = data?.meta;
  const hasFilters = Boolean(search) || provider !== ALL || status !== ALL;

  const resetFilters = () => {
    setSearchInput('');
    setProvider(ALL);
    setStatus(ALL);
  };

  const columns = useMemo<ColumnDef<InventoryIdentity>[]>(
    () => [
      {
        id: 'email',
        header: 'Email',
        size: 280,
        cell: ({ row }) => (
          <button
            type="button"
            onClick={() => setDetailId(row.original.id)}
            className="group flex min-w-0 flex-col items-start text-left"
          >
            <span className="max-w-full truncate font-mono text-xs font-semibold text-foreground group-hover:text-primary group-hover:underline">
              {row.original.email}
            </span>
            {row.original.note && (
              <span className="max-w-full truncate text-[10px] text-muted-foreground">
                {row.original.note}
              </span>
            )}
          </button>
        ),
      },
      {
        id: 'provider',
        header: 'Loại',
        size: 110,
        cell: ({ row }) => <ProviderBadge provider={row.original.provider} />,
      },
      {
        id: 'status',
        header: 'Tình trạng',
        size: 150,
        cell: ({ row }) => <IdentityStatusBadge status={row.original.status} />,
      },
      {
        id: 'aliases',
        header: 'Mã cũ',
        size: 140,
        cell: ({ row }) => {
          const a = row.original.aliases;
          if (a.length === 0)
            return <span className="text-muted-foreground/50">—</span>;
          return (
            <div className="flex flex-wrap gap-1">
              {a.slice(0, 3).map((x) => (
                <span
                  key={x.id}
                  className="rounded bg-muted px-1.5 py-px font-mono text-[10px]"
                  title={x.sourceTab ? `Tab ${x.sourceTab}` : undefined}
                >
                  {x.code}
                </span>
              ))}
              {a.length > 3 && (
                <span className="text-[10px] text-muted-foreground">
                  +{a.length - 3}
                </span>
              )}
            </div>
          );
        },
      },
      {
        id: 'itemCount',
        header: () => <span className="block text-center">Gói</span>,
        size: 100,
        cell: ({ row }) => {
          const n = row.original.itemCount;
          return (
            <div className="flex justify-center">
              {n === 0 ? (
                <span className="text-xs text-muted-foreground/60">0</span>
              ) : (
                <Link
                  to={`${INVENTORY_ROUTES.items}?identityId=${row.original.id}&email=${encodeURIComponent(row.original.email)}`}
                  className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary hover:bg-primary/20"
                  title="Xem các gói dùng email này"
                >
                  <Package className="size-3" />
                  {n}
                </Link>
              )}
            </div>
          );
        },
      },
      {
        id: 'updatedAt',
        header: 'Cập nhật',
        size: 130,
        cell: ({ row }) => (
          <span className="whitespace-nowrap text-xs text-muted-foreground">
            {formatTimestamp(row.original.updatedAt)}
          </span>
        ),
      },
      {
        id: 'actions',
        header: '',
        size: 90,
        cell: ({ row }) => (
          <div className="flex items-center justify-end gap-1">
            <Button
              variant="ghost"
              mode="icon"
              size="sm"
              onClick={() => setDetailId(row.original.id)}
              aria-label={`Xem chi tiết ${row.original.email}`}
              title={
                canViewCredential
                  ? 'Xem chi tiết & mật khẩu (sẽ ghi log)'
                  : 'Xem chi tiết'
              }
            >
              {canViewCredential ? (
                <KeyRound className="size-4 text-amber-500" />
              ) : (
                <Eye className="size-4" />
              )}
            </Button>
            {(canUpdate || canDelete) && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" mode="icon" size="sm" aria-label="Thao tác">
                    <MoreHorizontal className="size-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-40">
                  {canUpdate && (
                    <DropdownMenuItem
                      onClick={() => {
                        setEditing(row.original);
                        setFormOpen(true);
                      }}
                    >
                      <Pencil className="size-4" /> Sửa
                    </DropdownMenuItem>
                  )}
                  {canUpdate && canDelete && <DropdownMenuSeparator />}
                  {canDelete && (
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => setDeleting(row.original)}
                    >
                      <Trash2 className="size-4" /> Xoá
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        ),
      },
    ],
    [canUpdate, canDelete, canViewCredential],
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
    <>
      <DataGrid
        table={table}
        recordCount={meta?.total ?? 0}
        isLoading={isLoading || (isFetching && !data)}
        tableLayout={{ headerBackground: true, rowBorder: true, headerBorder: true }}
        emptyMessage={
          <InventoryEmptyState
            filtered={hasFilters}
            onResetFilters={resetFilters}
            title="Chưa có tài khoản nguồn"
            description="Thêm email + mật khẩu của tài khoản mua về. Một email có thể gánh nhiều gói — đổi mật khẩu một lần là áp dụng cho tất cả."
            action={
              canCreate ? (
                <Button size="sm" className="gap-1.5 text-xs" onClick={openCreate}>
                  <MailPlus className="size-4" /> Thêm tài khoản đầu tiên
                </Button>
              ) : undefined
            }
          />
        }
      >
        <Card className="border border-border shadow-xs">
          <CardHeader className="flex flex-col gap-3 border-b border-border px-5 py-4">
            <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:w-80">
                {isFetching || searchInput.trim() !== search ? (
                  <Loader2 className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 animate-spin text-primary" />
                ) : (
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                )}
                <Input
                  id="inventory-identity-search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Tìm theo email, ghi chú, mã cũ trong sheet…"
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
              <div className="flex items-center gap-2 self-end sm:self-auto">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 px-2.5"
                  disabled={isFetching}
                  onClick={async () => {
                    await refetch();
                    toast.success('Đã làm mới danh sách');
                  }}
                  aria-label="Làm mới"
                >
                  <RefreshCw className={`size-3.5 ${isFetching ? 'animate-spin' : ''}`} />
                </Button>
                {canCreate && (
                  <Button
                    id="inventory-identity-create"
                    size="sm"
                    className="h-9 gap-1.5 text-xs"
                    onClick={openCreate}
                  >
                    <MailPlus className="size-4" /> Thêm tài khoản
                  </Button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Select value={provider} onValueChange={setProvider}>
                <SelectTrigger className="h-8 w-[160px] bg-background text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>Mọi loại email</SelectItem>
                  {entries(IDENTITY_PROVIDER).map(([k, m]) => (
                    <SelectItem key={k} value={k}>
                      {m.hint ?? m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger className="h-8 w-[170px] bg-background text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>Mọi tình trạng</SelectItem>
                  {entries(IDENTITY_STATUS).map(([k, m]) => (
                    <SelectItem key={k} value={k}>
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {hasFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={resetFilters}
                  className="h-8 px-2 text-xs text-muted-foreground"
                >
                  <X className="mr-1 size-3" /> Xoá lọc
                </Button>
              )}
              {meta && (
                <span className="ml-auto text-[11px] text-muted-foreground">
                  <strong className="text-foreground">{meta.total}</strong> tài
                  khoản
                </span>
              )}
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

      <IdentityDetailSheet
        identityId={detailId}
        onOpenChange={(v) => !v && setDetailId(null)}
      />
      <IdentityFormDialog
        open={formOpen}
        onOpenChange={(v) => {
          setFormOpen(v);
          if (!v) setEditing(null);
        }}
        identity={editing}
      />
      {deleting && (
        <GuardedDeleteDialog
          open
          onOpenChange={(v) => !v && setDeleting(null)}
          title="Xoá tài khoản nguồn?"
          subject={<span className="font-mono">{deleting.email}</span>}
          dependantCount={deleting.itemCount}
          dependantNoun="gói hàng"
          blockedCode="INVENTORY_IDENTITY_HAS_ITEMS"
          onDelete={() => del.mutateAsync(deleting.id)}
          successMessage={`Đã xoá ${deleting.email}`}
          fallback={{
            label: 'Đánh dấu “Chết”',
            description: (
              <>
                Email này còn hàng trỏ vào. Hãy đặt tình trạng thành{' '}
                <strong>Chết</strong> — lịch sử các gói vẫn được giữ nguyên.
              </>
            ),
            run: () =>
              update.mutateAsync({ id: deleting.id, dto: { status: 'dead' } }),
            successMessage: `Đã đánh dấu ${deleting.email} là Chết`,
          }}
        />
      )}
    </>
  );
}
