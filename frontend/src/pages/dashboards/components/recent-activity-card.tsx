import { Link } from 'react-router';
import { formatRoleName } from '@/pages/roles/types';
import { Activity, ArrowRight, Clock } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { DashboardRecentActivityItem } from '../types/dashboard.types';

interface RecentActivityCardProps {
  activities?: DashboardRecentActivityItem[];
}

export function RecentActivityCard({ activities }: RecentActivityCardProps) {
  if (!activities || activities.length === 0) return null;

  return (
    <Card className="border border-border/80 shadow-xs">
      <CardHeader className="px-5 py-4 border-b border-border/60">
        <div className="flex items-center justify-between gap-2 w-full">
          <div>
            <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
              <Activity className="size-4 text-primary" />
              Nhật ký Hoạt động Gần đây
            </CardTitle>
            <CardDescription className="text-xs mt-0.5">
              Các thao tác hệ thống mới nhất được ghi nhận
            </CardDescription>
          </div>
          <Link
            to="/admin/activity-logs"
            className="text-xs text-primary hover:underline flex items-center gap-1 font-medium shrink-0"
          >
            Xem tất cả
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </CardHeader>

      <CardContent className="p-5">
        <div className="divide-y divide-border/60">
          {activities.map((act, idx) => {
            const timeStr = act.at || act.created_at;
            const actorName = act.actor?.full_name || 'Hệ thống';
            const actionText = act.action || act.detail || 'Thao tác';
            const entity = act.entity ? `[${act.entity}]` : '';

            return (
              <div
                key={idx}
                className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3 text-xs"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <span className="size-2 rounded-full bg-primary/70 mt-1.5 shrink-0" />
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-semibold text-foreground truncate">
                        {actorName}
                      </span>
                      {act.actor?.role_code && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-medium">
                          {formatRoleName(act.actor.role_code)}
                        </span>
                      )}
                    </div>
                    <p className="text-muted-foreground leading-snug break-words">
                      <span className="font-medium text-foreground">
                        {actionText}
                      </span>
                      {entity && (
                        <span className="font-mono text-[11px] ms-1">
                          {entity}
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                {timeStr && (
                  <span className="text-[10px] text-muted-foreground font-mono shrink-0 flex items-center gap-1 tabular-nums pt-0.5">
                    <Clock className="size-2.5" />
                    {new Date(timeStr).toLocaleTimeString('vi-VN', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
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
