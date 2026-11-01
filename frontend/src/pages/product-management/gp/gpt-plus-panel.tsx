import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/auth/context/auth-context';
import {
  ColumnDef,
  getCoreRowModel,
  PaginationState,
  useReactTable,
} from '@tanstack/react-table';
import {
  Boxes,
  ChevronRight,
  Layers,
  Loader2,
  Mail,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { useDebounce } from '@/hooks/use-debounce';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardFooter,
  CardHeader,
  CardTable,
} from '@/components/ui/card';
import { DataGrid } from '@/components/ui/data-grid';
import { DataGridPagination } from '@/components/ui/data-grid-pagination';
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
import { Switch } from '@/components/ui/switch';
import { INVENTORY_PERMS } from '@/pages/inventory/constants';
import { InventoryEmptyState } from '@/pages/inventory/components/common';
import { daysUntil, formatDateOnly } from '@/pages/inventory/utils';
import { gptAccountRoute } from '../constants';
import { useGptAccounts, useGptTypes } from './api';
import { GptTypesDialog } from './components/gpt-types-dialog';
import { CodexBadge, SlotUsageBar } from './shared';
import type { GptAccount, GptAccountListParams } from './types';

const ALL = 'all';
const UNCLASSIFIED = 'unclassified';

/**
 * GPT Plus — SALES panel: who an account's slots were sold to.
 * Rendered as the `GP` tab of the "Quản lý mặt hàng" page (no own route).
 * ⚠ No cost/profit here on purpose (the API doesn't even return cost).
 */
export function GptPlusPanel() {
  const { can } = useAuth();
  const canManageTypes = can(INVENTORY_PERMS.productsManage);
  const navigate = useNavigate();

  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 20,
  });
  const [searchInput, setSearchInput] = useState('');
  const search = useDebounce(searchInput.trim(), 350);
  const [typeId, setTypeId] = useState(ALL);
  const [freeOnly, setFreeOnly] = useState(false);
  const [typesOpen, setTypesOpen] = useState(false);

  const { data: types = [] } = useGptTypes();

  useEffect(() => {
    setPagination((p) => ({ ...p, pageIndex: 0 }));
  }, [search, typeId, freeOnly]);

  const params = useMemo<GptAccountListParams>(() => {
    const p: GptAccountListParams = {
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
    };
    if (search) p.search = search;
    if (typeId !== ALL && typeId !== UNCLASSIFIED) p.gptTypeId = Number(typeId);
    if (freeOnly) p.hasFreeSlot = true;
    return p;
  }, [pagination, search, typeId, freeOnly]);

  const { data, isLoading, isFetching, refetch } = useGptAccounts(params);
  const rawItems = data?.items ?? [];
  const items = useMemo(() => {
    if (typeId === UNCLASSIFIED) {
      return rawItems.filter((a) => a.type === null);
    }
    return rawItems;
  }, [rawItems, typeId]);
  const meta = data?.meta;
  const hasFilters = Boolean(search) || typeId !== ALL || freeOnly;

  const columns = useMemo<ColumnDef<GptAccount>[]>(
    () => [
      {
        id: 'code',
        header: 'Mã',
        size: 100,
        cell: ({ row }) => (
          <span className="font-mono text-xs font-bold text-foreground">
            {row.original.item.code}
          </span>
        ),
      },
      {
        id: 'email',
        header: 'Email tài khoản',
        size: 240,
        cell: ({ row }) => {
          const email = row.original.item.identity?.email;
          const code = row.original.item.code;
          return email ? (
            <span className="flex min-w-0 items-center gap-1.5">
              <Mail className="size-3.5 shrink-0 text-muted-foreground" />
              <span className="truncate font-mono text-xs" title={email}>
                {email}
              </span>
            </span>
          ) : (
            <Link
              to={`/inventory/items?search=${encodeURIComponent(code)}`}
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
              title="Món hàng chưa gắn email. Bấm để sang màn Nhập hàng gắn email."
            >
              <Mail className="size-3.5 shrink-0 text-muted-foreground/60" />
              <span>Gắn email ở Nhập hàng</span>
            </Link>
          );
        },
      },
      {
        id: 'type',
        header: 'Loại',
        size: 220,
        cell: ({ row }) => {
          const t = row.original.type;
          if (!t) {
            return (
              <Badge
                variant="secondary"
                appearance="light"
                size="sm"
                className="font-normal text-muted-foreground"
              >
                Chưa phân loại
              </Badge>
            );
          }
          const name =
            t.name ?? types.find((x) => x.id === t.id)?.name ?? t.code;
          return (
            <span className="flex min-w-0 items-center gap-1.5">
              <span className="truncate text-xs font-medium">{name}</span>
              {t.hasCodex && <CodexBadge />}
            </span>
          );
        },
      },
      {
        id: 'slots',
        header: 'Chỗ',
        size: 150,
        cell: ({ row }) => {
          if (!row.original.type || row.original.maxSlots === 0) {
            return <span className="text-xs text-muted-foreground/50">—</span>;
          }
          return (
            <SlotUsageBar
              used={row.original.usedSlots}
              max={row.original.maxSlots}
              compact
            />
          );
        },
      },
      {
        id: 'order',
        header: 'Mã đơn',
        size: 130,
        cell: ({ row }) => (
          <span className="font-mono text-xs text-muted-foreground">
            {row.original.externalOrderCode ?? '—'}
          </span>
        ),
      },
      {
        id: 'expires',
        header: 'Hạn tài khoản',
        size: 130,
        cell: ({ row }) => {
          const exp = row.original.item.expiresAt;
          if (!exp) return <span className="text-xs text-muted-foreground/50">—</span>;
          const d = daysUntil(exp);
          const tone =
            d !== null && d < 0
              ? 'text-destructive'
              : d !== null && d <= 30
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-foreground';
          return (
            <span className={`font-mono text-xs tabular-nums ${tone}`}>
              {formatDateOnly(exp)}
            </span>
          );
        },
      },
      {
        id: 'go',
        header: '',
        size: 40,
        cell: () => (
          <ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
        ),
      },
    ],
    [types],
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

  const goDetail = (a: GptAccount) => navigate(gptAccountRoute(a.id));

  return (
    <>
      <DataGrid
        table={table}
        recordCount={meta?.total ?? 0}
        isLoading={isLoading || (isFetching && !data)}
        onRowClick={goDetail}
        emptyMessage={
          <InventoryEmptyState
            filtered={hasFilters}
            onResetFilters={() => {
              setSearchInput('');
              setTypeId(ALL);
              setFreeOnly(false);
            }}
            title="Chưa có tài khoản GPT nào"
            description={
              <span>
                Món hàng được liên kết từ màn <strong>Nhập hàng</strong>. Vào màn Nhập hàng
                bấm <strong>Liên kết</strong> trên món hàng GPT để bắt đầu quản lý và bán chỗ.{' '}
                <Link
                  to="/inventory/items"
                  className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                >
                  Sang màn Nhập hàng <ChevronRight className="size-3" />
                </Link>
              </span>
            }
            action={
              <Button size="sm" variant="outline" asChild className="gap-1.5 text-xs">
                <Link to="/inventory/items">
                  <Boxes className="size-3.5" /> Sang màn Nhập hàng
                </Link>
              </Button>
            }
          />
        }
        tableLayout={{
          headerBackground: true,
          rowBorder: true,
          headerBorder: true,
        }}
      >
        <Card className="border border-border shadow-xs">
          <CardHeader className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3.5">
            {/* Left: Search + Filters */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative w-64 lg:w-72">
                {isFetching || searchInput.trim() !== search ? (
                  <Loader2 className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 animate-spin text-primary" />
                ) : (
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                )}
                <Input
                  id="gpt-account-search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Tìm theo mã, email, mã đơn…"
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

              <Select value={typeId} onValueChange={setTypeId}>
                <SelectTrigger className="h-9 w-[190px] bg-background text-xs">
                  <SelectValue placeholder="Loại GPT" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>Tất cả loại</SelectItem>
                  <SelectItem value={UNCLASSIFIED}>Chưa phân loại</SelectItem>
                  {types.map((t) => (
                    <SelectItem key={t.id} value={String(t.id)}>
                      {t.name}
                      <span className="ml-1.5 text-[10px] text-muted-foreground">
                        {t.maxSlots} chỗ
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <label className="flex h-9 cursor-pointer items-center gap-2 rounded-md border border-border bg-background px-3 text-xs">
                <Switch size="sm" checked={freeOnly} onCheckedChange={setFreeOnly} />
                Chỉ tài khoản còn chỗ
              </label>

              {hasFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSearchInput('');
                    setTypeId(ALL);
                    setFreeOnly(false);
                  }}
                  className="h-9 px-2 text-xs text-muted-foreground hover:text-foreground"
                >
                  <X className="mr-1 size-3.5" /> Xoá lọc
                </Button>
              )}
            </div>

            {/* Right: Summary count + Action buttons */}
            <div className="flex items-center gap-2.5">
              {data && (
                <span className="text-xs text-muted-foreground">
                  {freeOnly ? (
                    <>
                      <strong className="text-foreground">{items.length}</strong> còn chỗ
                    </>
                  ) : (
                    <>
                      Tổng <strong className="text-foreground">{meta?.total ?? 0}</strong> tài khoản
                    </>
                  )}
                </span>
              )}

              <Button
                variant="outline"
                size="sm"
                className="h-9 px-2.5"
                onClick={() => refetch()}
                disabled={isFetching}
                aria-label="Làm mới"
              >
                <RefreshCw className={`size-3.5 ${isFetching ? 'animate-spin' : ''}`} />
              </Button>
              {canManageTypes && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 gap-1.5 text-xs"
                  onClick={() => setTypesOpen(true)}
                >
                  <Layers className="size-3.5" /> Loại GPT
                </Button>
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
                sizesDescription="tài khoản / trang"
                info={
                  freeOnly
                    ? `Trang ${pagination.pageIndex + 1}`
                    : '{from} - {to} / {count}'
                }
              />
            </CardFooter>
          )}
        </Card>
      </DataGrid>

      <GptTypesDialog open={typesOpen} onOpenChange={setTypesOpen} />
    </>
  );
}
