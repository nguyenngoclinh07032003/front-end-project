import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { AlertCircle, Loader2, XCircle } from 'lucide-react';
import { rejectShiftSchema } from '../schemas';
import { useRejectShift } from '../api';

interface TargetShiftInfo {
  attendanceId: number;
  entryId?: number;
  shiftId?: number;
  shiftName: string;
  shiftCode: string;
  employeeName: string;
  date: string;
}

interface Props {
  target: TargetShiftInfo | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function AttendanceRejectDialog({ target, open, onOpenChange, onSuccess }: Props) {
  const rejectMutation = useRejectShift();
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const isSubmitting = rejectMutation.isPending;

  useEffect(() => {
    if (open) {
      setReason('');
      setError(null);
    }
  }, [open]);

  if (!target) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const valResult = rejectShiftSchema.safeParse({ reason: reason.trim() });
    if (!valResult.success) {
      setError(valResult.error.issues[0]?.message || 'Lý do từ chối không hợp lệ');
      return;
    }

    try {
      // POST /attendance/:id/shifts/:entryId/reject
      await rejectMutation.mutateAsync({
        attendanceId: target.attendanceId,
        entryId: target.entryId ?? target.shiftId!,
        reason: reason.trim(),
      });

      toast.success(
        `Đã từ chối ca "${target.shiftName}" của ${target.employeeName} thành công.`,
      );
      onOpenChange(false);
      onSuccess?.();
    } catch (err: any) {
      const respData = err?.response?.data;
      if (respData?.code === 'ATTENDANCE_LOCKED') {
        toast.error('Ngày này đã bị chốt sổ lương, không thể thay đổi quyết định duyệt.');
      } else {
        toast.error(respData?.message || 'Có lỗi xảy ra khi từ chối ca làm việc.');
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <div className="size-9 rounded-lg bg-destructive/10 text-destructive flex items-center justify-center shrink-0">
              <XCircle className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-base font-semibold text-foreground">
                Từ chối ca chấm công
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                {target.employeeName} — Ca {target.shiftName} ({target.shiftCode}) ngày {target.date}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <DialogBody className="space-y-3 py-2 text-xs">
            <div className="p-3 rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-200 flex items-start gap-2 text-[11px] leading-relaxed">
              <AlertCircle className="size-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <span>
                <strong>Bắt buộc nhập lý do:</strong> Lý do từ chối sẽ được lưu trữ minh bạch để
                nhân viên theo dõi và tránh khiếu nại phát sinh cuối tháng.
              </span>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label className="text-xs font-semibold">
                Lý do từ chối <span className="text-destructive">*</span>
              </Label>
              <Textarea
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="VD: Không đúng lịch phân ca, chấm sai giờ, nghỉ không phép..."
                rows={3}
                maxLength={500}
                className={`text-xs resize-none ${error ? 'border-destructive' : ''}`}
                disabled={isSubmitting}
                autoFocus
              />
              <div className="flex items-center justify-between text-[11px]">
                {error ? (
                  <span className="text-destructive">{error}</span>
                ) : (
                  <span className="text-muted-foreground/60">Tối đa 500 ký tự</span>
                )}
                <span className="text-muted-foreground/60 font-mono">
                  {reason.length}/500
                </span>
              </div>
            </div>
          </DialogBody>

          <DialogFooter className="flex items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Hủy
            </Button>
            <Button
              type="submit"
              variant="destructive"
              size="sm"
              disabled={!reason.trim() || isSubmitting}
              className="gap-1.5"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Đang xử lý...</span>
                </>
              ) : (
                <>
                  <XCircle className="size-3.5" />
                  <span>Xác nhận từ chối</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
