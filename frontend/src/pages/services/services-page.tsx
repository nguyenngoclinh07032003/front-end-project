import { useMemo, useState } from 'react';
import { useAuth } from '@/auth/context/auth-context';
import {
  Toolbar,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/partials/common/toolbar';
import {
  Ban,
  Eye,
  MoreHorizontal,
  Pencil,
  Plus,
  RefreshCw,
  Search,
} from 'lucide-react';
import { parseApiError } from '@/lib/api-error';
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
import { Container } from '@/components/common/container';
import type { ServiceItem } from './api/services-response';
import { servicesApi } from './api/services.api';
import { useServiceCategories, useServices } from './api/services.queries';
import { ServiceBulkDialog } from './service-bulk-dialog';
import { ServiceDetailsDialog } from './service-details-dialog';
import {
  CategoryManager,
  ServiceEditor,
  StatusDialog,
  type ServiceAction,
} from './service-management';

const currency = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
});

export function ServicesPage() {
  const { isAdmin, hasRole } = useAuth();
  const managementAllowed = isAdmin || hasRole('MANAGER');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selected, setSelected] = useState<Map<string, ServiceItem>>(new Map());
  const [selectingAll, setSelectingAll] = useState(false);
  const [bulk, setBulk] = useState<{ items: ServiceItem[]; active: boolean }>();
  function toggleItem(item: ServiceItem, checked: boolean) {
    setSelected((previous) => {
      const next = new Map(previous);
      if (checked) next.set(String(item.service_id), item);
      else next.delete(String(item.service_id));
      return next;
    });
  }
  async function selectAllMatches() {
    setSelectingAll(true);
    setDetailError('');
    try {
      const next = new Map<string, ServiceItem>();
      for (let current = 1; ; current++) {
        const result = await servicesApi.adminList(current, {
          search: search.trim() || undefined,
          category_id: category === 'all' ? undefined : category,
        });
        result.items.forEach((item) => next.set(String(item.service_id), item));
        if (current >= result.pagination.totalPages) break;
      }
      setSelected(next);
    } catch (error) {
      setDetailError(parseApiError(error).message);
    } finally {
      setSelectingAll(false);
    }
  }
  const [action, setAction] = useState<ServiceAction>();
  const [detailId, setDetailId] = useState<string | number>();
  const [showCategories, setShowCategories] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const services = useServices(
    managementAllowed,
    page,
    {
      search: search.trim() || undefined,
      category_id: category === 'all' ? undefined : category,
    },
    pageSize,
  );
  const categoryQuery = useServiceCategories(managementAllowed);
  async function editService(item: ServiceItem) {
    setDetailLoading(true);
    setDetailError('');
    try {
      setAction({
        kind: 'service',
        item: await servicesApi.detail(item.service_id),
      });
    } catch (error) {
      setDetailError(parseApiError(error).message);
    } finally {
      setDetailLoading(false);
    }
  }
  const categories = useMemo(
    () =>
      Array.from(
        new Map(
          (services.data?.items ?? []).map((item) => [
            String(item.category_id),
            item.category_name,
          ]),
        ).entries(),
      ),
    [services.data],
  );
  const filtered = useMemo(
    () =>
      (services.data?.items ?? []).filter((item) => {
        if (managementAllowed) return true;
        const matchesCategory =
          category === 'all' || String(item.category_id) === category;
        const term = search.trim().toLocaleLowerCase('vi');
        return (
          matchesCategory &&
          (!term ||
            [
              item.service_name,
              item.description ?? '',
              item.category_name,
            ].some((value) => value.toLocaleLowerCase('vi').includes(term)))
        );
      }),
    [services.data, category, search, managementAllowed],
  );

  const total = managementAllowed
    ? (services.data?.pagination.total ?? 0)
    : filtered.length;
  const totalPages = managementAllowed
    ? Math.max(1, services.data?.pagination.totalPages ?? 1)
    : Math.max(1, Math.ceil(total / pageSize));
  const visibleItems = managementAllowed
    ? filtered
    : filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <Container width="fluid" className="flex flex-col gap-5 py-5">
      <Toolbar>
        <ToolbarHeading>
          <ToolbarPageTitle text="Danh mục Dịch vụ" />
          <ToolbarDescription>
            Xem danh mục dịch vụ, nhóm dịch vụ và giá cơ bản.
          </ToolbarDescription>
        </ToolbarHeading>
      </Toolbar>
      {(detailError || (managementAllowed && categoryQuery.error)) && (
        <p role="alert" className="text-sm text-destructive">
          {detailError || parseApiError(categoryQuery.error).message}
        </p>
      )}
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                aria-label="Tìm dịch vụ"
                placeholder="Tìm tên dịch vụ hoặc mô tả…"
                disabled={selectingAll}
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setSelected(new Map());
                  setPage(1);
                }}
                className="w-72 max-w-full ps-9"
              />
            </div>
            <Select
              disabled={selectingAll}
              value={category}
              onValueChange={(value) => {
                setCategory(value);
                setSelected(new Map());
                setPage(1);
              }}
            >
              <SelectTrigger aria-label="Nhóm dịch vụ" className="w-64">
                <SelectValue placeholder="Tất cả nhóm dịch vụ" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả nhóm dịch vụ</SelectItem>
                {(managementAllowed
                  ? (categoryQuery.data ?? []).map((item) => [
                      String(item.category_id),
                      item.category_name,
                    ])
                  : categories
                ).map(([id, name]) => (
                  <SelectItem key={id} value={id}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-wrap gap-2">
            {managementAllowed && (
              <Button variant="outline" onClick={() => setShowCategories(true)}>
                Quản lý nhóm dịch vụ
              </Button>
            )}
            <Button
              variant="outline"
              onClick={() => void services.refetch()}
              disabled={services.isFetching}
            >
              <RefreshCw
                className={`size-4 ${services.isFetching ? 'animate-spin' : ''}`}
              />
              Làm mới
            </Button>
            {managementAllowed && (
              <Button
                disabled={
                  categoryQuery.isPending || Boolean(categoryQuery.error)
                }
                onClick={() => setAction({ kind: 'service' })}
              >
                <Plus className="size-4" />
                Thêm dịch vụ
              </Button>
            )}
          </div>
        </div>
        {managementAllowed && (
          <div className="flex flex-wrap items-center gap-2 border-b p-3 text-sm">
            <span>Đã chọn {selected.size} dịch vụ</span>
            <Button
              size="sm"
              variant="outline"
              disabled={
                selectingAll ||
                services.isFetching ||
                !services.data?.pagination.total
              }
              onClick={() => void selectAllMatches()}
            >
              {selectingAll
                ? 'Đang chọn…'
                : `Chọn tất cả ${services.data?.pagination.total ?? 0} kết quả`}
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={selectingAll || selected.size === 0}
              onClick={() => setSelected(new Map())}
            >
              Bỏ chọn
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={selectingAll || selected.size === 0}
              onClick={() =>
                setBulk({ items: Array.from(selected.values()), active: true })
              }
            >
              Bật cung cấp
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={selectingAll || selected.size === 0}
              onClick={() =>
                setBulk({ items: Array.from(selected.values()), active: false })
              }
            >
              Ngừng cung cấp
            </Button>
          </div>
        )}
        {services.error ? (
          <p role="alert" className="p-6 text-sm text-destructive">
            {parseApiError(services.error).message}
          </p>
        ) : (
          <>
            <Table className="min-w-[800px] [&_th:not(:last-child)]:border-r [&_td:not(:last-child)]:border-r [&_th]:border-border [&_td]:border-border">
              <TableHeader className="bg-muted">
                <TableRow>
                  {managementAllowed && (
                    <TableHead className="w-12 text-center">
                      <Checkbox
                        aria-label="Chọn tất cả dịch vụ trên trang"
                        disabled={
                          selectingAll ||
                          services.isFetching ||
                          filtered.length === 0
                        }
                        checked={
                          filtered.length > 0 &&
                          filtered.every((item) =>
                            selected.has(String(item.service_id)),
                          )
                            ? true
                            : filtered.some((item) =>
                                  selected.has(String(item.service_id)),
                                )
                              ? 'indeterminate'
                              : false
                        }
                        onCheckedChange={(checked) => {
                          setSelected((previous) => {
                            const next = new Map(previous);
                            filtered.forEach((item) => {
                              if (checked === true)
                                next.set(String(item.service_id), item);
                              else next.delete(String(item.service_id));
                            });
                            return next;
                          });
                        }}
                      />
                    </TableHead>
                  )}
                  {[
                    'Dịch vụ',
                    'Nhóm dịch vụ',
                    'Giá cơ bản',
                    'Trạng thái',
                    ...(managementAllowed ? ['Thao tác'] : []),
                  ].map((label) => (
                    <TableHead
                      key={label}
                      className={`h-10 text-xs font-normal uppercase tracking-wider text-accent-foreground${label === 'Thao tác' ? ' text-center' : ''}`}
                    >
                      {label}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {services.isPending ? (
                  <TableRow>
                    <TableCell
                      colSpan={managementAllowed ? 6 : 4}
                      className="py-12 text-center"
                    >
                      Đang tải dịch vụ…
                    </TableCell>
                  </TableRow>
                ) : filtered.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={managementAllowed ? 6 : 4}
                      className="py-12 text-center text-muted-foreground"
                    >
                      Không tìm thấy dịch vụ.
                    </TableCell>
                  </TableRow>
                ) : (
                  visibleItems.map((item) => (
                    <TableRow
                      key={item.service_id}
                      data-state={
                        selected.has(String(item.service_id))
                          ? 'selected'
                          : undefined
                      }
                    >
                      {managementAllowed && (
                        <TableCell className="text-center">
                          <Checkbox
                            aria-label={`Chọn dịch vụ ${item.service_name}`}
                            disabled={selectingAll || services.isFetching}
                            checked={selected.has(String(item.service_id))}
                            onCheckedChange={(checked) =>
                              toggleItem(item, checked === true)
                            }
                          />
                        </TableCell>
                      )}
                      <TableCell className="max-w-lg">
                        <p className="font-medium">{item.service_name}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {item.description}
                        </p>
                      </TableCell>
                      <TableCell className="text-sm">
                        {item.category_name}
                      </TableCell>
                      <TableCell className="whitespace-nowrap font-medium">
                        {currency.format(Number(item.base_price))}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            item.is_active === true &&
                            item.category_is_active !== false
                              ? 'success'
                              : 'secondary'
                          }
                          appearance="light"
                        >
                          {item.is_active === undefined
                            ? 'Chưa có thông tin'
                            : item.is_active
                              ? item.category_is_active === false
                                ? 'Nhóm dịch vụ đã ngừng cung cấp'
                                : 'Đang cung cấp'
                              : 'Ngừng cung cấp'}
                        </Badge>
                        {item.category_is_active === false && (
                          <p className="mt-1 text-xs text-muted-foreground">
                            {item.is_active
                              ? 'Dịch vụ vẫn bật, đang ẩn khỏi danh mục công khai.'
                              : 'Nhóm dịch vụ cũng đã ngừng cung cấp.'}
                          </p>
                        )}
                      </TableCell>
                      {managementAllowed && (
                        <TableCell className="text-center">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                className="size-8 p-0"
                                aria-label={`Thao tác cho ${item.service_name}`}
                              >
                                <MoreHorizontal className="size-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={() => setDetailId(item.service_id)}
                              >
                                <Eye className="size-3.5" />
                                Xem chi tiết
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                disabled={detailLoading}
                                onClick={() => void editService(item)}
                              >
                                <Pencil className="size-3.5" />
                                Sửa
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                disabled={detailLoading}
                                onClick={() =>
                                  setAction({
                                    kind: 'status',
                                    item,
                                    category: false,
                                  })
                                }
                              >
                                <Ban className="size-3.5" />
                                {item.is_active
                                  ? 'Ngừng cung cấp'
                                  : 'Cung cấp trở lại'}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      )}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
            {!services.isPending && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t p-4 text-xs text-muted-foreground">
                <div className="flex flex-wrap items-center gap-3">
                  <span>{total} dịch vụ</span>
                  <label
                    htmlFor="services-page-size"
                    className="text-xs font-medium sm:text-sm"
                  >
                    Số dòng trên mỗi trang
                  </label>
                  <Select
                    value={String(pageSize)}
                    disabled={services.isFetching || selectingAll}
                    onValueChange={(value) => {
                      setPageSize(Number(value));
                      setPage(1);
                    }}
                  >
                    <SelectTrigger
                      id="services-page-size"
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
                {
                  <div className="flex items-center gap-3">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={page <= 1 || services.isFetching}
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
                      disabled={services.isFetching || page >= totalPages}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      Sau
                    </Button>
                  </div>
                }
              </div>
            )}
          </>
        )}
      </Card>
      {managementAllowed && bulk && (
        <ServiceBulkDialog
          items={bulk.items}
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
      {managementAllowed && detailId !== undefined && (
        <ServiceDetailsDialog
          id={detailId}
          onClose={() => setDetailId(undefined)}
        />
      )}
      {managementAllowed && action?.kind === 'service' && (
        <ServiceEditor
          action={action}
          categories={categoryQuery.data ?? []}
          onClose={() => setAction(undefined)}
        />
      )}
      {managementAllowed && action?.kind === 'status' && (
        <StatusDialog action={action} onClose={() => setAction(undefined)} />
      )}
      {managementAllowed && showCategories && (
        <CategoryManager onClose={() => setShowCategories(false)} />
      )}
    </Container>
  );
}
