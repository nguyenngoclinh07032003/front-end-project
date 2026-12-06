import { Link } from 'react-router';
import { AlertTriangle, ArrowRight, CheckCircle2, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { DashboardOverdueJobsBlock } from '../types/dashboard.types';

interface OverdueJobsCardProps {
  overdueJobs?: DashboardOverdueJobsBlock;
}

function formatOverdueDuration(minutes: number): string {
  if (minutes < 60) return `Trễ ${minutes} phút`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `Trễ ${h}g ${m}p` : `Trễ ${h} giờ`;
}

export function OverdueJobsCard({ overdueJobs }: OverdueJobsCardProps) {
  if (!overdueJobs) return null;

  const items = overdueJobs.items || [];
  const total = overdueJobs.total ?? items.length;
  const hasOverdue = total > 0 && items.length > 0;

  return (
    <Card
      className={cn(
        'shadow-xs border',
        hasOverdue
          ? 'border-destructive/30 bg-destructive/5'
          : 'border-emerald-500/25 bg-emerald-500/5',
      )}
    >
      <CardHeader className="px-5 py-4 border-b border-border/50">
        <div className="flex items-center justify-between gap-2 w-full">
          <div>
            <CardTitle
              className={cn(
                'text-sm font-bold flex items-center gap-2',
                hasOverdue
                  ? 'text-destructive'
                  : 'text-emerald-700 dark:text-emerald-400',
              )}
            >
              {hasOverdue ? (
                <AlertTriangle className="size-4 shrink-0" />
              ) : (
                <CheckCircle2 className="size-4 shrink-0" />
              )}
              <span>
                Đơn Hàng Quá Hạn Tiếp Nhận / Xử Lý{' '}
                <span className="font-mono tabular-nums">({total})</span>
              </span>
            </CardTitle>
            <CardDescription className="text-xs mt-0.5">
              {hasOverdue
                ? 'Các đơn đã trễ giờ hẹn với khách hàng cần văn phòng can thiệp ngay'
                : 'Tất cả đơn hàng hiện đang đúng tiến độ giờ hẹn với khách hàng'}
            </CardDescription>
          </div>
          {hasOverdue && (
            <Link
              to="/admin/orders"
              className="text-xs text-destructive hover:underline flex items-center gap-1 font-medium shrink-0"
            >
              Mở danh sách
              <ArrowRight className="size-3.5" />
            </Link>
          )}
        </div>
      </CardHeader>

      <CardContent className="p-5">
        {!hasOverdue ? (
          <div className="flex items-center justify-center gap-2 py-3 text-xs text-emerald-700 dark:text-emerald-400 font-medium">
            <CheckCircle2 className="size-4 shrink-0" />
            <span>Tuyệt vời! Hiện không có công việc nào bị quá hạn.</span>
          </div>
        ) : (
          <div className="space-y-2.5">
            {items.slice(0, 5).map((job) => (
              <div
                key={job.request_id}
                className="p-3 rounded-xl border border-destructive/20 bg-background flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:border-destructive/40 transition-colors"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-bold text-foreground">
                      {job.request_code || `#${job.request_id}`}
                    </span>
                    <span className="text-xs text-foreground font-medium truncate">
                      {job.customer_name || 'Khách hàng'}
                    </span>
                  </div>
                  <div className="text-[11px] text-muted-foreground flex items-center gap-1.5 flex-wrap">
                    <Clock className="size-3 shrink-0" />
                    <span className="tabular-nums">
                      Hẹn:{' '}
                      {job.preferred_time
                        ? new Date(job.preferred_time).toLocaleString('vi-VN')
                        : 'Linh hoạt'}
                    </span>
                    {job.service_name && (
                      <span className="truncate">• {job.service_name}</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                  <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-md bg-destructive/10 text-destructive tabular-nums">
                    {formatOverdueDuration(job.overdue_minutes ?? 0)}
                  </span>
                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="h-7 px-2.5 text-[11px] border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Link to="/admin/orders">Xử lý</Link>
                  </Button>
                </div>
              </div>
            ))}

            {total > 5 && (
              <div className="pt-1 text-center">
                <Link
                  to="/admin/orders"
                  className="text-xs font-medium text-destructive hover:underline"
                >
                  Xem thêm {total - 5} đơn quá hạn khác →
                </Link>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
