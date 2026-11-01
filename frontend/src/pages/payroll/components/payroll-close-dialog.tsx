import { useState } from 'react';
import {
  AlertTriangle,
  FileCheck,
  Loader2,
  Lock,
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
import { PayrollCloseRowRequest, PayrollPeriod, PayrollPreviewRow } from '../types';

interface PayrollCloseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  period?: PayrollPeriod | null;
  selectedRows: PayrollPreviewRow[];
  manualInputs: Record<
    number,
    { advance: number; commissionBonus: number; note?: string }
  >;
  onConfirmClose: (rowsToClose: PayrollCloseRowRequest[]) => Promise<void>;
}

export function PayrollCloseDialog({
  open,
  onOpenChange,
  period,
  selectedRows,
  manualInputs,
  onConfirmClose,
}: PayrollCloseDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Compute selected rows summary
  const rowsPayload: PayrollCloseRowRequest[] = selectedRows.map((r) => {
    const input = manualInputs[r.user.id];
    return {
      userId: r.user.id,
      advance: input?.advance ?? Number(r.advance || '0'),
      commissionBonus: input?.commissionBonus ?? Number(r.commissionBonus || '0'),
      note: input?.note?.trim() || undefined,
    };
  });

  const handleConfirm = async () => {
    try {
      setIsSubmitting(true);
      await onConfirmClose(rowsPayload);
      onOpenChange(false);
    } catch (error) {
      // Error handled by parent or toast
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader className="pb-3 border-b border-border">
          <DialogTitle className="flex items-center gap-2 text-base font-semibold">
            <Lock className="size-4 text-primary" />
            <span>Xác nhận chốt bảng lương</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Kỳ {period?.payMonth}/{period?.payYear} · Chốt {selectedRows.length} nhân viên đã chọn
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="space-y-4 py-4 text-xs">
          <div className="p-3 rounded-lg border border-border bg-muted/30 space-y-2">
            <div className="flex justify-between items-center text-foreground">
              <span className="text-muted-foreground">Số nhân viên được chốt:</span>
              <strong className="text-sm">{selectedRows.length} người</strong>
            </div>
            <div className="flex justify-between items-center text-foreground">
              <span className="text-muted-foreground">Kỳ công áp dụng:</span>
              <span className="font-mono">
                {period?.periodStart} → {period?.periodEnd}
              </span>
            </div>
          </div>

          <div className="p-3 rounded-lg border border-amber-500/20 bg-amber-500/5 text-amber-800 dark:text-amber-300 space-y-1.5">
            <div className="flex items-center gap-1.5 font-semibold">
              <AlertTriangle className="size-4 shrink-0" />
              <span>Lưu ý quan trọng khi chốt:</span>
            </div>
            <ul className="list-disc pl-5 space-y-1 leading-relaxed text-[11px]">
              <li>
                Các ngày công trong kỳ của nhân viên được chọn sẽ được <strong>khóa lại</strong> để
                tránh sửa đổi sau này.
              </li>
              <li>
                Server sẽ tự động tính toán lại toàn bộ con số dựa trên dữ liệu ca làm mới nhất tại
                thời điểm chốt.
              </li>
              <li>
                Nếu nhân viên nào đã có bản ghi chốt trước đó, hệ thống sẽ tự động bỏ qua để bảo
                toàn số liệu.
              </li>
            </ul>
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
            onClick={handleConfirm}
            disabled={isSubmitting || selectedRows.length === 0}
            className="gap-2 text-xs"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                <span>Đang ghi dữ liệu...</span>
              </>
            ) : (
              <>
                <FileCheck className="size-4" />
                <span>Xác nhận chốt ({selectedRows.length} người)</span>
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
