import { Link } from 'react-router';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Clock,
  Wrench,
  CreditCard,
  CheckCircle2,
  ShieldAlert,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';
import type { DashboardOfficeQueueBlock } from '../types/dashboard.types';

interface QueueCardsProps {
  queue?: DashboardOfficeQueueBlock;
}

export function QueueCards({ queue }: QueueCardsProps) {
  if (!queue) return null;

  const items = [
    {
      label: 'Chờ phân công thợ',
      value: queue.waiting_technician ?? 0,
      icon: Clock,
      color: 'text-amber-500',
      bg: 'bg-amber-500/10 border-amber-500/20',
      link: '/admin/orders?status=RECEIVED',
    },
    {
      label: 'Đang sửa chữa / bảo trì',
      value: queue.in_service ?? 0,
      icon: Wrench,
      color: 'text-sky-500',
      bg: 'bg-sky-500/10 border-sky-500/20',
      link: '/admin/orders?status=IN_PROGRESS',
    },
    {
      label: 'Chờ thanh toán',
      value: queue.awaiting_payment ?? 0,
      icon: CreditCard,
      color: 'text-indigo-500',
      bg: 'bg-indigo-500/10 border-indigo-500/20',
      link: '/admin/orders?status=PENDING_PAYMENT',
    },
    {
      label: 'Chờ nghiệm thu',
      value: queue.awaiting_acceptance ?? 0,
      icon: CheckCircle2,
      color: 'text-emerald-500',
      bg: 'bg-emerald-500/10 border-emerald-500/20',
      link: '/admin/orders?status=READY_FOR_ACCEPTANCE',
    },
    {
      label: 'Chờ duyệt bảo hành',
      value: queue.warranty_review ?? 0,
      icon: ShieldAlert,
      color: 'text-purple-500',
      bg: 'bg-purple-500/10 border-purple-500/20',
      link: '/admin/orders?status=WARRANTY_PENDING',
    },
    {
      label: 'Việc quá giờ hẹn',
      value: queue.overdue ?? 0,
      icon: AlertTriangle,
      color: 'text-destructive',
      bg: 'bg-destructive/10 border-destructive/20',
      link: '/admin/orders',
      isWarning: (queue.overdue ?? 0) > 0,
    },
  ];

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <span>Hàng chờ Vận hành Văn phòng</span>
          <Badge variant="outline" className="text-[11px] font-normal">
            Realtime
          </Badge>
        </h3>
        <Link
          to="/admin/orders"
          className="text-xs text-primary hover:underline flex items-center gap-1 font-medium"
        >
          Xem tất cả đơn hàng
          <ArrowRight className="size-3" />
        </Link>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {items.map((it, idx) => {
          const Icon = it.icon;
          return (
            <Link key={idx} to={it.link}>
              <Card
                className={`transition-all hover:shadow-md cursor-pointer border ${it.bg} h-full`}
              >
                <CardContent className="p-3.5 flex flex-col justify-between h-full space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-muted-foreground line-clamp-1">
                      {it.label}
                    </span>
                    <Icon className={`size-4 ${it.color} shrink-0`} />
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span
                      className={`text-2xl font-bold font-mono ${
                        it.isWarning ? 'text-destructive' : 'text-foreground'
                      }`}
                    >
                      {it.value}
                    </span>
                    {it.isWarning && (
                      <span className="text-[10px] text-destructive font-semibold uppercase tracking-wider">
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
