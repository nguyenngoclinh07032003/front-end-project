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
import type { ServiceCategory } from './api/services-response';
import { servicesApi } from './api/services.api';
import { useServiceCategories } from './api/services.queries';
import { CategoryBulkDialog } from './category-bulk-dialog';
import {
  ServiceEditor,
  StatusDialog,
  type ServiceAction,
} from './service-management';

export function ServiceCategoriesPage() {
  const { isAdmin, hasRole } = useAuth();
  const allowed = isAdmin || hasRole('MANAGER');
  return (
    <Container width="fluid" className="flex flex-col gap-5 py-5">
      <Toolbar>
        <ToolbarHeading>
          <ToolbarPageTitle text="Loại dịch vụ" />
          <ToolbarDescription>
            Quản lý các loại dịch vụ và trạng thái cung cấp.
          </ToolbarDescription>
        </ToolbarHeading>
      </Toolbar>
      {allowed ? (
        <CategoriesTable />
      ) : (
        <p role="alert" className="text-sm text-destructive">
          Bạn chưa có quyền quản lý loại dịch vụ.
        </p>
      )}
    </Container>
  );
}
function CategoriesTable() {
  const categories = useServiceCategories(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [selected, setSelected] = useState<Map<string, ServiceCategory>>(
    new Map(),
  );
  const [bulk, setBulk] = useState<{
    items: ServiceCategory[];
    active: boolean;
  }>();
  const toggle = (item: ServiceCategory, checked: boolean) =>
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
  const filtered = useMemo(
    () =>
      (categories.data ?? []).filter(
        (item) =>
          (status === 'all' || item.is_active === (status === 'active')) &&
          item.category_name
            .toLocaleLowerCase('vi')
            .includes(search.trim().toLocaleLowerCase('vi')),
      ),
    [categories.data, search, status],
  );
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const visible = filtered.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );
  async function edit(item: ServiceCategory) {
    setLoading(true);
    setError('');
    try {
      setAction({
        kind: 'category',
        item: await servicesApi.categoryDetail(item.category_id),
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
              disabled={categories.isFetching}
              onClick={() => void categories.refetch()}
            >
              <RefreshCw
                className={`size-4 ${categories.isFetching ? 'animate-spin' : ''}`}
              />
              Làm mới
            </Button>
            <Button onClick={() => setAction({ kind: 'category' })}>
              <Plus className="size-4" />
              Thêm loại dịch vụ
            </Button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 border-b p-3 text-sm">
          <span>Đã chọn {selected.size} loại dịch vụ</span>
          <Button
            size="sm"
            variant="outline"
            disabled={
              categories.isFetching ||
              !!categories.error ||
              filtered.length === 0
            }
            onClick={() =>
              setSelected(
                new Map(
                  filtered.map((item) => [String(item.category_id), item]),
                ),
              )
            }
          >
            Chọn tất cả {filtered.length} kết quả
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
              categories.isFetching || !!categories.error || selected.size === 0
            }
            onClick={() =>
              setBulk({ items: Array.from(selected.values()), active: true })
            }
          >
            Bật cung cấp
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={
              categories.isFetching || !!categories.error || selected.size === 0
            }
            onClick={() =>
              setBulk({ items: Array.from(selected.values()), active: false })
            }
          >
            Ngừng cung cấp
          </Button>
        </div>
        {(error || categories.error) && (
          <p role="alert" className="p-4 text-sm text-destructive">
            {error || parseApiError(categories.error).message}
          </p>
        )}
        <Table className="min-w-[600px] [&_th:not(:last-child)]:border-r [&_td:not(:last-child)]:border-r [&_th]:border-border [&_td]:border-border">
          <TableHeader className="bg-muted">
            <TableRow>
              <TableHead className="w-12 text-center">
                <Checkbox
                  aria-label="Chọn tất cả loại dịch vụ trên trang"
                  disabled={
                    categories.isFetching ||
                    !!categories.error ||
                    visible.length === 0
                  }
                  checked={
                    visible.length > 0 &&
                    visible.every((item) =>
                      selected.has(String(item.category_id)),
                    )
                      ? true
                      : visible.some((item) =>
                            selected.has(String(item.category_id)),
                          )
                        ? 'indeterminate'
                        : false
                  }
                  onCheckedChange={(checked) =>
                    setSelected((previous) => {
                      const next = new Map(previous);
                      visible.forEach((item) => {
                        if (checked === true)
                          next.set(String(item.category_id), item);
                        else next.delete(String(item.category_id));
                      });
                      return next;
                    })
                  }
                />
              </TableHead>
              {['Loại dịch vụ', 'Trạng thái', 'Thao tác'].map((label) => (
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
            {categories.isPending ? (
              <TableRow>
                <TableCell colSpan={4} className="py-12 text-center">
                  Đang tải loại dịch vụ…
                </TableCell>
              </TableRow>
            ) : !categories.error && visible.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={4}
                  className="py-12 text-center text-muted-foreground"
                >
                  Không tìm thấy loại dịch vụ.
                </TableCell>
              </TableRow>
            ) : (
              visible.map((item) => (
                <TableRow
                  key={item.category_id}
                  data-state={
                    selected.has(String(item.category_id))
                      ? 'selected'
                      : undefined
                  }
                >
                  <TableCell className="text-center">
                    <Checkbox
                      aria-label={`Chọn loại dịch vụ ${item.category_name}`}
                      disabled={categories.isFetching || !!categories.error}
                      checked={selected.has(String(item.category_id))}
                      onCheckedChange={(checked) =>
                        toggle(item, checked === true)
                      }
                    />
                  </TableCell>
                  <TableCell className="font-medium">
                    {item.category_name}
                  </TableCell>
                  <TableCell>
                    <Badge
                      appearance="light"
                      variant={item.is_active ? 'success' : 'secondary'}
                    >
                      {item.is_active ? 'Đang cung cấp' : 'Ngừng cung cấp'}
                    </Badge>
                  </TableCell>
                  <TableCell className="w-[120px] text-center">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="size-8 p-0"
                          aria-label={`Thao tác cho ${item.category_name}`}
                        >
                          <MoreHorizontal className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          disabled={loading}
                          onClick={() => void edit(item)}
                        >
                          <Pencil className="size-3.5" />
                          Sửa
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          disabled={loading}
                          onClick={() =>
                            setAction({ kind: 'status', item, category: true })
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
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        {!categories.isPending && !categories.error && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t p-4 text-xs text-muted-foreground">
            <div className="flex flex-wrap items-center gap-3">
              <span>{filtered.length} loại dịch vụ</span>
              <label htmlFor="category-page-size">Số dòng trên mỗi trang</label>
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
                disabled={currentPage <= 1}
                onClick={() => setPage(currentPage - 1)}
              >
                Trước
              </Button>
              <span>
                Trang {currentPage} / {totalPages}
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={currentPage >= totalPages}
                onClick={() => setPage(currentPage + 1)}
              >
                Sau
              </Button>
            </div>
          </div>
        )}
      </Card>
      {bulk && (
        <CategoryBulkDialog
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
      {action?.kind === 'category' && (
        <ServiceEditor
          action={action}
          categories={categories.data ?? []}
          onClose={() => setAction(undefined)}
        />
      )}{' '}
      {action?.kind === 'status' && (
        <StatusDialog action={action} onClose={() => setAction(undefined)} />
      )}
    </>
  );
}
