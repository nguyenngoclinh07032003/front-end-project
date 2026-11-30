import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  AlertCircle,
  CheckCircle2,
  DollarSign,
  ExternalLink,
  Loader2,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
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
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { OfficeRequestItem } from '../types/order.types';
import { useOfficeOrderBill } from '../api/orders.queries';
import { calculateOrderWarranty } from '../utils/warranty.utils';
import { formatVnd } from './orders-table';

interface AcceptanceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: OfficeRequestItem | null;
  onConfirmAcceptance: (id: number | string, note?: string) => Promise<void>;
  isLoading?: boolean;
}

export function AcceptanceDialog({
  open,
  onOpenChange,
  order,
  onConfirmAcceptance,
  isLoading = false,
}: AcceptanceDialogProps) {
  const navigate = useNavigate();
  const [note, setNote] = useState('');

  const { data: billData, isLoading: isLoadingBill } = useOfficeOrderBill(
    order?.request_id,
    open,
  );

  if (!order) return null;

  const paymentSummary = billData?.payment_summary ?? order.payment_summary;
  const remaining = billData !== undefined
    ? billData.remaining_amount
    : (order.bill?.remaining_amount || 0);
  const isPaid = remaining <= 0;
  const totalAmount =
    billData?.bill?.amount_due ??
    order.bill?.amount_due ??
    (billData ? billData.paid_amount + billData.remaining_amount : 0);

  // Đếm số lượng linh kiện vật tư sẽ được tự động kích hoạt bảo hành sau nghiệm thu
  const materialCount =
    order.material_warranties?.length ||
    order.quotations?.reduce((acc, q) => {
      return (
        acc +
        (q.items?.filter((it) => it.item_type === 'MATERIAL').length || 0)
      );
    }, 0) ||
    0;

  const calculatedWarranty = calculateOrderWarranty(order, true);
  const isNoWarranty =
    order.warranty === null ||
    calculatedWarranty?.status === 'NO_WARRANTY' ||
    (order.warranty ? (order.warranty.warranty_days || 0) <= 0 : (calculatedWarranty?.warranty_days || 0) <= 0);
  const warrantyDays = isNoWarranty ? 0 : (order.warranty?.warranty_days || calculatedWarranty?.warranty_days || 0);
  const warrantyCode = order.warranty?.warranty_code || calculatedWarranty?.warranty_code || `BH-${order.request_code}`;

  const handleSubmit = async () => {
    if (!isPaid) {
      toast.error(
        `Không thể nghiệm thu vì khách hàng chưa trả đủ tiền (còn thiếu ${formatVnd(remaining)}).`,
      );
      return;
    }

    try {
      await onConfirmAcceptance(order.request_id, note.trim() || undefined);
      if (isNoWarranty || warrantyDays <= 0) {
        toast.success(
          `Nghiệm thu thành công cho đơn ${order.request_code}!`,
          {
            description: 'Dịch vụ trong đơn không áp dụng bảo hành (Áp dụng chính sách khắc phục miễn phí trong 72 giờ).',
            duration: 6000,
          },
        );
      } else {
        toast.success(
          `Nghiệm thu thành công! Đã phát hành mã thẻ bảo hành điện tử: ${warrantyCode}`,
          {
            description: `Gói bảo hành kỹ thuật ${warrantyDays} ngày đã kích hoạt và lưu vào Sổ Thẻ bảo hành điện tử.`,
            action: {
              label: 'Quản lý bảo hành ↗',
              onClick: () =>
                navigate(
                  `/admin/warranties?tab=REGISTRY&search=${encodeURIComponent(warrantyCode)}`,
                ),
            },
            duration: 10000,
          },
        );
      }
      onOpenChange(false);
      setNote('');
    } catch (err: unknown) {
      const parsed = parseApiError(err);
      toast.error(parsed.message || 'Có lỗi xảy ra khi nghiệm thu đơn.');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-0 overflow-hidden">
        <DialogHeader className="p-4 pb-2 border-b border-border bg-emerald-500/10">
          <DialogTitle className="text-sm font-semibold flex items-center gap-2 text-emerald-700 dark:text-emerald-300">
            <ShieldCheck className="size-4" />
            Nghiệm thu Dịch vụ & Kích hoạt Bảo hành
          </DialogTitle>
          <DialogDescription className="text-xs">
            Xác nhận chất lượng sửa chữa đạt chuẩn kỹ thuật (PASSED) cho đơn{' '}
            <span className="font-mono font-bold text-foreground">{order.request_code}</span>.
          </DialogDescription>
        </DialogHeader>

        <div className="p-4 space-y-3.5 text-xs">
          {isLoadingBill ? (
            <div className="flex items-center justify-center p-3 text-muted-foreground gap-2">
              <Loader2 className="size-4 animate-spin text-primary" />
              <span>Đang kiểm tra đối soát thanh toán...</span>
            </div>
          ) : (
            <>
              {/* Payment Status Check */}
              {isPaid ? (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 space-y-1 text-emerald-800 dark:text-emerald-300">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <CheckCircle2 className="size-4 text-emerald-600" />
                    Khách hàng đã thanh toán đủ 100%
                  </div>
                  <p className="text-[11px] text-muted-foreground pl-5">
                    {totalAmount > 0 ? `Tổng thanh toán: ${formatVnd(totalAmount)} • ` : ''}Đơn đã đủ điều kiện nghiệm thu đóng hồ sơ và kích hoạt bảo hành.
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 space-y-1 text-destructive">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <AlertCircle className="size-4" />
                    Chưa thanh toán đủ (Còn nợ: {formatVnd(remaining)})
                  </div>
                  <p className="text-[11px] text-muted-foreground pl-5">
                    Quy định hệ thống: Bắt buộc thu đủ tiền trước khi văn phòng ký duyệt nghiệm thu.
                  </p>
                </div>
              )}

              {/* Cash Flow Tracking Note (Thông tin dòng tiền: KTV thu tiền mặt) */}
              {(paymentSummary?.channel === 'CASH' || paymentSummary?.channel === 'MIXED') && (
                <div className="rounded-xl border border-sky-500/20 bg-sky-500/5 p-3 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sky-800 dark:text-sky-300 flex items-center gap-1.5">
                      <DollarSign className="size-3.5 text-sky-600" />
                      Dòng tiền: Khách thanh toán tiền mặt cho KTV
                    </span>
                    {paymentSummary.cash_handover_status === 'CONFIRMED' ? (
                      <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-[10px] py-0 px-1.5">
                        Đã nộp vào quỹ
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-amber-600 border-amber-500/30 text-[10px] py-0 px-1.5">
                        Thợ đang giữ tiền
                      </Badge>
                    )}
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Khách hàng đã thanh toán cho thợ tại hiện trường. Kỹ thuật viên sẽ thực hiện bàn giao tiền mặt về két công ty cho Kế toán/Thủ quỹ tại menu{' '}
                    <Link to="/admin/payments?tab=handovers" target="_blank" className="text-primary font-medium hover:underline inline-flex items-center gap-0.5">
                      Quản lý thanh toán <ExternalLink className="size-2.5" />
                    </Link>.
                  </p>
                </div>
              )}
              {/* Service E-Warranty Issuance Notice */}
              {isNoWarranty || warrantyDays <= 0 ? (
                <div className="rounded-xl border border-muted bg-muted/20 p-3 space-y-1 text-xs text-muted-foreground">
                  <div className="flex items-center gap-1.5 font-semibold text-foreground">
                    <ShieldAlert className="size-4 text-amber-500" />
                    Không áp dụng bảo hành dịch vụ
                  </div>
                  <p className="text-[11px] text-muted-foreground pl-5.5 leading-relaxed">
                    Dịch vụ trong đơn không có bảo hành dài hạn. Sau khi nghiệm thu, đơn sẽ áp dụng chính sách <strong className="text-foreground">Khắc phục miễn phí trong 72 giờ</strong> nếu phát sinh sự cố kỹ thuật.
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 space-y-1.5 text-xs text-emerald-900 dark:text-emerald-200">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 font-semibold text-emerald-800 dark:text-emerald-300">
                      <ShieldCheck className="size-4 text-emerald-600" />
                      Phát hành Thẻ Bảo hành Điện tử (E-Warranty)
                    </div>
                    <Badge className="bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/40 text-[10px] py-0 px-1.5">
                      Gói {warrantyDays} ngày
                    </Badge>
                  </div>
                  <div className="text-[11px] text-muted-foreground pl-5.5 space-y-0.5">
                    <p>
                      Mã thẻ bảo hành dự kiến:{' '}
                      <strong className="font-mono text-foreground font-semibold">
                        {warrantyCode}
                      </strong>
                    </p>
                    <p>
                      Thời hạn bảo hành sẽ tự động kích hoạt ngay sau khi bấm xác nhận nghiệm thu đạt (PASSED) và ghi nhận vào{' '}
                      <Link
                        to={`/admin/warranties?tab=REGISTRY&search=${encodeURIComponent(warrantyCode)}`}
                        target="_blank"
                        className="text-primary font-semibold hover:underline inline-flex items-center gap-0.5"
                      >
                        Quản lý bảo hành <ExternalLink className="size-2.5" />
                      </Link>{' '}
                      để theo dõi thời hạn và xử lý khiếu nại.
                    </p>
                  </div>
                </div>
              )}

              {/* Material Warranty Notice */}
              {materialCount > 0 && (
                <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-3 space-y-1 text-blue-900 dark:text-blue-300">
                  <div className="flex items-center gap-1.5 font-semibold text-xs text-blue-700 dark:text-blue-400">
                    <ShieldCheck className="size-4" />
                    Kích hoạt bảo hành {materialCount} linh kiện vật tư
                  </div>
                  <p className="text-[11px] text-muted-foreground pl-5.5 leading-relaxed">
                    Hệ thống sẽ tự động kích hoạt bảo hành điện tử (e-warranty) cho {materialCount} linh kiện kèm theo đơn ngay sau khi hoàn tất nghiệm thu.
                  </p>
                </div>
              )}
            </>
          )}

          {/* Acceptance Note */}
          <div className="space-y-1.5">
            <Label htmlFor="acc-note" className="text-xs font-semibold">
              Ghi chú đánh giá nghiệm thu (tùy chọn)
            </Label>
            <Textarea
              id="acc-note"
              placeholder="Thiết bị hoạt động êm ái, khách hàng hài lòng, bắt đầu kích hoạt bảo hành..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="text-xs min-h-[70px]"
            />
          </div>
        </div>

        <DialogFooter className="p-3 border-t border-border bg-muted/10 gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
            className="text-xs"
          >
            Đóng
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleSubmit}
            disabled={isLoading || isLoadingBill || !isPaid}
            className="text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
          >
            {(isLoading || isLoadingBill) && <Loader2 className="size-3.5 animate-spin" />}
            Xác nhận Nghiệm thu & Kích hoạt Bảo hành
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

