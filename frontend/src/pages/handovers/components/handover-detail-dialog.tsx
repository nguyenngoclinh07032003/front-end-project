import { useState } from 'react';
import {
  HandCoins,
  CheckCircle2,
  XCircle,
  User,
  Phone,
  Loader2,
  Check,
  X,
  ReceiptText,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
import { formatVnd } from '@/pages/orders/components/orders-table';
import { useOfficeOrderDetail } from '@/pages/orders/api/orders.queries';
import type { HandoverItemPayment } from '../types/handover.types';
import {
  useConfirmHandover,
  useOfficeHandoverDetail,
  useRejectHandover,
} from '../api/handovers.api';

interface HandoverDetailDialogProps {
  handoverId: number | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function HandoverPaymentRow({ it }: { it: HandoverItemPayment }) {
  // If backend directly provided services or items in the handover item
  const directServices = it.services || it.items;
  const directSummary = it.services_summary || (it.service_name ? [it.service_name] : null);

  // If not provided in the handover item response, seamlessly fetch from order detail
  const shouldFetch = !directServices?.length && !directSummary?.length && Boolean(it.request_id);
  const { data: orderDetail, isLoading } = useOfficeOrderDetail(shouldFetch ? it.request_id : null);

  const services = directServices || orderDetail?.items;
  const servicesSummary = directSummary || orderDetail?.services_summary;

  return (
    <tr className="hover:bg-muted/20 transition-colors align-top">
      {/* 1. Mã đơn */}
      <td className="py-2.5 px-3.5 font-mono font-bold text-foreground whitespace-nowrap">
        {it.request_code}
      </td>

      {/* 2. Dịch vụ đã chọn */}
      <td className="py-2.5 px-3 text-xs">
        {services && services.length > 0 ? (
          <div className="space-y-1">
            {services.map((svc: any, idx: number) => {
              const name = svc.service_name || `Dịch vụ #${svc.service_id || idx + 1}`;
              const qty = svc.qty ?? svc.quantity ?? 1;
              return (
                <div key={idx} className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-medium text-foreground">
                    • {name}
                  </span>
                  <Badge variant="outline" className="text-[10px] py-0 px-1 font-mono text-muted-foreground border-border/80">
                    x{qty}
                  </Badge>
                </div>
              );
            })}
          </div>
        ) : servicesSummary && servicesSummary.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {servicesSummary.map((name, idx) => (
              <Badge key={idx} variant="secondary" className="text-[11px] font-normal py-0 px-1.5">
                {name}
              </Badge>
            ))}
          </div>
        ) : isLoading ? (
          <span className="text-[11px] text-muted-foreground italic flex items-center gap-1">
            <Loader2 className="size-2.5 animate-spin" /> Đang tải dịch vụ...
          </span>
        ) : (
          <span className="text-[11px] text-muted-foreground italic">
            {it.problem_description || orderDetail?.problem_description || 'Dịch vụ sửa chữa tại nhà'}
          </span>
        )}
      </td>

      {/* 3. Thời gian trả */}
      <td className="py-2.5 px-3 font-mono text-[11px] text-muted-foreground whitespace-nowrap">
        {it.paid_at ? new Date(it.paid_at).toLocaleString('vi-VN') : '—'}
      </td>

      {/* 4. Số tiền thu */}
      <td className="py-2.5 px-3.5 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
        {formatVnd(it.amount)}
      </td>
    </tr>
  );
}

export function HandoverDetailDialog({
  handoverId,
  open,
  onOpenChange,
}: HandoverDetailDialogProps) {
  const { data: handover, isLoading, refetch } = useOfficeHandoverDetail(
    open && handoverId ? handoverId : null,
  );

  const confirmMutation = useConfirmHandover();
  const rejectMutation = useRejectHandover();

  // Confirm Note Dialog
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmNote, setConfirmNote] = useState('');

  // Reject Reason Dialog
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState<string | null>(null);

  if (!open || !handoverId) return null;

  const handleConfirm = async () => {
    try {
      await confirmMutation.mutateAsync({
        id: handoverId,
        note: confirmNote.trim() || undefined,
      });
      toast.success(`Đã xác nhận nhận đủ tiền đợt nộp #${handoverId}`);
      setConfirmOpen(false);
      onOpenChange(false);
    } catch (err: any) {
      const parsed = parseApiError(err);
      if (err?.response?.data?.code === 'HANDOVER_NOT_PENDING' || parsed.status === 409) {
        toast.error('Đợt nộp tiền này đã được nhân sự khác xử lý.');
        void refetch();
      } else {
        toast.error(parsed.message || 'Lỗi khi xác nhận nhận tiền.');
      }
    }
  };

  const handleReject = async (e: React.FormEvent) => {
    e.preventDefault();
    setRejectError(null);

    const trimmed = rejectReason.trim();
    if (trimmed.length < 5 || trimmed.length > 1000) {
      setRejectError('Lý do từ chối phải từ 5 đến 1.000 ký tự.');
      return;
    }

    try {
      await rejectMutation.mutateAsync({
        id: handoverId,
        reason: trimmed,
      });
      toast.success(`Đã từ chối đợt nộp tiền #${handoverId}`);
      setRejectOpen(false);
      onOpenChange(false);
    } catch (err: any) {
      const parsed = parseApiError(err);
      if (err?.response?.data?.code === 'HANDOVER_NOT_PENDING' || parsed.status === 409) {
        setRejectError('Đợt nộp tiền này đã được nhân sự khác xử lý.');
        void refetch();
      } else {
        setRejectError(parsed.message || 'Lỗi khi từ chối đợt nộp.');
      }
    }
  };

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="right"
          className="w-full sm:max-w-none sm:w-[560px] md:w-[640px] lg:w-[720px] p-0 gap-0 flex flex-col h-full inset-y-0 end-0 border-s shadow-2xl [&_[data-slot=sheet-close]]:top-4.5 [&_[data-slot=sheet-close]]:end-5"
        >
          {/* Header */}
          <SheetHeader className="px-6 pt-5 pb-4 border-b border-border/70 shrink-0">
            <div className="flex items-start gap-3 pr-6">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <HandCoins className="size-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <SheetTitle className="text-base font-semibold text-foreground">
                    Đợt bàn giao tiền{' '}
                    <span className="font-mono text-primary">#{handoverId}</span>
                  </SheetTitle>
                  {handover?.handover_status && (
                    <Badge
                      variant="outline"
                      className={`text-[11px] ${
                        handover.handover_status === 'CONFIRMED'
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                          : handover.handover_status === 'REJECTED'
                            ? 'bg-destructive/10 text-destructive border-destructive/30'
                            : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30'
                      }`}
                    >
                      {handover.handover_status === 'CONFIRMED'
                        ? 'Đã xác nhận nhận tiền'
                        : handover.handover_status === 'REJECTED'
                          ? 'Đã từ chối'
                          : 'Chờ văn phòng kiểm đếm'}
                    </Badge>
                  )}
                  {isLoading && (
                    <Loader2 className="size-3.5 animate-spin text-muted-foreground" />
                  )}
                </div>
                <SheetDescription className="text-xs mt-0.5 text-muted-foreground">
                  Thời gian thợ nộp:{' '}
                  <span className="font-mono text-foreground/80">
                    {handover?.submitted_at
                      ? new Date(handover.submitted_at).toLocaleString('vi-VN')
                      : '—'}
                  </span>
                </SheetDescription>
              </div>
            </div>
          </SheetHeader>

          {/* Body */}
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5 text-xs">
            {isLoading || !handover ? (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="h-20 bg-muted/50 rounded-xl animate-pulse" />
                  <div className="h-20 bg-muted/50 rounded-xl animate-pulse" />
                </div>
                <div className="h-44 bg-muted/50 rounded-xl animate-pulse" />
              </div>
            ) : (
              <>
                {/* 1. Technician Card & Total Amount Card */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-xl border border-border/80 bg-muted/20 p-4 space-y-1.5">
                    <span className="text-[11px] text-muted-foreground font-medium flex items-center gap-1.5">
                      <User className="size-3.5 text-primary" />
                      Kỹ thuật viên nộp tiền
                    </span>
                    <div className="font-semibold text-foreground text-sm">
                      {handover.technician?.full_name || `KTV #${handover.technician?.user_id}`}
                    </div>
                    {handover.technician?.phone && (
                      <div className="text-muted-foreground flex items-center gap-1.5 font-mono text-[11px]">
                        <Phone className="size-3 text-primary" />
                        {handover.technician.phone}
                      </div>
                    )}
                  </div>

                  <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 flex flex-col justify-between space-y-1">
                    <span className="text-[11px] text-primary font-medium">
                      Tổng số tiền đợt nộp ({handover.items?.length || 0} khoản)
                    </span>
                    <div className="text-2xl font-bold font-mono tabular-nums text-primary">
                      {formatVnd(handover.total_amount)}
                    </div>
                  </div>
                </div>

                {/* 2. Items List */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-foreground text-xs flex items-center gap-1.5">
                      <ReceiptText className="size-3.5 text-primary" />
                      Chi tiết các khoản tiền mặt đã thu từ khách
                    </span>
                    <Badge variant="secondary" className="text-[10px] py-0 px-1.5 font-mono">
                      {handover.items?.length || 0} khoản
                    </Badge>
                  </div>
                  <div className="rounded-xl border border-border/80 overflow-hidden bg-card shadow-xs">
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[480px] text-xs">
                        <thead>
                          <tr className="border-b border-border bg-muted/40 text-muted-foreground text-[11px]">
                            <th className="py-2.5 px-3.5 text-left font-semibold w-[120px]">Mã đơn</th>
                            <th className="py-2.5 px-3 text-left font-semibold">Dịch vụ đã chọn</th>
                            <th className="py-2.5 px-3 text-left font-semibold w-[130px]">Thời gian trả</th>
                            <th className="py-2.5 px-3.5 text-right font-semibold w-[110px]">Số tiền thu</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/60">
                          {!handover.items || handover.items.length === 0 ? (
                            <tr>
                              <td colSpan={4} className="py-6 text-center text-muted-foreground text-xs">
                                Chưa có chi tiết khoản tiền nào.
                              </td>
                            </tr>
                          ) : (
                            handover.items.map((it) => (
                              <HandoverPaymentRow key={it.payment_id} it={it} />
                            ))
                          )}
                        </tbody>
                        {handover.items && handover.items.length > 0 && (
                          <tfoot>
                            <tr className="border-t border-border bg-muted/30">
                              <td colSpan={3} className="py-2.5 px-3.5 text-right text-xs font-semibold text-foreground">
                                Tổng cộng ({handover.items.length} khoản):
                              </td>
                              <td className="py-2.5 px-3.5 text-right font-mono text-sm font-bold text-primary whitespace-nowrap">
                                {formatVnd(handover.total_amount)}
                              </td>
                            </tr>
                          </tfoot>
                        )}
                      </table>
                    </div>
                  </div>
                </div>

                {/* 3. Notes (Notes support pre-line) */}
                {handover.notes && (
                  <div className="p-3.5 rounded-xl border border-border/80 bg-muted/15 space-y-1.5">
                    <span className="font-semibold text-foreground text-[11px]">
                      Ghi chú tiến trình bàn giao:
                    </span>
                    <p className="text-xs text-muted-foreground whitespace-pre-line leading-relaxed font-sans">
                      {handover.notes}
                    </p>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Footer Actions */}
          <SheetFooter className="p-4 border-t border-border bg-muted/10 gap-2 flex flex-row items-center justify-between shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="text-xs"
            >
              Đóng
            </Button>

            {handover?.handover_status === 'SUBMITTED' && (
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setRejectReason('');
                    setRejectError(null);
                    setRejectOpen(true);
                  }}
                  className="text-xs gap-1 text-destructive border-destructive/30 hover:bg-destructive/10"
                >
                  <X className="size-3.5" />
                  Từ chối đợt nộp
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    setConfirmNote('Đã đếm đủ');
                    setConfirmOpen(true);
                  }}
                  className="text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white font-medium shadow-sm"
                >
                  <Check className="size-3.5" />
                  Xác nhận đã nhận đủ
                </Button>
              </div>
            )}
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* CONFIRM DIALOG */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-sm font-semibold flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="size-4.5" />
              Xác nhận nhận đủ tiền đợt #{handoverId}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Vui lòng đối chiếu số tiền mặt thực tế đã nhận trước khi xác nhận.
            </DialogDescription>
          </DialogHeader>

          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 flex items-center justify-between">
            <span className="text-xs font-medium text-emerald-800 dark:text-emerald-300">
              Tổng số tiền kiểm đếm:
            </span>
            <strong className="font-mono text-base font-bold text-emerald-700 dark:text-emerald-400">
              {formatVnd(handover?.total_amount || 0)}
            </strong>
          </div>

          <div className="space-y-1.5 text-xs">
            <Label className="text-xs font-medium">Ghi chú xác nhận (tùy chọn)</Label>
            <Input
              value={confirmNote}
              onChange={(e) => setConfirmNote(e.target.value)}
              placeholder="Đã đếm đủ, đúng niêm phong..."
              className="h-9 text-xs"
            />
          </div>

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setConfirmOpen(false)}
              className="text-xs"
            >
              Hủy
            </Button>
            <Button
              size="sm"
              onClick={handleConfirm}
              disabled={confirmMutation.isPending}
              className="text-xs gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              {confirmMutation.isPending && <Loader2 className="size-3.5 animate-spin" />}
              Xác nhận nhận tiền
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* REJECT DIALOG */}
      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent className="max-w-md">
          <form onSubmit={handleReject} className="space-y-3.5">
            <DialogHeader>
              <DialogTitle className="text-sm font-semibold flex items-center gap-2 text-destructive">
                <XCircle className="size-4.5" />
                Từ chối đợt nộp tiền #{handoverId}
              </DialogTitle>
              <DialogDescription className="text-xs">
                Khi từ chối, các khoản tiền sẽ quay lại trạng thái chờ nộp để kỹ thuật viên kiểm tra và gửi lại.
              </DialogDescription>
            </DialogHeader>

            {rejectError && (
              <div className="p-2.5 rounded-lg border border-destructive/30 bg-destructive/10 text-destructive text-xs">
                {rejectError}
              </div>
            )}

            <div className="flex flex-wrap gap-1.5">
              {[
                'Thiếu tiền mặt so với bảng kê',
                'Tiền rách / sai mệnh giá cần đổi',
                'Thiếu biên lai / chứng từ đối soát',
              ].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setRejectReason(preset);
                    setRejectError(null);
                  }}
                  className="rounded-md border border-border bg-muted/40 px-2 py-1 text-[11px] text-muted-foreground hover:border-destructive/40 hover:text-foreground transition-colors cursor-pointer"
                >
                  {preset}
                </button>
              ))}
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-medium">
                  Lý do từ chối <span className="text-destructive">*</span>
                </Label>
                <span className="font-mono text-[10px] text-muted-foreground">
                  {rejectReason.length}/1000
                </span>
              </div>
              <Textarea
                value={rejectReason}
                onChange={(e) => {
                  setRejectReason(e.target.value);
                  if (rejectError) setRejectError(null);
                }}
                placeholder="Ví dụ: Thiếu 50.000đ so với bảng kê, tiền rách..."
                maxLength={1000}
                rows={3}
                required
                className="text-xs resize-none"
              />
              <span className="text-[10px] text-muted-foreground">Tối thiểu 5 ký tự.</span>
            </div>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setRejectOpen(false)}
                className="text-xs"
              >
                Hủy
              </Button>
              <Button
                type="submit"
                size="sm"
                variant="destructive"
                disabled={rejectMutation.isPending}
                className="text-xs gap-1.5"
              >
                {rejectMutation.isPending && <Loader2 className="size-3.5 animate-spin" />}
                Xác nhận từ chối
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
