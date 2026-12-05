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
import { Loader2, Lock, Undo2 } from 'lucide-react';
import { extractApiErrorMessage } from '@/lib/api-error';
import { toast } from 'sonner';
import { useDeleteAttendanceBonus } from '../../api';
import { AttendanceBonusItem, formatBonusAmount } from '../types';
import { formatSalaryDate } from '../../common/formatters';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: AttendanceBonusItem | null;
  currentGeneralBonus?: string;
  onSuccess?: () => void;
}

export function AttendanceBonusDeleteDialog({
  open,
  onOpenChange,
  item,
  currentGeneralBonus,
  onSuccess,
}: Props) {
  const deleteBonus = useDeleteAttendanceBonus();
  const isDeleting = deleteBonus.isPending;
  const [lockedError, setLockedError] = useState<string | null>(null);

  if (!item) return null;

  const generalBonusText = currentGeneralBonus
    ? formatBonusAmount(currentGeneralBonus)
    : 'mức chung';

  const handleDelete = async () => {
    setLockedError(null);
    try {
      await deleteBonus.mutateAsync(item.id);
      toast.success(
        `Đã bỏ mức riêng của ${item.user.fullName}. Nhân viên sẽ quay lại áp dụng mức chung từ kỳ sau.`,
      );
      onSuccess?.();
      onOpenChange(false);
    } catch (err: any) {
      const status = err?.response?.status;
      const respData = err?.response?.data;
      const errCode = respData?.code || respData?.errorCode;

      if (status === 422 && errCode === 'ATTENDANCE_BONUS_LOCKED_BY_PAYROLL') {
        setLockedError(
          extractApiErrorMessage(
            err,
            'Kỳ lương chứa ngày hiệu lực của mức thưởng này đã được chốt sổ. Không thể xoá bỏ dữ liệu đã chốt.',
          ),
        );
        return;
      }

      if (status === 403) {
        toast.error('Bạn không có quyền quản lý cấu hình thưởng chuyên cần.');
        return;
      }

      toast.error(extractApiErrorMessage(err, 'Có lỗi xảy ra khi bỏ mức riêng. Vui lòng thử lại.'));
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!isDeleting) {
          setLockedError(null);
          onOpenChange(next);
        }
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <div className="size-9 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Undo2 className="size-4" />
            </div>
            <div>
              <DialogTitle className="text-base font-semibold text-foreground">
                Xác nhận bỏ mức riêng
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Quay lại áp dụng mức thưởng chuyên cần chung của công ty
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <DialogBody className="space-y-3 py-2 text-xs leading-relaxed">
          {lockedError ? (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3.5 space-y-2 text-destructive">
              <div className="flex items-start gap-2 font-medium">
                <Lock className="size-4 shrink-0 mt-0.5" />
                <span>Không thể bỏ mức riêng này</span>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Kỳ lương chứa ngày hiệu lực ({formatSalaryDate(item.effectiveDate)}) đã được chốt và chi trả.
                Để thay đổi mức thưởng cho các kỳ tiếp theo mà không làm sai lệch bảng lương đã chốt, vui lòng đóng hộp thoại này và chọn <strong>&ldquo;Thêm mức mới&rdquo;</strong>.
              </p>
            </div>
          ) : (
            <>
              <p className="text-foreground">
                Bỏ mức riêng của <strong>{item.user.fullName}</strong>?
              </p>
              <div className="rounded-lg border border-border bg-muted/40 p-3 space-y-1.5 text-muted-foreground">
                <div className="flex justify-between items-center text-xs">
                  <span>Mức riêng hiện tại:</span>
                  <strong className="font-mono text-foreground">
                    {formatBonusAmount(item.bonusAmount)}
                  </strong>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span>Ngày hiệu lực:</span>
                  <span className="font-mono text-foreground">
                    {formatSalaryDate(item.effectiveDate)}
                  </span>
                </div>
                <div className="border-t border-border/60 pt-1.5 mt-1.5 text-[11px] text-primary">
                  ➜ Từ kỳ sau nhân viên này sẽ <strong>quay lại hưởng mức chung</strong> của công ty{' '}
                  <strong>({generalBonusText})</strong> khi đủ số ca quy định.
                </div>
              </div>
              <p className="text-[11px] text-muted-foreground italic">
                Lưu ý: Thao tác này KHÔNG PHẢI là cắt thưởng, mà là đưa nhân viên trở về diện áp dụng mức thưởng chung của toàn công ty.
              </p>
            </>
          )}
        </DialogBody>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isDeleting}
            onClick={() => onOpenChange(false)}
          >
            {lockedError ? 'Đóng' : 'Giữ lại'}
          </Button>
          {!lockedError && (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={isDeleting}
              onClick={handleDelete}
              className="gap-1.5"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Đang xử lý...</span>
                </>
              ) : (
                <>
                  <Undo2 className="size-3.5" />
                  <span>Bỏ mức riêng</span>
                </>
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
