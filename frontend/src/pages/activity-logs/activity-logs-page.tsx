import { useState } from 'react';
import { Container } from '@/components/common/container';
import {
  Toolbar,
  ToolbarActions,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/partials/common/toolbar';
import {
  Card,
  CardContent,
  } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Activity,
  AlertCircle,
  Calendar,
  Search,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  Code2,
  Copy,
  Check,
} from 'lucide-react';
import { useActivityLogs } from './api/activity-logs.api';
import type { ActivityLogItem } from './types/activity-logs.types';

function formatLocalYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function ActivityLogsPage() {
  const [type, setType] = useState('ALL');
  const [action, setAction] = useState('');
  const [entity, setEntity] = useState('');
  const [actorId, setActorId] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);

  // Meta viewer dialog
  const [selectedMeta, setSelectedMeta] = useState<ActivityLogItem | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const isDateRangeInvalid = Boolean(fromDate && toDate && fromDate > toDate);
  const hasActiveFilters = Boolean(
    type !== 'ALL' || action || entity || actorId || fromDate || toDate,
  );

  const applyDatePreset = (days: number) => {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - days);
    setFromDate(formatLocalYmd(start));
    setToDate(formatLocalYmd(end));
    setPage(1);
  };

  const handleResetFilters = () => {
    setType('ALL');
    setAction('');
    setEntity('');
    setActorId('');
    setFromDate('');
    setToDate('');
    setPage(1);
  };

  const query = useActivityLogs(
    {
      type,
      action: action || undefined,
      entity: entity || undefined,
      actor_id: actorId || undefined,
      from: fromDate || undefined,
      to: toDate || undefined,
      page,
      limit,
    },
    !isDateRangeInvalid,
  );

  const logs = query.data?.items || [];
  const pagination = query.data?.pagination || {
    page: 1,
    limit: 25,
    total: 0,
    total_pages: 1,
  };
  const retention = query.data?.retention;

  const handleCopy = (text: string) => {
    void navigator.clipboard.writeText(text);
    setCopiedId(text);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getLevelBadge = (level: string) => {
    switch (level?.toUpperCase()) {
      case 'ERROR':
        return (
          <Badge variant="outline" className="text-[10px] bg-destructive/10 text-destructive border-destructive/30">
            ERROR
          </Badge>
        );
      case 'WARN':
        return (
          <Badge variant="outline" className="text-[10px] bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30">
            WARN
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="text-[10px] bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/30">
            INFO
          </Badge>
        );
    }
  };

  return (
    <Container width="fluid" className="flex flex-col gap-5 py-5">
      {/* 1. Header Toolbar */}
      <Toolbar>
        <ToolbarHeading>
          <ToolbarPageTitle text="Nhật ký thao tác hệ thống" />
          <ToolbarDescription>
            Theo dõi, tra cứu lịch sử thao tác vận hành và xác thực tài khoản của toàn hệ thống
          </ToolbarDescription>
        </ToolbarHeading>

        <ToolbarActions>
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
        </ToolbarActions>
      </Toolbar>

      {/* 2. Retention Banner */}
      <div className="px-4 py-2.5 rounded-xl border border-primary/20 bg-primary/5 text-xs text-muted-foreground flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="size-4 text-primary shrink-0" />
          <span>
            Hệ thống áp dụng chính sách lưu vết an toàn: Tự động lưu giữ tối đa{' '}
            <strong className="text-foreground font-mono">
              {retention?.max_entries?.toLocaleString('vi-VN') || '5.000'}
            </strong>{' '}
            thao tác gần nhất phục vụ kiểm toán và bảo mật.
          </span>
        </div>
        <Badge variant="secondary" className="text-[10px] shrink-0 font-mono">
          Live Audit
        </Badge>
      </div>

      {/* 3. Filters Bar */}
      <Card className="border border-border/80 shadow-sm">
        <CardContent className="p-3.5 space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Type Filter */}
            <div className="flex items-center gap-1 bg-muted/40 p-1 rounded-lg">
              {(['ALL', 'OPERATION', 'AUTH'] as const).map((t) => (
                <Button
                  key={t}
                  size="sm"
                  variant={type === t ? 'primary' : 'ghost'}
                  onClick={() => {
                    setType(t);
                    setPage(1);
                  }}
                  className="h-7 text-xs px-2.5"
                >
                  {t === 'ALL' && 'Tất cả loại'}
                  {t === 'OPERATION' && 'Vận hành (OPERATION)'}
                  {t === 'AUTH' && 'Xác thực (AUTH)'}
                </Button>
              ))}
            </div>

            {/* Action Search */}
            <div className="relative min-w-[180px] max-w-xs flex-1">
              <Search className="size-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
              <Input
                placeholder="Lọc hành động (Action)..."
                value={action}
                onChange={(e) => {
                  setAction(e.target.value);
                  setPage(1);
                }}
                className="h-8 pl-8 text-xs"
              />
            </div>

            {/* Entity Filter */}
            <div className="min-w-[150px]">
              <Input
                placeholder="Bảng dữ liệu (Entity)..."
                value={entity}
                onChange={(e) => {
                  setEntity(e.target.value);
                  setPage(1);
                }}
                className="h-8 text-xs"
              />
            </div>

            {/* Actor ID */}
            <div className="min-w-[130px]">
              <Input
                placeholder="ID Người thao tác..."
                value={actorId}
                onChange={(e) => {
                  setActorId(e.target.value);
                  setPage(1);
                }}
                className="h-8 text-xs"
              />
            </div>

            {/* Date Range Filter (from / to - YYYY-MM-DD) */}
            <div className="flex items-center gap-1.5 rounded-lg border border-border bg-background px-2 h-8 text-xs">
              <Calendar className="size-3.5 text-primary shrink-0" />
              <Input
                type="date"
                aria-label="Từ ngày"
                value={fromDate}
                onChange={(e) => {
                  setFromDate(e.target.value);
                  setPage(1);
                }}
                className="h-7 w-[118px] border-0 bg-transparent p-0.5 font-mono text-xs focus-visible:ring-0"
              />
              <span className="font-mono text-muted-foreground">→</span>
              <Input
                type="date"
                aria-label="Đến ngày"
                value={toDate}
                onChange={(e) => {
                  setToDate(e.target.value);
                  setPage(1);
                }}
                className="h-7 w-[118px] border-0 bg-transparent p-0.5 font-mono text-xs focus-visible:ring-0"
              />
            </div>

            {/* Quick Date Presets */}
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => applyDatePreset(0)}
                className="h-8 px-2 text-[11px]"
              >
                Hôm nay
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => applyDatePreset(6)}
                className="h-8 px-2 text-[11px]"
              >
                7 ngày
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => applyDatePreset(29)}
                className="h-8 px-2 text-[11px]"
              >
                30 ngày
              </Button>
            </div>

            {/* Limit Selector */}
            <select
              value={limit}
              onChange={(e) => {
                setLimit(Number(e.target.value));
                setPage(1);
              }}
              className="h-8 text-xs px-2 rounded-md border border-border bg-card text-foreground"
            >
              <option value={25}>25 dòng / trang</option>
              <option value={50}>50 dòng / trang</option>
              <option value={100}>100 dòng / trang</option>
            </select>

            {hasActiveFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleResetFilters}
                className="h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground gap-1"
              >
                <RotateCcw className="size-3.5" />
                Đặt lại
              </Button>
            )}
          </div>

          {isDateRangeInvalid && (
            <div className="flex items-center gap-2 text-xs text-destructive bg-destructive/10 border border-destructive/20 rounded-lg px-3 py-2">
              <AlertCircle className="size-3.5 shrink-0" />
              <span>
                Khoảng ngày không hợp lệ: <strong>Từ ngày</strong> không được lớn
                hơn <strong>Đến ngày</strong>.
              </span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 4. Main Logs Table */}
      <Card className="border border-border/80 shadow-sm overflow-hidden">
        <CardContent className="p-0">
          {query.isLoading ? (
            <div className="p-4 space-y-2">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-11 w-full" />
              ))}
            </div>
          ) : logs.length === 0 ? (
            <div className="p-12 text-center space-y-2 text-muted-foreground">
              <Activity className="size-8 mx-auto text-muted-foreground/40" />
              <p className="text-xs font-medium text-foreground">
                Không tìm thấy bản ghi nhật ký nào thỏa mãn điều kiện.
              </p>
              {(fromDate || toDate) && (
                <p className="text-[11px] text-muted-foreground max-w-md mx-auto">
                  Lưu ý: Hệ thống chỉ lưu tối đa{' '}
                  {retention?.max_entries?.toLocaleString('vi-VN') || '5.000'}{' '}
                  thao tác gần nhất, nên khoảng ngày quá xa có thể không còn dữ liệu.
                </p>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border bg-muted/30 text-muted-foreground text-[11px]">
                    <th className="py-2.5 px-4 text-left font-semibold">Thời gian</th>
                    <th className="py-2.5 px-4 text-left font-semibold">Người thao tác</th>
                    <th className="py-2.5 px-4 text-center font-semibold">Loại</th>
                    <th className="py-2.5 px-4 text-center font-semibold">Mức độ</th>
                    <th className="py-2.5 px-4 text-left font-semibold">Hành động / Bảng</th>
                    <th className="py-2.5 px-4 text-left font-semibold">Nội dung chi tiết</th>
                    <th className="py-2.5 px-4 text-left font-semibold">Request ID</th>
                    <th className="py-2.5 px-4 text-right font-semibold">Meta</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {logs.map((log, idx) => {
                    const actorName = log.actor?.full_name;
                    const actorRole = log.actor?.role_code;

                    return (
                      <tr key={idx} className="hover:bg-muted/20">
                        {/* Time */}
                        <td className="py-2.5 px-4 font-mono text-[11px] text-muted-foreground whitespace-nowrap">
                          {log.at ? new Date(log.at).toLocaleString('vi-VN') : '—'}
                        </td>

                        {/* Actor */}
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          {log.actor ? (
                            <div>
                              <span className="font-semibold text-foreground">{actorName}</span>
                              {actorRole && (
                                <span className="ml-1.5 text-[10px] font-mono px-1.5 py-0.2 rounded bg-muted text-muted-foreground">
                                  {actorRole}
                                </span>
                              )}
                            </div>
                          ) : (
                            <Badge variant="outline" className="text-[10px] bg-muted/60 text-muted-foreground">
                              Hệ thống
                            </Badge>
                          )}
                        </td>

                        {/* Type */}
                        <td className="py-2.5 px-4 text-center">
                          <span
                            className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded ${
                              log.type === 'AUTH'
                                ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400'
                                : 'bg-primary/10 text-primary'
                            }`}
                          >
                            {log.type}
                          </span>
                        </td>

                        {/* Level */}
                        <td className="py-2.5 px-4 text-center whitespace-nowrap">
                          {getLevelBadge(log.level)}
                        </td>

                        {/* Action & Entity */}
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          <span className="font-semibold text-foreground font-mono">{log.action}</span>
                          {log.entity && (
                            <span className="ml-1.5 text-[10px] text-muted-foreground font-mono">
                              ({log.entity})
                            </span>
                          )}
                        </td>

                        {/* Detail */}
                        <td className="py-2.5 px-4 text-muted-foreground max-w-xs truncate" title={log.detail}>
                          {log.detail || '—'}
                        </td>

                        {/* Request ID */}
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          {log.request_id ? (
                            <div className="flex items-center gap-1">
                              <span className="font-mono text-[10px] text-muted-foreground/80 max-w-[90px] truncate">
                                {log.request_id}
                              </span>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleCopy(log.request_id!)}
                                className="size-5 p-0 text-muted-foreground hover:text-foreground"
                                title="Sao chép request_id"
                              >
                                {copiedId === log.request_id ? (
                                  <Check className="size-3 text-emerald-500" />
                                ) : (
                                  <Copy className="size-3" />
                                )}
                              </Button>
                            </div>
                          ) : (
                            <span className="text-muted-foreground/60">—</span>
                          )}
                        </td>

                        {/* Meta */}
                        <td className="py-2.5 px-4 text-right whitespace-nowrap">
                          {log.meta && Object.keys(log.meta).length > 0 ? (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setSelectedMeta(log)}
                              className="h-6 text-[11px] px-2 gap-1"
                            >
                              <Code2 className="size-3" />
                              JSON
                            </Button>
                          ) : (
                            <span className="text-muted-foreground/40 text-[11px]">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination Footer */}
          <div className="p-3 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-muted-foreground">
            <div>
              Trang <strong className="text-foreground">{pagination.page}</strong> /{' '}
              <strong className="text-foreground">{pagination.total_pages || 1}</strong> (Tổng{' '}
              <strong className="text-foreground">{pagination.total}</strong> bản ghi)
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
                disabled={page >= pagination.total_pages}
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

      {/* Meta JSON Dialog */}
      {selectedMeta && (
        <Dialog open={Boolean(selectedMeta)} onOpenChange={() => setSelectedMeta(null)}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="text-sm font-semibold flex items-center gap-2">
                <Code2 className="size-4 text-primary" />
                Chi tiết Metadata Thao tác
              </DialogTitle>
              <DialogDescription className="text-xs">
                {selectedMeta.action} • {selectedMeta.entity} •{' '}
                {selectedMeta.at ? new Date(selectedMeta.at).toLocaleString('vi-VN') : ''}
              </DialogDescription>
            </DialogHeader>

            <div className="rounded-lg bg-muted/60 p-3 overflow-x-auto max-h-96">
              <pre className="text-[11px] font-mono text-foreground whitespace-pre-wrap">
                {JSON.stringify(selectedMeta.meta, null, 2)}
              </pre>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </Container>
  );
}
