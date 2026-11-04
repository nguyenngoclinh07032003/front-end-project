import { useMemo, useState } from 'react';
import { useAuth } from '@/auth/context/auth-context';
import {
  Toolbar,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/partials/common/toolbar';
import { Ban, Pencil, Plus, RefreshCw, Search } from 'lucide-react';
import { parseApiError } from '@/lib/api-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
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
import { useServices } from './api/services.queries';

const currency = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
});

export function ServicesPage() {
  const { isAdmin } = useAuth();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const services = useServices();
  const categories = useMemo(
    () =>
      Array.from(
        new Map(
          (services.data ?? []).map((item) => [
            String(item.category_id),
            item.category_name,
          ]),
        ).entries(),
      ),
    [services.data],
  );
  const filtered = useMemo(
    () =>
      (services.data ?? []).filter((item) => {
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
    [services.data, category, search],
  );
  const managementAllowed = isAdmin;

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
      {managementAllowed && (
        <p className="rounded-lg border border-border bg-muted/30 p-4 text-sm text-muted-foreground">
          Các thao tác thêm, sửa và ngừng cung cấp dịch vụ chưa khả dụng.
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
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="w-72 max-w-full ps-9"
              />
            </div>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger aria-label="Nhóm dịch vụ" className="w-64">
                <SelectValue placeholder="Tất cả nhóm dịch vụ" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả nhóm dịch vụ</SelectItem>
                {categories.map(([id, name]) => (
                  <SelectItem key={id} value={id}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex gap-2">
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
              <Button disabled title="Chức năng chưa khả dụng">
                <Plus className="size-4" />
                Thêm dịch vụ
              </Button>
            )}
          </div>
        </div>
        {services.error ? (
          <p role="alert" className="p-6 text-sm text-destructive">
            {parseApiError(services.error).message}
          </p>
        ) : (
          <>
            <Table className="min-w-[800px]">
              <TableHeader>
                <TableRow>
                  {[
                    'Dịch vụ',
                    'Nhóm dịch vụ',
                    'Giá cơ bản',
                    'Trạng thái',
                    ...(managementAllowed ? ['Thao tác'] : []),
                  ].map((label) => (
                    <TableHead
                      key={label}
                      className="text-xs font-semibold uppercase"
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
                      colSpan={managementAllowed ? 5 : 4}
                      className="py-12 text-center"
                    >
                      Đang tải dịch vụ…
                    </TableCell>
                  </TableRow>
                ) : filtered.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={managementAllowed ? 5 : 4}
                      className="py-12 text-center text-muted-foreground"
                    >
                      Không tìm thấy dịch vụ.
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map((item) => (
                    <TableRow key={item.service_id}>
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
                          variant={item.is_active ? 'success' : 'secondary'}
                          appearance="light"
                        >
                          {item.is_active ? 'Đang cung cấp' : 'Ngừng cung cấp'}
                        </Badge>
                      </TableCell>
                      {managementAllowed && (
                        <TableCell>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              disabled
                              title="Chức năng chưa khả dụng"
                            >
                              <Pencil className="size-3.5" />
                              Sửa
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled
                              title="Chức năng chưa khả dụng"
                            >
                              <Ban className="size-3.5" />
                              Ngừng cung cấp
                            </Button>
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
            {!services.isPending && (
              <div className="border-t p-4 text-xs text-muted-foreground">
                {filtered.length} dịch vụ
              </div>
            )}
          </>
        )}
      </Card>
    </Container>
  );
}
