import { useState, useEffect } from 'react';
import { ShieldAlert, ShieldCheck, XCircle, AlertCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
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
import { WarrantyCard } from './warranty-card';
import { getOrderCustomerName } from '../utils/order-customer.utils';
import type { OfficeRequestItem, WarrantyDecisionPayload, WarrantyDecisionResponse } from '../types/order.types';

interface WarrantyDecisionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: OfficeRequestItem | null;
  onConfirmDecision: (id: number | string, payload: WarrantyDecisionPayload) => Promise<WarrantyDecisionResponse | void>;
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
  const [fieldError, setFieldError] = useState<string | null>(null);

  const isOriginalNoWarranty =
    order?.original_warranty === null ||
    order?.original_warranty?.status === 'NO_WARRANTY';
  const isOriginalExpired =
    isOriginalNoWarranty ||
    order?.original_warranty?.status === 'OUT_OF_WARRANTY';
  const expiresAtFormatted = order?.original_warranty?.expires_at
    ? new Date(order.original_warranty.expires_at).toLocaleDateString('vi-VN')
    : '';

  useEffect(() => {
    if (open && order) {
      setFieldError(null);
      if (
        order.original_warranty === null ||
        order.original_warranty?.status === 'NO_WARRANTY'
      ) {
        setDecision('REJECTED');
        setNote('Từ chối bảo hành: đơn gốc không có bảo hành dịch vụ');
      } else if (order.original_warranty?.status === 'OUT_OF_WARRANTY') {
        // Đơn gốc đã hết hạn: mặc định chọn Từ chối và điền sẵn lý do
        setDecision('REJECTED');
        setNote(
          expiresAtFormatted
            ? `Từ chối bảo hành: đơn gốc đã hết hạn bảo hành từ ngày ${expiresAtFormatted}`
            : 'Từ chối bảo hành: đơn gốc đã hết hạn bảo hành',
        );
      } else {
        setDecision('APPROVED');
        setNote('');
      }
    }
  }, [open, order, expiresAtFormatted]);

  if (!order) return null;

  const trimmedNote = note.trim();
  const isApprovedAndExpired = decision === 'APPROVED' && isOriginalExpired;
  const isRejected = decision === 'REJECTED';

  // Validation: REJECTED requires note >= 5; APPROVED on expired order requires note >= 5
  const isFormValid =
    (!isRejected && !isApprovedAndExpired) || trimmedNote.length >= 5;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldError(null);

    if (isRejected && trimmedNote.length < 5) {
      setFieldError('Lý do từ chối bắt buộc tối thiểu 5 ký tự');
      return;
    }

    if (isApprovedAndExpired && trimmedNote.length < 5) {
      setFieldError('Duyệt đơn gốc hết hạn bắt buộc nhập lý do ngoại lệ tối thiểu 5 ký tự');
      return;
    }

    try {
      const res = await onConfirmDecision(order.request_id, {
        decision,
        note: trimmedNote || undefined,
      });

      if (res && typeof res === 'object' && 'warning' in res && res.warning === 'APPROVED_OUT_OF_WARRANTY') {
        toast.warning('Đã duyệt ngoại lệ (đơn gốc đã hết hạn hoặc không có bảo hành dịch vụ)');
      } else {
        toast.success(
          decision === 'APPROVED'
            ? `Đã phê duyệt bảo hành cho đơn ${order.request_code} thành công!`
            : `Đã từ chối bảo hành cho đơn ${order.request_code}.`,
        );
      }
      onOpenChange(false);
      setNote('');
    } catch (err: unknown) {
      const parsed = parseApiError(err);
      if (parsed.code === 'NOT_WARRANTY_PENDING') {
        toast.error(parsed.message || 'Đơn đã được xử lý từ trước');
        onOpenChange(false);
        return;
      }

      if (parsed.errors?.note) {
        setFieldError(parsed.errors.note);
        return;
      }

      setFieldError(parsed.message || 'Có lỗi xảy ra khi xử lý quyết định bảo hành.');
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
                {getOrderCustomerName(order)}
              </span>
            </DialogDescription>
          </DialogHeader>

          <div className="p-4 space-y-3.5 text-xs">
            {/* Đối soát thẻ bảo hành đơn gốc */}
            {order.original_warranty && (
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">
                  Thông tin bảo hành đơn gốc
                </span>
                <WarrantyCard
                  warranty={order.original_warranty}
                  title="Đơn gốc"
                  isCompact
                />
              </div>
            )}

            {/* Cảnh báo đơn gốc đã hết hạn */}
            {isOriginalExpired && (
              <div className="p-3 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-900 dark:text-rose-200 text-xs space-y-1">
                <div className="font-semibold flex items-center gap-1.5 text-rose-700 dark:text-rose-300">
                  <AlertCircle className="size-4 shrink-0" />
                  <span>Đơn gốc đã hết hạn bảo hành từ ngày {expiresAtFormatted}</span>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Hệ thống khuyến nghị <strong>Từ chối bảo hành</strong>. Nếu duyệt đặc cách, bạn bắt buộc nhập lý do ngoại lệ (&ge; 5 ký tự).
                </p>
              </div>
            )}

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
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Quyết định của Quản lý *</Label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setDecision('APPROVED');
                    setFieldError(null);
                  }}
                  className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                    decision === 'APPROVED'
                      ? 'border-emerald-600 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 ring-2 ring-emerald-500/20'
                      : 'border-border bg-card text-muted-foreground hover:bg-muted/30'
                  }`}
                >
                  <ShieldCheck className="size-4 text-emerald-600" />
                  Phê duyệt bảo hành
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setDecision('REJECTED');
                    setFieldError(null);
                  }}
                  className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                    decision === 'REJECTED'
                      ? 'border-rose-600 bg-rose-500/15 text-rose-700 dark:text-rose-300 ring-2 ring-rose-500/20'
                      : 'border-border bg-card text-muted-foreground hover:bg-muted/30'
                  }`}
                >
                  <XCircle className="size-4 text-rose-600" />
                  Từ chối bảo hành
                </button>
              </div>
            </div>

            {/* Ô nhập lý do / ghi chú */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="warranty-note" className="text-xs font-semibold">
                  {isRejected
                    ? 'Lý do từ chối *'
                    : isApprovedAndExpired
                      ? 'Lý do duyệt ngoại lệ (đơn gốc hết hạn) *'
                      : 'Ghi chú / Phạm vi bảo hành (Tùy chọn)'}
                </Label>
                {(isRejected || isApprovedAndExpired) && (
                  <span className={`text-[10px] font-mono ${trimmedNote.length >= 5 ? 'text-emerald-600' : 'text-rose-500'}`}>
                    {trimmedNote.length}/1000 (tối thiểu 5 ký tự)
                  </span>
                )}
              </div>
              <Textarea
                id="warranty-note"
                maxLength={1000}
                placeholder={
                  isRejected
                    ? 'Nhập lý do từ chối bảo hành gửi tới khách hàng (tối thiểu 5 ký tự)...'
                    : isApprovedAndExpired
                      ? 'Nhập lý do duyệt ngoại lệ có bảo trợ quản lý (tối thiểu 5 ký tự)...'
                      : 'Nhập ghi chú hoặc phạm vi bảo hành hỗ trợ kỹ thuật...'
                }
                value={note}
                onChange={(e) => {
                  setNote(e.target.value);
                  setFieldError(null);
                }}
                className={`text-xs min-h-[75px] ${fieldError ? 'border-destructive' : ''}`}
              />
              {fieldError && (
                <p className="text-xs text-destructive font-medium">{fieldError}</p>
              )}
            </div>
          </div>

          <DialogFooter className="p-3 border-t border-border bg-muted/20 gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isLoading}
              onClick={() => onOpenChange(false)}
              className="h-8 text-xs"
            >
              Hủy
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isLoading || !isFormValid}
              className={`h-8 text-xs gap-1.5 text-white font-medium ${
                decision === 'APPROVED'
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-rose-600 hover:bg-rose-700'
              }`}
            >
              {isLoading && <Loader2 className="size-3.5 animate-spin" />}
              {decision === 'APPROVED' ? 'Xác nhận Phê duyệt' : 'Xác nhận Từ chối'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
