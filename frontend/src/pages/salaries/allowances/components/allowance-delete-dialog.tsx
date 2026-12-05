import { useState } from 'react';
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
import { AlertTriangle, Loader2, Trash2 } from 'lucide-react';
import { extractApiErrorMessage } from '@/lib/api-error';
import { toast } from 'sonner';
import { useDeleteAllowance } from '../../api';
import { PayrollLockDetails, SalaryUser } from '../../common/types';
import {
  formatSalaryDate,
  formatVndCurrency,
} from '../../common/formatters';
import { PayrollLockedDialog } from '../../common/components/payroll-locked-dialog';
import { AllowanceItem } from '../types';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: AllowanceItem | null;
  user: SalaryUser | null;
  allHistory: AllowanceItem[];
  onSuccess?: () => void;
  onOpenAddModalWithDate?: (suggestedDate: string) => void;
}

export function AllowanceDeleteDialog({
  open,
  onOpenChange,
  item,
  user,
  allHistory,
  onSuccess,
  onOpenAddModalWithDate,
}: Props) {
  const [payrollLockDetails, setPayrollLockDetails] =
    useState<PayrollLockDetails | null>(null);
  const deleteAllowance = useDeleteAllowance();
  const isDeleting = deleteAllowance.isPending;

  if (!item) return null;

  // Find fallback item in history
  const sorted = [...allHistory].sort((a, b) =>
    b.effectiveDate.localeCompare(a.effectiveDate),
  );
  const currentIndex = sorted.findIndex((h) => h.id === item.id);
  const fallbackItem =
    currentIndex >= 0 && currentIndex + 1 < sorted.length
      ? sorted[currentIndex + 1]
      : null;

  const handleDelete = async () => {
    try {
      await deleteAllowance.mutateAsync(item.id);
      toast.success(
        `Đã xóa thành công mức phụ cấp của ${user?.fullName || 'nhân viên'}!`,
      );
      onOpenChange(false);
      onSuccess?.();
    } catch (err: any) {
      const data = err?.response?.data;
      if (data?.code === 'ALLOWANCE_LOCKED_BY_PAYROLL' && data?.details) {
        setPayrollLockDetails(data.details);
        return;
      }
      toast.error(
        extractApiErrorMessage(err, 'Có lỗi xảy ra khi xóa bản ghi phụ cấp trách nhiệm.'),
      );
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-md">
          <DialogHeader className="pb-2 border-b border-border">
            <div className="flex items-center gap-2.5 text-destructive">
              <div className="size-9 rounded-full bg-destructive/10 flex items-center justify-center shrink-0">
                <Trash2 className="size-5" />
              </div>
              <div>
                <DialogTitle className="text-base font-semibold text-foreground">
                  Xác nhận xóa mức phụ cấp?
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  Thao tác này sẽ gỡ bỏ mốc phụ cấp này khỏi dòng thời gian.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <DialogBody className="py-3 space-y-3 text-xs">
            <div className="p-3 rounded-lg border border-destructive/20 bg-destructive/5 text-destructive-foreground">
              <p className="leading-relaxed">
                Bạn có chắc chắn muốn xóa mức phụ cấp{' '}
                <strong className="text-foreground font-semibold">
                  {formatVndCurrency(item.amount)}
                </strong>{' '}
                (từ ngày{' '}
                <strong className="text-foreground font-semibold">
                  {formatSalaryDate(item.effectiveDate)}
                </strong>
                ) của nhân viên{' '}
                <strong className="text-foreground font-semibold">
                  {user?.fullName || 'nhân viên'}
                </strong>?
              </p>
            </div>

            {/* Fallback explanation */}
            <div className="p-3 rounded-lg border border-border bg-muted/30 space-y-1.5">
              <div className="flex items-center gap-1.5 font-semibold text-foreground">
                <AlertTriangle className="size-4 text-amber-500 shrink-0" />
                <span>Mức thay thế sau khi xóa:</span>
              </div>
              {fallbackItem ? (
                <p className="text-muted-foreground leading-relaxed">
                  Mức phụ cấp áp dụng sẽ quay về{' '}
                  <strong className="text-foreground font-semibold">
                    {formatVndCurrency(fallbackItem.amount)}
                  </strong>{' '}
                  (có hiệu lực từ ngày{' '}
                  <span className="font-semibold text-foreground font-mono">
                    {formatSalaryDate(fallbackItem.effectiveDate)}
                  </span>
                  ).
                </p>
              ) : (
                <p className="text-muted-foreground leading-relaxed">
                  Không còn mức trước đó. Nhân sự này sẽ quay về trạng thái{' '}
                  <strong className="text-foreground font-semibold">không có phụ cấp</strong> (
                  <span className="font-mono">—</span>).
                </p>
              )}
            </div>

            {/* Crucial tip about stopping allowance vs deleting */}
            <div className="p-2.5 rounded border border-blue-500/20 bg-blue-500/5 text-[11px] text-blue-700 dark:text-blue-300">
              <strong>Lưu ý:</strong> Nếu muốn dừng phụ cấp cho nhân viên từ ngày này trở đi, vui lòng dùng chức năng <strong>"Ngừng phụ cấp" (mức 0 ₫)</strong> thay vì Xóa. Xóa dòng sẽ làm giá trị quay về mức cũ của quá khứ.
            </div>

            {item.note && (
              <p className="text-muted-foreground italic text-[11px] bg-muted/50 p-2 rounded border border-border/50">
                Ghi chú ban đầu: {item.note}
              </p>
            )}
          </DialogBody>

          <DialogFooter className="pt-3 border-t border-border flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={isDeleting}
              className="text-xs"
            >
              Hủy
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={handleDelete}
              disabled={isDeleting}
              className="gap-1.5 text-xs font-medium"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Đang xóa...</span>
                </>
              ) : (
                <>
                  <Trash2 className="size-3.5" />
                  <span>Xác nhận xóa</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 422 Payroll Lock Interception Dialog */}
      <PayrollLockedDialog
        open={Boolean(payrollLockDetails)}
        onOpenChange={(v) => {
          if (!v) setPayrollLockDetails(null);
        }}
        details={payrollLockDetails}
        actionType="delete"
        itemTitle="phụ cấp trách nhiệm"
        onAddNewRate={(suggestedDate) => {
          setPayrollLockDetails(null);
          onOpenChange(false);
          onOpenAddModalWithDate?.(suggestedDate);
        }}
      />
    </>
  );
}
