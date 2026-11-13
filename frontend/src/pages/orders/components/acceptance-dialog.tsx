import { useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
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

  if (!order) return null;

  const bill = order.bill;
  const isPaid = bill ? bill.remaining_amount <= 0 : false;
  const remaining = bill?.remaining_amount || 0;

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
    } catch (err: any) {
      toast.error(err?.message || 'Có lỗi xảy ra khi nghiệm thu đơn.');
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
          {/* Payment Status Check */}
          {isPaid ? (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 space-y-1 text-emerald-800 dark:text-emerald-300">
              <div className="flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="size-4 text-emerald-600" />
                Khách hàng đã thanh toán đủ 100%
              </div>
              <p className="text-[11px] text-muted-foreground pl-5">
                Tổng thanh toán: {formatVnd(bill?.amount_due)} • Đơn đã đủ điều kiện nghiệm thu đóng hồ sơ.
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
            disabled={isLoading || !isPaid}
            className="text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
          >
            {isLoading && <Loader2 className="size-3.5 animate-spin" />}
            Xác nhận Nghiệm thu
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

