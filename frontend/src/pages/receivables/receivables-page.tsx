import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import {
  PhoneCall,
  Eye,
  CheckCircle2,
  AlertCircle,
  User,
  Phone,
  ChevronsLeft,
  ChevronLeft,
  ChevronRight,
  ChevronsRight,
} from 'lucide-react';
import { Container } from '@/components/common/container';
import {
  Toolbar,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/partials/common/toolbar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useReceivables } from './api/receivables.queries';
import { ReceivablesToolbar } from './components/receivables-toolbar';
import { ReceivableDetailDialog } from './components/receivable-detail-dialog';
import { ReceivableFollowUpDialog } from './components/receivable-follow-up-dialog';
import type {
  ReceivableItem,
  ReceivableStatus,
} from './types/receivable.types';

const formatCurrency = (amount: number | string | null | undefined) => {
  if (amount == null || amount === '') return '0 ₫';
  const num = typeof amount === 'number' ? amount : Number(amount);
  if (isNaN(num)) return '0 ₫';
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(num);
};

export function ReceivablesPage({ embedded = false }: { embedded?: boolean } = {}) {
  const [searchParams, setSearchParams] = useSearchParams();

  const searchParam = searchParams.get('search') || '';
  const statusParam = (searchParams.get('status') as ReceivableStatus | 'ALL') || 'ALL';
  const overdueParam = (searchParams.get('overdue') as 'all' | 'overdue' | 'not_overdue') || 'all';
  const pageParam = Math.max(1, Number(searchParams.get('page')) || 1);
  const limitParam = Math.max(1, Number(searchParams.get('limit')) || 15);

  const [searchInput, setSearchInput] = useState(searchParam);

  // Sync search input with URL
  useEffect(() => {
    setSearchInput(searchParam);
  }, [searchParam]);

  // Debounce search query 400ms
  useEffect(() => {
    const handler = setTimeout(() => {
      const trimmed = searchInput.trim();
      if (trimmed !== searchParam) {
        setSearchParams((prev) => {
          const next = new URLSearchParams(prev);
          if (trimmed) {
            next.set('search', trimmed);
          } else {
            next.delete('search');
          }
          next.set('page', '1');
          return next;
        }, { replace: true });
      }
    }, 400);

    return () => clearTimeout(handler);
  }, [searchInput, searchParam, setSearchParams]);

  // Update URL search params helper
  const updateFilter = (updates: Record<string, string | null>) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      Object.entries(updates).forEach(([key, value]) => {
        if (value === null || value === '' || value === 'ALL' || value === 'all') {
          next.delete(key);
        } else {
          next.set(key, value);
        }
      });
      return next;
    }, { replace: true });
  };

  // Prepare clean params for API (Do NOT send empty/unknown keys)
  const apiParams = useMemo(() => {
    const params: Record<string, string | number> = {
      page: pageParam,
      limit: limitParam,
    };
    if (searchParam.trim()) {
      params.search = searchParam.trim();
    }
    if (statusParam !== 'ALL') {
      params.status = statusParam;
    }
    if (overdueParam === 'overdue') {
      params.overdue = 'true';
    } else if (overdueParam === 'not_overdue') {
      params.overdue = 'false';
    }
    return params;
  }, [searchParam, statusParam, overdueParam, pageParam, limitParam]);

  const { data, isLoading, isError, refetch, isRefetching } = useReceivables(apiParams);

  // Dialog states
  const [detailId, setDetailId] = useState<number | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [followUpItem, setFollowUpItem] = useState<ReceivableItem | null>(null);
  const [isFollowUpOpen, setIsFollowUpOpen] = useState(false);

  const items = data?.items || [];
  const overdueCount = data?.summary?.overdue_count ?? 0;
  const pageRemainingTotal = items.reduce(
    (sum, it) => sum + Number(it.remaining_amount || 0),
    0,
  );
  const total = data?.pagination?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / limitParam));
  const startIndex = (pageParam - 1) * limitParam;
  const endIndex = Math.min(startIndex + limitParam, total);

  const handleOpenDetail = (id: number) => {
    setDetailId(id);
    setIsDetailOpen(true);
  };

  const handleOpenFollowUp = (item: ReceivableItem) => {
    setFollowUpItem(item);
    setIsFollowUpOpen(true);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PENDING_PAYMENT':
        return (
          <Badge className="bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/30 text-[10px]">
            Chờ thanh toán
          </Badge>
        );
      case 'PARTIALLY_PAID_RECEIVABLE':
        return (
          <Badge className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30 text-[10px]">
            Đã trả một phần
          </Badge>
        );
      case 'PENDING_REVIEW':
        return (
          <Badge className="bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/30 text-[10px]">
            Chờ duyệt (đơn cũ)
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="text-[10px]">
            {status}
          </Badge>
        );
    }
  };

  const mainContent = (
    <div className="flex flex-col gap-4">
      {/* 1. Header Toolbar (only when standalone) */}
      {!embedded && (
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text="Quản lý công nợ" />
            <ToolbarDescription>
              Đơn đã sửa xong nhưng khách chưa thanh toán đủ: đối soát hạn nợ, cảnh báo quá hạn và theo dõi tiến độ đôn đốc.
            </ToolbarDescription>
          </ToolbarHeading>
        </Toolbar>
      )}

      {/* 1.5 Quick KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="rounded-xl border border-border/80 bg-card p-4 shadow-xs flex items-center justify-between gap-2">
          <div className="space-y-1">
            <span className="text-xs font-medium text-muted-foreground">
              Tổng đơn đang có công nợ
            </span>
            <div className="text-2xl font-bold font-mono tabular-nums text-foreground">
              {total}{' '}
              <span className="font-sans text-xs font-normal text-muted-foreground">đơn</span>
            </div>
          </div>
          <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <AlertCircle className="size-5" />
          </div>
        </div>

        <div
          className={`rounded-xl border p-4 shadow-xs flex items-center justify-between gap-2 ${
            overdueCount > 0
              ? 'border-rose-500/35 bg-rose-500/5'
              : 'border-border/80 bg-card'
          }`}
        >
          <div className="space-y-1">
            <span
              className={`text-xs font-medium ${
                overdueCount > 0
                  ? 'text-rose-700 dark:text-rose-400'
                  : 'text-muted-foreground'
              }`}
            >
              Đơn quá hạn thanh toán
            </span>
            <div
              className={`text-2xl font-bold font-mono tabular-nums ${
                overdueCount > 0
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-foreground'
              }`}
            >
              {overdueCount}{' '}
              <span className="font-sans text-xs font-normal text-muted-foreground">đơn</span>
            </div>
          </div>
          <div
            className={`size-10 rounded-xl flex items-center justify-center shrink-0 ${
              overdueCount > 0
                ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {overdueCount > 0 ? (
              <AlertCircle className="size-5" />
            ) : (
              <CheckCircle2 className="size-5" />
            )}
          </div>
        </div>

        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 shadow-xs flex items-center justify-between gap-2">
          <div className="space-y-1">
            <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
              Dư nợ hiển thị (trang hiện tại)
            </span>
            <div className="text-2xl font-bold font-mono tabular-nums text-destructive">
              {formatCurrency(pageRemainingTotal)}
            </div>
          </div>
        </div>
      </div>

      {/* 2. Filters & Toolbar */}
      <ReceivablesToolbar
        searchQuery={searchInput}
        onSearchChange={setSearchInput}
        selectedStatus={statusParam}
        onStatusChange={(status) => updateFilter({ status: status === 'ALL' ? null : status, page: '1' })}
        overdueFilter={overdueParam}
        onOverdueFilterChange={(val) => updateFilter({ overdue: val === 'all' ? null : val, page: '1' })}
        overdueCount={overdueCount}
        onRefresh={() => void refetch()}
        isRefreshing={isRefetching}
      />

      {/* 3. Error state */}
      {isError && (
        <div className="p-4 rounded-xl border border-destructive/30 bg-destructive/10 text-xs flex items-center justify-between gap-3 text-destructive">
          <div className="flex items-center gap-2">
            <AlertCircle className="size-4 shrink-0" />
            <span>Không thể tải danh sách công nợ từ máy chủ. Vui lòng thử lại.</span>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => void refetch()}
            className="h-7 text-xs border-destructive/40 text-destructive hover:bg-destructive/10"
          >
            Thử lại
          </Button>
        </div>
      )}

      {/* 4. Table */}
      <div className="rounded-xl border border-border/80 overflow-hidden bg-card shadow-2xs">
        {isLoading ? (
          <div className="p-4 space-y-3">
            <Skeleton className="h-12 w-full rounded-xl" />
            <Skeleton className="h-14 w-full rounded-xl" />
            <Skeleton className="h-14 w-full rounded-xl" />
            <Skeleton className="h-14 w-full rounded-xl" />
          </div>
        ) : items.length === 0 ? (
          <div className="p-16 text-center text-muted-foreground space-y-2">
            <CheckCircle2 className="size-10 mx-auto text-emerald-500/80" />
            <p className="text-sm font-semibold text-foreground">Không có công nợ nào cần xử lý</p>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              Tất cả các đơn đã hoàn tất sửa chữa đều đã được thanh toán đủ hoặc không phát sinh khoản nợ nào.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-border bg-muted/30 text-muted-foreground text-[11px] hover:bg-transparent">
                  <TableHead className="py-3 px-3 font-semibold text-left">Mã đơn</TableHead>
                  <TableHead className="py-3 px-3 font-semibold text-left">Khách hàng</TableHead>
                  <TableHead className="py-3 px-3 font-semibold text-left">Trạng thái</TableHead>
                  <TableHead className="py-3 px-3 font-semibold text-right">Tổng tiền</TableHead>
                  <TableHead className="py-3 px-3 font-semibold text-right">Đã trả</TableHead>
                  <TableHead className="py-3 px-3 font-semibold text-right">Còn nợ</TableHead>
                  <TableHead className="py-3 px-3 font-semibold text-left">Hạn thanh toán</TableHead>
                  <TableHead className="py-3 px-3 font-semibold text-left">Lần nhắc gần nhất</TableHead>
                  <TableHead className="py-3 px-3 font-semibold text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-border/60">
                {items.map((item) => (
                  <TableRow key={item.request_id} className="hover:bg-muted/20 text-xs">
                    {/* Mã đơn */}
                    <TableCell className="py-3 px-3">
                      <span className="font-mono font-bold text-foreground">
                        {item.request_code}
                      </span>
                    </TableCell>

                    {/* Khách hàng */}
                    <TableCell className="py-3 px-3">
                      <div className="font-medium text-foreground flex items-center gap-1">
                        <User className="size-3 text-muted-foreground shrink-0" />
                        <span>{item.customer_name}</span>
                      </div>
                      <div className="text-[11px] text-muted-foreground font-mono flex items-center gap-1 mt-0.5">
                        <Phone className="size-2.5 text-muted-foreground shrink-0" />
                        <span>{item.contact_phone}</span>
                      </div>
                    </TableCell>

                    {/* Trạng thái */}
                    <TableCell className="py-3 px-3">
                      {getStatusBadge(item.request_status)}
                    </TableCell>

                    {/* Tổng tiền */}
                    <TableCell className="py-3 px-3 text-right font-mono font-medium text-foreground">
                      {formatCurrency(item.amount_due)}
                    </TableCell>

                    {/* Đã trả */}
                    <TableCell className="py-3 px-3 text-right font-mono text-emerald-600 dark:text-emerald-400 font-medium">
                      {formatCurrency(item.paid_amount)}
                    </TableCell>

                    {/* Còn nợ */}
                    <TableCell className="py-3 px-3 text-right font-mono font-bold text-destructive">
                      {formatCurrency(item.remaining_amount)}
                    </TableCell>

                    {/* Hạn thanh toán */}
                    <TableCell className="py-3 px-3">
                      <div className="flex flex-col gap-0.5">
                        <span className="font-mono text-xs text-foreground">
                          {item.payment_due_date
                            ? new Date(item.payment_due_date).toLocaleDateString('vi-VN')
                            : <span className="text-muted-foreground italic">Chưa có hạn</span>}
                        </span>
                        {item.is_overdue && (
                          <Badge className="bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30 text-[10px] w-fit">
                            Quá hạn {item.overdue_days} ngày
                          </Badge>
                        )}
                      </div>
                    </TableCell>

                    {/* Lần nhắc gần nhất */}
                    <TableCell className="py-3 px-3 max-w-[200px]">
                      {item.last_follow_up ? (
                        <div className="space-y-0.5">
                          <p className="truncate font-medium text-foreground text-[11px]" title={item.last_follow_up.collection_outcome}>
                            {item.last_follow_up.collection_outcome}
                          </p>
                          <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground font-mono">
                            <span>{new Date(item.last_follow_up.follow_up_at).toLocaleDateString('vi-VN')}</span>
                            {item.last_follow_up.promised_payment_date && (
                              <Badge variant="outline" className="text-[9px] py-0 px-1 bg-sky-500/10 text-sky-600 border-sky-500/30">
                                Hẹn trả: {new Date(item.last_follow_up.promised_payment_date).toLocaleDateString('vi-VN')}
                              </Badge>
                            )}
                          </div>
                        </div>
                      ) : (
                        <span className="text-muted-foreground/60 italic text-[11px]">Chưa đôn đốc</span>
                      )}
                    </TableCell>

                    {/* Thao tác */}
                    <TableCell className="py-3 px-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleOpenFollowUp(item)}
                          className="h-7 text-xs px-2 gap-1 border-sky-500/40 text-sky-600 hover:bg-sky-500/10"
                          title="Ghi nhận đôn đốc nhắc nợ"
                        >
                          <PhoneCall className="size-3" />
                          Nhắc nợ
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleOpenDetail(item.request_id)}
                          className="h-7 text-xs px-2 gap-1"
                        >
                          <Eye className="size-3" />
                          Chi tiết
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {/* 5. Pagination Footer */}
        {total > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-border bg-card text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <span>
                Hiển thị <strong className="text-foreground">{startIndex + 1}</strong> -{' '}
                <strong className="text-foreground">{endIndex}</strong> của{' '}
                <strong className="text-foreground">{total}</strong> kết quả
              </span>
              <span className="text-border">|</span>
              <div className="flex items-center gap-1.5">
                <span>Số dòng:</span>
                <Select
                  value={String(limitParam)}
                  onValueChange={(val) => updateFilter({ limit: val, page: '1' })}
                >
                  <SelectTrigger className="h-7 text-xs w-[68px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10" className="text-xs">10</SelectItem>
                    <SelectItem value="15" className="text-xs">15</SelectItem>
                    <SelectItem value="25" className="text-xs">25</SelectItem>
                    <SelectItem value="50" className="text-xs">50</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon"
                onClick={() => updateFilter({ page: '1' })}
                disabled={pageParam <= 1}
                className="size-7"
                title="Trang đầu"
              >
                <ChevronsLeft className="size-3.5" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => updateFilter({ page: String(pageParam - 1) })}
                disabled={pageParam <= 1}
                className="size-7"
                title="Trang trước"
              >
                <ChevronLeft className="size-3.5" />
              </Button>
              <span className="px-2 font-medium text-foreground">
                Trang {pageParam} / {totalPages}
              </span>
              <Button
                variant="outline"
                size="icon"
                onClick={() => updateFilter({ page: String(pageParam + 1) })}
                disabled={pageParam >= totalPages}
                className="size-7"
                title="Trang sau"
              >
                <ChevronRight className="size-3.5" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => updateFilter({ page: String(totalPages) })}
                disabled={pageParam >= totalPages}
                className="size-7"
                title="Trang cuối"
              >
                <ChevronsRight className="size-3.5" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* 6. Detail Dialog */}
      <ReceivableDetailDialog
        id={detailId}
        open={isDetailOpen}
        onOpenChange={setIsDetailOpen}
        onOpenFollowUp={(reqId) => {
          const found = items.find((i) => i.request_id === reqId);
          if (found) {
            handleOpenFollowUp(found);
          }
        }}
      />

      {/* 7. Follow Up Dialog */}
      <ReceivableFollowUpDialog
        open={isFollowUpOpen}
        onOpenChange={setIsFollowUpOpen}
        receivable={followUpItem}
        onSuccess={() => {
          void refetch();
        }}
      />
    </div>
  );

  if (embedded) return mainContent;

  return (
    <Container width="fluid" className="flex flex-col gap-5 py-5">
      {mainContent}
    </Container>
  );
}
