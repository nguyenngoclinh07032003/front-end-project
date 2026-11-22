import { useState } from 'react';
import { useMinDelay } from '@/hooks/use-min-delay';
import type { AdminServiceListItem } from '@/schemas/service.schemas';
import {
  Ban,
  CheckCircle2,
  CheckSquare,
  ChevronLeft,
  Download,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Upload,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
import { usePermission } from '@/hooks/use-permission';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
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
import { downloadServicesExcel, servicesApi } from '../api/services.api';
import {
  useServiceCategoryOptionsQuery,
  useServicesQuery,
} from '../api/services.queries';
import { ServiceBulkDialog } from '../service-bulk-dialog';
import { ServiceDetailsDialog } from '../service-details-dialog';
import { ServiceImportDialog } from '../service-import-dialog';
import {
  ServiceEditor,
  StatusDialog,
  type ServiceAction,
} from '../service-management';

const currency = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
});

export function ServicesTab() {
  const {
    canManageServices: managementAllowed,
    canReadServices,
    canReadCategories,
  } = usePermission();
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selected, setSelected] = useState<Map<string, AdminServiceListItem>>(
    new Map(),
  );
  const [selectingAll, setSelectingAll] = useState(false);
  const [bulk, setBulk] = useState<{
    items: AdminServiceListItem[];
    active: boolean;
  }>();
  const [isExporting, setIsExporting] = useState(false);
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [showSelection, setShowSelection] = useState<boolean>(false);

  function toggleShowSelection(value?: boolean) {
    setShowSelection((prev) => {
      const next = typeof value === 'boolean' ? value : !prev;
      if (!next) setSelected(new Map());
      return next;
    });
  }

  const handleToggleSelectAll = () => {
    if (!showSelection) {
      setShowSelection(true);
      setSelected(new Map(items.map((item) => [String(item.service_id), item])));
    } else {
      setSelected(new Map());
      setShowSelection(false);
    }
  };

  function toggleItem(item: AdminServiceListItem, checked: boolean) {
    setSelected((previous) => {
      const next = new Map(previous);
      if (checked) next.set(String(item.service_id), item);
      else next.delete(String(item.service_id));
      return next;
    });
  }

  async function selectAllMatches() {
    if (!managementAllowed) return;
    setSelectingAll(true);
    setDetailError('');
    try {
      const next = new Map<string, AdminServiceListItem>();
      for (let current = 1; ; current++) {
        const result = await servicesApi.adminList({
          page: current,
          limit: 100,
          search: search.trim() || undefined,
          category_id: category === 'all' ? undefined : category,
          is_active: status === 'all' ? undefined : status === 'active',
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
  const [detailError, setDetailError] = useState('');

  const services = useServicesQuery(
    {
      page,
      limit: pageSize,
      search: search.trim() || undefined,
      category_id: category === 'all' ? undefined : category,
      is_active: status === 'all' ? undefined : status === 'active',
    },
    canReadServices,
  );

  const { isTableLoading } = useMinDelay({
    isLoading: services.isLoading,
    isFetching: services.isFetching,
    hasData: Boolean(services.data),
    options: {
      initialDelay: 800,
      subsequentDelay: 650,
    },
  });

  const categoriesQuery = useServiceCategoryOptionsQuery(canReadCategories);

  async function editService(item: AdminServiceListItem) {
    if (!managementAllowed) return;
    setDetailError('');
    try {
      const fullDetail = await servicesApi.detail(item.service_id);
      setAction({
        kind: 'service',
        item: fullDetail,
      });
    } catch (error) {
      setDetailError(parseApiError(error).message);
    }
  }

  async function handleExportExcel() {
    if (!managementAllowed) return;
    setIsExporting(true);
    try {
      await downloadServicesExcel();
      toast.success('Đã tải xuống file Excel danh sách dịch vụ');
    } catch (error) {
      toast.error(parseApiError(error).message);
    } finally {
      setIsExporting(false);
    }
  }

  const items = services.data?.items ?? [];
  const total = services.data?.pagination.total ?? 0;
  const totalPages = Math.max(1, services.data?.pagination.totalPages ?? 1);

  return (
    <>
      {(detailError || (canReadCategories && categoriesQuery.error)) && (
        <p role="alert" className="text-sm text-destructive">
          {detailError || parseApiError(categoriesQuery.error).message}
        </p>
      )}

      <Card className="overflow-hidden">
        {/* Thanh công cụ tìm kiếm và các nút tác vụ */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                aria-label="Tìm dịch vụ"
                placeholder="Tìm tên dịch vụ…"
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
              disabled={selectingAll || !canReadCategories}
              value={category}
              onValueChange={(value) => {
                setCategory(value);
                setSelected(new Map());
                setPage(1);
              }}
            >
              <SelectTrigger aria-label="Loại dịch vụ" className="w-64">
                <SelectValue placeholder="Tất cả loại dịch vụ" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả loại dịch vụ</SelectItem>
                {(categoriesQuery.data ?? []).map((cat) => (
                  <SelectItem
                    key={cat.category_id}
                    value={String(cat.category_id)}
                  >
                    {cat.category_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={status}
              disabled={selectingAll}
              onValueChange={(value) => {
                setStatus(value);
                setPage(1);
                setSelected(new Map());
              }}
            >
              <SelectTrigger aria-label="Trạng thái dịch vụ" className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả trạng thái</SelectItem>
                <SelectItem value="active">Đang bật</SelectItem>
                <SelectItem value="inactive">Đã ngừng cung cấp</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {managementAllowed && (
              <Button
                variant={showSelection ? 'secondary' : 'outline'}
                onClick={handleToggleSelectAll}
                disabled={isTableLoading || items.length === 0}
                title={
                  showSelection
                    ? 'Bỏ chọn tất cả và ẩn cột tích'
                    : 'Chọn tất cả dịch vụ trên trang để hiện cột tích'
                }
              >
                {showSelection ? (
                  <>
                    <X className="size-4" />
                    Bỏ chọn tất cả
                  </>
                ) : (
                  <>
                    <CheckSquare className="size-4" />
                    Chọn tất cả
                  </>
                )}
              </Button>
            )}

            <Button
              variant="outline"
              onClick={() => void services.refetch()}
              disabled={isTableLoading}
              title="Làm mới"
            >
              <RefreshCw
                className={`size-4 ${isTableLoading ? 'animate-spin' : ''}`}
              />
              Làm mới
            </Button>

            <Button
              variant="outline"
              onClick={handleExportExcel}
              disabled={isExporting || services.isFetching}
            >
              <Download className="size-4" />
              {isExporting ? 'Đang xuất…' : 'Xuất Excel'}
            </Button>

            {managementAllowed && (
              <>
                <Button
                  variant="outline"
                  onClick={() => setShowImportDialog(true)}
                  disabled={services.isFetching}
                >
                  <Upload className="size-4" />
                  Nhập Excel
                </Button>

                <Button
                  disabled={
                    categoriesQuery.isPending || Boolean(categoriesQuery.error)
                  }
                  onClick={() => setAction({ kind: 'service' })}
                >
                  <Plus className="size-4" />
                  Thêm dịch vụ
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Floating Action Bar */}
        {managementAllowed && showSelection && selected.size > 0 && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 sm:gap-3 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-full border border-border bg-card/95 backdrop-blur-md shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-200">
            <div className="flex items-center gap-2 pe-2.5 sm:pe-3 border-e border-border">
              <span className="flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground font-bold text-xs shrink-0">
                {selected.size}
              </span>
              <span className="text-xs font-semibold text-foreground whitespace-nowrap">
                Đã chọn
              </span>
              {total > selected.size && (
                <button
                  type="button"
                  disabled={selectingAll || services.isFetching}
                  onClick={() => void selectAllMatches()}
                  className="text-[11px] text-primary underline underline-offset-2 hover:text-primary/80 cursor-pointer disabled:opacity-50 whitespace-nowrap ms-0.5"
                  title="Chọn toàn bộ dịch vụ trên tất cả các trang"
                >
                  {selectingAll ? (
                    <span className="inline-flex items-center gap-1">
                      <Loader2 className="size-3 animate-spin" />
                      Đang chọn…
                    </span>
                  ) : (
                    `(Chọn tất cả ${total})`
                  )}
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <Button
                size="sm"
                variant="outline"
                disabled={selectingAll || selected.size === 0}
                onClick={() =>
                  setBulk({ items: Array.from(selected.values()), active: true })
                }
                className="h-8 text-xs text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 border-emerald-500/30"
              >
                <CheckCircle2 className="size-3.5 me-1.5" />
                Bật cung cấp
              </Button>

              <Button
                size="sm"
                variant="outline"
                disabled={selectingAll || selected.size === 0}
                onClick={() =>
                  setBulk({ items: Array.from(selected.values()), active: false })
                }
                className="h-8 text-xs text-destructive hover:bg-destructive/10 border-destructive/30"
              >
                <Ban className="size-3.5 me-1.5" />
                Ngừng cung cấp
              </Button>

              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setSelected(new Map());
                  setShowSelection(false);
                }}
                className="h-8 text-xs text-muted-foreground hover:text-foreground ms-1"
                title="Bỏ chọn tất cả và ẩn cột tích"
              >
                <X className="size-3.5 me-1" />
                Bỏ chọn
              </Button>
            </div>
          </div>
        )}

        {/* Bảng dữ liệu dịch vụ */}
        {services.error ? (
          <p role="alert" className="p-6 text-sm text-destructive">
            {parseApiError(services.error).message}
          </p>
        ) : (
          <>
            <Table className="min-w-[800px] [&_th:not(:last-child)]:border-r [&_td:not(:last-child)]:border-r [&_th]:border-border [&_td]:border-border">
              <TableHeader className="bg-muted">
                <TableRow>
                  {managementAllowed && showSelection && (
                    <TableHead className="w-14 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <Checkbox
                          aria-label="Chọn tất cả dịch vụ trên trang"
                          disabled={
                            selectingAll ||
                            services.isFetching ||
                            items.length === 0
                          }
                          checked={
                            items.length > 0 &&
                            items.every((item) =>
                              selected.has(String(item.service_id)),
                            )
                              ? true
                              : items.some((item) =>
                                    selected.has(String(item.service_id)),
                                  )
                                ? 'indeterminate'
                                : false
                          }
                          onCheckedChange={(checked) => {
                            setSelected((previous) => {
                              const next = new Map(previous);
                              items.forEach((item) => {
                                if (checked === true)
                                  next.set(String(item.service_id), item);
                                else next.delete(String(item.service_id));
                              });
                              return next;
                            });
                          }}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-5 p-0 text-muted-foreground hover:text-foreground"
                          title="Ẩn cột tích chọn"
                          onClick={() => {
                            setSelected(new Map());
                            toggleShowSelection(false);
                          }}
                        >
                          <ChevronLeft className="size-3.5" />
                        </Button>
                      </div>
                    </TableHead>
                  )}
                  {[
                    'Dịch vụ',
                    'Loại dịch vụ',
                    'Giá cơ bản',
                    'Bảo hành',
                    'Trạng thái',
                    'Cập nhật lúc',
                  ].map((label) => (
                    <TableHead
                      key={label}
                      className="h-10 text-xs font-normal uppercase tracking-wider text-accent-foreground"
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
                      colSpan={managementAllowed && showSelection ? 7 : 6}
                      className="py-12 text-center"
                    >
                      Đang tải dịch vụ…
                    </TableCell>
                  </TableRow>
                ) : items.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={managementAllowed && showSelection ? 7 : 6}
                      className="py-12 text-center text-muted-foreground"
                    >
                      Không tìm thấy dịch vụ nào.
                    </TableCell>
                  </TableRow>
                ) : (
                  items.map((item) => (
                    <TableRow
                      key={item.service_id}
                      onClick={() => setDetailId(item.service_id)}
                      className="cursor-pointer hover:bg-muted/50 transition-colors"
                      data-state={
                        selected.has(String(item.service_id))
                          ? 'selected'
                          : undefined
                      }
                    >
                      {managementAllowed && showSelection && (
                        <TableCell className="text-center" onClick={(e) => e.stopPropagation()}>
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
                      </TableCell>
                      <TableCell className="text-sm">
                        <span
                          className={
                            item.category.is_active === false
                              ? 'line-through text-muted-foreground'
                              : ''
                          }
                        >
                          {item.category.category_name}
                        </span>
                        {item.category.is_active === false && (
                          <span className="ms-1.5 text-xs text-destructive">
                            (Đã tắt)
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap font-medium">
                        {currency.format(Number(item.base_price))}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-xs">
                        {item.warranty_days ? (
                          <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/30 font-medium">
                            {item.warranty_days} ngày
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="bg-muted text-muted-foreground border-border">
                            Không bảo hành
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            item.is_active && item.category.is_active !== false
                              ? 'success'
                              : 'secondary'
                          }
                          appearance="light"
                        >
                          {item.is_active
                            ? item.category.is_active === false
                              ? 'Loại dịch vụ đã ngừng'
                              : 'Đang cung cấp'
                            : 'Ngừng cung cấp'}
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

            {!services.isPending && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t p-4 text-xs text-muted-foreground">
                <div className="flex flex-wrap items-center gap-3">
                  <span>{total} dịch vụ</span>
                  <label
                    htmlFor="services-page-size"
                    className="text-xs font-medium text-muted-foreground"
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
              </div>
            )}
          </>
        )}
      </Card>

      {managementAllowed && bulk && (
        <ServiceBulkDialog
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

      {canReadServices && detailId !== undefined && (
        <ServiceDetailsDialog
          id={detailId}
          onClose={() => setDetailId(undefined)}
          onEdit={() => {
            const svc = items.find((i) => i.service_id === detailId);
            if (svc) void editService(svc);
          }}
          onToggleStatus={() => {
            const svc = items.find((i) => i.service_id === detailId);
            if (svc) {
              setAction({
                kind: 'status',
                item: svc,
                category: false,
              });
            }
          }}
        />
      )}

      {managementAllowed && action?.kind === 'service' && (
        <ServiceEditor
          action={action}
          categories={(categoriesQuery.data ?? []).filter(
            (category) => category.is_active,
          )}
          onClose={() => setAction(undefined)}
        />
      )}

      {managementAllowed && action?.kind === 'status' && (
        <StatusDialog action={action} onClose={() => setAction(undefined)} />
      )}

      {managementAllowed && showImportDialog && (
        <ServiceImportDialog onClose={() => setShowImportDialog(false)} />
      )}
    </>
  );
}
