import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { AlertTriangle, Clock, ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import type { DashboardOverdueJobsBlock } from '../types/dashboard.types';

interface OverdueJobsCardProps {
  overdueJobs?: DashboardOverdueJobsBlock;
}

export function OverdueJobsCard({ overdueJobs }: OverdueJobsCardProps) {
  if (!overdueJobs) return null;

  const items = overdueJobs.items || [];
  const total = overdueJobs.total ?? items.length;

  return (
    <Card className="border border-destructive/20 bg-destructive/5 shadow-sm">
      <CardHeader className="p-4 pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold text-destructive flex items-center gap-2">
            <AlertTriangle className="size-4" />
            Đơn Hàng Quá Hạn Tiếp Nhận / Xử Lý ({total})
          </CardTitle>
          <Link
            to="/admin/orders"
            className="text-xs text-destructive hover:underline flex items-center gap-1 font-medium"
          >
            Mở danh sách
            <ArrowRight className="size-3" />
          </Link>
        </div>
        <CardDescription className="text-xs text-muted-foreground">
          Các đơn đã trễ giờ hẹn với khách hàng cần văn phòng can thiệp ngay
        </CardDescription>
      </CardHeader>

      <CardContent className="p-4 pt-2">
        {items.length === 0 ? (
          <p className="text-xs text-muted-foreground py-4 text-center">
            Tuyệt vời! Hiện không có công việc nào bị quá hạn.
          </p>
        ) : (
          <div className="space-y-2">
            {items.slice(0, 5).map((job) => (
              <div
                key={job.request_id}
                className="p-2.5 rounded-lg border border-destructive/20 bg-background flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-foreground">
                      {job.request_code || `#${job.request_id}`}
                    </span>
                    <span className="text-xs text-foreground font-medium">
                      {job.customer_name || 'Khách hàng'}
                    </span>
                  </div>
                  <div className="text-[11px] text-muted-foreground flex items-center gap-1">
                    <Clock className="size-3" />
                    Hẹn: {job.preferred_time ? new Date(job.preferred_time).toLocaleString('vi-VN') : 'Linh hoạt'}
                    {job.service_name && ` • ${job.service_name}`}
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-auto">
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-destructive/10 text-destructive">
                    Trễ {job.overdue_minutes ?? 0} phút
                  </span>
                  <Link
                    to="/admin/orders"
                    className="text-xs text-primary hover:underline font-medium"
                  >
                    Xử lý
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
