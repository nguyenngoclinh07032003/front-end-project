import { useState } from 'react';
import {
  AlertTriangle,
  Loader2,
  LockOpen,
  Trash2,
} from 'lucide-react';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';

interface PayrollUnlockDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  payMonth: number;
  payYear: number;
  closedRowCount: number;
  onConfirmUnlock: (reason: string) => Promise<void>;
}

export function PayrollUnlockDialog({
  open,
  onOpenChange,
  payMonth,
  payYear,
  closedRowCount,
  onConfirmUnlock,
}: PayrollUnlockDialogProps) {
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const trimmedReason = reason.trim();
  const isValidLength = trimmedReason.length >= 10;

  const handleConfirm = async () => {
    if (!isValidLength) {
      setError('Lý do hủy chốt là bắt buộc và phải có ít nhất 10 ký tự.');
      return;
    }

    setError(null);
    try {
      setIsSubmitting(true);
      await onConfirmUnlock(trimmedReason);
      setReason('');
      onOpenChange(false);
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        'Không thể hủy chốt bảng lương kỳ này.';
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md border-destructive/40">
        <DialogHeader className="pb-3 border-b border-border">
          <DialogTitle className="flex items-center gap-2 text-base font-semibold text-destructive">
            <LockOpen className="size-5 text-destructive" />
            <span>Hủy chốt bảng lương kỳ {payMonth}/{payYear}</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Hành động này sẽ mở khóa kỳ công và xóa toàn bộ dữ liệu lương đã chốt.
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="space-y-4 py-4 text-xs">
          {/* Danger Callout */}
          <div className="p-3.5 rounded-lg border border-destructive/30 bg-destructive/10 text-destructive space-y-2">
            <div className="flex items-center gap-2 font-bold text-xs">
              <AlertTriangle className="size-4 shrink-0" />
              <span>CẢNH BÁO NGUY HIỂM — HÀNH ĐỘNG KHÔNG THỂ HOÀN TÁC!</span>
            </div>
            <p className="text-[11px] leading-relaxed">
              Sẽ <strong>xóa vĩnh viễn {closedRowCount} dòng bảng lương</strong> của kỳ{' '}
              {payMonth}/{payYear}. Không khôi phục được các số liệu đã ghi. Dấu vết duy nhất
              được lưu lại trong hệ thống là lý do bạn nhập dưới đây.
            </p>
          </div>

          {/* Reason Input */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <Label htmlFor="unlock-reason" className="text-xs font-semibold text-foreground">
                Lý do hủy chốt kỳ lương <span className="text-destructive">*</span>
              </Label>
              <span
                className={`text-[11px] font-mono ${
                  trimmedReason.length >= 10
                    ? 'text-muted-foreground'
                    : 'text-destructive font-medium'
                }`}
              >
                {trimmedReason.length}/10 ký tự tối thiểu
              </span>
            </div>
            <Textarea
              id="unlock-reason"
              placeholder="VD: Chốt nhầm tháng, thiếu tiền tạm ứng của 3 nhân viên phòng kinh doanh..."
              rows={3}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (error && e.target.value.trim().length >= 10) {
                  setError(null);
                }
              }}
              className={`text-xs resize-none ${
                error ? 'border-destructive focus-visible:ring-destructive' : ''
              }`}
            />
            {error ? (
              <p className="text-[11px] text-destructive font-medium">{error}</p>
            ) : (
              <p className="text-[11px] text-muted-foreground">
                Lý do bắt buộc tối thiểu 10 ký tự, sẽ được ghi log phục vụ đối soát quản trị.
              </p>
            )}
          </div>
        </DialogBody>

        <DialogFooter className="border-t border-border pt-3">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
            className="text-xs"
          >
            Hủy bỏ
          </Button>
          <Button
            variant="destructive"
            onClick={handleConfirm}
            disabled={isSubmitting || !isValidLength}
            className="gap-2 text-xs"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                <span>Đang hủy chốt...</span>
              </>
            ) : (
              <>
                <Trash2 className="size-3.5" />
                <span>Xác nhận xóa {closedRowCount} dòng & Mở khóa</span>
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
