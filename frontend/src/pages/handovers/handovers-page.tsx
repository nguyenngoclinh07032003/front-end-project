import { useState, useMemo } from 'react';
import { EmptyState } from '@/components/common/empty-state';
import { Container } from '@/components/common/container';
import {
  Card,
  CardContent,
  } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  HandCoins,
  Clock,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Search,
  Eye,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  DollarSign,
  X,
} from 'lucide-react';
import { useAuth } from '@/auth/context/auth-context';
import { PERMISSIONS } from '@/config/permissions';
import { formatVnd } from '@/pages/orders/components/orders-table';
import { useOfficeHandovers } from './api/handovers.api';
import { HandoverDetailDialog } from './components/handover-detail-dialog';
import type { HandoverItem, HandoverStatus } from './types/handover.types';

export function HandoversPage({ embedded = false }: { embedded?: boolean } = {}) {
  const { can } = useAuth();
  const canManage = can(PERMISSIONS.REQUEST_READ_ALL);

  const [activeTab, setActiveTab] = useState<HandoverStatus | 'ALL'>('SUBMITTED');
  const [techIdInput, setTechIdInput] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);

  // Detail Modal
  const [selectedHandoverId, setSelectedHandoverId] = useState<number | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  // Query
  const query = useOfficeHandovers({
    status: activeTab === 'ALL' ? undefined : activeTab,
    technician_id: techIdInput.trim() || undefined,
    page,
    limit,
  });

  const handovers: HandoverItem[] = useMemo(() => {
    const d = query.data as any;
    if (!d) return [];
    if (Array.isArray(d)) return d as HandoverItem[];
    if (Array.isArray(d.items)) return d.items as HandoverItem[];
    if (Array.isArray(d.handovers)) return d.handovers as HandoverItem[];
    return [];
  }, [query.data]);

  const pagination = useMemo(() => {
    const d = query.data as any;
    if (!d) return { page: 1, limit: 20, total: 0, totalPages: 1 };
    if (d.pagination) return d.pagination;
    if (Array.isArray(d)) {
      return { page: 1, limit: d.length, total: d.length, totalPages: 1 };
    }
    return { page: 1, limit: 20, total: handovers.length, totalPages: 1 };
  }, [query.data, handovers.length]);

  const totalPages = pagination.totalPages || pagination.total_pages || 1;

  // Calculate local quick metrics
  const pendingCount = useMemo(
    () => handovers.filter((h) => h.handover_status === 'SUBMITTED').length,
    [handovers],
  );
  const pendingTotal = useMemo(
    () =>
      handovers
        .filter((h) => h.handover_status === 'SUBMITTED')
        .reduce((sum, h) => sum + (h.total_amount || 0), 0),
    [handovers],
  );

  const handleOpenDetail = (id: number) => {
    setSelectedHandoverId(id);
    setIsDetailOpen(true);
  };

  if (!canManage) {
    const deniedCard = (
      <Card className="border border-border">
        <CardContent className="flex flex-col items-center justify-center p-12 text-center">
          <div className="size-16 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mb-4">
            <ShieldAlert className="size-8" />
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-1">
            Truy cập bị từ chối
          </h3>
          <p className="text-sm text-muted-foreground max-w-md">
            Bạn không có quyền quản lý bàn giao tiền mặt (<code>request.read.all</code>). Vui lòng liên hệ quản trị viên để được cấp quyền.
          </p>
        </CardContent>
      </Card>
    );

    if (embedded) return deniedCard;
    return (
      <Container width="fluid" className="flex flex-col gap-5 py-5">
        {deniedCard}
      </Container>
    );
  }

  const mainContent = (
    <div className="flex flex-col gap-4">
      {/* 1. Page Header (only when standalone) */}
      {!embedded ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-border/60">
          <div>
            <div className="flex items-center gap-2">
              <HandCoins className="size-5 text-primary" />
              <h1 className="text-xl font-semibold tracking-tight text-foreground">
                Bàn giao tiền mặt thợ thu
              </h1>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Tiếp nhận, kiểm đếm và xác nhận tiền mặt kỹ thuật viên nộp về quỹ công ty sau ca làm việc
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => void query.refetch()}
              disabled={query.isFetching}
              className="h-8 text-xs gap-1.5"
            >
              <RefreshCw className={`size-3.5 ${query.isFetching ? 'animate-spin' : ''}`} />
              Làm mới
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
          <span className="text-xs text-muted-foreground">
            Tiếp nhận, kiểm đếm và xác nhận tiền mặt kỹ thuật viên nộp về quỹ công ty
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void query.refetch()}
            disabled={query.isFetching}
            className="h-8 text-xs gap-1.5"
          >
            <RefreshCw className={`size-3.5 ${query.isFetching ? 'animate-spin' : ''}`} />
            Làm mới
          </Button>
        </div>
      )}

      {/* 2. Quick KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <Card className="border border-amber-500/30 bg-amber-500/5 shadow-xs">
          <CardContent className="p-4 flex items-center justify-between gap-2">
            <div className="space-y-1">
              <span className="text-xs text-amber-700 dark:text-amber-400 font-medium">
                Đợt nộp chờ kiểm đếm
              </span>
              <div className="text-2xl font-bold font-mono tabular-nums text-foreground">
                {pendingCount}{' '}
                <span className="font-sans text-xs font-normal text-muted-foreground">đợt</span>
              </div>
            </div>
            <div className="size-10 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Clock className="size-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border border-primary/30 bg-primary/5 shadow-xs">
          <CardContent className="p-4 flex items-center justify-between gap-2">
            <div className="space-y-1">
              <span className="text-xs text-primary font-medium">
                Tổng tiền mặt chờ quầy nhận
              </span>
              <div className="text-2xl font-bold font-mono tabular-nums text-primary">
                {formatVnd(pendingTotal)}
              </div>
            </div>
            <div className="size-10 rounded-xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
              <DollarSign className="size-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border/80 shadow-xs">
          <CardContent className="p-4 flex items-center justify-between gap-2">
            <div className="space-y-1">
              <span className="text-xs text-muted-foreground font-medium">
                Tổng lượt bàn giao
              </span>
              <div className="text-2xl font-bold font-mono tabular-nums text-foreground">
                {pagination.total}{' '}
                <span className="font-sans text-xs font-normal text-muted-foreground">đợt</span>
              </div>
            </div>
            <div className="size-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <CheckCircle2 className="size-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 3. Status Tabs & Filters Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="w-full lg:w-auto overflow-x-auto pb-1 lg:pb-0">
          <Tabs
            value={activeTab}
            onValueChange={(val) => {
              setActiveTab(val as HandoverStatus | 'ALL');
              setPage(1);
            }}
            className="w-full sm:w-auto"
          >
            <TabsList className="h-9 rounded-xl border border-border/70 bg-muted/50 p-1 w-max">
              <TabsTrigger value="SUBMITTED" className="text-xs gap-1.5 whitespace-nowrap">
                <Clock className="size-3.5 text-amber-500" />
                Chờ xác nhận
              </TabsTrigger>
              <TabsTrigger value="CONFIRMED" className="text-xs gap-1.5 whitespace-nowrap">
                <CheckCircle2 className="size-3.5 text-emerald-500" />
                Đã nhận
              </TabsTrigger>
              <TabsTrigger value="REJECTED" className="text-xs gap-1.5 whitespace-nowrap">
                <XCircle className="size-3.5 text-destructive" />
                Từ chối
              </TabsTrigger>
              <TabsTrigger value="ALL" className="text-xs whitespace-nowrap">
                Tất cả
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* Filter Input */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-52">
            <Search className="pointer-events-none size-3.5 text-muted-foreground absolute start-2.5 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Lọc theo mã ID thợ..."
              value={techIdInput}
              onChange={(e) => {
                setTechIdInput(e.target.value);
                setPage(1);
              }}
              className="h-9 ps-8 pe-8 text-xs"
            />
            {techIdInput && (
              <button
                type="button"
                onClick={() => {
                  setTechIdInput('');
                  setPage(1);
                }}
                className="absolute end-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                title="Xóa lọc"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          <select
            value={limit}
            onChange={(e) => {
              setLimit(Number(e.target.value));
              setPage(1);
            }}
            className="h-9 text-xs px-2.5 rounded-lg border border-border bg-card text-foreground"
          >
            <option value={20}>20 / trang</option>
            <option value={50}>50 / trang</option>
            <option value={100}>100 / trang</option>
          </select>
        </div>
      </div>

      {/* 4. Table */}
      <Card className="border border-border/80 shadow-xs overflow-hidden">
        <CardContent className="p-0">
          {query.isLoading ? (
            <div className="p-4 space-y-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-11 w-full rounded-lg" />
              ))}
            </div>
          ) : handovers.length === 0 ? (
            <EmptyState
              icon={<HandCoins className="size-5" />}
              title="Không có đợt bàn giao tiền mặt nào"
              description="Chưa ghi nhận đợt bàn giao nào trong trạng thái hoặc bộ lọc đang chọn."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border bg-muted/30 text-muted-foreground text-[11px]">
                    <th className="py-2.5 px-4 text-left font-semibold">Mã đợt</th>
                    <th className="py-2.5 px-4 text-left font-semibold">Kỹ thuật viên nộp</th>
                    <th className="py-2.5 px-4 text-left font-semibold">Thời gian nộp</th>
                    <th className="py-2.5 px-4 text-center font-semibold">Số khoản</th>
                    <th className="py-2.5 px-4 text-right font-semibold">Tổng tiền</th>
                    <th className="py-2.5 px-4 text-center font-semibold">Trạng thái</th>
                    <th className="py-2.5 px-4 text-left font-semibold">Ghi chú</th>
                    <th className="py-2.5 px-4 text-right font-semibold">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {handovers.map((h) => (
                    <tr
                      key={h.handover_id}
                      onClick={() => handleOpenDetail(h.handover_id)}
                      className="hover:bg-muted/20 cursor-pointer"
                    >
                      <td className="py-2.5 px-4 font-mono font-bold text-foreground">
                        #{h.handover_id}
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-semibold text-foreground">
                          {h.technician?.full_name || `KTV #${h.technician?.user_id}`}
                        </div>
                        {h.technician?.phone && (
                          <div className="text-[10px] text-muted-foreground font-mono">
                            {h.technician.phone}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-[11px] text-muted-foreground whitespace-nowrap">
                        {h.submitted_at ? new Date(h.submitted_at).toLocaleString('vi-VN') : '—'}
                      </td>
                      <td className="py-2.5 px-4 text-center font-mono">
                        <Badge variant="secondary" className="text-[10px]">
                          {h.items?.length || 0} đơn
                        </Badge>
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono font-bold text-base text-foreground">
                        {formatVnd(h.total_amount)}
                      </td>
                      <td className="py-2.5 px-4 text-center">
                        <Badge
                          variant="outline"
                          className={`text-[10px] ${
                            h.handover_status === 'CONFIRMED'
                              ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30'
                              : h.handover_status === 'REJECTED'
                              ? 'bg-destructive/10 text-destructive border-destructive/30'
                              : 'bg-amber-500/10 text-amber-600 border-amber-500/30'
                          }`}
                        >
                          {h.handover_status === 'CONFIRMED'
                            ? 'Đã nhận đủ'
                            : h.handover_status === 'REJECTED'
                            ? 'Bị từ chối'
                            : 'Chờ kiểm đếm'}
                        </Badge>
                      </td>
                      <td className="py-2.5 px-4 text-muted-foreground max-w-xs truncate" title={h.notes || ''}>
                        {h.notes || '—'}
                      </td>
                      <td className="py-2.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenDetail(h.handover_id)}
                          className="h-7 text-xs px-2.5 gap-1 text-primary hover:text-primary hover:bg-primary/10"
                        >
                          <Eye className="size-3" />
                          Kiểm đếm
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination Footer */}
          <div className="p-3 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-muted-foreground">
            <div>
              Trang <strong className="text-foreground">{pagination.page}</strong> /{' '}
              <strong className="text-foreground">{totalPages}</strong> (Tổng{' '}
              <strong className="text-foreground">{pagination.total}</strong> đợt bàn giao)
            </div>

            <div className="flex items-center gap-1.5 self-end sm:self-auto">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="h-7 text-xs px-2 gap-1"
              >
                <ChevronLeft className="size-3" />
                Trước
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="h-7 text-xs px-2 gap-1"
              >
                Sau
                <ChevronRight className="size-3" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Detail & Action Modal */}
      <HandoverDetailDialog
        handoverId={selectedHandoverId}
        open={isDetailOpen}
        onOpenChange={setIsDetailOpen}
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
