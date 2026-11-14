import { useState } from 'react';
import { isAxiosError } from 'axios';
import { DollarSign, Loader2 } from 'lucide-react';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { OfficeRequestItem, PaymentMethod } from '../types/order.types';
import { formatVnd } from './orders-table';

interface CounterPaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: OfficeRequestItem | null;
  onConfirmPayment: (
    id: number | string,
    payload: { method: PaymentMethod; note?: string },
  ) => Promise<void>;
  isLoading?: boolean;
}

export function CounterPaymentDialog({
  open,
  onOpenChange,
  order,
  onConfirmPayment,
  isLoading = false,
}: CounterPaymentDialogProps) {
  const [method, setMethod] = useState<PaymentMethod>('CASH');
  const [note, setNote] = useState('');

  if (!order) return null;

  const bill = order.bill;
  const remaining = bill?.remaining_amount || bill?.amount_due || 0;

  const handleSubmit = async () => {
    if (isLoading) return;
    try {
      await onConfirmPayment(order.request_id, {
        method,
        note: note.trim() || undefined,
      });
      toast.success(
        `Đã xác nhận thu đủ ${formatVnd(remaining)} cho đơn ${order.request_code}!`,
      );
      onOpenChange(false);
      setNote('');
    } catch (err: unknown) {
      toast.error(
        isAxiosError(err) && !err.response
          ? 'Chưa xác định được kết quả thanh toán. Hãy tải lại chi tiết đơn và kiểm tra trạng thái trước khi thử lại.'
          : parseApiError(err, 'Có lỗi xảy ra khi xác nhận thanh toán.')
              .message,
      );
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!isLoading) onOpenChange(next);
      }}
    >
      <DialogContent
        showCloseButton={!isLoading}
        className="max-w-md p-0 overflow-hidden"
      >
        <DialogHeader className="p-4 pb-2 border-b border-border bg-sky-500/10">
          <DialogTitle className="text-sm font-semibold flex items-center gap-2 text-sky-700 dark:text-sky-300">
            <DollarSign className="size-4" />
            Xác nhận Thu tiền tại Quầy
          </DialogTitle>
          <DialogDescription className="text-xs">
            Xác nhận thanh toán cho đơn{' '}
            <span className="font-mono font-bold text-foreground">
              {order.request_code}
            </span>
            .
          </DialogDescription>
        </DialogHeader>

        <div className="p-4 space-y-3.5 text-xs">
          <div className="rounded-xl border border-sky-500/20 bg-sky-500/5 p-3 space-y-1.5">
            <div className="flex items-center justify-between text-muted-foreground">
              <span>Khách hàng:</span>
              <span className="font-semibold text-foreground">
                {order.contact_name}
              </span>
            </div>
            <div className="flex items-center justify-between text-muted-foreground">
              <span>Tổng tiền dịch vụ & vật tư:</span>
              <span className="font-mono text-foreground">
                {formatVnd(bill?.amount_due)}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-sky-500/10 pt-1.5">
              <span className="font-semibold text-foreground">
                Số tiền cần thu:
              </span>
              <span className="font-bold text-base text-primary font-mono">
                {formatVnd(remaining)}
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">
              Hình thức thanh toán nhận được
            </Label>
            <Select
              value={method}
              onValueChange={(v) => setMethod(v as PaymentMethod)}
            >
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="Chọn phương thức" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="CASH" className="text-xs">
                  💵 Thu tiền mặt trực tiếp tại quầy / qua KTV
                </SelectItem>
                <SelectItem value="BANK_TRANSFER" className="text-xs">
                  🏦 Khách đã chuyển khoản ngân hàng (xác nhận thủ công)
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pay-note" className="text-xs">
              Ghi chú giao dịch (tùy chọn)
            </Label>
            <Input
              id="pay-note"
              placeholder="Mã giao dịch ngân hàng hoặc người nộp tiền..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="h-9 text-xs"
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
            Hủy
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleSubmit}
            disabled={isLoading}
            className="text-xs gap-1 bg-primary text-primary-foreground"
          >
            {isLoading && <Loader2 className="size-3.5 animate-spin" />}
            Xác nhận Đã Thu Tiền
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
