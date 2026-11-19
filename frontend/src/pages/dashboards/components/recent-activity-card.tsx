import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Activity, Clock, ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import type { DashboardRecentActivityItem } from '../types/dashboard.types';

interface RecentActivityCardProps {
  activities?: DashboardRecentActivityItem[];
}

export function RecentActivityCard({ activities }: RecentActivityCardProps) {
  if (!activities || activities.length === 0) return null;

  return (
    <Card className="border border-border/80 shadow-sm">
      <CardHeader className="p-4 pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Activity className="size-4 text-primary" />
            Nhật ký Hoạt động Gần đây
          </CardTitle>
          <Link
            to="/admin/activity-logs"
            className="text-xs text-primary hover:underline flex items-center gap-1 font-medium"
          >
            Toàn bộ nhật ký
            <ArrowRight className="size-3" />
          </Link>
        </div>
        <CardDescription className="text-xs">
          10 thao tác hệ thống mới nhất được ghi nhận
        </CardDescription>
      </CardHeader>

      <CardContent className="p-4 pt-2">
        <div className="divide-y divide-border/60">
          {activities.map((act, idx) => {
            const timeStr = act.at || act.created_at;
            const actorName = act.actor?.full_name || 'Hệ thống';
            const actionText = act.action || act.detail || 'Thao tác';
            const entity = act.entity ? `[${act.entity}]` : '';

            return (
              <div key={idx} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-foreground">{actorName}</span>
                    {act.actor?.role_code && (
                      <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-muted text-muted-foreground">
                        {act.actor.role_code}
                      </span>
                    )}
                  </div>
                  <p className="text-muted-foreground">
                    <span className="font-medium text-foreground">{actionText}</span> {entity}
                  </p>
                </div>

                {timeStr && (
                  <span className="text-[10px] text-muted-foreground font-mono shrink-0 flex items-center gap-1">
                    <Clock className="size-2.5" />
                    {new Date(timeStr).toLocaleTimeString('vi-VN')}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
