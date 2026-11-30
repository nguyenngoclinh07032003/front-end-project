import {
  FileText,
  PhoneCall,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Clock,
  User,
} from 'lucide-react';
import { useNavigate } from 'react-router';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { useReceivableDetail } from '../api/receivables.queries';

interface ReceivableDetailDialogProps {
  id: number | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenFollowUp?: (id: number) => void;
}

const formatCurrency = (val: number | string | null | undefined) => {
  if (val == null || val === '') return '0 ₫';
  const num = typeof val === 'number' ? val : Number(val);
  if (isNaN(num)) return '0 ₫';
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(num);
};

export function ReceivableDetailDialog({
  id,
  open,
  onOpenChange,
  onOpenFollowUp,
}: ReceivableDetailDialogProps) {
  const navigate = useNavigate();
  const { data: receivable, isLoading, isError } = useReceivableDetail(id);

  if (!open) return null;

  const handleGoToOrder = (code: string) => {
    onOpenChange(false);
    navigate(`/admin/orders?search=${encodeURIComponent(code)}`);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl p-0 overflow-hidden max-h-[90vh] flex flex-col">
        <DialogHeader className="p-4 pb-2 border-b border-border bg-muted/30">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
              <FileText className="size-4 text-primary" />
              Chi tiết Công nợ Đơn hàng #{id}
            </DialogTitle>
            {receivable && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleGoToOrder(receivable.request_code)}
                className="h-7 text-xs gap-1 text-primary hover:text-primary hover:bg-primary/10"
              >
                <span>Xem đơn #{receivable.request_code}</span>
                <ExternalLink className="size-3" />
              </Button>
            )}
          </div>
          <DialogDescription className="text-xs">
            Đối soát lịch sử thu tiền, tình trạng công nợ và tiến độ đôn đốc khách hàng.
          </DialogDescription>
        </DialogHeader>

        <div className="p-4 space-y-4 overflow-y-auto flex-1 text-xs">
          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-20 w-full rounded-xl" />
              <Skeleton className="h-32 w-full rounded-xl" />
            </div>
          ) : isError || !receivable ? (
            <div className="p-8 text-center text-muted-foreground space-y-2 border rounded-xl">
              <AlertTriangle className="size-8 mx-auto text-destructive" />
              <p className="text-xs">Không tìm thấy thông tin công nợ của đơn hàng này.</p>
            </div>
          ) : (
            <>
              {/* Banner thanh toán đủ nếu remaining_amount === 0 */}
              {receivable.remaining_amount === 0 && (
                <div className="p-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                  <span className="font-medium">Khách hàng đã thanh toán đủ 100% công nợ của đơn hàng này.</span>
                </div>
              )}

              {/* Thông tin nợ - 4 Thẻ KPI */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-3 rounded-xl border border-border/70 bg-card space-y-1">
                  <span className="text-[11px] text-muted-foreground block">Tổng tiền</span>
                  <span className="font-mono font-bold text-foreground text-sm">
                    {formatCurrency(receivable.amount_due)}
                  </span>
                </div>

                <div className="p-3 rounded-xl border border-border/70 bg-card space-y-1">
                  <span className="text-[11px] text-muted-foreground block">Đã thực thu</span>
                  <span className="font-mono font-bold text-emerald-600 text-sm">
                    {formatCurrency(receivable.paid_amount)}
                  </span>
                </div>

                <div className="p-3 rounded-xl border border-border/70 bg-card space-y-1">
                  <span className="text-[11px] text-muted-foreground block">Còn nợ</span>
                  <span className="font-mono font-bold text-destructive text-sm">
                    {formatCurrency(receivable.remaining_amount)}
                  </span>
                </div>

                <div className="p-3 rounded-xl border border-border/70 bg-card space-y-1">
                  <span className="text-[11px] text-muted-foreground block">Hạn trả nợ</span>
                  <div className="flex flex-col">
                    <span className="font-mono font-bold text-foreground text-xs">
                      {receivable.payment_due_date
                        ? new Date(receivable.payment_due_date).toLocaleDateString('vi-VN')
                        : 'Chưa có hạn'}
                    </span>
                    {receivable.is_overdue && (
                      <span className="text-[10px] font-semibold text-rose-600">
                        Quá hạn {receivable.overdue_days} ngày
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Khách hàng */}
              <div className="p-3 rounded-xl border border-border/70 bg-muted/20 space-y-1 text-xs">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <User className="size-3.5 text-primary" />
                    Khách hàng: <strong className="text-foreground">{receivable.customer_name}</strong>
                  </span>
                  <span>SĐT: <strong className="text-foreground font-mono">{receivable.contact_phone}</strong></span>
                </div>
              </div>

              {/* Lịch sử các lần nhắc nợ */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-foreground flex items-center gap-1.5 text-xs">
                    <Clock className="size-3.5 text-primary" />
                    Lịch sử các lần đôn đốc nhắc nợ ({receivable.follow_ups.length})
                  </span>
                  {receivable.remaining_amount > 0 && onOpenFollowUp && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onOpenFollowUp(receivable.request_id)}
                      className="h-7 text-xs gap-1"
                    >
                      <PhoneCall className="size-3 text-primary" />
                      Ghi nhận nhắc nợ
                    </Button>
                  )}
                </div>

                {receivable.follow_ups.length === 0 ? (
                  <div className="p-8 text-center text-muted-foreground border rounded-xl bg-card space-y-1">
                    <Calendar className="size-6 mx-auto text-muted-foreground/40" />
                    <p className="text-xs">Chưa có lần nhắc nợ nào được ghi nhận cho đơn này.</p>
                  </div>
                ) : (
                  <div className="rounded-xl border border-border/80 overflow-hidden divide-y divide-border/60 bg-card">
                    {receivable.follow_ups.map((f) => (
                      <div key={f.follow_up_id} className="p-3 hover:bg-muted/20 space-y-1.5 text-xs">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-foreground">
                              {f.recorded_by_name || `KTV/NV #${f.recorded_by || 'VP'}`}
                            </span>
                            <span className="text-[11px] text-muted-foreground font-mono">
                              {new Date(f.follow_up_at).toLocaleString('vi-VN')}
                            </span>
                          </div>
                          {f.promised_payment_date && (
                            <Badge variant="outline" className="text-[10px] bg-sky-500/10 text-sky-600 border-sky-500/30">
                              Hẹn trả: {new Date(f.promised_payment_date).toLocaleDateString('vi-VN')}
                            </Badge>
                          )}
                        </div>

                        <p className="text-foreground font-medium">{f.collection_outcome}</p>

                        {f.payment_commitment && (
                          <p className="text-[11px] text-muted-foreground bg-muted/40 p-1.5 rounded-lg border border-border/40">
                            <strong>Cam kết của khách:</strong> {f.payment_commitment}
                          </p>
                        )}

                        {f.notes && (
                          <p className="text-[11px] text-muted-foreground italic">
                            Ghi chú: {f.notes}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        <DialogFooter className="p-3 border-t border-border bg-muted/20">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="h-8 text-xs"
          >
            Đóng
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
