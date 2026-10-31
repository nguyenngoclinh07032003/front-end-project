import { useState } from 'react';
import { toast } from 'sonner';
import { isNotFoundError, parseApiError } from '@/lib/api-error';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { AlertTriangle, Calendar, Loader2, Lock, ShieldAlert, Trash2 } from 'lucide-react';
import { AttendancePeriod, formatPeriodDate, formatPeriodMonth } from '../types';
import { useDeleteAttendancePeriod } from '../api';

interface Props {
  period: AttendancePeriod | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function AttendancePeriodDeleteDialog({
  period,
  open,
  onOpenChange,
  onSuccess,
}: Props) {
  const deletePeriod = useDeleteAttendancePeriod();
  const isDeleting = deletePeriod.isPending;
  const [errorDetails, setErrorDetails] = useState<{
    payrollCount: number;
    message?: string;
  } | null>(null);

  const handleClose = (newOpen: boolean) => {
    if (!newOpen) {
      setErrorDetails(null);
    }
    onOpenChange(newOpen);
  };

  if (!period) return null;

  const currentPayrollCount =
    errorDetails?.payrollCount ?? period.payrollCount ?? 0;
  const hasPayroll = currentPayrollCount > 0;

  const handleDelete = async () => {
    setErrorDetails(null);

    try {
      // DELETE /attendance/periods/:id -> 204 No Content
      await deletePeriod.mutateAsync(period.id);
      toast.success(
        `Đã xóa kỳ tính lương ${formatPeriodMonth(period.payMonth, period.payYear)} thành công.`,
      );
      handleClose(false);
      onSuccess?.();
    } catch (error) {
      const apiError = parseApiError(
        error,
        'Có lỗi xảy ra khi xóa kỳ tính lương. Vui lòng thử lại.',
      );
      const { code, status, details } = apiError;

      if (code === 'PERIOD_HAS_PAYROLL' || status === 422) {
        const count =
          (details?.payrollCount as number | undefined) ??
          period.payrollCount ??
          1;
        setErrorDetails({
          payrollCount: count,
          message:
            apiError.message ||
            `Kỳ tính lương này đã có ${count} dòng bảng lương chốt. Không thể xoá.`,
        });
        toast.error(
          `Không thể xoá: Tháng ${period.payMonth}/${period.payYear} đã có ${count} dòng bảng lương đã chốt.`,
        );
      } else if (isNotFoundError(apiError)) {
        toast.error('Kỳ tính lương không tồn tại hoặc đã bị xóa trước đó.');
        handleClose(false);
        onSuccess?.();
      } else if (status === 403) {
        toast.error('Bạn không có quyền quản lý cấu hình để xóa kỳ tính lương.');
      } else {
        toast.error(apiError.message);
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div
              className={`size-10 rounded-full flex items-center justify-center shrink-0 ${
                hasPayroll
                  ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                  : 'bg-destructive/10 text-destructive'
              }`}
            >
              {hasPayroll ? (
                <Lock className="size-5" />
              ) : (
                <Trash2 className="size-5" />
              )}
            </div>
            <div>
              <DialogTitle className="text-base font-semibold text-foreground">
                {hasPayroll
                  ? 'Không thể xóa kỳ tính lương'
                  : 'Xác nhận xóa kỳ tính lương'}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                {formatPeriodMonth(period.payMonth, period.payYear)}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <DialogBody className="space-y-3.5 py-2">
          {hasPayroll ? (
            /* Blocked Warning when payrollCount > 0 */
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-900 dark:text-amber-200 space-y-2 leading-relaxed">
              <div className="flex items-start gap-2 font-medium">
                <AlertTriangle className="size-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  Kỳ này đã có{' '}
                  <strong className="underline text-foreground">
                    {currentPayrollCount} dòng bảng lương
                  </strong>{' '}
                  đã được chốt.
                </span>
              </div>
              <p>
                Xóa một kỳ đã trả lương nghĩa là phiếu lương tháng đó vĩnh viễn không giải thích được nữa: con số thưởng nằm trên phiếu, còn luật sinh ra nó thì biến mất.
              </p>
              <p className="font-semibold text-foreground border-t border-amber-500/20 pt-1.5">
                Hệ thống chặn thao tác xóa để bảo vệ tính toàn vẹn của dữ liệu tiền lương.
              </p>
            </div>
          ) : (
            /* Confirm Delete when payrollCount === 0 */
            <div className="space-y-3 text-xs">
              <p className="text-muted-foreground leading-relaxed">
                Bạn có chắc chắn muốn xóa kỳ tính lương{' '}
                <strong className="text-foreground font-semibold">
                  {formatPeriodMonth(period.payMonth, period.payYear)}
                </strong>{' '}
                không?
              </p>

              <div className="rounded-md border border-border bg-muted/40 p-3 space-y-1.5">
                <div className="flex items-center gap-2 text-foreground font-medium">
                  <Calendar className="size-3.5 text-primary" />
                  <span>Khoảng thời gian:</span>
                  <span className="font-mono">
                    {formatPeriodDate(period.periodStart)} –{' '}
                    {formatPeriodDate(period.periodEnd)}
                  </span>
                </div>
                {period.note && (
                  <div className="text-muted-foreground italic text-[11px] pt-1 border-t border-border/50">
                    Ghi chú: {period.note}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 text-[11px] text-destructive bg-destructive/5 border border-destructive/15 rounded p-2.5">
                <ShieldAlert className="size-4 shrink-0" />
                <span>Thao tác xóa không thể hoàn tác sau khi thực hiện.</span>
              </div>
            </div>
          )}
        </DialogBody>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            type="button"
            variant="outline"
            onClick={() => handleClose(false)}
            disabled={isDeleting}
          >
            {hasPayroll ? 'Đóng' : 'Hủy bỏ'}
          </Button>

          {!hasPayroll && (
            <Button
              type="button"
              variant="destructive"
              onClick={handleDelete}
              disabled={isDeleting}
              className="font-medium"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Đang xóa...
                </>
              ) : (
                'Xác nhận xóa'
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
