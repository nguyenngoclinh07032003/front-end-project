import {
  AlertTriangle,
  ArrowRightLeft,
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  FileCheck,
  FileText,
  MapPin,
  Phone,
  PhoneCall,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  User,
  UserCheck,
  UserPlus,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { OfficeRequestItem } from '../types/order.types';
import { formatVnd } from './orders-table';

interface OrderDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: OfficeRequestItem | null;
  onOpenAssign: (order: OfficeRequestItem) => void;
  onOpenCancel: (order: OfficeRequestItem) => void;
  onOpenPayment: (order: OfficeRequestItem) => void;
  onOpenAcceptance: (order: OfficeRequestItem) => void;
  onOpenRework: (order: OfficeRequestItem) => void;
  onOpenReceiptViewer: (attachmentId: number) => void;
}

export function OrderDetailDialog({
  open,
  onOpenChange,
  order,
  onOpenAssign,
  onOpenCancel,
  onOpenPayment,
  onOpenAcceptance,
  onOpenRework,
  onOpenReceiptViewer,
}: OrderDetailDialogProps) {
  if (!order) return null;

  const bill = order.bill;
  const isPaid = bill?.payment_status === 'PAID';
  const remaining = bill?.remaining_amount || 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col p-0">
        {/* Header */}
        <DialogHeader className="p-5 pb-3 border-b border-border bg-muted/10">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <DialogTitle className="text-base font-bold font-mono text-primary">
                  {order.request_code}
                </DialogTitle>
                <Badge variant="outline" className="text-xs font-semibold">
                  {order.status_label}
                </Badge>
              </div>
              <DialogDescription className="text-xs mt-1">
                Nguồn: {order.request_source === 'HOTLINE' ? '📞 Đặt qua Tổng đài' : order.request_source === 'REWORK' ? '🔄 Đơn khắc phục 3 ngày' : '📱 App Khách hàng'} • Tạo lúc: {new Date(order.created_at).toLocaleString('vi-VN')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
          {/* 1. Customer & Technician Info Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {/* Customer Box */}
            <div className="rounded-xl border border-border/80 bg-muted/30 p-3.5 space-y-2">
              <span className="font-semibold text-foreground flex items-center gap-1.5 text-xs text-primary">
                <User className="size-3.5" />
                Thông tin Khách hàng
              </span>
              <div className="space-y-1">
                <div className="font-medium text-sm text-foreground">
                  {order.contact_name}
                  {order.customer.has_account ? (
                    <Badge variant="secondary" className="ml-2 text-[10px] py-0 px-1.5 font-normal">
                      Có tài khoản App
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="ml-2 text-[10px] py-0 px-1.5 font-normal text-muted-foreground">
                      Khách vãng lai
                    </Badge>
                  )}
                </div>
                <div className="text-muted-foreground font-mono flex items-center gap-1">
                  <Phone className="size-3" />
                  {order.contact_phone}
                </div>
                <div className="text-muted-foreground flex items-start gap-1">
                  <MapPin className="size-3 shrink-0 mt-0.5 text-primary" />
                  <span>{order.address_text}</span>
                </div>
              </div>
            </div>

            {/* Technician Box */}
            <div className="rounded-xl border border-border/80 bg-muted/30 p-3.5 space-y-2">
              <span className="font-semibold text-foreground flex items-center gap-1.5 text-xs text-primary">
                <Wrench className="size-3.5" />
                Kỹ thuật viên Phụ trách
              </span>
              {order.assigned_technician ? (
                <div className="space-y-1">
                  <div className="font-medium text-sm text-foreground">
                    {order.assigned_technician.technician_name}
                    <span className="text-xs text-muted-foreground font-mono ml-1.5">
                      ({order.assigned_technician.technician_code})
                    </span>
                  </div>
                  <div className="text-muted-foreground font-mono flex items-center gap-1">
                    <Phone className="size-3" />
                    {order.assigned_technician.phone}
                  </div>
                  <div className="text-muted-foreground flex items-center gap-1">
                    <Clock className="size-3" />
                    Giờ hẹn: {new Date(order.preferred_time).toLocaleString('vi-VN')}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-start gap-2 pt-1 text-muted-foreground">
                  <span className="text-amber-600 dark:text-amber-400">
                    Chưa phân công kỹ thuật viên cho đơn này.
                  </span>
                  <Button
                    size="sm"
                    className="h-7 text-xs gap-1 bg-primary text-primary-foreground"
                    onClick={() => {
                      onOpenChange(false);
                      onOpenAssign(order);
                    }}
                  >
                    <UserPlus className="size-3" />
                    Phân công ngay
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* 2. Quotation & External Parts Breakdown */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-sm text-foreground flex items-center gap-1.5">
                <FileText className="size-4 text-primary" />
                Hạng mục Báo giá & Linh kiện phát sinh
              </span>
            </div>

            {order.quotations && order.quotations.length > 0 ? (
              <div className="rounded-lg border border-border/80 overflow-hidden">
                <Table>
                  <TableHeader className="bg-muted/40 text-xs">
                    <TableRow>
                      <TableHead className="font-semibold">Mô tả dịch vụ / vật tư</TableHead>
                      <TableHead className="w-[100px] text-center font-semibold">Loại</TableHead>
                      <TableHead className="w-[70px] text-center font-semibold">SL</TableHead>
                      <TableHead className="w-[120px] text-right font-semibold">Đơn giá</TableHead>
                      <TableHead className="w-[130px] text-right font-semibold">Thành tiền</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody className="text-xs">
                    {order.quotations.flatMap((q) =>
                      q.items.map((it) => {
                        const price = Number(it.unit_price) || 0;
                        const subtotal = price * (it.quantity || 1);
                        return (
                          <TableRow key={it.quotation_item_id} className="hover:bg-muted/20">
                            <TableCell>
                              <div className="flex flex-col gap-1 items-start">
                                <span className="font-medium text-foreground">
                                  {it.description_snapshot}
                                </span>
                                {it.is_external_purchase && (
                                  <div className="flex items-center gap-1.5">
                                    <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30 text-[10px] py-0 px-1.5">
                                      Linh kiện mua ngoài
                                    </Badge>
                                    {it.receipt_attachment_id ? (
                                      <Button
                                        size="sm"
                                        variant="link"
                                        className="h-4 p-0 text-[10px] text-sky-600 flex items-center gap-1"
                                        onClick={() =>
                                          onOpenReceiptViewer(it.receipt_attachment_id!)
                                        }
                                      >
                                        <FileCheck className="size-3" />
                                        Xem ảnh biên lai
                                      </Button>
                                    ) : (
                                      <span className="text-[10px] text-destructive italic">
                                        (Chưa nộp biên lai)
                                      </span>
                                    )}
                                  </div>
                                )}
                              </div>
                            </TableCell>
                            <TableCell className="text-center">
                              <Badge variant="outline" className="text-[10px]">
                                {it.item_type}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-center font-mono">{it.quantity}</TableCell>
                            <TableCell className="text-right font-mono">{formatVnd(price)}</TableCell>
                            <TableCell className="text-right font-bold font-mono text-foreground">
                              {formatVnd(subtotal)}
                            </TableCell>
                          </TableRow>
                        );
                      }),
                    )}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="rounded-lg border border-dashed p-4 text-center text-muted-foreground text-xs">
                Chưa có báo giá chi tiết nào được lập cho đơn này.
              </div>
            )}
          </div>

          {/* 3. Bill & Payment Summary */}
          {bill && (
            <div className="rounded-xl border border-border/80 bg-muted/20 p-4 space-y-2.5">
              <span className="font-semibold text-sm text-foreground flex items-center gap-1.5">
                <DollarSign className="size-4 text-primary" />
                Tổng hợp Chi phí & Thanh toán
              </span>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs pt-1">
                <div className="p-2.5 rounded-lg bg-card border border-border/60">
                  <span className="text-muted-foreground block text-[11px]">Tiền đặt ban đầu</span>
                  <span className="font-semibold text-foreground text-sm font-mono">
                    {formatVnd(bill.booked_amount)}
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-card border border-border/60">
                  <span className="text-muted-foreground block text-[11px]">Phát sinh / Mua ngoài</span>
                  <span className="font-semibold text-amber-600 dark:text-amber-400 text-sm font-mono">
                    +{formatVnd(bill.supplemental_total)}
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-card border border-border/60">
                  <span className="text-muted-foreground block text-[11px]">Tổng phải thanh toán</span>
                  <span className="font-bold text-primary text-sm font-mono">
                    {formatVnd(bill.amount_due)}
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-card border border-border/60">
                  <span className="text-muted-foreground block text-[11px]">Còn nợ chưa trả</span>
                  <span
                    className={`font-bold text-sm font-mono ${
                      remaining > 0 ? 'text-destructive' : 'text-emerald-600'
                    }`}
                  >
                    {remaining > 0 ? formatVnd(remaining) : 'Đã thanh toán đủ'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* 4. Timeline History */}
          <div className="space-y-2">
            <span className="font-semibold text-sm text-foreground flex items-center gap-1.5">
              <Clock className="size-4 text-primary" />
              Lịch sử Tiến trình Đơn hàng
            </span>

            {order.timeline && order.timeline.length > 0 ? (
              <div className="rounded-xl border border-border/80 p-3.5 space-y-3 bg-card">
                {order.timeline.map((entry, idx) => (
                  <div key={idx} className="flex items-start gap-3 text-xs relative">
                    <div className="size-2 rounded-full bg-primary mt-1 shrink-0" />
                    <div className="flex-1 flex flex-col md:flex-row md:items-center justify-between gap-1">
                      <span className="font-medium text-foreground">
                        {entry.changed_by || entry.status}
                      </span>
                      <span className="text-muted-foreground font-mono text-[11px]">
                        {new Date(entry.time).toLocaleString('vi-VN')}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">Chưa có lịch sử tiến trình.</p>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <DialogFooter className="p-4 border-t border-border bg-muted/20 flex-wrap gap-2 justify-between">
          <div className="flex items-center gap-2">
            {/* Hủy đơn */}
            {[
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

            {/* Đổi thợ */}
            {order.request_status === 'ASSIGNED' && (
              <Button
                variant="outline"
                size="sm"
                className="text-xs gap-1"
                onClick={() => {
                  onOpenChange(false);
                  onOpenAssign(order);
                }}
              >
                <ArrowRightLeft className="size-3.5" />
                Đổi thợ khác
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2">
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
            {order.request_status === 'COMPLETED' && (
              <Button
                variant="outline"
                size="sm"
                className="text-xs gap-1 border-amber-500/40 text-amber-600 hover:bg-amber-500/10"
                onClick={() => {
                  onOpenChange(false);
                  onOpenRework(order);
                }}
              >
                <RotateCcw className="size-3.5" />
                Tạo đơn khắc phục (3 ngày)
              </Button>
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
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

