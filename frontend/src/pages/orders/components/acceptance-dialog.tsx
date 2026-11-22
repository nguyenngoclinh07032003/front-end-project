import { useState } from 'react';
import { Link } from 'react-router';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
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

  const handleSubmit = async () => {
    if (!isPaid) {
      toast.error(
        `Không thể nghiệm thu vì khách hàng chưa trả đủ tiền (còn thiếu ${formatVnd(remaining)}).`,
      );
      return;
    }

    try {
      await onConfirmAcceptance(order.request_id, note.trim() || undefined);
      toast.success(
        `Đã nghiệm thu và hoàn thành đơn ${order.request_code} thành công!`,
      );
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
            Nghiệm thu & Hoàn thành Đơn dịch vụ
          </DialogTitle>
          <DialogDescription className="text-xs">
            Xác nhận nghiệm thu chất lượng sửa chữa cho đơn <span className="font-mono font-bold text-foreground">{order.request_code}</span>.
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
                    {totalAmount > 0 ? `Tổng thanh toán: ${formatVnd(totalAmount)} • ` : ''}Đơn đã đủ điều kiện nghiệm thu đóng hồ sơ.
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

              {/* Cash Handover Status Check (Chỉ hiện khi có tiền mặt do thợ thu) */}
              {paymentSummary?.cash_handover_status && (
                <>
                  {paymentSummary.cash_handover_status === 'CONFIRMED' && (
                    <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 space-y-1 text-emerald-800 dark:text-emerald-300">
                      <div className="flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="size-4 text-emerald-600" />
                        Kỹ thuật viên đã nộp đủ tiền mặt về quỹ {paymentSummary.handover_ids.length > 0 ? `(Phiếu #${paymentSummary.handover_ids.join(', #')})` : ''}
                      </div>
                      <p className="text-[11px] text-muted-foreground pl-5">
                        Tiền mặt đã được kế toán xác nhận vào quỹ an toàn.
                      </p>
                    </div>
                  )}

                  {paymentSummary.cash_handover_status === 'SUBMITTED' && (
                    <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 space-y-1 text-amber-900 dark:text-amber-200">
                      <div className="flex items-center gap-1.5 font-semibold text-amber-700 dark:text-amber-400">
                        <AlertTriangle className="size-4 shrink-0" />
                        <span>
                          Kỹ thuật viên đã lập phiếu nộp {paymentSummary.handover_ids.length > 0 ? `(Phiếu #${paymentSummary.handover_ids.join(', #')})` : ''}, kế toán chưa duyệt. Vẫn nghiệm thu?
                        </span>
                      </div>
                      <div className="pl-5 flex items-center justify-between text-[11px] pt-1">
                        <span className="text-muted-foreground">Văn phòng có thể xem xét nghiệm thu trước hoặc chờ kế toán duyệt.</span>
                        <Link to="/admin/handovers" target="_blank" className="text-primary hover:underline inline-flex items-center gap-0.5 shrink-0 ml-2">
                          Xem phiếu <ExternalLink className="size-3" />
                        </Link>
                      </div>
                    </div>
                  )}

                  {paymentSummary.cash_handover_status === 'NOT_SUBMITTED' && (
                    <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 space-y-1 text-amber-900 dark:text-amber-200">
                      <div className="flex items-center gap-1.5 font-semibold text-amber-700 dark:text-amber-400">
                        <AlertTriangle className="size-4 shrink-0" />
                        <span>
                          Kỹ thuật viên đang giữ {formatVnd(paymentSummary.cash_held_by_technician)} tiền mặt, chưa nộp về quỹ. Quản lý có xác nhận duyệt trước không?
                        </span>
                      </div>
                      <div className="pl-5 flex items-center justify-between text-[11px] pt-1">
                        <span className="text-muted-foreground">Cảnh báo: Tiền mặt chưa vào quỹ công ty.</span>
                        <Link to="/admin/handovers" target="_blank" className="text-primary hover:underline inline-flex items-center gap-0.5 shrink-0 ml-2">
                          Bàn giao tiền mặt <ExternalLink className="size-3" />
                        </Link>
                      </div>
                    </div>
                  )}

                  {paymentSummary.cash_handover_status === 'REJECTED' && (
                    <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 space-y-1 text-rose-900 dark:text-rose-200">
                      <div className="flex items-center gap-1.5 font-semibold text-rose-700 dark:text-rose-400">
                        <AlertCircle className="size-4 shrink-0" />
                        <span>
                          Phiếu nộp tiền mặt bị từ chối {paymentSummary.handover_ids.length > 0 ? `(Phiếu #${paymentSummary.handover_ids.join(', #')})` : ''}. Kiểm tra lại trước khi nghiệm thu.
                        </span>
                      </div>
                      <div className="pl-5 flex items-center justify-between text-[11px] pt-1">
                        <span className="text-muted-foreground">Kế toán đã từ chối phiếu nộp tiền này.</span>
                        <Link to="/admin/handovers" target="_blank" className="text-primary hover:underline inline-flex items-center gap-0.5 shrink-0 ml-2">
                          Chi tiết bàn giao <ExternalLink className="size-3" />
                        </Link>
                      </div>
                    </div>
                  )}
                </>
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
            Xác nhận Nghiệm thu
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

