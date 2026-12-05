import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Clock,
  Eye,
  FileCheck,
  FileText,
  FilterX,
  Link as LinkIcon,
  MapPin,
  Phone,
  PhoneCall,
  RotateCcw,
  ShieldAlert,
  Smartphone,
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  OfficeRequestItem,
  PaymentSummary,
  RequestSortField,
  RequestSource,
  RequestStatus,
  SortOrder,
} from '../types/order.types';
import {
  getOrderCustomerName,
  getOrderCustomerPhone,
  getOrderCustomerAddress,
} from '../utils/order-customer.utils';
import { getOrderTechnicianInfo } from '../utils/order-technician.utils';
import { checkReworkEligibility } from '../utils/rework.utils';

interface OrdersTableProps {
  items: OfficeRequestItem[];
  isPlaceholderData?: boolean;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  onPageChange?: (page: number) => void;
  onLimitChange?: (limit: number) => void;
  hasFilter?: boolean;
  onResetFilter?: () => void;
  onOpenCreateHotline?: () => void;
  onOpenDetail: (order: OfficeRequestItem) => void;
  onOpenCancel: (order: OfficeRequestItem) => void;
  onOpenPayment: (order: OfficeRequestItem) => void;
  onOpenAcceptance: (order: OfficeRequestItem) => void;
  onOpenRework: (order: OfficeRequestItem) => void;
  onSelectOrder?: (order: OfficeRequestItem) => void;
  onOpenReceiptViewer: (receiptAttachmentId: number) => void;
  onOpenWarrantyDecision?: (order: OfficeRequestItem) => void;
  canManage?: boolean;
  currentSort?: RequestSortField;
  currentOrder?: SortOrder;
  onSortChange?: (field: RequestSortField) => void;
}

export function formatVnd(amount?: number | string | null) {
  if (amount == null || amount === '') return '0 ₫';
  const num = typeof amount === 'number' ? amount : Number(amount);
  if (isNaN(num)) return '0 ₫';
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(num);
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

function getPaymentSummaryBadge(summary?: PaymentSummary | null) {
  if (!summary || !summary.channel) return null;
  const { channel, paid_in_full, cash_handover_status, cash_held_by_technician } = summary;
  const isMixed = channel === 'MIXED';
  const prefix = isMixed ? 'Hỗn hợp · ' : '';

  if (channel === 'PAYOS') {
    if (paid_in_full) {
      return (
        <span className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded">
          PayOS - Đã thanh toán 100%
        </span>
      );
    }
    return (
      <span className="text-[10px] font-medium text-teal-600 dark:text-teal-400 bg-teal-500/10 border border-teal-500/20 px-1.5 py-0.5 rounded">
        PayOS - Đã nhận một phần
      </span>
    );
  }

  if (cash_handover_status === 'NOT_SUBMITTED') {
    return (
      <span className="text-[10px] font-medium text-blue-600 dark:text-blue-400 bg-blue-500/10 border border-blue-500/20 px-1.5 py-0.5 rounded">
        {prefix}Tiền mặt - Thợ đang giữ {cash_held_by_technician > 0 ? formatVnd(cash_held_by_technician) : ''}
      </span>
    );
  }

  if (cash_handover_status === 'SUBMITTED') {
    return (
      <span className="text-[10px] font-medium text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-1.5 py-0.5 rounded">
        {prefix}Tiền mặt - Đã nộp, chờ duyệt
      </span>
    );
  }

  if (cash_handover_status === 'CONFIRMED') {
    return (
      <span className="text-[10px] font-medium text-blue-700 dark:text-blue-300 bg-blue-600/10 border border-blue-600/20 px-1.5 py-0.5 rounded">
        {prefix}Tiền mặt - Đã nộp quỹ
      </span>
    );
  }

  if (cash_handover_status === 'REJECTED') {
    return (
      <span className="text-[10px] font-medium text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/20 px-1.5 py-0.5 rounded">
        {prefix}Tiền mặt - Phiếu nộp bị từ chối
      </span>
    );
  }

  if (channel === 'CASH' && cash_handover_status === null) {
    return (
      <span className="text-[10px] font-medium text-muted-foreground bg-muted border border-border px-1.5 py-0.5 rounded">
        Tiền mặt - Thu tại quầy
      </span>
    );
  }

  if (channel === 'BANK_MANUAL') {
    return (
      <span className="text-[10px] font-medium text-muted-foreground bg-muted border border-border px-1.5 py-0.5 rounded">
        Chuyển khoản - VP xác nhận
      </span>
    );
  }

  if (isMixed) {
    return (
      <span className="text-[10px] font-medium text-muted-foreground bg-muted border border-border px-1.5 py-0.5 rounded">
        Hỗn hợp
      </span>
    );
  }

  return null;
}

function getStatusBadgeStyle(status: RequestStatus) {
  switch (status) {
    case 'RECEIVED':
      return 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20';
    case 'ASSIGNED':
      return 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20';
    case 'IN_PROGRESS':
    case 'READY_FOR_REPAIR':
      return 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20';
    case 'PENDING_PAYMENT':
      return 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20';
    case 'PARTIALLY_PAID_RECEIVABLE':
      return 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20';
    case 'READY_FOR_ACCEPTANCE':
      return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20';
    case 'COMPLETED':
      return 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';
    case 'CANCELLED_BY_CUSTOMER':
    case 'CANCELLED_BY_STAFF':
      return 'bg-muted text-muted-foreground border-border';
    case 'WARRANTY_PENDING':
      return 'bg-amber-500/10 text-amber-600 border-amber-500/30';
    default:
      return 'bg-muted text-muted-foreground border-border';
  }
}

export function OrdersTable({
  items,
  isPlaceholderData = false,
  pagination,
  onPageChange,
  onLimitChange,
  hasFilter = false,
  onResetFilter,
  onOpenCreateHotline,
  onOpenDetail,
  onOpenCancel,
  onOpenPayment,
  onOpenAcceptance,
  onOpenRework,
  onSelectOrder,
  onOpenReceiptViewer,
  onOpenWarrantyDecision,
  canManage = true,
  currentSort = 'created_at',
  currentOrder = 'desc',
  onSortChange,
}: OrdersTableProps) {
  const renderSortIcon = (field: RequestSortField) => {
    if (currentSort !== field) {
      return <ArrowUpDown className="size-3 text-muted-foreground/60 shrink-0" />;
    }
    return currentOrder === 'asc' ? (
      <ArrowUp className="size-3 text-primary shrink-0" />
    ) : (
      <ArrowDown className="size-3 text-primary shrink-0" />
    );
  };

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed p-12 text-center text-muted-foreground bg-card">
        {hasFilter ? (
          <>
            <FilterX className="size-10 mb-2 opacity-50 text-amber-500" />
            <p className="text-sm font-semibold text-foreground">
              Không tìm thấy yêu cầu dịch vụ nào phù hợp
            </p>
            <p className="text-xs text-muted-foreground mt-1 max-w-sm">
              Không có yêu cầu nào khớp với bộ lọc hoặc từ khóa tìm kiếm hiện tại. Vui lòng thử nới lỏng điều kiện lọc.
            </p>
            {onResetFilter && (
              <Button
                variant="outline"
                size="sm"
                className="mt-3.5 h-8 text-xs"
                onClick={onResetFilter}
              >
                Xóa tất cả bộ lọc
              </Button>
            )}
          </>
        ) : (
          <>
            <FileText className="size-10 mb-2 opacity-40 text-muted-foreground" />
            <p className="text-sm font-semibold text-foreground">
              Chưa có yêu cầu dịch vụ nào
            </p>
            <p className="text-xs text-muted-foreground mt-1 max-w-sm">
              Hệ thống hiện chưa ghi nhận yêu cầu dịch vụ nào. Bạn có thể tạo đơn mới cho khách gọi qua hotline tổng đài.
            </p>
            {onOpenCreateHotline && (
              <Button
                size="sm"
                className="mt-3.5 h-8 text-xs gap-1.5 font-medium"
                onClick={onOpenCreateHotline}
              >
                <PhoneCall className="size-3.5" />
                Tạo yêu cầu Hotline ngay
              </Button>
            )}
          </>
        )}
      </div>
    );
  }

  const { page = 1, limit = 20, total = items.length, totalPages = 1 } = pagination || {};
  const startIdx = (page - 1) * limit + 1;
  const endIdx = Math.min(page * limit, total);

  return (
    <div className="rounded-xl border border-border/80 bg-card overflow-hidden shadow-2xs flex flex-col">
      {/* Top Bar: SUC-025 Server-side sort control */}
      <div className="px-4 py-2 bg-muted/20 border-b border-border/60 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <span>
          Hiển thị <strong>{startIdx} - {endIdx}</strong> trong tổng số <strong>{total}</strong> yêu cầu dịch vụ
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-muted-foreground/80 hidden sm:inline">
            * Sắp xếp: {currentSort === 'created_at' ? 'Ngày tạo' : currentSort === 'updated_at' ? 'Cập nhật' : currentSort === 'preferred_time' ? 'Giờ hẹn' : 'Mã đơn'} ({currentOrder === 'asc' ? 'Tăng dần ↑' : 'Giảm dần ↓'})
          </span>
          <div className="flex items-center gap-1">
            <Button
              variant={currentSort === 'created_at' ? 'secondary' : 'ghost'}
              size="sm"
              className="h-6 text-[10px] px-2"
              onClick={() => onSortChange?.('created_at')}
              title="Sắp xếp theo ngày tạo"
            >
              Mới tạo {currentSort === 'created_at' && (currentOrder === 'asc' ? '↑' : '↓')}
            </Button>
            <Button
              variant={currentSort === 'updated_at' ? 'secondary' : 'ghost'}
              size="sm"
              className="h-6 text-[10px] px-2"
              onClick={() => onSortChange?.('updated_at')}
              title="Sắp xếp theo thời gian cập nhật"
            >
              Cập nhật {currentSort === 'updated_at' && (currentOrder === 'asc' ? '↑' : '↓')}
            </Button>
            <Button
              variant={currentSort === 'preferred_time' ? 'secondary' : 'ghost'}
              size="sm"
              className="h-6 text-[10px] px-2"
              onClick={() => onSortChange?.('preferred_time')}
              title="Sắp xếp theo giờ hẹn với khách"
            >
              Giờ hẹn {currentSort === 'preferred_time' && (currentOrder === 'asc' ? '↑' : '↓')}
            </Button>
            <Button
              variant={currentSort === 'request_code' ? 'secondary' : 'ghost'}
              size="sm"
              className="h-6 text-[10px] px-2"
              onClick={() => onSortChange?.('request_code')}
              title="Sắp xếp theo mã yêu cầu"
            >
              Mã đơn {currentSort === 'request_code' && (currentOrder === 'asc' ? '↑' : '↓')}
            </Button>
          </div>
        </div>
      </div>

      <Table>
        <TableHeader className="bg-muted/40">
          <TableRow className="hover:bg-transparent text-xs">
            <TableHead className="w-[170px] font-semibold">
              <button
                type="button"
                onClick={() => onSortChange?.('request_code')}
                className="flex items-center gap-1.5 hover:text-foreground text-left"
                title="Bấm để đổi chiều sắp xếp theo mã yêu cầu"
              >
                Mã yêu cầu & Nguồn
                {renderSortIcon('request_code')}
              </button>
            </TableHead>
            <TableHead className="font-semibold min-w-[180px]">
              Khách hàng
            </TableHead>
            <TableHead className="font-semibold min-w-[180px]">
              <button
                type="button"
                onClick={() => onSortChange?.('preferred_time')}
                className="flex items-center gap-1.5 hover:text-foreground text-left"
                title="Bấm để đổi chiều sắp xếp theo thời gian hẹn"
              >
                Thời gian hẹn
                {renderSortIcon('preferred_time')}
              </button>
            </TableHead>
            <TableHead className="font-semibold min-w-[160px]">Kỹ thuật viên</TableHead>
            <TableHead className="font-semibold min-w-[140px]">
              Chi phí & Trạng thái
            </TableHead>
            <TableHead className="w-[180px] text-right font-semibold">Thao tác</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className={`text-xs transition-opacity duration-200 ${isPlaceholderData ? 'opacity-60' : 'opacity-100'}`}>
          {items.map((order) => {
            const sourceBadge = getSourceBadge(order.request_source);
            const statusClass = getStatusBadgeStyle(order.request_status);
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
                    <div className="flex items-center gap-1 flex-wrap">
                      <Badge
                        variant="outline"
                        className={`text-[10px] py-0 px-1.5 gap-1 ${sourceBadge.className}`}
                      >
                        <SourceIcon className="size-2.5" />
                        {sourceBadge.label}
                      </Badge>
                      {order.request_type === 'WARRANTY' && (
                        <Badge
                          variant="outline"
                          className="text-[10px] py-0 px-1 border-amber-500/40 text-amber-600 bg-amber-500/10"
                        >
                          Bảo hành
                        </Badge>
                      )}
                    </div>
                    {/* Link tới đơn gốc nếu là đơn khắc phục REWORK */}
                    {order.original_request_id != null && (() => {
                      const origOrder = items.find((it) => it.request_id === order.original_request_id);
                      return (
                        <span
                          className="text-[10px] text-primary hover:underline cursor-pointer flex items-center gap-0.5 mt-0.5 font-medium"
                          title={origOrder ? `Click xem đơn gốc: ${origOrder.request_code}` : `Đơn gốc #${order.original_request_id}`}
                          onClick={(e) => {
                            if (origOrder && onSelectOrder) {
                              e.stopPropagation();
                              onSelectOrder(origOrder);
                            }
                          }}
                        >
                          <LinkIcon className="size-2.5 text-primary" />
                          Đơn gốc: {origOrder ? origOrder.request_code : `#${order.original_request_id}`}
                        </span>
                      );
                    })()}
                  </div>
                </TableCell>

                {/* 2. Khách hàng */}
                <TableCell>
                  <div className="flex flex-col gap-0.5">
                    <span className="font-semibold text-foreground">
                      {getOrderCustomerName(order)}
                    </span>
                    <span className="text-muted-foreground flex items-center gap-1 font-mono text-[11px]">
                      <Phone className="size-3" />
                      {getOrderCustomerPhone(order)}
                    </span>
                    <span className="text-muted-foreground text-[11px] truncate max-w-[220px]" title={getOrderCustomerAddress(order)}>
                      <MapPin className="size-2.5 inline mr-0.5 text-primary" />
                      {getOrderCustomerAddress(order)}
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

                {/* 4. Kỹ thuật viên (Đọc item.technician?.full_name hoặc item.assigned_technician) */}
                <TableCell onClick={(e) => e.stopPropagation()}>
                  {(() => {
                    const tech = getOrderTechnicianInfo(order);

                    if (tech && tech.technician_name) {
                      const hasSupport =
                        Boolean(order.support_technicians && order.support_technicians.length > 0);
                      return (
                        <div className="flex items-center gap-2">
                          <div
                            className={`size-6 rounded-full ${
                              hasSupport
                                ? 'bg-amber-500/10 text-amber-600'
                                : 'bg-primary/10 text-primary'
                            } font-bold text-[9px] flex items-center justify-center shrink-0`}
                          >
                            {hasSupport ? 'ĐỘI' : 'KTV'}
                          </div>
                          <div className="flex flex-col text-[11px]">
                            <span className="font-semibold text-foreground flex items-center gap-1">
                              {hasSupport && (
                                <Badge
                                  variant="outline"
                                  className="text-[9px] py-0 px-1 bg-amber-500/10 text-amber-600 border-amber-500/30"
                                >
                                  LEAD
                                </Badge>
                              )}
                              <span>{tech.technician_name}</span>
                            </span>
                            {hasSupport ? (
                              <span
                                className="text-primary font-medium text-[10px] cursor-help"
                                title={order.support_technicians!
                                  .map(
                                    (s) =>
                                      `${s.technician_name || s.full_name || `KTV #${s.technician_id}`} (${s.technician_code || s.employee_code || ''})`,
                                  )
                                  .join(', ')}
                              >
                                + {order.support_technicians!.length} thợ phụ
                              </span>
                            ) : (
                              (tech.technician_code || tech.phone) && (
                                <span className="text-muted-foreground font-mono">
                                  {tech.technician_code || tech.phone}
                                </span>
                              )
                            )}
                          </div>
                        </div>
                      );
                    }
                    return (
                      <span className="text-muted-foreground text-[11px] italic">
                        Chưa phân công thợ
                      </span>
                    );
                  })()}
                </TableCell>

                {/* 5. Chi phí & Trạng thái */}
                <TableCell>
                  <div className="flex flex-col gap-1 items-start">
                    {/* Hiển thị nhãn trạng thái trực tiếp bằng status_label từ backend */}
                    <Badge variant="outline" className={`text-xs ${statusClass}`}>
                      {order.status_label || order.request_status}
                    </Badge>
                    <div className="text-[11px] font-semibold text-foreground">
                      {formatVnd(
                        order.amount_due ??
                          order.payment_summary?.amount_due ??
                          order.bill?.amount_due ??
                          order.estimated_total ??
                          0,
                      )}
                      {Boolean(order.bill?.supplemental_total) && (
                        <span className="text-[10px] text-amber-600 ml-1 font-normal">
                          (+{formatVnd(order.bill?.supplemental_total)} phát sinh)
                        </span>
                      )}
                    </div>
                    {/* Hiển thị số tiền nợ công nợ nếu chưa thu đủ */}
                    {Boolean(
                      (order.bill?.remaining_amount && order.bill.remaining_amount > 0) ||
                        order.request_status === 'PARTIALLY_PAID_RECEIVABLE',
                    ) && (
                      <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/20 px-1.5 py-0.5 rounded">
                        Còn nợ: {formatVnd(order.bill?.remaining_amount)}
                      </span>
                    )}
                    {/* Badge phương thức và đối soát thanh toán */}
                    {getPaymentSummaryBadge(order.payment_summary)}
                    {/* Nút xem ảnh biên lai nếu có linh kiện mua ngoài */}
                    {hasReceipt && (
                      <Button
                        size="sm"
                        mode="link"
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
                <TableCell className="text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center justify-end gap-1.5 flex-nowrap">
                    {/* Các hành động ghi yêu cầu quyền canManage */}
                    {canManage && (
                      <>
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

                        {/* Đơn bảo hành chờ duyệt -> Nút Quyết định Bảo hành */}
                        {onOpenWarrantyDecision && order.request_status === 'WARRANTY_PENDING' && (
                          <Button
                            size="sm"
                            className="h-7 text-xs gap-1 bg-purple-600 hover:bg-purple-700 text-white font-medium"
                            onClick={() => onOpenWarrantyDecision(order)}
                          >
                            <ShieldAlert className="size-3" />
                            Duyệt BH
                          </Button>
                        )}

                        {/* Đơn đã hoàn thành tự động qua PayOS */}
                        {order.request_status === 'COMPLETED' && order.payment_summary?.auto_accepted && (
                          <Badge
                            variant="outline"
                            title="Đơn đã hoàn thành và tự động nghiệm thu qua PayOS"
                            className="h-7 whitespace-nowrap shrink-0 inline-flex items-center gap-1 bg-emerald-500/10 text-emerald-500 border-emerald-500/25 text-[11px] px-2 font-medium"
                          >
                            <CheckCircle2 className="size-3 shrink-0" />
                            Đã xong (Auto)
                          </Badge>
                        )}

                        {/* Đơn chờ nghiệm thu kỹ thuật */}
                        {order.request_status === 'READY_FOR_ACCEPTANCE' && (
                          <Button
                            size="sm"
                            className="h-7 whitespace-nowrap shrink-0 text-xs gap-1 font-medium text-white bg-emerald-600 hover:bg-emerald-700"
                            onClick={() => onOpenAcceptance(order)}
                          >
                            <CheckCircle2 className="size-3" />
                            Nghiệm thu dịch vụ
                          </Button>
                        )}

                        {/* Đơn đã hoàn thành (trong 3 ngày) -> Nút Tạo đơn khắc phục */}
                        {(() => {
                          if (order.request_status !== 'COMPLETED' || order.request_source === 'REWORK') {
                            return null;
                          }
                          const eligibility = checkReworkEligibility(order, items);
                          if (eligibility.isEligible) {
                            return (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 whitespace-nowrap shrink-0 text-xs gap-1 border-amber-500/30 text-amber-600 hover:bg-amber-500/10"
                                title={`Khắc phục miễn phí trong 72 giờ: ${eligibility.remainingTimeFormatted}`}
                                onClick={() => onOpenRework(order)}
                              >
                                <RotateCcw className="size-3" />
                                Khắc phục (72h)
                              </Button>
                            );
                          }
                          if (eligibility.existingReworkOrder) {
                            return (
                              <Badge
                                variant="outline"
                                className="h-7 whitespace-nowrap shrink-0 text-[11px] px-2 border-amber-500/40 text-amber-700 dark:text-amber-300 bg-amber-500/10 cursor-pointer"
                                title={`Click xem đơn khắc phục ${eligibility.existingReworkOrder.request_code}`}
                                onClick={() => onSelectOrder?.(eligibility.existingReworkOrder!)}
                              >
                                Đã tạo đơn KP
                              </Badge>
                            );
                          }
                          // Đã quá hạn 3 ngày
                          return (
                            <span
                              className="whitespace-nowrap shrink-0 text-[11px] text-muted-foreground/60 italic cursor-not-allowed select-none px-1"
                              title={eligibility.reason || 'Đã quá thời hạn khắc phục 3 ngày'}
                            >
                              Hết hạn 3d
                            </span>
                          );
                        })()}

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
                      </>
                    )}

                    {/* Nút Xem chi tiết (luôn hiển thị cho cả view-only) */}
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

      {/* Pagination Footer */}
      {totalPages > 1 && (
        <div className="p-3 border-t border-border/70 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs bg-muted/10">
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">Số dòng mỗi trang:</span>
            <Select
              value={String(limit)}
              onValueChange={(val) => onLimitChange?.(Number(val))}
            >
              <SelectTrigger className="h-7 w-[70px] text-xs">
                <SelectValue placeholder={String(limit)} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="10">10</SelectItem>
                <SelectItem value="20">20</SelectItem>
                <SelectItem value="50">50</SelectItem>
                <SelectItem value="100">100</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              className="size-7 p-0"
              disabled={page <= 1}
              onClick={() => onPageChange?.(1)}
              title="Trang đầu"
            >
              <ChevronsLeft className="size-3.5" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="size-7 p-0"
              disabled={page <= 1}
              onClick={() => onPageChange?.(page - 1)}
              title="Trang trước"
            >
              <ChevronLeft className="size-3.5" />
            </Button>

            <span className="px-2 font-mono text-xs text-foreground">
              Trang {page} / {totalPages}
            </span>

            <Button
              variant="outline"
              size="sm"
              className="size-7 p-0"
              disabled={page >= totalPages}
              onClick={() => onPageChange?.(page + 1)}
              title="Trang kế tiếp"
            >
              <ChevronRight className="size-3.5" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="size-7 p-0"
              disabled={page >= totalPages}
              onClick={() => onPageChange?.(totalPages)}
              title="Trang cuối"
            >
              <ChevronsRight className="size-3.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

