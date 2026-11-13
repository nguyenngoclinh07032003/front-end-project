import {
  AlertCircle,
  ArrowRightLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  FileCheck,
  FileText,
  MapPin,
  Phone,
  PhoneCall,
  RotateCcw,
  ShieldAlert,
  Smartphone,
  UserCheck,
  UserPlus,
  Wrench,
  XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  OfficeRequestItem,
  RequestSource,
  RequestStatus,
} from '../types/order.types';

interface OrdersTableProps {
  items: OfficeRequestItem[];
  onOpenDetail: (order: OfficeRequestItem) => void;
  onOpenAssign: (order: OfficeRequestItem) => void;
  onOpenCancel: (order: OfficeRequestItem) => void;
  onOpenPayment: (order: OfficeRequestItem) => void;
  onOpenAcceptance: (order: OfficeRequestItem) => void;
  onOpenRework: (order: OfficeRequestItem) => void;
  onOpenReceiptViewer: (receiptAttachmentId: number) => void;
}

export function formatVnd(amount?: number) {
  if (amount == null) return '0 ₫';
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
  }).format(amount);
}

function getSourceBadge(source: RequestSource) {
  switch (source) {
    case 'HOTLINE':
      return {
        label: 'Tổng đài',
        icon: PhoneCall,
        className: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
      };
    case 'REWORK':
      return {
        label: 'Khắc phục',
        icon: RotateCcw,
        className: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
      };
    default:
      return {
        label: 'Khách đặt',
        icon: Smartphone,
        className: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20',
      };
  }
}

function getStatusBadge(status: RequestStatus) {
  switch (status) {
    case 'RECEIVED':
      return {
        label: 'Chờ thợ',
        className: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
      };
    case 'ASSIGNED':
      return {
        label: 'Đã phân thợ',
        className: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20',
      };
    case 'IN_PROGRESS':
    case 'READY_FOR_REPAIR':
      return {
        label: 'Đang sửa chữa',
        className: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20',
      };
    case 'PENDING_PAYMENT':
      return {
        label: 'Chờ trả tiền',
        className: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20',
      };
    case 'PARTIALLY_PAID_RECEIVABLE':
      return {
        label: 'Trả thiếu tiền',
        className: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
      };
    case 'READY_FOR_ACCEPTANCE':
      return {
        label: 'Chờ nghiệm thu',
        className: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
      };
    case 'COMPLETED':
      return {
        label: 'Hoàn thành',
        className: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
      };
    case 'CANCELLED_BY_CUSTOMER':
    case 'CANCELLED_BY_STAFF':
      return {
        label: 'Đã hủy',
        className: 'bg-muted text-muted-foreground border-border',
      };
    case 'WARRANTY_PENDING':
      return {
        label: 'Chờ duyệt BH',
        className: 'bg-amber-500/10 text-amber-600 border-amber-500/30',
      };
    default:
      return {
        label: status,
        className: 'bg-muted text-muted-foreground',
      };
  }
}

export function OrdersTable({
  items,
  onOpenDetail,
  onOpenAssign,
  onOpenCancel,
  onOpenPayment,
  onOpenAcceptance,
  onOpenRework,
  onOpenReceiptViewer,
}: OrdersTableProps) {
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed p-12 text-center text-muted-foreground">
        <FileText className="size-10 mb-2 opacity-40" />
        <p className="text-sm font-medium">Không tìm thấy đơn dịch vụ nào</p>
        <p className="text-xs">Vui lòng thử điều chỉnh lại bộ lọc hoặc từ khóa tìm kiếm.</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border/80 bg-card overflow-hidden shadow-2xs">
      <Table>
        <TableHeader className="bg-muted/40">
          <TableRow className="hover:bg-transparent text-xs">
            <TableHead className="w-[170px] font-semibold">Mã đơn & Nguồn</TableHead>
            <TableHead className="font-semibold min-w-[180px]">Khách hàng</TableHead>
            <TableHead className="font-semibold min-w-[180px]">Thời gian hẹn</TableHead>
            <TableHead className="font-semibold min-w-[160px]">Kỹ thuật viên</TableHead>
            <TableHead className="font-semibold min-w-[140px]">Chi phí & Trạng thái</TableHead>
            <TableHead className="w-[180px] text-right font-semibold">Thao tác</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className="text-xs">
          {items.map((order) => {
            const sourceBadge = getSourceBadge(order.request_source);
            const statusBadge = getStatusBadge(order.request_status);
            const SourceIcon = sourceBadge.icon;

            // Kiểm tra xem đơn có linh kiện mua ngoài kèm biên lai không
            const externalPart = order.quotations
              ?.flatMap((q) => q.items)
              .find((it) => it.is_external_purchase);

            const hasReceipt = Boolean(externalPart?.receipt_attachment_id);

            return (
              <TableRow
                key={order.request_id}
                className="hover:bg-muted/30 cursor-pointer transition-colors"
                onClick={() => onOpenDetail(order)}
              >
                {/* 1. Mã đơn & Nguồn */}
                <TableCell className="font-mono" onClick={(e) => e.stopPropagation()}>
                  <div className="flex flex-col gap-1 items-start">
                    <span
                      className="font-bold text-primary hover:underline cursor-pointer"
                      onClick={() => onOpenDetail(order)}
                    >
                      {order.request_code}
                    </span>
                    <Badge
                      variant="outline"
                      className={`text-[10px] py-0 px-1.5 gap-1 ${sourceBadge.className}`}
                    >
                      <SourceIcon className="size-2.5" />
                      {sourceBadge.label}
                    </Badge>
                  </div>
                </TableCell>

                {/* 2. Khách hàng */}
                <TableCell>
                  <div className="flex flex-col gap-0.5">
                    <span className="font-semibold text-foreground">
                      {order.contact_name}
                    </span>
                    <span className="text-muted-foreground flex items-center gap-1 font-mono text-[11px]">
                      <Phone className="size-3" />
                      {order.contact_phone}
                    </span>
                    <span className="text-muted-foreground text-[11px] truncate max-w-[220px]" title={order.address_text}>
                      <MapPin className="size-2.5 inline mr-0.5 text-primary" />
                      {order.address_text}
                    </span>
                  </div>
                </TableCell>

                {/* 3. Thời gian hẹn & Vấn đề */}
                <TableCell>
                  <div className="flex flex-col gap-0.5">
                    <span className="font-medium text-foreground flex items-center gap-1 font-mono">
                      <Clock className="size-3 text-primary" />
                      {order.preferred_time
                        ? new Date(order.preferred_time).toLocaleDateString('vi-VN', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : 'Linh hoạt'}
                    </span>
                    <span className="text-[11px] text-muted-foreground truncate max-w-[200px]" title={order.problem_description}>
                      {order.problem_description || 'Kiểm tra bảo dưỡng thiết bị'}
                    </span>
                  </div>
                </TableCell>

                {/* 4. Kỹ thuật viên */}
                <TableCell onClick={(e) => e.stopPropagation()}>
                  {order.assigned_technician ? (
                    <div className="flex items-center gap-2">
                      <div className="size-6 rounded-full bg-primary/10 text-primary font-bold text-[10px] flex items-center justify-center shrink-0">
                        KTV
                      </div>
                      <div className="flex flex-col text-[11px]">
                        <span className="font-semibold text-foreground">
                          {order.assigned_technician.technician_name}
                        </span>
                        <span className="text-muted-foreground font-mono">
                          {order.assigned_technician.phone}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs border-amber-500/30 text-amber-600 hover:bg-amber-500/10 gap-1"
                      onClick={() => onOpenAssign(order)}
                    >
                      <UserPlus className="size-3" />
                      Phân công thợ
                    </Button>
                  )}
                </TableCell>

                {/* 5. Chi phí & Trạng thái */}
                <TableCell>
                  <div className="flex flex-col gap-1 items-start">
                    <Badge variant="outline" className={`text-xs ${statusBadge.className}`}>
                      {statusBadge.label}
                    </Badge>
                    <div className="text-[11px] font-semibold text-foreground">
                      {formatVnd(order.bill?.amount_due || 0)}
                      {Boolean(order.bill?.supplemental_total) && (
                        <span className="text-[10px] text-amber-600 ml-1 font-normal">
                          (+{formatVnd(order.bill?.supplemental_total)} phát sinh)
                        </span>
                      )}
                    </div>
                    {/* Nút xem ảnh biên lai nếu có linh kiện mua ngoài */}
                    {hasReceipt && (
                      <Button
                        size="sm"
                        variant="link"
                        className="h-4 p-0 text-[10px] text-sky-600 flex items-center gap-0.5"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenReceiptViewer(externalPart!.receipt_attachment_id!);
                        }}
                      >
                        <FileCheck className="size-2.5" />
                        Xem biên lai linh kiện
                      </Button>
                    )}
                  </div>
                </TableCell>

                {/* 6. Thao tác ngữ cảnh */}
                <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center justify-end gap-1">
                    {/* Đơn chờ thợ -> Gán thợ */}
                    {order.request_status === 'RECEIVED' && (
                      <Button
                        size="sm"
                        className="h-7 text-xs gap-1 font-medium bg-primary text-primary-foreground"
                        onClick={() => onOpenAssign(order)}
                      >
                        <UserPlus className="size-3" />
                        Gán thợ
                      </Button>
                    )}

                    {/* Đơn đã phân thợ nhưng chưa sửa -> Đổi thợ */}
                    {order.request_status === 'ASSIGNED' && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs gap-1"
                        onClick={() => onOpenAssign(order)}
                      >
                        <ArrowRightLeft className="size-3" />
                        Đổi thợ
                      </Button>
                    )}

                    {/* Đơn chờ trả tiền / trả thiếu -> Nút xác nhận tại quầy */}
                    {(order.request_status === 'PENDING_PAYMENT' ||
                      order.request_status === 'PARTIALLY_PAID_RECEIVABLE') && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs gap-1 border-sky-500/40 text-sky-600 hover:bg-sky-500/10"
                        onClick={() => onOpenPayment(order)}
                      >
                        <CheckCircle2 className="size-3" />
                        Thu tiền
                      </Button>
                    )}

                    {/* Đơn đã trả đủ -> Nút Nghiệm thu */}
                    {order.request_status === 'READY_FOR_ACCEPTANCE' && (
                      <Button
                        size="sm"
                        className="h-7 text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
                        onClick={() => onOpenAcceptance(order)}
                      >
                        <CheckCircle2 className="size-3" />
                        Nghiệm thu
                      </Button>
                    )}

                    {/* Đơn đã hoàn thành (trong 3 ngày) -> Nút Tạo đơn khắc phục */}
                    {order.request_status === 'COMPLETED' && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs gap-1 border-amber-500/30 text-amber-600 hover:bg-amber-500/10"
                        onClick={() => onOpenRework(order)}
                      >
                        <RotateCcw className="size-3" />
                        Khắc phục (3d)
                      </Button>
                    )}

                    {/* Nút hủy đơn (khi đơn chưa sửa) */}
                    {[
                      'RECEIVED',
                      'ASSIGNED',
                      'IN_PROGRESS',
                      'DIAGNOSED_PENDING_QUOTATION',
                      'WARRANTY_PENDING',
                    ].includes(order.request_status) && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 text-xs text-muted-foreground hover:text-destructive px-2"
                        title="Hủy đơn hàng"
                        onClick={() => onOpenCancel(order)}
                      >
                        <XCircle className="size-3.5" />
                      </Button>
                    )}

                    {/* Nút Xem chi tiết */}
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 text-xs px-2"
                      title="Xem chi tiết đơn"
                      onClick={() => onOpenDetail(order)}
                    >
                      <Eye className="size-3.5" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

