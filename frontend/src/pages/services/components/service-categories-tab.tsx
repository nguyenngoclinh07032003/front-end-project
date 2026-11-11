import { useState } from 'react';
import { useMinDelay } from '@/hooks/use-min-delay';
import type { CategoryListItem } from '@/schemas/service-category.schemas';
import {
  Ban,
  ChevronLeft,
  ChevronRight,
  Eye,
  MoreHorizontal,
  Pencil,
  Plus,
  RefreshCw,
  Search,
} from 'lucide-react';
import { parseApiError } from '@/lib/api-error';
import { usePermission } from '@/hooks/use-permission';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { servicesApi } from '../api/services.api';
import { useServiceCategoriesQuery } from '../api/services.queries';
import { CategoryBulkDialog } from '../category-bulk-dialog';
import { CategoryDetailsDialog } from '../category-details-dialog';
import { CategoryIcon } from '../category-icon';
import {
  ServiceEditor,
  StatusDialog,
  type ServiceAction,
} from '../service-management';

export function ServiceCategoriesTab() {
  const { canManageCategories, canReadCategories } = usePermission();
  const [search, setSearch] = useState('');
  const [detailId, setDetailId] = useState<string | number>();
  const [status, setStatus] = useState('all');
  const [selected, setSelected] = useState<Map<string, CategoryListItem>>(
    new Map(),
  );
  const [bulk, setBulk] = useState<{
    items: CategoryListItem[];
    active: boolean;
  }>();
  const [showSelection, setShowSelection] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('categories_show_selection');
      return saved !== null ? saved === 'true' : false;
    } catch {
      return false;
    }
  });

  function toggleShowSelection(value?: boolean) {
    setShowSelection((prev) => {
      const next = typeof value === 'boolean' ? value : !prev;
      try {
        localStorage.setItem('categories_show_selection', String(next));
      } catch {
        // ignore
      }
      return next;
    });
  }

  const toggle = (item: CategoryListItem, checked: boolean) =>
    setSelected((previous) => {
      const next = new Map(previous);
      if (checked) next.set(String(item.category_id), item);
      else next.delete(String(item.category_id));
      return next;
    });

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [action, setAction] = useState<ServiceAction>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const categories = useServiceCategoriesQuery(
    {
      page,
      limit: pageSize,
      search: search.trim() || undefined,
      is_active: status === 'all' ? undefined : status === 'active',
    },
    canReadCategories,
  );

  const { isTableLoading } = useMinDelay({
    isLoading: categories.isLoading,
    isFetching: categories.isFetching,
    hasData: Boolean(categories.data),
    options: {
      initialDelay: 800,
      subsequentDelay: 650,
    },
  });

  const items = categories.data?.items ?? [];
  const total = categories.data?.pagination.total ?? 0;
  const totalPages = Math.max(1, categories.data?.pagination.totalPages ?? 1);

  async function edit(item: CategoryListItem) {
    if (!canManageCategories) return;
    setLoading(true);
    setError('');
    try {
      const detail = await servicesApi.categoryDetail(item.category_id);
      setAction({
        kind: 'category',
        item: detail,
      });
    } catch (e) {
      setError(parseApiError(e).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                aria-label="Tìm loại dịch vụ"
                placeholder="Tìm tên loại dịch vụ…"
                className="w-72 max-w-full ps-9"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setSelected(new Map());
                  setPage(1);
                }}
              />
            </div>
            <Select
              value={status}
              onValueChange={(value) => {
                setStatus(value);
                setPage(1);
                setSelected(new Map());
              }}
            >
              <SelectTrigger
                aria-label="Trạng thái loại dịch vụ"
                className="w-64"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả trạng thái</SelectItem>
                <SelectItem value="active">Đang cung cấp</SelectItem>
                <SelectItem value="inactive">Ngừng cung cấp</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              disabled={isTableLoading}
              onClick={() => void categories.refetch()}
              title="Làm mới"
            >
              <RefreshCw
                className={`size-4 ${isTableLoading ? 'animate-spin' : ''}`}
              />
              Làm mới
            </Button>
            {canManageCategories && (
              <Button onClick={() => setAction({ kind: 'category' })}>
                <Plus className="size-4" />
                Thêm loại dịch vụ
              </Button>
            )}
          </div>
        </div>

        {canManageCategories && (showSelection || selected.size > 0) && (
          <div className="flex flex-wrap items-center gap-2 border-b p-3 text-sm">
            <span>Đã chọn {selected.size} loại dịch vụ</span>
            <Button
              size="sm"
              variant="outline"
              disabled={
                categories.isFetching ||
                !!categories.error ||
                items.length === 0
              }
              onClick={() =>
                setSelected(
                  new Map(
                    items.map((item) => [String(item.category_id), item]),
                  ),
                )
              }
            >
              Chọn tất cả trên trang ({items.length})
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={selected.size === 0}
              onClick={() => setSelected(new Map())}
            >
              Bỏ chọn
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={
                categories.isFetching ||
                !!categories.error ||
                selected.size === 0
              }
              onClick={() =>
                setBulk({
                  items: Array.from(selected.values()),
                  active: true,
                })
              }
            >
              Bật cung cấp
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={
                categories.isFetching ||
                !!categories.error ||
                selected.size === 0
              }
              onClick={() =>
                setBulk({
                  items: Array.from(selected.values()),
                  active: false,
                })
              }
            >
              Ngừng cung cấp
            </Button>
          </div>
        )}

        {(error || categories.error) && (
          <p role="alert" className="p-4 text-sm text-destructive">
            {error || parseApiError(categories.error).message}
          </p>
        )}

        <Table className="min-w-[600px] [&_th:not(:last-child)]:border-r [&_td:not(:last-child)]:border-r [&_th]:border-border [&_td]:border-border">
          <TableHeader className="bg-muted">
            <TableRow>
              {canManageCategories && (
                showSelection ? (
                  <TableHead className="w-14 text-center">
                    <div className="flex items-center justify-center gap-1">
                      <Checkbox
                        aria-label="Chọn tất cả loại dịch vụ trên trang"
                        disabled={
                          categories.isFetching ||
                          !!categories.error ||
                          items.length === 0
                        }
                        checked={
                          items.length > 0 &&
                          items.every((item) =>
                            selected.has(String(item.category_id)),
                          )
                            ? true
                            : items.some((item) =>
                                  selected.has(String(item.category_id)),
                                )
                              ? 'indeterminate'
                              : false
                        }
                        onCheckedChange={(checked) =>
                          setSelected((previous) => {
                            const next = new Map(previous);
                            items.forEach((item) => {
                              if (checked === true)
                                next.set(String(item.category_id), item);
                              else next.delete(String(item.category_id));
                            });
                            return next;
                          })
                        }
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-5 p-0 text-muted-foreground hover:text-foreground"
                        title="Ẩn cột tích chọn"
                        onClick={() => toggleShowSelection(false)}
                      >
                        <ChevronLeft className="size-3.5" />
                      </Button>
                    </div>
                  </TableHead>
                ) : (
                  <TableHead className="w-8 px-1 text-center">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-5 p-0 text-muted-foreground hover:text-foreground"
                      title="Hiện cột tích chọn"
                      onClick={() => toggleShowSelection(true)}
                    >
                      <ChevronRight className="size-3.5" />
                    </Button>
                  </TableHead>
                )
              )}
              {['Loại dịch vụ', 'Trạng thái', 'Cập nhật lúc'].map(
                (label) => (
                  <TableHead
                    key={label}
                    className="h-10 text-xs font-normal uppercase tracking-wider text-accent-foreground"
                  >
                    {label}
                  </TableHead>
                ),
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {categories.isPending ? (
              <TableRow>
                <TableCell
                  colSpan={canManageCategories ? 4 : 3}
                  className="py-12 text-center"
                >
                  Đang tải loại dịch vụ…
                </TableCell>
              </TableRow>
            ) : !categories.error && items.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={canManageCategories ? 4 : 3}
                  className="py-12 text-center text-muted-foreground"
                >
                  Không tìm thấy loại dịch vụ nào.
                </TableCell>
              </TableRow>
            ) : (
              items.map((item) => (
                <TableRow
                  key={item.category_id}
                  onClick={() => setDetailId(item.category_id)}
                  className="cursor-pointer hover:bg-muted/50 transition-colors"
                  data-state={
                    selected.has(String(item.category_id))
                      ? 'selected'
                      : undefined
                  }
                >
                  {canManageCategories && (
                    showSelection ? (
                      <TableCell className="text-center" onClick={(e) => e.stopPropagation()}>
                        <Checkbox
                          aria-label={`Chọn loại dịch vụ ${item.category_name}`}
                          disabled={categories.isFetching || !!categories.error}
                          checked={selected.has(String(item.category_id))}
                          onCheckedChange={(checked) =>
                            toggle(item, checked === true)
                          }
                        />
                      </TableCell>
                    ) : (
                      <TableCell
                        className="w-8 px-1 text-center"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleShowSelection(true);
                        }}
                        title="Nhấp để hiện cột chọn"
                      >
                        {selected.has(String(item.category_id)) && (
                          <div className="size-2 rounded-full bg-primary mx-auto" />
                        )}
                      </TableCell>
                    )
                  )}
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-3">
                      <CategoryIcon
                        name={item.type_icon || item.icon}
                        color={item.color_icon}
                      />
                      <span>{item.category_name}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      appearance="light"
                      variant={item.is_active ? 'success' : 'secondary'}
                    >
                      {item.is_active ? 'Đang cung cấp' : 'Ngừng cung cấp'}
                    </Badge>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                    {new Date(item.updated_at).toLocaleDateString('vi-VN')}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        {!categories.isPending && !categories.error && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t p-4 text-xs text-muted-foreground">
            <div className="flex flex-wrap items-center gap-3">
              <span>{total} loại dịch vụ</span>
              <label
                htmlFor="category-page-size"
                className="text-xs font-medium text-muted-foreground"
              >
                Số dòng trên mỗi trang
              </label>
              <Select
                value={String(pageSize)}
                onValueChange={(value) => {
                  setPageSize(Number(value));
                  setPage(1);
                }}
              >
                <SelectTrigger
                  id="category-page-size"
                  size="sm"
                  className="h-8 w-fit min-w-[70px]"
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
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Trước
              </Button>
              <span>
                Trang {page} / {totalPages}
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Sau
              </Button>
            </div>
          </div>
        )}
      </Card>

      {canManageCategories && bulk && (
        <CategoryBulkDialog
          items={bulk.items as any}
          active={bulk.active}
          onClose={() => setBulk(undefined)}
          onComplete={(ids) =>
            setSelected((previous) => {
              const next = new Map(previous);
              ids.forEach((id) => next.delete(id));
              return next;
            })
          }
        />
      )}

      {canReadCategories && detailId !== undefined && (
        <CategoryDetailsDialog
          id={detailId}
          onClose={() => setDetailId(undefined)}
          onEdit={() => {
            const cat = items.find((i) => i.category_id === detailId);
            if (cat) void edit(cat);
          }}
          onToggleStatus={() => {
            const cat = items.find((i) => i.category_id === detailId);
            if (cat) {
              setAction({
                kind: 'status',
                item: cat,
                category: true,
              });
            }
          }}
        />
      )}

      {canManageCategories && action?.kind === 'category' && (
        <ServiceEditor
          action={action}
          categories={items}
          onClose={() => setAction(undefined)}
        />
      )}

      {canManageCategories && action?.kind === 'status' && (
        <StatusDialog action={action} onClose={() => setAction(undefined)} />
      )}
    </>
  );
}
