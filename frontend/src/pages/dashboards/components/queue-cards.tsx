import { Link } from 'react-router';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  CreditCard,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import type { DashboardOfficeQueueBlock } from '../types/dashboard.types';

interface QueueCardsProps {
  queue?: DashboardOfficeQueueBlock;
}

export function QueueCards({ queue }: QueueCardsProps) {
  if (!queue) return null;

  const overdueCount = queue.overdue ?? 0;

  const items = [
    {
      label: 'Chờ phân công thợ',
      value: queue.waiting_technician ?? 0,
      icon: Clock,
      iconClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
      cardClass: 'border-amber-500/20 hover:border-amber-500/40',
      link: '/admin/orders?status=RECEIVED',
    },
    {
      label: 'Đang sửa chữa / bảo trì',
      value: queue.in_service ?? 0,
      icon: Wrench,
      iconClass: 'bg-sky-500/15 text-sky-600 dark:text-sky-400',
      cardClass: 'border-sky-500/20 hover:border-sky-500/40',
      link: '/admin/orders?status=IN_PROGRESS',
    },
    {
      label: 'Chờ thanh toán',
      value: queue.awaiting_payment ?? 0,
      icon: CreditCard,
      iconClass: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400',
      cardClass: 'border-indigo-500/20 hover:border-indigo-500/40',
      link: '/admin/orders?status=PENDING_PAYMENT',
    },
    {
      label: 'Chờ nghiệm thu',
      value: queue.awaiting_acceptance ?? 0,
      icon: CheckCircle2,
      iconClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
      cardClass: 'border-emerald-500/20 hover:border-emerald-500/40',
      link: '/admin/orders?status=READY_FOR_ACCEPTANCE',
    },
    {
      label: 'Chờ duyệt bảo hành',
      value: queue.warranty_review ?? 0,
      icon: ShieldAlert,
      iconClass: 'bg-purple-500/15 text-purple-600 dark:text-purple-400',
      cardClass: 'border-purple-500/20 hover:border-purple-500/40',
      link: '/admin/orders?status=WARRANTY_PENDING',
    },
    {
      label: 'Việc quá giờ hẹn',
      value: overdueCount,
      icon: AlertTriangle,
      iconClass:
        overdueCount > 0
          ? 'bg-destructive/15 text-destructive'
          : 'bg-muted text-muted-foreground',
      cardClass:
        overdueCount > 0
          ? 'border-destructive/30 bg-destructive/5 hover:border-destructive/50'
          : 'border-border/80 hover:border-border',
      link: '/admin/orders',
      isWarning: overdueCount > 0,
    },
  ];

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-foreground">
            Hàng chờ Vận hành Văn phòng
          </h3>
          <Badge
            variant="outline"
            size="xs"
            className="text-[10px] font-medium gap-1.5 text-emerald-700 dark:text-emerald-400 border-emerald-500/30 bg-emerald-500/10"
          >
            <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Trực tiếp
          </Badge>
        </div>
        <Link
          to="/admin/orders"
          className="text-xs text-primary hover:underline flex items-center gap-1 font-medium"
        >
          Xem tất cả đơn hàng
          <ArrowRight className="size-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        {items.map((it) => {
          const Icon = it.icon;
          return (
            <Link key={it.label} to={it.link} className="group block h-full">
              <Card
                className={cn(
                  'transition-all duration-150 hover:-translate-y-0.5 hover:shadow-sm cursor-pointer border bg-card h-full',
                  it.cardClass,
                )}
              >
                <CardContent className="p-3.5 flex flex-col justify-between h-full gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground leading-snug line-clamp-2">
                      {it.label}
                    </span>
                    <div
                      className={cn(
                        'size-7 rounded-lg flex items-center justify-center shrink-0',
                        it.iconClass,
                      )}
                    >
                      <Icon className="size-3.5" />
                    </div>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span
                      className={cn(
                        'text-2xl font-bold font-mono tabular-nums tracking-tight',
                        it.isWarning ? 'text-destructive' : 'text-foreground',
                      )}
                    >
                      {it.value}
                    </span>
                    {it.isWarning && (
                      <span className="text-[10px] text-destructive font-semibold uppercase tracking-wide">
                        Cần xử lý
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
