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
import { AlertTriangle, Lock, ShieldAlert, Loader2 } from 'lucide-react';
import { AttendancePeriod } from '../types';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  period: AttendancePeriod | null;
  onConfirm: () => void;
  isSubmitting: boolean;
}

export function AttendancePeriodWarningDialog({
  open,
  onOpenChange,
  period,
  onConfirm,
  isSubmitting,
}: Props) {
  if (!period) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <AlertTriangle className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-base font-semibold text-foreground">
                Cảnh báo: Kỳ đã chốt bảng lương
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Xác nhận sửa đổi quy định tính lương cho kỳ đã phát sinh chi trả thực tế
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <DialogBody className="space-y-4 py-2">
          {/* Main Warning Box */}
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-900 dark:text-amber-200 flex flex-col gap-2.5 leading-relaxed">
            <div className="flex items-start gap-2">
              <Lock className="size-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
              <div>
                Kỳ{' '}
                <span className="font-bold text-foreground">
                  {period.payMonth}/{period.payYear}
                </span>{' '}
                đã có{' '}
                <span className="font-bold underline text-amber-600 dark:text-amber-400">
                  {period.payrollCount} dòng bảng lương
                </span>{' '}
                chốt theo tham số này.
              </div>
            </div>

            <p>
              Sửa bây giờ <strong className="text-destructive font-semibold">KHÔNG tính lại</strong> những bảng
              lương đó — con số hiển thị trong kỳ chấm công sẽ khác con số đã trả vào tài khoản của nhân viên.
            </p>

            <p className="font-medium text-foreground/90 border-t border-amber-500/20 pt-2">
              ⚠ Chỉ sửa nếu tham số cũ nhập sai và bạn sẽ tính lại lương thủ công cho nhân sự liên quan.
            </p>
          </div>

          <div className="text-xs text-muted-foreground bg-muted/50 rounded p-3 border border-border flex items-center gap-2">
            <ShieldAlert className="size-4 text-muted-foreground shrink-0" />
            <span>Thao tác này sẽ ghi lại nhật ký điều chỉnh hệ thống.</span>
          </div>
        </DialogBody>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Hủy bỏ
          </Button>

          <Button
            type="button"
            variant="destructive"
            onClick={onConfirm}
            disabled={isSubmitting}
            className="bg-amber-600 hover:bg-amber-700 text-white font-medium"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 size-4 animate-spin" />
                Đang lưu...
              </>
            ) : (
              'Tôi hiểu rủi ro, Xác nhận lưu'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
