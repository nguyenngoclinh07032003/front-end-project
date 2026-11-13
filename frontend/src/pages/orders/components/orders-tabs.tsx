import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { OfficeRequestItem, StatusGroup } from '../types/order.types';

interface OrdersTabsProps {
  currentTab: StatusGroup;
  onTabChange: (tab: StatusGroup) => void;
  items: OfficeRequestItem[];
}

export function OrdersTabs({
  currentTab,
  onTabChange,
  items,
}: OrdersTabsProps) {
  // Count by tab
  const counts = {
    ALL: items.length,
    WAITING_TECHNICIAN: items.filter((i) => i.request_status === 'RECEIVED').length,
    IN_SERVICE: items.filter((i) =>
      [
        'ASSIGNED',
        'TRAVEL_STARTED',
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
        <TabsList className="h-10 w-full justify-start gap-1 bg-muted/60 p-1">
          <TabsTrigger value="ALL" className="text-xs gap-1.5 px-3">
            Tất cả
            <Badge variant="secondary" className="text-[10px] py-0 px-1.5 h-4">
              {counts.ALL}
            </Badge>
          </TabsTrigger>

          <TabsTrigger value="WAITING_TECHNICIAN" className="text-xs gap-1.5 px-3">
            Chờ thợ
            {counts.WAITING_TECHNICIAN > 0 && (
              <Badge className="bg-amber-500 text-white text-[10px] py-0 px-1.5 h-4">
                {counts.WAITING_TECHNICIAN}
              </Badge>
            )}
          </TabsTrigger>

          <TabsTrigger value="IN_SERVICE" className="text-xs gap-1.5 px-3">
            Đang phục vụ
            {counts.IN_SERVICE > 0 && (
              <Badge variant="secondary" className="text-[10px] py-0 px-1.5 h-4">
                {counts.IN_SERVICE}
              </Badge>
            )}
          </TabsTrigger>

          <TabsTrigger value="AWAITING_PAYMENT" className="text-xs gap-1.5 px-3">
            Chờ trả tiền
            {counts.AWAITING_PAYMENT > 0 && (
              <Badge className="bg-sky-500 text-white text-[10px] py-0 px-1.5 h-4">
                {counts.AWAITING_PAYMENT}
              </Badge>
            )}
          </TabsTrigger>

          <TabsTrigger value="AWAITING_ACCEPTANCE" className="text-xs gap-1.5 px-3">
            Chờ nghiệm thu
            {counts.AWAITING_ACCEPTANCE > 0 && (
              <Badge className="bg-emerald-500 text-white text-[10px] py-0 px-1.5 h-4">
                {counts.AWAITING_ACCEPTANCE}
              </Badge>
            )}
          </TabsTrigger>

          <TabsTrigger value="WARRANTY_REVIEW" className="text-xs gap-1.5 px-3">
            Bảo hành
            {counts.WARRANTY_REVIEW > 0 && (
              <Badge variant="secondary" className="text-[10px] py-0 px-1.5 h-4">
                {counts.WARRANTY_REVIEW}
              </Badge>
            )}
          </TabsTrigger>

          <TabsTrigger value="COMPLETED" className="text-xs gap-1.5 px-3">
            Xong
            {counts.COMPLETED > 0 && (
              <Badge variant="secondary" className="text-[10px] py-0 px-1.5 h-4">
                {counts.COMPLETED}
              </Badge>
            )}
          </TabsTrigger>

          <TabsTrigger value="CANCELLED" className="text-xs gap-1.5 px-3">
            Đã hủy
            {counts.CANCELLED > 0 && (
              <Badge variant="secondary" className="text-[10px] py-0 px-1.5 h-4">
                {counts.CANCELLED}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>
      </Tabs>
    </div>
  );
}

