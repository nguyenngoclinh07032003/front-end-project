import { useState } from 'react';
import {
  AlertTriangle,
  Ban,
  CalendarClock,
  Check,
  Clock,
  Copy,
  Cpu,
  DollarSign,
  FileCheck,
  FileText,
  Loader2,
  MapPin,
  MoreHorizontal,
  Pencil,
  Phone,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Star,
  Trash2,
  User,
  UserCheck,
  Users,
  Wrench,
  XCircle,
} from 'lucide-react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { EWarrantyInfo, MaterialWarrantyItem, OfficeRequestItem } from '../types/order.types';
import {
  useOfficeOrderDetail,
  useOfficeOrderBill,
  useAcceptanceRecords,
  useRemoveSupportTechnicianMutation,
} from '../api/orders.queries';
import { formatVnd } from './orders-table';
import { OrderBillingTab } from './order-billing-tab';
import { OrderRecordsTab } from './order-records-tab';
import { WarrantyCard } from './warranty-card';
import { ConfirmDeleteDialog } from '@/components/common/confirm-delete-dialog';
import { ProcedureProgressCard } from '@/components/common/procedure-progress-card';
import { MaterialWarrantyDialog } from './material-warranty-dialog';
import { FollowUpDialog } from './follow-up-dialog';
import {
  getOrderCustomerName,
  getOrderCustomerPhone,
  getOrderCustomerAddress,
  getOrderCustomerBadgeType,
} from '../utils/order-customer.utils';
import { getOrderTechnicianInfo } from '../utils/order-technician.utils';
import { checkReworkEligibility } from '../utils/rework.utils';

function getMaterialWarrantyBadge(
  warranty?: MaterialWarrantyItem | null,
  isOrderCompleted = false,
) {
  if (!warranty) return null;
  const durationLabel = warranty.warranty_months
    ? ` (${warranty.warranty_months}T)`
    : warranty.warranty_days
      ? ` (${warranty.warranty_days}N)`
      : '';

  let status = warranty.status || warranty.warranty_status || 'PENDING';
  let remainingDays = warranty.remaining_days;

  // Khi đơn đã hoàn thành hoặc có nghiệm thu ĐẠT, bảo hành linh kiện tự động kích hoạt có hiệu lực
  if (isOrderCompleted && (status === 'PENDING' || !status)) {
    status = 'VALID';
    if (remainingDays === undefined) {
      remainingDays = warranty.warranty_months
        ? warranty.warranty_months * 30
        : warranty.warranty_days || 180;
    }
  }

  switch (status) {
    case 'VALID':
      return {
        label:
          remainingDays !== undefined
            ? `Bảo hành: Còn ${remainingDays} ngày${durationLabel}`
            : `Bảo hành còn hiệu lực${durationLabel}`,
        className:
          'bg-emerald-500/10 text-emerald-600 border-emerald-500/30 dark:text-emerald-400',
      };
    case 'EXPIRING_SOON':
      return {
        label:
          remainingDays !== undefined
            ? `Sắp hết hạn (${remainingDays} ngày)${durationLabel}`
            : `Sắp hết hạn bảo hành${durationLabel}`,
        className:
          'bg-amber-500/10 text-amber-600 border-amber-500/30 dark:text-amber-400',
      };
    case 'OUT_OF_WARRANTY':
      return {
        label: `Hết hạn bảo hành${durationLabel}`,
        className: 'bg-muted text-muted-foreground border-border',
      };
    case 'REPLACED':
      return {
        label: `Đã đổi linh kiện mới${durationLabel}`,
        className:
          'bg-sky-500/10 text-sky-600 border-sky-500/30 dark:text-sky-400',
      };
    case 'VOID':
      return {
        label: 'Đã hủy bảo hành',
        className: 'bg-destructive/10 text-destructive border-destructive/30',
      };
    case 'PENDING':
    default:
      return {
        label: `Chờ kích hoạt${durationLabel || ' (6T)'}`,
        className:
          'bg-blue-500/10 text-blue-600 border-blue-500/30 dark:text-blue-400',
      };
  }
}

interface OrderDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: OfficeRequestItem | null;
  onOpenCancel: (order: OfficeRequestItem) => void;
  onOpenPayment: (order: OfficeRequestItem) => void;
  onOpenAcceptance: (order: OfficeRequestItem) => void;
  onOpenRework: (order: OfficeRequestItem) => void;
  onOpenReceiptViewer: (attachmentId: number) => void;
  onOpenWarrantyDecision?: (order: OfficeRequestItem) => void;
  canManage?: boolean;
  canAssign?: boolean;
}

function getQuotationTypeBadge(type?: string) {
  if (type === 'INITIAL') {
    return {
      label: 'Báo giá ban đầu',
      className: 'border-blue-500/40 text-blue-600 bg-blue-500/10',
    };
  }
  if (type === 'SUPPLEMENTAL') {
    return {
      label: 'Báo giá phát sinh',
      className: 'border-amber-500/40 text-amber-600 bg-amber-500/10',
    };
  }
  return {
    label: type || 'Báo giá',
    className: 'text-muted-foreground',
  };
}

function getQuotationStatusBadge(status?: string) {
  switch (status) {
    case 'REVISION_REQUESTED':
      return {
        label: 'Khách yêu cầu báo giá lại',
        className: 'border-amber-500/40 text-amber-600 bg-amber-500/10 font-semibold',
      };
    case 'PENDING':
      return {
        label: 'Chờ khách duyệt',
        className: 'border-sky-500/40 text-sky-600 bg-sky-500/10',
      };
    case 'APPROVED':
      return {
        label: 'Đã duyệt',
        className: 'border-emerald-500/40 text-emerald-600 bg-emerald-500/10',
      };
    case 'REJECTED':
      return {
        label: 'Đã từ chối',
        className: 'border-destructive/40 text-destructive bg-destructive/10',
      };
    case 'REVISED':
      return {
        label: 'Đã cập nhật',
        className: 'border-purple-500/40 text-purple-600 bg-purple-500/10',
      };
    default:
      return {
        label: status || '—',
        className: 'text-muted-foreground',
      };
  }
}

export function OrderDetailDialog({
  open,
  onOpenChange,
  order: initialOrder,
  onOpenCancel,
  onOpenPayment,
  onOpenAcceptance,
  onOpenRework,
  onOpenReceiptViewer,
  onOpenWarrantyDecision,
  canManage = true,
  canAssign = false,
}: OrderDetailDialogProps) {
  const navigate = useNavigate();
  const orderId = initialOrder?.request_id;

  const [warrantyDialogState, setWarrantyDialogState] = useState<{
    open: boolean;
    warranty: MaterialWarrantyItem | null;
    mode: 'edit' | 'replace' | 'void';
    itemName?: string;
  }>({
    open: false,
    warranty: null,
    mode: 'edit',
    itemName: '',
  });

  const [followUpState, setFollowUpState] = useState<{
    open: boolean;
    mode: 'SCHEDULE' | 'RESCHEDULE';
  }>({
    open: false,
    mode: 'SCHEDULE',
  });

  const [copiedSerial, setCopiedSerial] = useState<string | null>(null);
  const [supportTechToRemove, setSupportTechToRemove] = useState<{
    id: number;
    name: string;
  } | null>(null);

  const handleCopySerial = (serial: string) => {
    void navigator.clipboard.writeText(serial);
    setCopiedSerial(serial);
    toast.success(`Đã sao chép số Seri: ${serial}`);
    setTimeout(() => setCopiedSerial(null), 2000);
  };

  const removeSupportTechMutation = useRemoveSupportTechnicianMutation();

  // Polling chi tiết đơn hàng mỗi 15s theo đặc tả SUC-026
  const { data: detailData, isLoading } = useOfficeOrderDetail(
    open && orderId ? orderId : null,
  );
  const { data: billData } = useOfficeOrderBill(
    open && orderId ? orderId : null,
  );
  const { data: acceptanceRecords } = useAcceptanceRecords(
    open && orderId ? orderId : null,
  );

  const order: OfficeRequestItem | null = detailData
    ? ({
        ...initialOrder,
        ...detailData,
        assigned_technician:
          detailData.assigned_technician ||
          initialOrder?.assigned_technician ||
          null,
        technician:
          detailData.technician ||
          initialOrder?.technician ||
          null,
      } as OfficeRequestItem)
    : initialOrder;
  if (!order) return null;

  const bill = billData?.bill ?? order.bill;
  const paymentStatus = billData?.payment_status ?? bill?.payment_status;
  const remaining = billData !== undefined
    ? Number(billData.remaining_amount || 0)
    : (Number(bill?.remaining_amount) || 0);
  const amountDue =
    Number(billData?.bill?.amount_due) ||
    Number(bill?.amount_due) ||
    (billData ? (Number(billData.paid_amount || 0) + Number(billData.remaining_amount || 0)) : (Number(order.estimated_total) || 0));
  const supplementalTotal =
    Number(bill?.supplemental_total) ||
    Number(bill?.quotation_total) ||
    0;

  const hasPassedAcc = Boolean(
    acceptanceRecords?.some((r) => r.acceptance_outcome === 'PASSED'),
  );
  const isOrderDone = order.request_status === 'COMPLETED' || hasPassedAcc;

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-none sm:w-[680px] md:w-[780px] lg:w-[860px] p-0 gap-0 flex flex-col h-full inset-y-0 end-0 border-s shadow-2xl [&_[data-slot=sheet-close]]:top-4.5 [&_[data-slot=sheet-close]]:end-5"
      >
        {/* Header */}
        <SheetHeader className="p-5 pb-3 border-b border-border bg-muted/10 shrink-0">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <SheetTitle className="text-base font-bold font-mono text-primary">
                  {order.request_code}
                </SheetTitle>
                <Badge variant="outline" className="text-xs font-semibold">
                  {order.status_label || order.request_status}
                </Badge>
                {order.request_type === 'WARRANTY' && (
                  <Badge variant="outline" className="text-xs border-amber-500/40 text-amber-600 bg-amber-500/10">
                    Bảo hành
                  </Badge>
                )}
                {isLoading && (
                  <Loader2 className="size-3.5 animate-spin text-muted-foreground ml-1" />
                )}
              </div>
              <SheetDescription className="text-xs mt-1">
                Nguồn: {order.request_source === 'HOTLINE' ? '📞 Đặt qua Tổng đài' : order.request_source === 'REWORK' ? '🔄 Đơn khắc phục 3 ngày' : '📱 App Khách hàng'} • Tạo lúc: {new Date(order.created_at).toLocaleString('vi-VN')}
                {order.original_request_id != null && (
                  <span className="block mt-0.5 text-primary font-medium">
                    🔗 Khắc phục sự cố cho đơn gốc: #{order.original_request_id}
                  </span>
                )}
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        {/* Sheet Body containing Tab Navigation */}
        <SheetBody className="grow overflow-hidden p-0 flex flex-col">
          <Tabs defaultValue="general" className="flex flex-col flex-1 overflow-hidden">
            <div className="px-5 pt-2.5 border-b border-border bg-muted/10 shrink-0 overflow-x-auto">
              <TabsList className="bg-muted/50 p-1 w-max min-w-full sm:w-auto">
                <TabsTrigger value="general" className="text-xs gap-1.5 whitespace-nowrap">
                  <FileText className="size-3.5" />
                  Chi tiết đơn
                </TabsTrigger>
                <TabsTrigger value="progress" className="text-xs gap-1.5 whitespace-nowrap">
                  <Clock className="size-3.5" />
                  Tiến trình
                  {order.procedure &&
                  !Array.isArray(order.procedure) &&
                  'progress_percent' in order.procedure ? (
                    <Badge
                      variant="outline"
                      className="text-[10px] py-0 px-1.5 h-4 bg-primary/10 text-primary border-primary/25 font-mono"
                    >
                      {order.procedure.progress_percent}%
                    </Badge>
                  ) : order.timeline && order.timeline.length > 0 ? (
                    <Badge
                      variant="outline"
                      className="text-[10px] py-0 px-1.5 h-4 bg-muted text-muted-foreground font-mono"
                    >
                      {order.timeline.length}
                    </Badge>
                  ) : null}
                </TabsTrigger>
                <TabsTrigger value="billing" className="text-xs gap-1.5 whitespace-nowrap">
                  <DollarSign className="size-3.5" />
                  Thanh toán
                </TabsTrigger>
                <TabsTrigger value="records" className="text-xs gap-1.5 whitespace-nowrap">
                  <FileCheck className="size-3.5" />
                  Biên bản & Hóa đơn
                </TabsTrigger>
              </TabsList>
            </div>

          {/* Tab 1: Chi tiết đơn */}
          <TabsContent value="general" className="flex-1 overflow-y-auto p-5 space-y-4 text-xs m-0">
            {/* 1. Customer & Technician Info Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {/* Customer Box */}
            <div className="rounded-xl border border-border/80 bg-muted/30 p-3.5 space-y-2">
              <span className="font-semibold text-foreground flex items-center gap-1.5 text-xs text-primary">
                <User className="size-3.5" />
                Thông tin Khách hàng
              </span>
              <div className="space-y-1">
                <div className="font-medium text-sm text-foreground flex items-center flex-wrap gap-1.5">
                  <span>{getOrderCustomerName(order)}</span>
                  {(() => {
                    const badgeType = getOrderCustomerBadgeType(order);
                    switch (badgeType) {
                      case 'HOTLINE':
                        return (
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <Badge variant="outline" className="text-[10px] py-0 px-1.5 font-normal text-sky-600 border-sky-500/30 bg-sky-500/5">
                              <Phone className="size-2.5 mr-1 inline" />
                              Đặt qua Hotline
                            </Badge>
                            {order.customer?.has_account ? (
                              <Badge variant="secondary" className="text-[10px] py-0 px-1.5 font-normal bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
                                Có tài khoản App{order.customer_tier_name ? ` • ${order.customer_tier_name}` : ''}
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="text-[10px] py-0 px-1.5 font-normal text-muted-foreground bg-muted/40">
                                Chưa có tài khoản App
                              </Badge>
                            )}
                          </div>
                        );
                      case 'APP_ACCOUNT':
                        return (
                          <Badge variant="secondary" className="text-[10px] py-0 px-1.5 font-normal bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
                            Có tài khoản App{order.customer_tier_name ? ` • ${order.customer_tier_name}` : ''}
                          </Badge>
                        );
                      case 'NO_ACCOUNT':
                        return (
                          <Badge variant="outline" className="text-[10px] py-0 px-1.5 font-normal text-muted-foreground bg-muted/40">
                            Chưa tạo tài khoản App
                          </Badge>
                        );
                      case 'WALK_IN':
                      default:
                        return (
                          <Badge variant="outline" className="text-[10px] py-0 px-1.5 font-normal text-muted-foreground">
                            Khách vãng lai
                          </Badge>
                        );
                    }
                  })()}
                </div>
                {/* SĐT không che với văn phòng theo SUC-026 */}
                <div className="text-muted-foreground font-mono flex items-center gap-1 font-semibold">
                  <Phone className="size-3 text-primary" />
                  {getOrderCustomerPhone(order)}
                </div>
                <div className="text-muted-foreground flex items-start gap-1">
                  <MapPin className="size-3 shrink-0 mt-0.5 text-primary" />
                  <span>{getOrderCustomerAddress(order)}</span>
                </div>
              </div>
            </div>

            {/* Technician Box */}
            <div className="rounded-xl border border-border/80 bg-muted/30 p-3.5 space-y-2">
              <span className="font-semibold text-foreground flex items-center gap-1.5 text-xs text-primary">
                <Wrench className="size-3.5" />
                Kỹ thuật viên Phụ trách
              </span>
              {(() => {
                const tech = getOrderTechnicianInfo(order);

                if (tech && tech.technician_name) {
                  return (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-medium text-sm text-foreground flex items-center gap-1.5 flex-wrap">
                          <span>{tech.technician_name}</span>
                          {order.support_technicians && order.support_technicians.length > 0 && (
                            <Badge
                              variant="outline"
                              className="text-[10px] py-0 px-1.5 bg-amber-500/10 text-amber-600 border-amber-500/30"
                            >
                              Thợ chính (Lead)
                            </Badge>
                          )}
                        </div>
                        {canAssign && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-6 text-[11px] px-2 gap-1 border-primary/30 text-primary hover:bg-primary/10"
                            onClick={() => {
                              onOpenChange(false);
                              navigate('/admin/technicians');
                            }}
                          >
                            <UserCheck className="size-3" />
                            Đổi thợ
                          </Button>
                        )}
                      </div>
                      {tech.technician_code && (
                        <div className="text-muted-foreground font-mono text-[11px]">
                          Mã nhân viên: {tech.technician_code}
                        </div>
                      )}
                      {tech.phone && (
                        <div className="text-muted-foreground font-mono flex items-center gap-1 text-[11px]">
                          <Phone className="size-3 text-primary" />
                          {tech.phone}
                        </div>
                      )}

                      {/* Danh sách thợ phụ hỗ trợ nếu có */}
                      {order.support_technicians && order.support_technicians.length > 0 && (
                        <div className="pt-2 border-t border-border/60 space-y-1.5">
                          <span className="text-[11px] font-semibold text-foreground flex items-center gap-1">
                            <Users className="size-3 text-primary" />
                            Thợ phụ phối hợp ({order.support_technicians.length})
                          </span>
                          <div className="space-y-1">
                            {order.support_technicians.map((sup, sIdx) => {
                              const sId = sup.support_id ?? sup.id ?? sup.technician_id ?? sIdx;
                              const sName =
                                sup.technician_name || sup.full_name || `Thợ phụ #${sup.technician_id}`;
                              const sCode = sup.technician_code || sup.employee_code;

                              return (
                                <div
                                  key={sId}
                                  className="flex items-center justify-between p-1.5 rounded-lg bg-card/80 border border-border/60 text-xs"
                                >
                                  <div className="space-y-0.5">
                                    <div className="font-medium text-foreground flex items-center gap-1.5">
                                      <span>{sName}</span>
                                      <Badge
                                        variant="outline"
                                        className="text-[9px] py-0 px-1 bg-primary/10 text-primary border-primary/20"
                                      >
                                        Thợ phụ
                                      </Badge>
                                    </div>
                                    <div className="flex items-center gap-2 text-[10px] text-muted-foreground font-mono">
                                      {sCode && <span>{sCode}</span>}
                                      {sup.phone && <span>{sup.phone}</span>}
                                    </div>
                                    {sup.covered_categories && sup.covered_categories.length > 0 && (
                                      <div className="flex flex-wrap gap-1 pt-0.5">
                                        {sup.covered_categories.map((c) => (
                                          <Badge
                                            key={c.category_id}
                                            variant="secondary"
                                            className="text-[9px] py-0 px-1 text-muted-foreground"
                                          >
                                            {c.category_name}
                                          </Badge>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                  {canAssign && (
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive"
                                      disabled={removeSupportTechMutation.isPending}
                                      onClick={() =>
                                        setSupportTechToRemove({ id: sId, name: sName })
                                      }
                                      title="Gỡ thợ phụ"
                                    >
                                      <Trash2 className="size-3" />
                                    </Button>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }
                return (
                  <div className="py-2 text-muted-foreground space-y-2">
                    <p className="text-xs">Đơn chưa có kỹ thuật viên nhận (chờ bộ phận điều phối phân công).</p>
                    {canAssign && (
                      <Button
                        size="sm"
                        className="h-7 text-xs gap-1.5 bg-primary text-primary-foreground font-medium"
                        onClick={() => {
                          onOpenChange(false);
                          navigate('/admin/technicians');
                        }}
                      >
                        <UserCheck className="size-3.5" />
                        Giao thợ ngay
                      </Button>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>

          {/* 2. Dịch vụ đã đặt & Lịch hẹn */}
          <div className="space-y-2">
            <span className="font-semibold text-foreground flex items-center gap-1.5 text-xs">
              <Clock className="size-3.5 text-primary" />
              Thời gian & Vấn đề thiết bị
            </span>
            <div className="rounded-xl border border-border/80 p-3.5 bg-card space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground">Thời gian khách chọn:</span>
                <span className="font-semibold font-mono text-foreground">
                  {order.preferred_time
                    ? new Date(order.preferred_time).toLocaleString('vi-VN')
                    : 'Linh hoạt'}
                  {order.preferred_time_end && ` - ${new Date(order.preferred_time_end).toLocaleTimeString('vi-VN')}`}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground">Mô tả sự cố / yêu cầu:</span>
                <p className="font-medium text-foreground mt-0.5">
                  {order.problem_description || 'Không có mô tả chi tiết.'}
                </p>
              </div>

              {/* Dịch vụ đã đặt ban đầu */}
              {Boolean(order.items && order.items.length > 0) && (
                <div className="pt-2 border-t border-border/60">
                  <span className="text-muted-foreground block mb-1.5 font-medium">
                    Dịch vụ đã chọn ({order.items?.length || 0}):
                  </span>
                  <div className="space-y-1">
                    {order.items?.map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between text-xs py-0.5">
                        <span className="text-foreground">
                          • {item.service_name || `Dịch vụ #${item.service_id}`}
                          <span className="text-muted-foreground ml-1">x{item.qty}</span>
                        </span>
                        {item.price != null && (
                          <span className="font-mono text-muted-foreground">
                            {formatVnd(item.price * item.qty)}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Fallback services_summary nếu không có items[] chi tiết */}
              {(!order.items || order.items.length === 0) && Boolean(order.services_summary && order.services_summary.length > 0) && (
                <div className="pt-2 border-t border-border/60">
                  <span className="text-muted-foreground block mb-1.5 font-medium">
                    Danh mục dịch vụ:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {order.services_summary?.map((svc, idx) => (
                      <Badge key={idx} variant="secondary" className="text-[11px] font-normal">
                        {svc}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 2.0 Thẻ bảo hành điện tử */}
          {(() => {
            const isWarrantyOrder =
              order.request_type === 'WARRANTY' || order.request_source === 'REWORK';
            const baseWarranty = isWarrantyOrder
              ? order.original_warranty
              : order.warranty;

            // Khi đã tải chi tiết đơn mà backend trả warranty === null (hoặc original_warranty === null),
            // không tự tính lại từ danh mục dịch vụ — hiển thị ngay "Không có bảo hành dịch vụ".
            let finalWarranty: EWarrantyInfo | null = null;

            if (baseWarranty && baseWarranty.status !== 'NO_WARRANTY') {
              const wDays =
                baseWarranty.warranty_days ||
                (baseWarranty.starts_at && baseWarranty.expires_at
                  ? Math.max(
                      1,
                      Math.round(
                        (new Date(baseWarranty.expires_at).getTime() -
                          new Date(baseWarranty.starts_at).getTime()) /
                          (1000 * 60 * 60 * 24),
                      ),
                    )
                  : 0);

              if (wDays > 0 || Boolean(baseWarranty.expires_at)) {
                finalWarranty = {
                  ...baseWarranty,
                  warranty_days: wDays,
                  remaining_days:
                    baseWarranty.remaining_days ??
                    (baseWarranty.expires_at
                      ? Math.max(
                          0,
                          Math.ceil(
                            (new Date(baseWarranty.expires_at).getTime() - Date.now()) /
                              (1000 * 60 * 60 * 24),
                          ),
                        )
                      : wDays),
                };
              }
            }

            // Đơn không có bảo hành dịch vụ (warranty === null hoặc NO_WARRANTY)
            if (
              !finalWarranty ||
              finalWarranty.status === 'NO_WARRANTY' ||
              (finalWarranty.warranty_days || 0) === 0
            ) {
              if (
                baseWarranty === null ||
                order.request_status === 'COMPLETED' ||
                isOrderDone
              ) {
                return (
                  <div className="p-3 rounded-xl border border-border/80 bg-muted/20 text-xs text-muted-foreground flex items-center justify-between">
                    <span>
                      Không có bảo hành dịch vụ (Áp dụng chính sách khắc phục miễn phí trong 72 giờ).
                    </span>
                    <Badge
                      variant="outline"
                      className="bg-muted text-muted-foreground border-border text-[11px]"
                    >
                      Không bảo hành
                    </Badge>
                  </div>
                );
              }
              return null;
            }

            return (
              <WarrantyCard
                warranty={finalWarranty}
                title={isWarrantyOrder ? 'Bảo hành của đơn gốc' : 'Thẻ bảo hành điện tử'}
              />
            );
          })()}

          {/* 3. Chi tiết Báo giá & Linh kiện mua ngoài (nếu có) */}
          {Boolean(order.quotations && order.quotations.length > 0) && (
            <div className="space-y-3">
              <span className="font-semibold text-foreground flex items-center gap-1.5 text-xs">
                <FileText className="size-3.5 text-primary" />
                Danh sách Báo giá ({order.quotations!.length}) & Linh kiện phát sinh
              </span>

              {[...order.quotations!]
                .sort((a, b) => a.quotation_id - b.quotation_id)
                .map((q, qIdx, allArr) => {
                  const typeBadge = getQuotationTypeBadge(q.type);
                  const statusBadge = getQuotationStatusBadge(q.status);
                  const isLatest = qIdx === allArr.length - 1;
                  const sortedItems = [...(q.items || [])].sort(
                    (a, b) => a.quotation_item_id - b.quotation_item_id,
                  );

                  return (
                    <div
                      key={q.quotation_id || qIdx}
                      className="rounded-xl border border-border/80 overflow-hidden bg-card"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-muted/40 border-b border-border/60 text-xs">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-foreground">
                            Báo giá #{q.quotation_id}
                          </span>
                          <Badge
                            variant="outline"
                            className={`text-[10px] py-0 px-1.5 font-medium ${typeBadge.className}`}
                          >
                            {typeBadge.label}
                          </Badge>
                          <Badge
                            variant="outline"
                            className={`text-[10px] py-0 px-1.5 font-medium ${statusBadge.className}`}
                          >
                            {statusBadge.label}
                          </Badge>
                          {isLatest && allArr.length > 1 && (
                            <Badge
                              variant="secondary"
                              className="text-[10px] py-0 px-1.5 font-normal text-muted-foreground"
                            >
                              Mới nhất
                            </Badge>
                          )}
                        </div>
                        {Boolean(q.quotation_total) && (
                          <div className="text-[11px] font-mono text-muted-foreground">
                            Tổng mục: <span className="font-semibold text-foreground">{formatVnd(Number(q.quotation_total))}</span>
                          </div>
                        )}
                      </div>

                      <Table>
                        <TableHeader className="bg-muted/20">
                          <TableRow className="text-[11px]">
                            <TableHead>Hạng mục / Linh kiện</TableHead>
                            <TableHead className="w-[80px]">Loại</TableHead>
                            <TableHead className="w-[60px] text-center">SL</TableHead>
                            <TableHead className="w-[100px] text-right">Đơn giá</TableHead>
                            <TableHead className="w-[110px] text-right">Biên lai</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody className="text-[11px]">
                          {sortedItems.map((item, idx) => {
                            const itemWarranty =
                              item.material_warranty ||
                              item.warranties?.[0] ||
                              order.material_warranties?.find(
                                (w) => w.quotation_item_id === item.quotation_item_id,
                              );
                            const warrantyBadge = getMaterialWarrantyBadge(itemWarranty, isOrderDone);
                            const canManageWarranty =
                              itemWarranty &&
                              (itemWarranty.status === 'VALID' || itemWarranty.status === 'EXPIRING_SOON' || isOrderDone) &&
                              canManage;

                            return (
                              <TableRow key={item.quotation_item_id || idx} className="hover:bg-muted/10">
                                <TableCell className="font-medium py-2.5">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="text-foreground text-xs font-semibold">
                                      {item.description_snapshot}
                                    </span>
                                    {item.is_external_purchase ? (
                                      <Badge
                                        variant="outline"
                                        className="text-[9px] py-0 px-1 font-normal bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
                                      >
                                        Mua ngoài
                                      </Badge>
                                    ) : item.item_type === 'MATERIAL' ? (
                                      <Badge
                                        variant="outline"
                                        className="text-[9px] py-0 px-1 font-normal bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20"
                                      >
                                        Vật tư kho
                                      </Badge>
                                    ) : null}
                                  </div>

                                  {/* Khối quản lý Thẻ bảo hành linh kiện */}
                                  {itemWarranty ? (
                                    <div className="flex items-center gap-1.5 mt-1.5 flex-wrap text-xs">
                                      {/* 0. Mã bảo hành linh kiện BHLK-... (cả vật tư kho & mua ngoài; ẩn nếu dữ liệu cũ null) */}
                                      {itemWarranty.warranty_code && (
                                        <div className="inline-flex items-center gap-1 bg-primary/10 hover:bg-primary/15 border border-primary/25 rounded px-1.5 py-0.5 font-mono text-[10px] text-primary transition-colors">
                                          <ShieldCheck className="size-2.5 shrink-0" />
                                          <span className="font-semibold select-all">
                                            {itemWarranty.warranty_code}
                                          </span>
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              handleCopySerial(itemWarranty.warranty_code!);
                                            }}
                                            className="text-primary/70 hover:text-primary inline-flex ml-0.5"
                                            title="Sao chép mã bảo hành linh kiện"
                                          >
                                            {copiedSerial === itemWarranty.warranty_code ? (
                                              <Check className="size-2.5 text-emerald-500" />
                                            ) : (
                                              <Copy className="size-2.5" />
                                            )}
                                          </button>
                                        </div>
                                      )}

                                      {/* Mã bảo hành hãng (chỉ hàng mua ngoài có) */}
                                      {itemWarranty.external_warranty_code && (
                                        <div className="inline-flex items-center gap-1 bg-muted/60 border border-border/80 rounded px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                                          <span>Hãng:</span>
                                          <span className="font-semibold text-foreground select-all">
                                            {itemWarranty.external_warranty_code}
                                          </span>
                                        </div>
                                      )}

                                      {/* 1. Chip Số Seri có nút copy 1-click */}
                                      {itemWarranty.serial_number ? (
                                        <div className="inline-flex items-center gap-1 bg-muted/70 hover:bg-muted border border-border/80 rounded px-1.5 py-0.5 font-mono text-[10px] text-foreground transition-colors">
                                          <Cpu className="size-2.5 text-blue-500 shrink-0" />
                                          <span className="font-semibold select-all">
                                            SN: {itemWarranty.serial_number}
                                          </span>
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              handleCopySerial(itemWarranty.serial_number!);
                                            }}
                                            className="text-muted-foreground hover:text-foreground inline-flex ml-0.5"
                                            title="Sao chép số Serial"
                                          >
                                            {copiedSerial === itemWarranty.serial_number ? (
                                              <Check className="size-2.5 text-emerald-500" />
                                            ) : (
                                              <Copy className="size-2.5" />
                                            )}
                                          </button>
                                        </div>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setWarrantyDialogState({
                                              open: true,
                                              warranty: itemWarranty,
                                              mode: 'edit',
                                              itemName: item.description_snapshot,
                                            })
                                          }
                                          className="inline-flex items-center gap-1 border border-dashed border-amber-500/50 bg-amber-500/5 hover:bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors"
                                          title="Nhập số Serial linh kiện"
                                        >
                                          <Pencil className="size-2.5" />
                                          + Thêm số Seri
                                        </button>
                                      )}

                                      {/* 2. Badge Thời hạn bảo hành */}
                                      {warrantyBadge && (
                                        <Badge
                                          variant="outline"
                                          className={`text-[9px] py-0 px-1.5 font-normal ${warrantyBadge.className}`}
                                        >
                                          {warrantyBadge.label}
                                        </Badge>
                                      )}

                                      {/* 3. Nút Thao tác tinh gọn: Sửa Seri & Dropdown */}
                                      {canManage && (
                                        <div className="inline-flex items-center gap-1 ml-auto">
                                          {itemWarranty.status !== 'VOID' && itemWarranty.status !== 'REPLACED' && (
                                            <Button
                                              type="button"
                                              size="sm"
                                              variant="outline"
                                              className="h-5 text-[9px] px-1.5 gap-1 text-amber-600 border-amber-500/30 hover:bg-amber-500/10"
                                              onClick={() =>
                                                setWarrantyDialogState({
                                                  open: true,
                                                  warranty: itemWarranty,
                                                  mode: 'edit',
                                                  itemName: item.description_snapshot,
                                                })
                                              }
                                              title="Sửa số Seri và thời gian bảo hành"
                                            >
                                              <Pencil className="size-2.5" />
                                              Sửa Seri & Hạn
                                            </Button>
                                          )}

                                          {canManageWarranty && (
                                            <DropdownMenu>
                                              <DropdownMenuTrigger asChild>
                                                <Button
                                                  type="button"
                                                  size="sm"
                                                  variant="ghost"
                                                  className="h-5 w-5 p-0 text-muted-foreground hover:text-foreground"
                                                  title="Thao tác bảo hành khác"
                                                >
                                                  <MoreHorizontal className="size-3" />
                                                </Button>
                                              </DropdownMenuTrigger>
                                              <DropdownMenuContent align="end" className="text-xs">
                                                <DropdownMenuItem
                                                  onClick={() =>
                                                    setWarrantyDialogState({
                                                      open: true,
                                                      warranty: itemWarranty,
                                                      mode: 'replace',
                                                      itemName: item.description_snapshot,
                                                    })
                                                  }
                                                  className="gap-2 cursor-pointer text-blue-600"
                                                >
                                                  <RotateCcw className="size-3.5" />
                                                  Đổi linh kiện bảo hành
                                                </DropdownMenuItem>
                                                <DropdownMenuItem
                                                  onClick={() =>
                                                    setWarrantyDialogState({
                                                      open: true,
                                                      warranty: itemWarranty,
                                                      mode: 'void',
                                                      itemName: item.description_snapshot,
                                                    })
                                                  }
                                                  className="gap-2 cursor-pointer text-destructive focus:text-destructive"
                                                >
                                                  <Ban className="size-3.5" />
                                                  Hủy bảo hành linh kiện
                                                </DropdownMenuItem>
                                              </DropdownMenuContent>
                                            </DropdownMenu>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  ) : item.item_type === 'MATERIAL' ? (
                                    <div className="flex items-center gap-1.5 mt-1 text-[10px] text-muted-foreground italic">
                                      <span>(Bảo hành vật tư tự động kích hoạt sau khi nghiệm thu đạt)</span>
                                    </div>
                                  ) : null}
                                </TableCell>
                                <TableCell>
                                  <Badge variant="outline" className="text-[10px] py-0 px-1">
                                    {item.item_type}
                                  </Badge>
                                </TableCell>
                                <TableCell className="text-center font-mono">
                                  {item.quantity}
                                </TableCell>
                                <TableCell className="text-right font-mono font-medium">
                                  {formatVnd(Number(item.unit_price))}
                                </TableCell>
                                <TableCell className="text-right">
                                  {item.is_external_purchase ? (
                                    item.receipt_attachment_id ? (
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        className="h-6 text-[10px] gap-1 px-2 text-sky-600 border-sky-500/30 hover:bg-sky-500/10 inline-flex items-center"
                                        onClick={() => onOpenReceiptViewer(item.receipt_attachment_id!)}
                                        title="Xem ảnh chụp biên lai/hóa đơn mua hàng thực tế"
                                      >
                                        <FileCheck className="size-3" />
                                        Xem biên lai
                                      </Button>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 text-[10px] text-amber-600 font-medium bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                                        <AlertTriangle className="size-2.5" />
                                        Chưa có biên lai
                                      </span>
                                    )
                                  ) : (
                                    <span className="text-[10px] text-muted-foreground">—</span>
                                  )}
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  );
                })}
            </div>
          )}

          {/* 4. Tổng kết Chi phí & Thanh toán */}
          <div className="space-y-2">
            <span className="font-semibold text-foreground flex items-center gap-1.5 text-xs">
              <DollarSign className="size-3.5 text-primary" />
              Tổng kết Hóa đơn & Thu tiền
            </span>
            <div className="rounded-xl border border-border/80 p-3.5 bg-card space-y-1.5">
              <div className="grid grid-cols-2 gap-2 text-xs">
                {Boolean(order.goods_amount) && (
                  <div>
                    <span className="text-muted-foreground">Tiền gốc dịch vụ:</span>
                    <span className="font-mono ml-2 font-medium">
                      {formatVnd(order.goods_amount)}
                    </span>
                  </div>
                )}
                <div>
                  <span className="text-muted-foreground">Tạm tính ban đầu:</span>
                  <span className="font-mono ml-2 font-medium">
                    {formatVnd(order.estimated_total ?? bill?.booked_amount ?? 0)}
                  </span>
                </div>
                {Boolean(order.product_discount_amount) && (
                  <div>
                    <span className="text-muted-foreground">Giảm giá sản phẩm:</span>
                    <span className="font-mono ml-2 font-medium text-emerald-600">
                      -{formatVnd(order.product_discount_amount)}
                    </span>
                  </div>
                )}
                {Boolean(order.combo_discount_amount) && (
                  <div>
                    <span className="text-muted-foreground">Giảm giá combo:</span>
                    <span className="font-mono ml-2 font-medium text-emerald-600">
                      -{formatVnd(order.combo_discount_amount)}
                    </span>
                  </div>
                )}
                {supplementalTotal > 0 && (
                  <div>
                    <span className="text-muted-foreground">Phát sinh ngoài / Linh kiện:</span>
                    <span className="font-mono ml-2 font-medium text-amber-600">
                      +{formatVnd(supplementalTotal)}
                    </span>
                  </div>
                )}
                {Boolean(bill?.voucher_discount_amount || order.voucher_discount_amount) && (
                  <div>
                    <span className="text-muted-foreground">
                      Voucher {order.voucher_code ? `(${order.voucher_code})` : ''}:
                    </span>
                    <span className="font-mono ml-2 font-medium text-emerald-600">
                      -{formatVnd(bill?.voucher_discount_amount ?? order.voucher_discount_amount)}
                    </span>
                  </div>
                )}
                <div className="col-span-2 pt-1 border-t border-border flex items-center justify-between text-sm">
                  <span className="font-semibold text-foreground">Tổng tiền phải thanh toán:</span>
                  <span className="font-mono font-bold text-base text-primary">
                    {formatVnd(amountDue)}
                  </span>
                </div>
                <div className="col-span-2 flex items-center justify-between text-xs pt-1">
                  <span className="text-muted-foreground">Trạng thái thanh toán:</span>
                  <Badge
                    variant={paymentStatus === 'PAID' || remaining === 0 ? 'success' : 'outline'}
                    className="text-xs"
                  >
                    {paymentStatus === 'PAID' || remaining === 0
                      ? 'Đã thanh toán đủ'
                      : paymentStatus === 'PARTIALLY_PAID'
                      ? `Còn thiếu ${formatVnd(remaining)}`
                      : 'Chưa thanh toán'}
                  </Badge>
                </div>
              </div>
            </div>
          </div>

          {/* 5. Đánh giá của khách hàng (nếu có) */}
          {Boolean(order.review) && (
            <div className="space-y-2">
              <span className="font-semibold text-foreground flex items-center gap-1.5 text-xs">
                <Star className="size-3.5 text-amber-500 fill-amber-500" />
                Đánh giá của Khách hàng
              </span>
              <div className="rounded-xl border border-border/80 p-3.5 bg-card flex items-start gap-3">
                <div className="flex items-center gap-0.5 text-amber-500 font-bold font-mono text-sm">
                  {order.review?.rating || 5} <Star className="size-3.5 fill-amber-500" />
                </div>
                <p className="text-xs text-foreground flex-1 italic">
                  "{order.review?.comment || 'Khách hàng không để lại bình luận.'}"
                </p>
              </div>
            </div>
          )}
        </TabsContent>

        {/* Tab 2: Tiến trình (Quy trình kỹ thuật, Lượt đến nhà & Timeline) */}
        <TabsContent value="progress" className="flex-1 overflow-y-auto p-5 space-y-4 text-xs m-0">
          {/* 2.1 Tiến độ thực hiện quy trình kỹ thuật */}
          {order.procedure &&
            !Array.isArray(order.procedure) &&
            'services' in order.procedure &&
            order.procedure.services.length > 0 && (
              <ProcedureProgressCard procedure={order.procedure} />
            )}

          {/* 2.2 Lượt đến nhà / Khảo sát (Visits) nếu có */}
          {Boolean(order.visits && order.visits.length > 0) && (
            <div className="space-y-2">
              <span className="font-semibold text-foreground flex items-center gap-1.5 text-xs">
                <MapPin className="size-3.5 text-primary" />
                Lượt đến nhà & Khảo sát ({order.visits?.length})
              </span>
              <div className="rounded-xl border border-border/80 p-3 bg-card space-y-2">
                {order.visits?.map((visit, idx) => (
                  <div key={idx} className="flex flex-col gap-1 pb-2 border-b border-border/40 last:border-b-0 last:pb-0 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-foreground">
                        Lượt #{idx + 1}
                      </span>
                      {visit.visit_status && (
                        <Badge variant="outline" className="text-[10px] py-0">
                          {visit.visit_status}
                        </Badge>
                      )}
                    </div>
                    {visit.scheduled_start && (
                      <div className="text-[11px] text-muted-foreground font-mono">
                        Thời gian: {new Date(visit.scheduled_start).toLocaleString('vi-VN')}
                        {visit.scheduled_end && ` - ${new Date(visit.scheduled_end).toLocaleTimeString('vi-VN')}`}
                      </div>
                    )}
                    {visit.work_performed && (
                      <p className="text-[11px] text-foreground/90">
                        Nội dung thực hiện: {visit.work_performed}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 2.3 Stepper Timeline Lịch sử trạng thái (SUC-026) */}
          <div className="space-y-2">
            <span className="font-semibold text-foreground flex items-center gap-1.5 text-xs">
              <Clock className="size-3.5 text-primary" />
              Lịch sử trạng thái (Timeline)
            </span>
            {order.timeline && order.timeline.length > 0 ? (
              <div className="rounded-xl border border-border/80 p-4 space-y-4 bg-card">
                {order.timeline.map((entry, idx) => {
                  const timeStr = entry.changed_at || entry.time;
                  return (
                    <div key={idx} className="flex items-start gap-3 text-xs relative">
                      <div className="flex flex-col items-center">
                        <div className="size-3 rounded-full bg-primary ring-4 ring-primary/20 shrink-0" />
                        {idx < order.timeline!.length - 1 && (
                          <div className="w-0.5 h-full bg-border min-h-[30px] my-1" />
                        )}
                      </div>
                      <div className="flex-1 flex flex-col gap-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-foreground text-xs">
                            {entry.status_label || entry.new_status || entry.status}
                          </span>
                          {timeStr && (
                            <span className="text-muted-foreground font-mono text-[11px]">
                              {new Date(timeStr).toLocaleString('vi-VN')}
                            </span>
                          )}
                        </div>
                        {entry.reason && (
                          <p className="text-[11px] text-muted-foreground italic">
                            Lý do: {entry.reason}
                          </p>
                        )}
                        {entry.changed_by && (
                          <span className="text-[10px] text-muted-foreground/80 font-mono">
                            Thực hiện bởi: {entry.changed_by}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                Chưa có lịch sử tiến trình cho đơn hàng này.
              </div>
            )}
          </div>
        </TabsContent>

        {/* Tab 3: Hóa đơn & Đối soát thanh toán */}
        <TabsContent value="billing" className="flex-1 overflow-y-auto p-5 text-xs m-0">
          <OrderBillingTab order={order} onOpenPayment={onOpenPayment} />
        </TabsContent>

        {/* Tab 3: Biên bản nghiệm thu & Hóa đơn chứng từ */}
        <TabsContent value="records" className="flex-1 overflow-y-auto p-5 text-xs m-0">
          <OrderRecordsTab order={order} />
        </TabsContent>
      </Tabs>
    </SheetBody>

    {/* Footer Actions */}
    <SheetFooter className="p-4 border-t border-border bg-muted/20 flex-wrap gap-2 justify-between shrink-0">
          <div className="flex items-center gap-2">
            {/* Hủy đơn (yêu cầu canManage) */}
            {canManage &&
              [
                'RECEIVED',
                'ASSIGNED',
                'IN_PROGRESS',
                'DIAGNOSED_PENDING_QUOTATION',
                'WARRANTY_PENDING',
              ].includes(order.request_status) && (
                <Button
                  variant="outline"
                  size="sm"
                  className="text-xs text-destructive hover:bg-destructive/10 border-destructive/30 gap-1"
                  onClick={() => {
                    onOpenChange(false);
                    onOpenCancel(order);
                  }}
                >
                  <XCircle className="size-3.5" />
                  Hủy đơn
                </Button>
              )}
          </div>

          <div className="flex items-center gap-2">
            {canManage && (
              <>
                {/* Thu tiền tại quầy */}
                {(order.request_status === 'PENDING_PAYMENT' ||
                  order.request_status === 'PARTIALLY_PAID_RECEIVABLE') && (
                  <Button
                    size="sm"
                    className="text-xs gap-1 bg-sky-600 hover:bg-sky-700 text-white font-medium"
                    onClick={() => {
                      onOpenChange(false);
                      onOpenPayment(order);
                    }}
                  >
                    <DollarSign className="size-3.5" />
                    Xác nhận Thu tiền tại quầy
                  </Button>
                )}

                {/* Nghiệm thu */}
                {order.request_status === 'READY_FOR_ACCEPTANCE' && (
                  <Button
                    size="sm"
                    className="text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
                    onClick={() => {
                      onOpenChange(false);
                      onOpenAcceptance(order);
                    }}
                  >
                    <ShieldCheck className="size-3.5" />
                    Nghiệm thu Đơn hàng
                  </Button>
                )}

                {/* Khắc phục 3 ngày */}
                {(() => {
                  if (order.request_status !== 'COMPLETED' || order.request_source === 'REWORK') {
                    return null;
                  }
                  const eligibility = checkReworkEligibility(order);
                  if (eligibility.isEligible) {
                    return (
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-xs gap-1 border-amber-500/40 text-amber-600 hover:bg-amber-500/10"
                        title={`Khắc phục miễn phí trong 72 giờ: ${eligibility.remainingTimeFormatted}`}
                        onClick={() => {
                          onOpenChange(false);
                          onOpenRework(order);
                        }}
                      >
                        <RotateCcw className="size-3.5" />
                        Tạo đơn khắc phục (72h)
                      </Button>
                    );
                  }
                  return (
                    <span
                      className="text-xs text-muted-foreground/60 italic py-1 px-2 border border-dashed rounded"
                      title={eligibility.reason || 'Đã quá thời hạn 3 ngày'}
                    >
                      Hết hạn khắc phục (3d)
                    </span>
                  );
                })()}

                {/* Xếp / Đổi lịch tái khám */}
                {['ASSIGNED', 'IN_PROGRESS', 'DIAGNOSED_PENDING_QUOTATION', 'FOLLOW_UP_NEEDED', 'WAITING_FOR_FOLLOW_UP'].includes(
                  order.request_status,
                ) && (() => {
                  const hasScheduledFollowUp = Boolean(
                    order.visits?.some(
                      (v) =>
                        (v.visit_number || 1) >= 2 &&
                        v.visit_status !== 'COMPLETED' &&
                        v.visit_status !== 'CANCELLED',
                    ),
                  );
                  return (
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs gap-1 border-sky-500/35 text-sky-600 hover:bg-sky-500/10 font-medium"
                      onClick={() =>
                        setFollowUpState({
                          open: true,
                          mode: hasScheduledFollowUp ? 'RESCHEDULE' : 'SCHEDULE',
                        })
                      }
                    >
                      <CalendarClock className="size-3.5" />
                      {hasScheduledFollowUp ? 'Đổi lịch tái khám' : 'Xếp lịch tái khám'}
                    </Button>
                  );
                })()}

                {/* Quyết định bảo hành */}
                {onOpenWarrantyDecision && order.request_status === 'WARRANTY_PENDING' && (
                  <Button
                    size="sm"
                    className="text-xs gap-1 bg-purple-600 hover:bg-purple-700 text-white font-medium"
                    onClick={() => {
                      onOpenChange(false);
                      onOpenWarrantyDecision(order);
                    }}
                  >
                    <ShieldAlert className="size-3.5" />
                    Quyết định bảo hành
                  </Button>
                )}
              </>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="text-xs"
            >
              Đóng
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>

    <MaterialWarrantyDialog
      open={warrantyDialogState.open}
      onOpenChange={(isOpen) =>
        setWarrantyDialogState((prev) => ({ ...prev, open: isOpen }))
      }
      warranty={warrantyDialogState.warranty}
      mode={warrantyDialogState.mode}
      itemName={warrantyDialogState.itemName}
      orderId={order.request_id}
    />

    <FollowUpDialog
      open={followUpState.open}
      onOpenChange={(isOpen) =>
        setFollowUpState((prev) => ({ ...prev, open: isOpen }))
      }
      order={order}
      mode={followUpState.mode}
    />

    <ConfirmDeleteDialog
      open={Boolean(supportTechToRemove)}
      onOpenChange={(isOpen) => {
        if (!isOpen) setSupportTechToRemove(null);
      }}
      title="Gỡ thợ phụ khỏi đơn hàng"
      subtitle={`Mã đơn: #${order.request_code || order.request_id}`}
      confirmLabel="Xác nhận gỡ"
      warning="Thợ phụ sẽ không còn được phân công hỗ trợ đơn dịch vụ này."
      successMessage="Đã gỡ thợ phụ khỏi đơn hàng"
      onConfirm={async () => {
        if (!supportTechToRemove) return;
        await removeSupportTechMutation.mutateAsync({
          requestId: order.request_id,
          supportId: supportTechToRemove.id,
        });
      }}
    >
      <p className="text-foreground">
        Bạn có chắc muốn gỡ thợ phụ{' '}
        <strong>{supportTechToRemove?.name}</strong> khỏi đơn này không?
      </p>
    </ConfirmDeleteDialog>
  </>
  );
}
