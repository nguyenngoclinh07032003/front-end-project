import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/auth/context/auth-context';
import {
  ColumnDef,
  getCoreRowModel,
  PaginationState,
  RowSelectionState,
  SortingState,
  useReactTable,
} from '@tanstack/react-table';
import {
  AlarmClock,
  CalendarRange,
  ChevronDown,
  Copy,
  Link2,
  Loader2,
  Mail,
  MoreHorizontal,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
import { useDebounce } from '@/hooks/use-debounce';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Card,
  CardFooter,
  CardHeader,
  CardTable,
} from '@/components/ui/card';
import { DataGrid } from '@/components/ui/data-grid';
import { DataGridColumnHeader } from '@/components/ui/data-grid-column-header';
import { DataGridPagination } from '@/components/ui/data-grid-pagination';
import { DataGridTable } from '@/components/ui/data-grid-table';
import { DatePicker } from '@/components/ui/date-picker';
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
import { Switch } from '@/components/ui/switch';
import {
  useInventoryItems,
  useInventoryProducts,
  useProductLink,
  useProductLinkAll,
  useProductLinkBulk,
} from '../../api';
import {
  EXPIRING_WINDOW_DAYS,
  INVENTORY_PERMS,
  ITEM_ORIGIN,
  ITEM_STATUS,
  entries,
} from '../../constants';
import type {
  InventoryItem,
  InventoryProduct,
  ItemListParams,
  ItemOrigin,
  ItemStatus,
  ProductLinkBulkResponse,
} from '../../types';
import {
  dateOnlyFromToday,
  daysUntil,
  formatDateOnly,
  formatMoney,
  summarizeMoney,
} from '../../utils';
import { IdentityStatusBadge, ItemStatusBadge, OriginBadge } from '../../components/badges';
import { InventoryEmptyState } from '../../components/common';
import { CostPriceDisplay } from '../../components/cost-price';
import { ItemDeleteDialog } from './item-delete-dialog';
import { ItemFormDialog } from './item-form-dialog';
import { ProductLinkAllDialog } from './product-link-all-dialog';
import { ProductLinkResultDialog } from './product-link-result-dialog';

export type ItemTableMode = 'all' | 'expiring';

interface Props {
  mode: ItemTableMode;
  initialProductId?: number;
  initialSearch?: string;
  identityFilter?: { id: number; email: string } | null;
  onClearIdentityFilter?: () => void;
}

const ALL = 'all';

export function ItemTable({
  mode,
  initialProductId,
  initialSearch,
  identityFilter,
  onClearIdentityFilter,
}: Props) {
  const { can } = useAuth();
  const canCreate = can(INVENTORY_PERMS.create);
  const canUpdate = can(INVENTORY_PERMS.update);
  const canDelete = can(INVENTORY_PERMS.delete);
  const isExpiring = mode === 'expiring';
  const navigate = useNavigate();
  const productLink = useProductLink();
  const productLinkBulk = useProductLinkBulk();
  const productLinkAll = useProductLinkAll();

  // ── state ──
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 20,
  });
  const [sorting, setSorting] = useState<SortingState>([
    { id: 'purchased_at', desc: !isExpiring },
  ]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [searchInput, setSearchInput] = useState(initialSearch ?? '');
  const search = useDebounce(searchInput.trim(), 350);
  const [productId, setProductId] = useState<string>(
    initialProductId ? String(initialProductId) : ALL,
  );
  const [status, setStatus] = useState<string>(ALL);
  const [origin, setOrigin] = useState<string>(ALL);
  const [purchasedFrom, setPurchasedFrom] = useState('');
  const [purchasedTo, setPurchasedTo] = useState('');
  const [sellableOnly, setSellableOnly] = useState(false);
  const [unassignedOnly, setUnassignedOnly] = useState(false);
  const [linkingId, setLinkingId] = useState<number | null>(null);

  // Bulk and link-all states
  const [isBulkLinking, setIsBulkLinking] = useState(false);
  const [bulkResult, setBulkResult] = useState<ProductLinkBulkResponse | null>(null);
  const [resultDialogOpen, setResultDialogOpen] = useState(false);
  const [linkAllProduct, setLinkAllProduct] = useState<InventoryProduct | null>(null);
  const [isLinkAllPending, setIsLinkAllPending] = useState(false);
  const [lastLinkedProductId, setLastLinkedProductId] = useState<number | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<InventoryItem | null>(null);
  const [deleting, setDeleting] = useState<InventoryItem | null>(null);

  const { data: products = [] } = useInventoryProducts();

  // Reset to first page and clear selection whenever filters change
  useEffect(() => {
    setPagination((p) => ({ ...p, pageIndex: 0 }));
    setRowSelection({});
  }, [
    search,
    productId,
    status,
    origin,
    purchasedFrom,
    purchasedTo,
    sellableOnly,
    unassignedOnly,
    identityFilter?.id,
  ]);

  // Computed once per render; local date + N days as YYYY-MM-DD.
  const expiringBefore = isExpiring
    ? dateOnlyFromToday(EXPIRING_WINDOW_DAYS)
    : undefined;

  const params = useMemo<ItemListParams>(() => {
    const p: ItemListParams = {
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
      sortBy: 'purchased_at',
      order: sorting[0]?.desc === false ? 'asc' : 'desc',
    };
    if (search) p.search = search;
    if (productId !== ALL) p.productId = Number(productId);
    if (identityFilter) p.identityId = identityFilter.id;
    if (isExpiring) {
      p.status = 'active';
      p.expiringBefore = expiringBefore;
    } else {
      if (status !== ALL) p.status = status as ItemStatus;
      if (purchasedFrom) p.purchasedFrom = purchasedFrom;
      if (purchasedTo) p.purchasedTo = purchasedTo;
    }
    if (origin !== ALL) p.origin = origin as ItemOrigin;
    if (sellableOnly) p.sellableOnly = true;
    if (unassignedOnly) p.unassigned = true;
    return p;
  }, [
    pagination,
    sorting,
    search,
    productId,
    identityFilter,
    isExpiring,
    expiringBefore,
    status,
    purchasedFrom,
    purchasedTo,
    origin,
    sellableOnly,
    unassignedOnly,
  ]);

  const { data, isLoading, isFetching, refetch } = useInventoryItems(params);
  const items = data?.items ?? [];
  const meta = data?.meta;

  const hasFilters =
    Boolean(search) ||
    productId !== ALL ||
    status !== ALL ||
    origin !== ALL ||
    Boolean(purchasedFrom) ||
    Boolean(purchasedTo) ||
    sellableOnly ||
    unassignedOnly ||
    Boolean(identityFilter);

  const resetFilters = () => {
    setSearchInput('');
    setProductId(ALL);
    setStatus(ALL);
    setOrigin(ALL);
    setPurchasedFrom('');
    setPurchasedTo('');
    setSellableOnly(false);
    setUnassignedOnly(false);
    onClearIdentityFilter?.();
  };

  // Decimal-based, unknown prices counted apart.
  const money = useMemo(
    () => summarizeMoney(items.map((i) => i.costPrice)),
    [items],
  );

  // Selected item IDs for bulk linking
  const selectedItemIds = useMemo(() => {
    return Object.keys(rowSelection)
      .filter((k) => rowSelection[k])
      .map(Number);
  }, [rowSelection]);

  const currentFilteredProduct = useMemo(
    () => (productId !== ALL ? products.find((p) => p.id === Number(productId)) ?? null : null),
    [products, productId],
  );

  const gpProduct = useMemo(
    () => products.find((p) => p.code === 'GP') ?? null,
    [products],
  );

  const defaultLinkAllProduct = useMemo(
    () => currentFilteredProduct ?? gpProduct ?? products.find((p) => p.isSellable) ?? null,
    [currentFilteredProduct, gpProduct, products],
  );

  const handleLink = async (item: InventoryItem) => {
    setLinkingId(item.id);
    try {
      const res = await productLink.mutateAsync(item.id);
      if (res.created) {
        toast.success(`Đã liên kết ${res.itemCode} sang Quản lý mặt hàng`);
      } else {
        toast.info(`${res.itemCode} đã liên kết từ trước`);
      }
      navigate(`/product-management?tab=${res.target}&id=${res.targetId}`);
    } catch (err) {
      const e = parseApiError(err);
      toast.error(e.message || 'Không thể liên kết món hàng');
    } finally {
      setLinkingId(null);
    }
  };

  const handleBulkLink = async () => {
    if (selectedItemIds.length === 0) return;
    if (selectedItemIds.length > 200) {
      toast.error('Chỉ được liên kết tối đa 200 món mỗi lần.');
      return;
    }

    setIsBulkLinking(true);
    try {
      const res = await productLinkBulk.mutateAsync(selectedItemIds);
      setBulkResult(res);
      setResultDialogOpen(true);
      setRowSelection({});
      await refetch();
    } catch (err) {
      const e = parseApiError(err);
      toast.error(e.message || 'Lỗi khi liên kết hàng loạt');
    } finally {
      setIsBulkLinking(false);
    }
  };

  const handleConfirmLinkAll = async (targetProductId: number) => {
    setIsLinkAllPending(true);
    setLastLinkedProductId(targetProductId);
    try {
      const res = await productLinkAll.mutateAsync(targetProductId);
      setLinkAllProduct(null);
      setBulkResult(res);
      setResultDialogOpen(true);
      await refetch();
    } catch (err) {
      const e = parseApiError(err);
      toast.error(e.message || 'Lỗi khi nối hết mặt hàng');
    } finally {
      setIsLinkAllPending(false);
    }
  };

  const handleContinueRemaining = async () => {
    if (!lastLinkedProductId) return;
    await handleConfirmLinkAll(lastLinkedProductId);
  };

  const columns = useMemo<ColumnDef<InventoryItem>[]>(
    () => [
      {
        id: 'select',
        size: 38,
        enableSorting: false,
        header: ({ table }) => (
          <Checkbox
            checked={
              table.getIsAllPageRowsSelected() ||
              (table.getIsSomePageRowsSelected() && 'indeterminate')
            }
            onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
            aria-label="Chọn tất cả trên trang"
            disabled={isBulkLinking}
            className="translate-y-[2px]"
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={(value) => row.toggleSelected(!!value)}
            aria-label={`Chọn ${row.original.code}`}
            disabled={isBulkLinking}
            className="translate-y-[2px]"
          />
        ),
      },
      {
        id: 'code',
        header: 'Mã',
        size: 130,
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex flex-col gap-0.5">
            <CodeCell code={row.original.code} />
            {row.original.origin !== 'manual' && (
              <OriginBadge origin={row.original.origin} />
            )}
          </div>
        ),
      },
      {
        id: 'product',
        header: 'Mặt hàng',
        size: 170,
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-xs font-semibold text-foreground">
              {row.original.product.name}
            </span>
            <span className="font-mono text-[10px] text-muted-foreground">
              {row.original.product.code}
              {!row.original.product.isSellable && ' · không bán'}
            </span>
          </div>
        ),
      },
      {
        id: 'content',
        header: 'Nội dung',
        size: 260,
        enableSorting: false,
        cell: ({ row }) => {
          const { title, identity: idt } = row.original;
          // title ?? identity.email ?? '—' — no product-kind special-casing.
          if (title) {
            return (
              <span
                className="block truncate text-xs text-foreground"
                title={title}
              >
                {title}
              </span>
            );
          }
          if (idt) {
            return (
              <div className="flex min-w-0 items-center gap-2">
                <Mail className="size-3.5 shrink-0 text-muted-foreground" />
                <span
                  className="truncate font-mono text-xs text-foreground"
                  title={idt.email}
                >
                  {idt.email}
                </span>
                {idt.status !== 'alive' && (
                  <IdentityStatusBadge status={idt.status} />
                )}
              </div>
            );
          }
          return <span className="text-xs text-muted-foreground/50">—</span>;
        },
      },
      {
        id: 'purchased_at',
        accessorKey: 'purchasedAt',
        size: 110,
        header: ({ column }) => (
          <DataGridColumnHeader column={column} title="Ngày nhập" />
        ),
        cell: ({ row }) => (
          <span className="whitespace-nowrap font-mono text-xs tabular-nums">
            {formatDateOnly(row.original.purchasedAt) || (
              <span className="text-muted-foreground/50">—</span>
            )}
          </span>
        ),
      },
      {
        id: 'expires_at',
        header: 'Hạn',
        size: 140,
        enableSorting: false,
        cell: ({ row }) => <ExpiryCell item={row.original} />,
      },
      {
        id: 'cost_price',
        header: () => <span className="block text-right">Giá vốn</span>,
        size: 130,
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex justify-end">
            <CostPriceDisplay value={row.original.costPrice} />
          </div>
        ),
      },
      {
        id: 'status',
        header: 'Trạng thái',
        size: 150,
        enableSorting: false,
        cell: ({ row }) => <ItemStatusBadge status={row.original.status} />,
      },
      {
        id: 'actions',
        header: '',
        size: 130,
        enableSorting: false,
        cell: ({ row }) =>
          canUpdate || canDelete ? (
            <div className="flex items-center justify-end gap-1">
              {canUpdate && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 gap-1 px-2 text-xs font-medium hover:border-primary hover:text-primary"
                  onClick={() => handleLink(row.original)}
                  disabled={linkingId === row.original.id}
                  title="Liên kết sang Quản lý mặt hàng"
                >
                  {linkingId === row.original.id ? (
                    <Loader2 className="size-3 animate-spin" />
                  ) : (
                    <Link2 className="size-3" />
                  )}
                  <span>Liên kết</span>
                </Button>
              )}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    mode="icon"
                    size="sm"
                    aria-label={`Thao tác cho ${row.original.code}`}
                  >
                    <MoreHorizontal className="size-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-44">
                  {canUpdate && (
                    <>
                      <DropdownMenuItem onClick={() => handleLink(row.original)}>
                        <Link2 className="size-4" /> Liên kết quản lý
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => {
                          setEditing(row.original);
                          setFormOpen(true);
                        }}
                      >
                        <Pencil className="size-4" /> Sửa
                      </DropdownMenuItem>
                    </>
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
            </div>
          ) : null,
      },
    ],
    [canUpdate, canDelete, linkingId, isBulkLinking],
  );

  const table = useReactTable({
    data: items,
    columns,
    pageCount: meta?.totalPages ?? -1,
    getRowId: (r) => String(r.id),
    state: { pagination, sorting, rowSelection },
    enableRowSelection: true,
    onRowSelectionChange: setRowSelection,
    manualPagination: true,
    manualSorting: true,
    enableSortingRemoval: false,
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
  });

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const emptyNode = (
    <InventoryEmptyState
      filtered={hasFilters}
      onResetFilters={resetFilters}
      title={isExpiring ? 'Không có hàng sắp hết hạn' : 'Kho đang trống'}
      description={
        isExpiring ? (
          <>
            Không có món hàng <strong>đang chạy</strong> nào hết hạn trước{' '}
            <strong>{formatDateOnly(expiringBefore)}</strong>. Hàng chưa có
            hạn sẽ không xuất hiện ở đây.
          </>
        ) : (
          <>
            Chưa có lần nhập hàng nào. Dữ liệu từ Google Sheet sẽ được import
            sau — trong lúc chờ, bạn có thể nhập tay từng món.
          </>
        )
      }
      action={
        !isExpiring && canCreate ? (
          <Button size="sm" className="gap-1.5 text-xs" onClick={openCreate}>
            <Plus className="size-4" /> Nhập món hàng đầu tiên
          </Button>
        ) : undefined
      }
    />
  );

  return (
    <>
      <DataGrid
        table={table}
        recordCount={meta?.total ?? 0}
        isLoading={isLoading || (isFetching && !data)}
        emptyMessage={emptyNode}
        tableLayout={{ headerBackground: true, rowBorder: true, headerBorder: true }}
      >
        <Card className="border border-border shadow-xs">
          <CardHeader className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3.5">
            {/* Left: search + all filters */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-56 lg:w-64">
                {isFetching || searchInput.trim() !== search ? (
                  <Loader2 className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 animate-spin text-primary" />
                ) : (
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                )}
                <Input
                  id="inventory-item-search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Tìm theo mã, nội dung, ghi chú…"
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

              <Select value={productId} onValueChange={setProductId}>
                <SelectTrigger className="h-9 w-[160px] bg-background text-xs">
                  <SelectValue placeholder="Mặt hàng" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>Tất cả mặt hàng</SelectItem>
                  {products.map((p) => (
                    <SelectItem key={p.id} value={String(p.id)}>
                      <span className="mr-1.5 font-mono text-[10px] font-bold text-primary">
                        {p.code}
                      </span>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {isExpiring ? (
                <>
                  <Badge variant="success" appearance="light" size="md" className="h-9 gap-1.5 px-2.5 text-xs">
                    Trạng thái: Đang chạy
                  </Badge>
                  <Badge variant="warning" appearance="light" size="md" className="h-9 gap-1.5 px-2.5 text-xs">
                    <AlarmClock className="size-3.5" />
                    Hết hạn trước {formatDateOnly(expiringBefore)}
                  </Badge>
                </>
              ) : (
                <>
                  <Select value={status} onValueChange={setStatus}>
                    <SelectTrigger className="h-9 w-[145px] bg-background text-xs">
                      <SelectValue placeholder="Trạng thái" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={ALL}>Mọi trạng thái</SelectItem>
                      {entries(ITEM_STATUS).map(([k, m]) => (
                        <SelectItem key={k} value={k}>
                          {m.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <div className="flex h-9 items-center gap-1.5 rounded-md border border-border bg-background px-2.5 text-xs">
                    <CalendarRange className="size-3.5 shrink-0 text-muted-foreground" />
                    <DatePicker
                      value={purchasedFrom}
                      onChange={setPurchasedFrom}
                      max={purchasedTo || undefined}
                      placeholder="Nhập từ"
                      clearable
                      variant="sm"
                      className="h-7 w-[105px] border-0 p-0 text-xs shadow-none"
                    />
                    <span className="text-muted-foreground">→</span>
                    <DatePicker
                      value={purchasedTo}
                      onChange={setPurchasedTo}
                      min={purchasedFrom || undefined}
                      placeholder="đến"
                      clearable
                      variant="sm"
                      className="h-7 w-[105px] border-0 p-0 text-xs shadow-none"
                    />
                  </div>
                </>
              )}

              <Select value={origin} onValueChange={setOrigin}>
                <SelectTrigger className="h-9 w-[145px] bg-background text-xs">
                  <SelectValue placeholder="Nguồn gốc" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>Mọi nguồn gốc</SelectItem>
                  {entries(ITEM_ORIGIN).map(([k, m]) => (
                    <SelectItem key={k} value={k}>
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <label className="flex h-9 cursor-pointer items-center gap-2 rounded-md border border-border bg-background px-3 text-xs">
                <Switch
                  size="sm"
                  checked={sellableOnly}
                  onCheckedChange={setSellableOnly}
                />
                Chỉ hàng bán được
              </label>

              <label className="flex h-9 cursor-pointer items-center gap-2 rounded-md border border-border bg-background px-3 text-xs">
                <Switch
                  size="sm"
                  checked={unassignedOnly}
                  onCheckedChange={setUnassignedOnly}
                />
                Chưa liên kết
              </label>

              {identityFilter && (
                <Badge variant="primary" appearance="light" size="md" className="h-9 gap-1.5 px-2.5 text-xs">
                  <Mail className="size-3.5" />
                  <span className="max-w-44 truncate font-mono">
                    {identityFilter.email}
                  </span>
                  <button
                    type="button"
                    aria-label="Bỏ lọc theo email"
                    onClick={onClearIdentityFilter}
                    className="rounded-sm hover:bg-primary/20"
                  >
                    <X className="size-3" />
                  </button>
                </Badge>
              )}

              {hasFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={resetFilters}
                  className="h-9 px-2 text-xs text-muted-foreground hover:text-foreground"
                >
                  <X className="mr-1 size-3.5" /> Xoá lọc
                </Button>
              )}
            </div>

            {/* Right: Actions */}
            <div className="flex items-center gap-2 shrink-0">
              {/* Nối hết mặt hàng */}
              {canUpdate && defaultLinkAllProduct && (
                <div className="flex items-center">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-9 gap-1.5 text-xs text-primary border-primary/30 hover:bg-primary/5 hover:border-primary rounded-r-none"
                    onClick={() => setLinkAllProduct(defaultLinkAllProduct)}
                    disabled={isBulkLinking || isLinkAllPending}
                    title={`Nối hết các món ${defaultLinkAllProduct.name} chưa liên kết sang Quản lý mặt hàng`}
                  >
                    <Link2 className="size-3.5" />
                    <span>
                      {defaultLinkAllProduct.code === 'GP'
                        ? 'Nối hết GPT PLUS chưa liên kết'
                        : `Nối hết ${defaultLinkAllProduct.name} chưa liên kết`}
                    </span>
                  </Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-9 px-2 text-xs border-l-0 rounded-l-none border-primary/30 text-primary hover:bg-primary/5 hover:border-primary"
                        disabled={isBulkLinking || isLinkAllPending}
                        title="Chọn mặt hàng khác để nối hết"
                      >
                        <ChevronDown className="size-3.5" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56">
                      <div className="px-2 py-1.5 text-[11px] font-semibold text-muted-foreground">
                        Nối hết chưa liên kết theo mặt hàng:
                      </div>
                      <DropdownMenuSeparator />
                      {products
                        .filter((p) => p.isSellable && p.isActive)
                        .map((p) => (
                          <DropdownMenuItem key={p.id} onClick={() => setLinkAllProduct(p)}>
                            <span className="font-mono font-bold text-primary mr-1.5">{p.code}</span>
                            <span className="truncate">{p.name}</span>
                          </DropdownMenuItem>
                        ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              )}

              <Button
                variant="outline"
                size="sm"
                className="h-9 px-2.5"
                onClick={async () => {
                  await refetch();
                  toast.success('Đã làm mới danh sách');
                }}
                disabled={isFetching}
                aria-label="Làm mới"
              >
                <RefreshCw
                  className={`size-3.5 ${isFetching ? 'animate-spin' : ''}`}
                />
              </Button>
              {canCreate && (
                <Button
                  id="inventory-item-create"
                  size="sm"
                  className="h-9 gap-1.5 text-xs"
                  onClick={openCreate}
                >
                  <Plus className="size-4" /> Nhập hàng
                </Button>
              )}
            </div>

            {/* Row: selection action bar */}
            {selectedItemIds.length > 0 && (
              <div className="flex w-full items-center justify-between gap-3 rounded-lg border border-primary/30 bg-primary/5 px-3.5 py-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-primary">
                    Đã chọn {selectedItemIds.length} món
                  </span>
                  {selectedItemIds.length > 200 && (
                    <span className="text-[11px] text-destructive font-medium">
                      (Vượt quá 200 món tối đa — vui lòng bỏ bớt)
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs"
                    disabled={isBulkLinking}
                    onClick={() => setRowSelection({})}
                  >
                    Bỏ chọn
                  </Button>
                  {canUpdate && (
                    <Button
                      size="sm"
                      className="h-7 gap-1.5 text-xs font-semibold"
                      disabled={isBulkLinking || selectedItemIds.length > 200}
                      onClick={handleBulkLink}
                    >
                      {isBulkLinking ? (
                        <Loader2 className="size-3 animate-spin" />
                      ) : (
                        <Link2 className="size-3" />
                      )}
                      Liên kết {selectedItemIds.length} món
                    </Button>
                  )}
                </div>
              </div>
            )}

            {/* Row 2: summary */}
            {meta && meta.total > 0 && (
              <div className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 rounded-lg bg-muted/40 px-3 py-2 text-[11px] text-muted-foreground">
                <span>
                  Tổng: <strong className="text-foreground">{meta.total}</strong> món
                </span>
                <span className="hidden h-3 w-px bg-border sm:block" />
                <span title="Chỉ cộng các dòng trên trang đang xem, bằng số thập phân chính xác">
                  Giá vốn trang này:{' '}
                  <strong className="font-mono text-foreground">
                    {formatMoney(money.total)}
                  </strong>{' '}
                  ({money.pricedCount} dòng có giá)
                </span>
                {money.unknownCount > 0 && (
                  <span className="text-amber-700 dark:text-amber-300">
                    + {money.unknownCount} dòng <em>chưa rõ giá</em> (không cộng)
                  </span>
                )}
                {money.giftedCount > 0 && (
                  <span className="text-violet-600 dark:text-violet-300">
                    {money.giftedCount} dòng được tặng
                  </span>
                )}
              </div>
            )}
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

      <ItemFormDialog
        open={formOpen}
        onOpenChange={(v) => {
          setFormOpen(v);
          if (!v) setEditing(null);
        }}
        item={editing}
        defaultProductId={productId !== ALL ? Number(productId) : undefined}
      />
      <ItemDeleteDialog
        item={deleting}
        onOpenChange={(v) => !v && setDeleting(null)}
      />

      <ProductLinkResultDialog
        open={resultDialogOpen}
        onOpenChange={setResultDialogOpen}
        result={bulkResult}
        onContinueRemaining={lastLinkedProductId ? handleContinueRemaining : undefined}
        isContinuing={isLinkAllPending}
      />

      <ProductLinkAllDialog
        open={Boolean(linkAllProduct)}
        onOpenChange={(open) => !open && setLinkAllProduct(null)}
        product={linkAllProduct}
        onConfirm={handleConfirmLinkAll}
        isPending={isLinkAllPending}
      />
    </>
  );
}

// ── cells ───────────────────────────────────────────────────────────────

function CodeCell({ code }: { code: string }) {
  return (
    <span className="group inline-flex items-center gap-1">
      <span className="font-mono text-xs font-bold text-foreground">{code}</span>
      <button
        type="button"
        aria-label={`Sao chép ${code}`}
        onClick={() => {
          void navigator.clipboard.writeText(code);
          toast.success(`Đã sao chép ${code}`);
        }}
        className="rounded p-0.5 text-muted-foreground opacity-0 transition-opacity hover:bg-muted hover:text-foreground group-hover:opacity-100"
      >
        <Copy className="size-3" />
      </button>
    </span>
  );
}

/** Date-only expiry + remaining-days chip, computed without timezone shifts. */
function ExpiryCell({ item }: { item: InventoryItem }) {
  if (!item.expiresAt) {
    return (
      <span className="text-xs italic text-muted-foreground/60">
        {item.durationLabel ?? 'Chưa rõ hạn'}
      </span>
    );
  }
  const left = daysUntil(item.expiresAt);
  let chip: { text: string; cls: string } | null = null;
  if (left !== null) {
    if (left < 0)
      chip = {
        text: `quá ${-left} ngày`,
        cls: 'bg-destructive/10 text-destructive',
      };
    else if (left === 0)
      chip = { text: 'hôm nay', cls: 'bg-destructive/10 text-destructive' };
    else if (left <= EXPIRING_WINDOW_DAYS)
      chip = {
        text: `còn ${left} ngày`,
        cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
      };
  }
  return (
    <div className="flex flex-col gap-0.5">
      <span className="whitespace-nowrap font-mono text-xs tabular-nums">
        {formatDateOnly(item.expiresAt)}
      </span>
      {chip && (
        <span
          className={`w-fit rounded px-1.5 py-px text-[10px] font-semibold ${chip.cls}`}
        >
          {chip.text}
        </span>
      )}
    </div>
  );
}
