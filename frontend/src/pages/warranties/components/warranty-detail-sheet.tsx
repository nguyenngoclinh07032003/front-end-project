import { useState } from 'react';
import {
  ShieldCheck,
  Clock,
  XCircle,
  Copy,
  Check,
  Calendar,
  User,
  Phone,
  MapPin,
  Cpu,
  ExternalLink,
  Wrench,
  FileText,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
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
import type {
  EWarrantyInfo,
  MaterialWarrantyItem,
  OfficeRequestItem,
} from '@/pages/orders/types/order.types';
import {
  getOrderCustomerName,
  getOrderCustomerPhone,
  getOrderCustomerAddress,
} from '@/pages/orders/utils/order-customer.utils';
import { formatVnd } from '@/pages/orders/components/orders-table';

interface WarrantyDetailSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  warrantyItem: {
    order: OfficeRequestItem;
    warranty: EWarrantyInfo;
  } | null;
  materialWarranties?: MaterialWarrantyItem[];
  onOpenOrderDetail?: (order: OfficeRequestItem) => void;
}

export function WarrantyDetailSheet({
  open,
  onOpenChange,
  warrantyItem,
  materialWarranties = [],
  onOpenOrderDetail,
}: WarrantyDetailSheetProps) {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  if (!warrantyItem) return null;

  const { order, warranty } = warrantyItem;
  const remaining =
    warranty.remaining_days ??
    (warranty.expires_at
      ? Math.max(0, Math.ceil((new Date(warranty.expires_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
      : 0);
  const duration =
    warranty.warranty_days ??
    (warranty.starts_at && warranty.expires_at
      ? Math.max(1, Math.round((new Date(warranty.expires_at).getTime() - new Date(warranty.starts_at).getTime()) / (1000 * 60 * 60 * 24)))
      : 0);
  const elapsed = duration > 0 ? Math.max(0, duration - Math.max(0, remaining)) : 0;
  const progressPercent = duration > 0 ? Math.min(100, Math.round((elapsed / duration) * 100)) : 0;

  const handleCopy = (text: string, label: string) => {
    void navigator.clipboard.writeText(text);
    setCopiedCode(text);
    toast.success(`Đã sao chép ${label}: ${text}`);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-none sm:w-[540px] md:w-[620px] p-0 gap-0 flex flex-col h-full inset-y-0 end-0 border-s shadow-2xl"
      >
        {/* Header */}
        <SheetHeader className="p-5 pb-4 border-b border-border bg-emerald-500/5 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <SheetTitle className="font-mono font-bold text-base text-primary">
                  {warranty.warranty_code || 'Chưa cấp mã thẻ'}
                </SheetTitle>
                {warranty.warranty_code && (
                  <button
                    onClick={() => handleCopy(warranty.warranty_code!, 'mã thẻ bảo hành')}
                    className="text-muted-foreground hover:text-foreground inline-flex"
                    title="Sao chép mã thẻ"
                  >
                    {copiedCode === warranty.warranty_code ? (
                      <Check className="size-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="size-3.5" />
                    )}
                  </button>
                )}
                {warranty.status === 'VALID' && (
                  <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/30 text-[10px]">
                    <ShieldCheck className="size-2.5 mr-1" /> Còn {remaining} ngày
                  </Badge>
                )}
                {warranty.status === 'EXPIRING_SOON' && (
                  <Badge className="bg-amber-500/10 text-amber-600 border-amber-500/30 text-[10px]">
                    <Clock className="size-2.5 mr-1" /> Sắp hết hạn (còn {remaining} ngày)
                  </Badge>
                )}
                {(warranty.status === 'OUT_OF_WARRANTY' || (warranty.status as string) === 'EXPIRED') && (
                  <Badge className="bg-rose-500/10 text-rose-600 border-rose-500/30 text-[10px]">
                    <XCircle className="size-2.5 mr-1" /> Hết hạn ({Math.abs(remaining)} ngày)
                  </Badge>
                )}
                {warranty.status === 'NONE' && (
                  <Badge variant="outline" className="bg-muted text-muted-foreground border-border text-[10px]">
                    <Clock className="size-2.5 mr-1" /> Chờ nghiệm thu
                  </Badge>
                )}
              </div>
              <SheetDescription className="text-xs">
                Sổ thẻ bảo hành điện tử (E-Warranty) • Gắn liền với đơn dịch vụ{' '}
                <strong className="text-foreground font-mono">{order.request_code}</strong>
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        {/* Body Content */}
        <SheetBody className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
          {/* 1. Thanh tiến trình thời hạn bảo hành */}
          <div className="rounded-xl border border-border bg-card p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-foreground flex items-center gap-1.5">
                <Calendar className="size-3.5 text-primary" />
                Thời hạn gói bảo hành
              </span>
              <span className="font-mono text-muted-foreground">
                Tổng: <strong className="text-foreground">{duration} ngày</strong>
              </span>
            </div>

            <Progress
              value={warranty.status === 'OUT_OF_WARRANTY' ? 100 : progressPercent}
              className="h-2"
            />

            <div className="grid grid-cols-2 gap-2 text-[11px] pt-1 border-t border-border/50 font-mono">
              <div>
                <span className="text-muted-foreground block text-[10px]">Ngày kích hoạt:</span>
                <span className="font-medium text-foreground">
                  {warranty.starts_at
                    ? new Date(warranty.starts_at).toLocaleDateString('vi-VN')
                    : 'Chưa kích hoạt'}
                </span>
              </div>
              <div className="text-right">
                <span className="text-muted-foreground block text-[10px]">Ngày hết hạn:</span>
                <span className="font-medium text-foreground">
                  {warranty.expires_at
                    ? new Date(warranty.expires_at).toLocaleDateString('vi-VN')
                    : '—'}
                </span>
              </div>
            </div>
          </div>

          {/* 2. Thông tin khách hàng & Địa chỉ */}
          <div className="rounded-xl border border-border bg-card p-4 space-y-2.5">
            <span className="font-semibold text-foreground flex items-center gap-1.5">
              <User className="size-3.5 text-primary" />
              Thông tin Khách hàng
            </span>
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Chủ thiết bị:</span>
                <span className="font-semibold text-foreground">
                  {getOrderCustomerName(order)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Số điện thoại:</span>
                <span className="font-mono text-foreground font-semibold flex items-center gap-1">
                  <Phone className="size-3 text-primary" />
                  {getOrderCustomerPhone(order)}
                </span>
              </div>
              <div className="flex items-start justify-between gap-3 pt-1 border-t border-border/40">
                <span className="text-muted-foreground shrink-0">Địa chỉ bảo hành:</span>
                <span className="text-right text-foreground font-medium max-w-[260px]">
                  <MapPin className="size-2.5 inline mr-1 text-primary" />
                  {getOrderCustomerAddress(order)}
                </span>
              </div>
            </div>
          </div>

          {/* 3. Đơn dịch vụ gốc & Kỹ thuật viên phụ trách */}
          <div className="rounded-xl border border-border bg-card p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-foreground flex items-center gap-1.5">
                <FileText className="size-3.5 text-primary" />
                Đơn dịch vụ gốc
              </span>
              {onOpenOrderDetail && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-6 text-[11px] px-2 text-primary hover:text-primary gap-1"
                  onClick={() => {
                    onOpenChange(false);
                    onOpenOrderDetail(order);
                  }}
                >
                  Xem chi tiết đơn <ExternalLink className="size-2.5" />
                </Button>
              )}
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Mã đơn hàng:</span>
                <span className="font-mono font-bold text-foreground">{order.request_code}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Trạng thái đơn:</span>
                <Badge variant="outline" className="text-[10px]">
                  {order.status_label || order.request_status}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Kỹ thuật viên thực hiện:</span>
                <span className="font-medium text-foreground flex items-center gap-1">
                  <Wrench className="size-3 text-primary" />
                  {order.assigned_technician?.technician_name || 'Chưa phân công'}
                </span>
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-border/40">
                <span className="text-muted-foreground">Tổng chi phí đơn:</span>
                <span className="font-semibold text-foreground">
                  {formatVnd(
                    order.amount_due ??
                      order.payment_summary?.amount_due ??
                      order.bill?.amount_due ??
                      order.estimated_total ??
                      0,
                  )}
                </span>
              </div>
            </div>
          </div>

          {/* 4. Danh sách bảo hành Linh kiện / Phụ tùng (nếu có) */}
          {materialWarranties.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-foreground flex items-center gap-1.5">
                  <Cpu className="size-3.5 text-primary" />
                  Bảo hành Linh kiện đã thay thế ({materialWarranties.length})
                </span>
              </div>

              <div className="rounded-xl border border-border overflow-hidden bg-card">
                <Table>
                  <TableHeader className="bg-muted/30">
                    <TableRow className="text-[11px]">
                      <TableHead>Linh kiện</TableHead>
                      <TableHead>Số Serial</TableHead>
                      <TableHead className="text-right">Thời hạn</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody className="text-[11px]">
                    {materialWarranties.map((mw, idx) => (
                      <TableRow key={mw.warranty_id || idx} className="hover:bg-muted/10">
                        <TableCell className="font-medium py-2">
                          <span className="text-foreground">{mw.material_name || 'Linh kiện'}</span>
                          {mw.supplier_name && (
                            <span className="block text-[10px] text-muted-foreground">
                              NCC: {mw.supplier_name}
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="py-2">
                          {mw.serial_number ? (
                            <div className="inline-flex items-center gap-1 font-mono text-[10px] bg-muted/60 px-1.5 py-0.5 rounded border border-border/60">
                              <span>SN: {mw.serial_number}</span>
                              <button
                                onClick={() => handleCopy(mw.serial_number!, 'số Serial')}
                                className="text-muted-foreground hover:text-foreground inline-flex ml-0.5"
                                title="Sao chép Serial"
                              >
                                {copiedCode === mw.serial_number ? (
                                  <Check className="size-2.5 text-emerald-500" />
                                ) : (
                                  <Copy className="size-2.5" />
                                )}
                              </button>
                            </div>
                          ) : (
                            <span className="text-muted-foreground italic text-[10px]">Chưa nhập Seri</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right py-2 font-mono">
                          {mw.warranty_months
                            ? `${mw.warranty_months} tháng`
                            : mw.warranty_days
                              ? `${mw.warranty_days} ngày`
                              : 'Theo đơn'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </SheetBody>

        {/* Footer Actions */}
        <SheetFooter className="p-4 border-t border-border bg-muted/10 flex items-center justify-end gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="text-xs"
          >
            Đóng
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
