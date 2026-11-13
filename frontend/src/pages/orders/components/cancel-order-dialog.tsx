import { useState } from 'react';
import { AlertTriangle, Loader2, XCircle } from 'lucide-react';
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

interface CancelOrderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: OfficeRequestItem | null;
  onConfirmCancel: (id: number | string, reason: string) => Promise<void>;
  isLoading?: boolean;
}

export function CancelOrderDialog({
  open,
  onOpenChange,
  order,
  onConfirmCancel,
  isLoading = false,
}: CancelOrderDialogProps) {
  const [reason, setReason] = useState('');

  if (!order) return null;

  const handleSubmit = async () => {
    if (reason.trim().length < 5) {
      toast.error('Lý do hủy đơn cần ít nhất 5 ký tự.');
      return;
    }

    try {
      await onConfirmCancel(order.request_id, reason.trim());
      toast.success(`Đã hủy đơn ${order.request_code} thành công.`);
      onOpenChange(false);
      setReason('');
    } catch (err: any) {
      toast.error(err?.message || 'Có lỗi xảy ra khi hủy đơn.');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-0 overflow-hidden">
        <DialogHeader className="p-4 pb-2 border-b border-border bg-destructive/5">
          <DialogTitle className="text-sm font-semibold flex items-center gap-2 text-destructive">
            <XCircle className="size-4" />
            Hủy Đơn Dịch Vụ
          </DialogTitle>
          <DialogDescription className="text-xs">
            Hủy đơn hàng <span className="font-mono font-bold text-foreground">{order.request_code}</span> của khách hàng {order.contact_name}.
          </DialogDescription>
        </DialogHeader>

        <div className="p-4 space-y-3 text-xs">
          <div className="rounded-lg bg-amber-500/10 border border-amber-500/20 p-2.5 text-amber-800 dark:text-amber-300 flex items-start gap-2">
            <AlertTriangle className="size-4 shrink-0 mt-0.5 text-amber-600" />
            <span>
              Lưu ý: Thao tác này sẽ đóng phân công thợ, hủy các lượt đến và báo giá đang chờ, hoàn lại voucher (nếu có) và gửi thông báo tới khách hàng.
            </span>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cancel-reason" className="text-xs font-semibold">
              Lý do hủy đơn <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="cancel-reason"
              placeholder="Khách gọi báo hoãn, thay đổi kế hoạch, không liên hệ được..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="text-xs min-h-[80px]"
            />
            <span className="text-[11px] text-muted-foreground block text-right">
              {reason.length}/500 ký tự (tối thiểu 5)
            </span>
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
            variant="destructive"
            onClick={handleSubmit}
            disabled={isLoading || reason.trim().length < 5}
            className="text-xs gap-1"
          >
            {isLoading && <Loader2 className="size-3.5 animate-spin" />}
            Xác nhận Hủy Đơn
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

