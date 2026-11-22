import { useState } from 'react';
import { PhoneCall, Loader2, Calendar, FileText } from 'lucide-react';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useRecordFollowUp } from '../api/receivables.queries';
import type { ReceivableItem } from '../types/receivable.types';

interface ReceivableFollowUpDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  receivable: ReceivableItem | null;
  onSuccess?: () => void;
}

export function ReceivableFollowUpDialog({
  open,
  onOpenChange,
  receivable,
  onSuccess,
}: ReceivableFollowUpDialogProps) {
  const [outcome, setOutcome] = useState('');
  const [commitment, setCommitment] = useState('');
  const [promiseDate, setPromiseDate] = useState('');
  const [notes, setNotes] = useState('');
  const [newDueDate, setNewDueDate] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const recordFollowUpMutation = useRecordFollowUp();

  if (!receivable) return null;

  const currentDueDateFormatted = receivable.payment_due_date
    ? new Date(receivable.payment_due_date).toLocaleDateString('vi-VN')
    : 'Chưa có hạn';

  const isOutcomeValid = outcome.trim().length >= 1 && outcome.trim().length <= 500;
  const isFormValid = isOutcomeValid && !recordFollowUpMutation.isPending;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});

    if (!isOutcomeValid) {
      setFieldErrors({ collection_outcome: 'Kết quả liên hệ bắt buộc từ 1 đến 500 ký tự' });
      return;
    }

    try {
      await recordFollowUpMutation.mutateAsync({
        id: receivable.request_id,
        payload: {
          collection_outcome: outcome.trim(),
          payment_commitment: commitment.trim() || undefined,
          promised_payment_date: promiseDate || undefined,
          notes: notes.trim() || undefined,
          payment_due_date: newDueDate || undefined,
        },
      });

      toast.success('Đã ghi nhận nhật ký đôn đốc công nợ thành công!');
      onOpenChange(false);
      setOutcome('');
      setCommitment('');
      setPromiseDate('');
      setNotes('');
      setNewDueDate('');
      if (onSuccess) onSuccess();
    } catch (err: unknown) {
      const errorData = (err as { response?: { status?: number; data?: { code?: string; message?: string; errors?: Array<{ field?: string; message?: string }> } } })?.response;
      if (errorData?.status === 409 || errorData?.data?.code === 'NOT_RECEIVABLE') {
        toast.error('Đơn này không còn công nợ');
        onOpenChange(false);
        if (onSuccess) onSuccess();
        return;
      }

      if (errorData?.status === 400 && errorData?.data?.errors?.length) {
        const errorsMap: Record<string, string> = {};
        errorData.data.errors.forEach((e) => {
          if (e.field) errorsMap[e.field] = e.message || 'Lỗi không hợp lệ';
        });
        setFieldErrors(errorsMap);
        return;
      }

      toast.error(errorData?.data?.message || 'Có lỗi xảy ra khi ghi nhận đôn đốc.');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-0 overflow-hidden">
        <form onSubmit={handleSubmit}>
          <DialogHeader className="p-4 pb-2 border-b border-border bg-sky-500/10">
            <DialogTitle className="text-sm font-semibold flex items-center gap-2 text-sky-700 dark:text-sky-300">
              <PhoneCall className="size-4" />
              Ghi nhận Nhắc nợ & Đôn đốc Thu hồi
            </DialogTitle>
            <DialogDescription className="text-xs">
              Đơn hàng: <span className="font-mono font-bold text-foreground">{receivable.request_code}</span> • Khách hàng:{' '}
              <span className="font-semibold text-foreground">{receivable.customer_name}</span>
            </DialogDescription>
          </DialogHeader>

          <div className="p-4 space-y-3.5 text-xs">
            {/* Thông tin nợ hiện tại */}
            <div className="p-2.5 rounded-xl border border-border/70 bg-muted/20 flex items-center justify-between">
              <div>
                <span className="text-[11px] text-muted-foreground block">Còn nợ:</span>
                <span className="font-mono font-bold text-destructive text-sm">
                  {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(receivable.remaining_amount)}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[11px] text-muted-foreground block">Hạn trả hiện tại:</span>
                <span className="font-mono font-medium text-foreground">
                  {currentDueDateFormatted}
                </span>
              </div>
            </div>

            {/* Kết quả liên hệ * */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <Label htmlFor="collection-outcome" className="text-xs font-semibold">
                  Kết quả liên hệ / Nhắc nợ *
                </Label>
                <span className={`text-[10px] font-mono ${outcome.trim().length > 500 ? 'text-destructive' : 'text-muted-foreground'}`}>
                  {outcome.trim().length}/500
                </span>
              </div>
              <Textarea
                id="collection-outcome"
                maxLength={500}
                placeholder="Ví dụ: Đã gọi điện cho khách, khách xác nhận nhận được hóa đơn và cam kết chuyển khoản..."
                value={outcome}
                onChange={(e) => {
                  setOutcome(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, collection_outcome: '' }));
                }}
                className={`text-xs min-h-[65px] ${fieldErrors.collection_outcome ? 'border-destructive' : ''}`}
              />
              {fieldErrors.collection_outcome && (
                <p className="text-xs text-destructive">{fieldErrors.collection_outcome}</p>
              )}
            </div>

            {/* Cam kết của khách */}
            <div className="space-y-1">
              <Label htmlFor="payment-commitment" className="text-xs font-semibold">
                Cam kết của khách hàng
              </Label>
              <Input
                id="payment-commitment"
                maxLength={1000}
                placeholder="Ví dụ: Chuyển khoản qua ngân hàng trước 17h"
                value={commitment}
                onChange={(e) => setCommitment(e.target.value)}
                className="h-8 text-xs"
              />
              {fieldErrors.payment_commitment && (
                <p className="text-xs text-destructive">{fieldErrors.payment_commitment}</p>
              )}
            </div>

            {/* Ngày hẹn trả & Đổi hạn trả */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <Label htmlFor="promised-date" className="text-xs font-semibold flex items-center gap-1">
                  <Calendar className="size-3 text-muted-foreground" />
                  Ngày khách hẹn trả
                </Label>
                <Input
                  id="promised-date"
                  type="date"
                  value={promiseDate}
                  onChange={(e) => setPromiseDate(e.target.value)}
                  className="h-8 text-xs"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="new-due-date" className="text-xs font-semibold flex items-center gap-1">
                  <Calendar className="size-3 text-muted-foreground" />
                  Đổi hạn trả nợ
                </Label>
                <Input
                  id="new-due-date"
                  type="date"
                  placeholder={receivable.payment_due_date || 'YYYY-MM-DD'}
                  value={newDueDate}
                  onChange={(e) => setNewDueDate(e.target.value)}
                  className="h-8 text-xs"
                />
              </div>
            </div>

            {/* Ghi chú thêm */}
            <div className="space-y-1">
              <Label htmlFor="follow-up-notes" className="text-xs font-semibold flex items-center gap-1">
                <FileText className="size-3 text-muted-foreground" />
                Ghi chú nội bộ
              </Label>
              <Input
                id="follow-up-notes"
                maxLength={1000}
                placeholder="Ghi chú thêm về cuộc gọi hoặc lý do khách chậm thanh toán..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="h-8 text-xs"
              />
              {fieldErrors.notes && (
                <p className="text-xs text-destructive">{fieldErrors.notes}</p>
              )}
            </div>
          </div>

          <DialogFooter className="p-3 border-t border-border bg-muted/20 gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={recordFollowUpMutation.isPending}
              onClick={() => onOpenChange(false)}
              className="h-8 text-xs"
            >
              Hủy
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={!isFormValid}
              className="h-8 text-xs gap-1.5 bg-primary text-primary-foreground font-medium"
            >
              {recordFollowUpMutation.isPending && <Loader2 className="size-3.5 animate-spin" />}
              Lưu kết quả nhắc nợ
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
