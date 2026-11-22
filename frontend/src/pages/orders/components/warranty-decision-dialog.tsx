import { useState, useEffect } from 'react';
import { ShieldAlert, ShieldCheck, XCircle, AlertCircle, Loader2 } from 'lucide-react';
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
import type { OfficeRequestItem, WarrantyDecisionPayload } from '../types/order.types';

interface WarrantyDecisionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: OfficeRequestItem | null;
  onConfirmDecision: (id: number | string, payload: WarrantyDecisionPayload) => Promise<void>;
  isLoading?: boolean;
}

export function WarrantyDecisionDialog({
  open,
  onOpenChange,
  order,
  onConfirmDecision,
  isLoading = false,
}: WarrantyDecisionDialogProps) {
  const [decision, setDecision] = useState<'APPROVED' | 'REJECTED'>('APPROVED');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (open) {
      setDecision('APPROVED');
      setNote('');
    }
  }, [open]);

  if (!order) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const trimmedNote = note.trim();
    if (decision === 'REJECTED' && trimmedNote.length < 5) {
      toast.error('Lý do từ chối bảo hành bắt buộc phải có ít nhất 5 ký tự!');
      return;
    }

    try {
      await onConfirmDecision(order.request_id, {
        decision,
        note: trimmedNote || undefined,
      });
      toast.success(
        decision === 'APPROVED'
          ? `Đã phê duyệt bảo hành cho đơn ${order.request_code} thành công!`
          : `Đã từ chối bảo hành cho đơn ${order.request_code}.`,
      );
      onOpenChange(false);
      setNote('');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg || 'Có lỗi xảy ra khi xử lý quyết định bảo hành.');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-0 overflow-hidden">
        <form onSubmit={handleSubmit}>
          <DialogHeader className="p-4 pb-2 border-b border-border bg-purple-500/10">
            <DialogTitle className="text-sm font-semibold flex items-center gap-2 text-purple-700 dark:text-purple-300">
              <ShieldAlert className="size-4" />
              Quyết định Xử lý Bảo hành
            </DialogTitle>
            <DialogDescription className="text-xs">
              Xét duyệt bảo hành cho đơn hàng{' '}
              <span className="font-mono font-bold text-foreground">
                {order.request_code}
              </span>{' '}
              • Khách hàng:{' '}
              <span className="font-semibold text-foreground">
                {order.contact_name || order.customer?.customer_name || 'Khách vãng lai'}
              </span>
            </DialogDescription>
          </DialogHeader>

          <div className="p-4 space-y-4 text-xs">
            {/* Vấn đề khách báo */}
            {order.problem_description && (
              <div className="p-2.5 rounded-lg border border-border/80 bg-muted/30 space-y-1">
                <span className="text-[11px] font-semibold text-foreground flex items-center gap-1">
                  <AlertCircle className="size-3 text-amber-500" />
                  Mô tả lỗi / Yêu cầu bảo hành:
                </span>
                <p className="text-muted-foreground text-xs italic">
                  "{order.problem_description}"
                </p>
              </div>
            )}

            {/* Chọn Quyết định */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold text-foreground">
                Quyết định của Quản lý *
              </Label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setDecision('APPROVED')}
                  className={`p-3 rounded-xl border text-left flex flex-col gap-1 transition-all ${
                    decision === 'APPROVED'
                      ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 ring-2 ring-emerald-500/20'
                      : 'border-border/80 bg-card hover:bg-muted/40 text-muted-foreground'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-semibold text-xs text-foreground">
                    <ShieldCheck className="size-4 text-emerald-600" />
                    Phê duyệt bảo hành
                  </div>
                  <span className="text-[11px] text-muted-foreground">
                    Chấp nhận bảo hành miễn phí theo chính sách.
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setDecision('REJECTED')}
                  className={`p-3 rounded-xl border text-left flex flex-col gap-1 transition-all ${
                    decision === 'REJECTED'
                      ? 'border-rose-500 bg-rose-500/10 text-rose-700 dark:text-rose-300 ring-2 ring-rose-500/20'
                      : 'border-border/80 bg-card hover:bg-muted/40 text-muted-foreground'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-semibold text-xs text-foreground">
                    <XCircle className="size-4 text-rose-600" />
                    Từ chối bảo hành
                  </div>
                  <span className="text-[11px] text-muted-foreground">
                    Hết hạn, rách tem hoặc lỗi phát sinh do người dùng.
                  </span>
                </button>
              </div>
            </div>

            {/* Ghi chú / Phạm vi bảo hành */}
            <div className="space-y-1.5">
              <Label htmlFor="warranty-note" className="text-xs font-semibold">
                {decision === 'REJECTED' ? (
                  <>
                    Lý do từ chối bảo hành <span className="text-destructive">* (Tối thiểu 5 ký tự)</span>
                  </>
                ) : (
                  'Ghi chú phạm vi bảo hành (Tùy chọn)'
                )}
              </Label>
              <Textarea
                id="warranty-note"
                placeholder={
                  decision === 'REJECTED'
                    ? 'Ví dụ: Thiết bị đã quá hạn bảo hành 30 ngày, tem niêm phong bị rách...'
                    : 'Ví dụ: Chấp thuận hỗ trợ bảo hành linh kiện nguồn theo biên chế cam kết...'
                }
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
                className="text-xs resize-none"
                required={decision === 'REJECTED'}
              />
              <span className="text-[10px] text-muted-foreground block text-right">
                {note.trim().length} ký tự
              </span>
            </div>
          </div>

          <DialogFooter className="p-4 border-t border-border bg-muted/20 gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-xs"
              onClick={() => onOpenChange(false)}
              disabled={isLoading}
            >
              Hủy bỏ
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isLoading || (decision === 'REJECTED' && note.trim().length < 5)}
              className={`text-xs gap-1.5 font-medium ${
                decision === 'APPROVED'
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : 'bg-rose-600 hover:bg-rose-700 text-white'
              }`}
            >
              {isLoading && <Loader2 className="size-3 animate-spin" />}
              {decision === 'APPROVED' ? 'Xác nhận Phê duyệt' : 'Xác nhận Từ chối'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
