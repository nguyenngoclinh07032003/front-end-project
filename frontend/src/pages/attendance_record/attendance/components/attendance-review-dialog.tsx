import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import type { AttendanceRecord } from '@/schemas/attendance.schemas';

interface AttendanceReviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  record: AttendanceRecord | null;
  decision: 'APPROVED' | 'REJECTED' | null;
  onSubmit: (id: number, decision: 'APPROVED' | 'REJECTED', note?: string) => void;
  isLoading: boolean;
}

export function AttendanceReviewDialog({
  open,
  onOpenChange,
  record,
  decision,
  onSubmit,
  isLoading,
}: AttendanceReviewDialogProps) {
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setNote('');
      setError(null);
    }
  }, [open]);

  if (!record || !decision) return null;

  const isReject = decision === 'REJECTED';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = note.trim();
    if (isReject && trimmed.length === 0) {
      setError('Bắt buộc phải nhập lý do khi từ chối lượt chấm công');
      return;
    }
    setError(null);
    onSubmit(record.attendance_id, decision, trimmed.length > 0 ? trimmed : undefined);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isReject ? 'Từ chối lượt chấm công' : 'Duyệt lượt chấm công'}
          </DialogTitle>
          <DialogDescription>
            Nhân viên: <span className="font-semibold text-foreground">{record.user.full_name || record.user.employee_code || `ID ${record.user.user_id}`}</span> • Ngày: {record.work_date}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {record.employee_note && (
            <div className="rounded-md bg-muted p-3 text-xs space-y-1">
              <span className="font-medium text-muted-foreground">Ghi chú của nhân viên:</span>
              <p className="text-foreground">{record.employee_note}</p>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="review-note">
              {isReject ? (
                <>
                  Lý do từ chối <span className="text-destructive">*</span>
                </>
              ) : (
                'Ghi chú phê duyệt (tùy chọn)'
              )}
            </Label>
            <Textarea
              id="review-note"
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                if (error) setError(null);
              }}
              placeholder={
                isReject
                  ? 'Nhập lý do không chấp nhận lượt chấm công này...'
                  : 'Ghi chú thêm nếu cần...'
              }
              rows={3}
              maxLength={500}
              className="resize-none"
              autoFocus={isReject}
            />
            {error && <p className="text-xs text-destructive font-medium">{error}</p>}
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isLoading}
            >
              Hủy
            </Button>
            <Button
              type="submit"
              variant={isReject ? 'destructive' : 'primary'}
              disabled={isLoading || (isReject && note.trim().length === 0)}
            >
              {isLoading
                ? 'Đang xử lý...'
                : isReject
                ? 'Xác nhận từ chối'
                : 'Xác nhận duyệt'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
