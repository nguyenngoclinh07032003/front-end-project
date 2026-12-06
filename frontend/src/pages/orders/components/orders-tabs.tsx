import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { OfficeRequestItem, StatusGroup } from '../types/order.types';

interface OrdersTabsProps {
  currentTab: StatusGroup;
  onTabChange: (tab: StatusGroup) => void;
  items: OfficeRequestItem[];
  totalCount?: number;
}

export function OrdersTabs({
  currentTab,
  onTabChange,
  items,
  totalCount,
}: OrdersTabsProps) {
  // Count by tab (page-level counts for filtered statuses; server total when on ALL)
  const counts = {
    ALL: currentTab === 'ALL' && typeof totalCount === 'number' ? totalCount : items.length,
    WAITING_TECHNICIAN: items.filter((i) => i.request_status === 'RECEIVED').length,
    IN_SERVICE: items.filter((i) =>
      [
        'ASSIGNED',
        'IN_PROGRESS',
        'DIAGNOSED_PENDING_QUOTATION',
        'READY_FOR_REPAIR',
        'OUT_OF_WARRANTY',
      ].includes(i.request_status),
    ).length,
    AWAITING_PAYMENT: items.filter((i) =>
      [
        'PENDING_PAYMENT',
        'PARTIALLY_PAID_RECEIVABLE',
        'PENDING_REVIEW',
      ].includes(i.request_status),
    ).length,
    AWAITING_ACCEPTANCE: items.filter(
      (i) => i.request_status === 'READY_FOR_ACCEPTANCE',
    ).length,
    WARRANTY_REVIEW: items.filter((i) => i.request_status === 'WARRANTY_PENDING')
      .length,
    COMPLETED: items.filter((i) => i.request_status === 'COMPLETED').length,
    CANCELLED: items.filter((i) =>
      ['CANCELLED_BY_CUSTOMER', 'CANCELLED_BY_STAFF'].includes(i.request_status),
    ).length,
  };

  return (
    <div className="w-full overflow-x-auto pb-1">
      <Tabs
        value={currentTab}
        onValueChange={(v) => onTabChange(v as StatusGroup)}
        className="w-full"
      >
        <TabsList className="h-10 w-max min-w-full justify-start gap-1 rounded-xl border border-border/70 bg-muted/50 p-1">
          <TabsTrigger value="ALL" className="text-xs gap-1.5 px-3 whitespace-nowrap">
            Tất cả
            <Badge variant="secondary" className="h-4 px-1.5 py-0 font-mono text-[10px]">
              {counts.ALL}
            </Badge>
          </TabsTrigger>

          <TabsTrigger value="WAITING_TECHNICIAN" className="text-xs gap-1.5 px-3 whitespace-nowrap">
            <span className="size-1.5 rounded-full bg-amber-500 shrink-0" />
            Chờ thợ
            {counts.WAITING_TECHNICIAN > 0 && (
              <Badge className="h-4 bg-amber-500 px-1.5 py-0 font-mono text-[10px] text-white">
                {counts.WAITING_TECHNICIAN}
              </Badge>
            )}
          </TabsTrigger>

          <TabsTrigger value="IN_SERVICE" className="text-xs gap-1.5 px-3 whitespace-nowrap">
            <span className="size-1.5 rounded-full bg-blue-500 shrink-0" />
            Đang phục vụ
            {counts.IN_SERVICE > 0 && (
              <Badge variant="secondary" className="h-4 px-1.5 py-0 font-mono text-[10px]">
                {counts.IN_SERVICE}
              </Badge>
            )}
          </TabsTrigger>

          <TabsTrigger value="AWAITING_PAYMENT" className="text-xs gap-1.5 px-3 whitespace-nowrap">
            <span className="size-1.5 rounded-full bg-sky-500 shrink-0" />
            Chờ thanh toán
            {counts.AWAITING_PAYMENT > 0 && (
              <Badge className="h-4 bg-sky-500 px-1.5 py-0 font-mono text-[10px] text-white">
                {counts.AWAITING_PAYMENT}
              </Badge>
            )}
          </TabsTrigger>

          <TabsTrigger value="AWAITING_ACCEPTANCE" className="text-xs gap-1.5 px-3 whitespace-nowrap">
            <span className="size-1.5 rounded-full bg-emerald-500 shrink-0" />
            Chờ nghiệm thu
            {counts.AWAITING_ACCEPTANCE > 0 && (
              <Badge className="h-4 bg-emerald-500 px-1.5 py-0 font-mono text-[10px] text-white">
                {counts.AWAITING_ACCEPTANCE}
              </Badge>
            )}
          </TabsTrigger>

          <TabsTrigger value="WARRANTY_REVIEW" className="text-xs gap-1.5 px-3 whitespace-nowrap">
            <span className="size-1.5 rounded-full bg-purple-500 shrink-0" />
            Bảo hành
            {counts.WARRANTY_REVIEW > 0 && (
              <Badge variant="secondary" className="h-4 px-1.5 py-0 font-mono text-[10px]">
                {counts.WARRANTY_REVIEW}
              </Badge>
            )}
          </TabsTrigger>

          <TabsTrigger value="COMPLETED" className="text-xs gap-1.5 px-3 whitespace-nowrap">
            Hoàn thành
            {counts.COMPLETED > 0 && (
              <Badge variant="secondary" className="h-4 px-1.5 py-0 font-mono text-[10px]">
                {counts.COMPLETED}
              </Badge>
            )}
          </TabsTrigger>

          <TabsTrigger value="CANCELLED" className="text-xs gap-1.5 px-3 whitespace-nowrap">
            Đã hủy
            {counts.CANCELLED > 0 && (
              <Badge variant="secondary" className="h-4 px-1.5 py-0 font-mono text-[10px]">
                {counts.CANCELLED}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>
      </Tabs>
    </div>
  );
}

