import {
  CreditCard,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ArrowRight,
  DollarSign,
  User,
  ShieldCheck,
  Receipt,
  AlertCircle,
  Copy,
  Check,
} from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formatVnd } from './orders-table';
import { useOfficeOrderBill } from '../api/orders.queries';
import type { OfficeRequestItem } from '../types/order.types';

interface OrderBillingTabProps {
  order: OfficeRequestItem;
  onOpenPayment?: (order: OfficeRequestItem) => void;
}

export function OrderBillingTab({ order, onOpenPayment }: OrderBillingTabProps) {
  const { data: billData, isLoading, isError, refetch } = useOfficeOrderBill(
    order.request_id,
  );
  const [copiedRef, setCopiedRef] = useState<string | null>(null);

  const handleCopy = (text: string) => {
    void navigator.clipboard.writeText(text);
    setCopiedRef(text);
    setTimeout(() => setCopiedRef(null), 2000);
  };

  if (isLoading) {
    return (
      <div className="p-4 space-y-3">
        <Skeleton className="h-20 w-full rounded-xl" />
        <Skeleton className="h-44 w-full rounded-xl" />
      </div>
    );
  }

  if (isError || !billData) {
    return (
      <div className="p-6 text-center space-y-2 border border-border rounded-xl bg-card">
        <AlertCircle className="size-8 text-muted-foreground mx-auto" />
        <p className="text-xs text-muted-foreground">
          Chưa thể tải dữ liệu hóa đơn và đối soát thanh toán.
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void refetch()}
          className="text-xs h-7"
        >
          Thử lại
        </Button>
      </div>
    );
  }

  const amountDue = billData.bill?.amount_due ?? 0;
  const paidAmount = billData.paid_amount ?? 0;
  const remaining = billData.remaining_amount ?? 0;
  const overpaid = billData.overpaid_amount ?? 0;
  const payments = billData.payments || [];

  const getPaymentStatusBadge = (status: string) => {
    switch (status) {
      case 'PAID':
        return (
          <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/30 text-xs">
            <CheckCircle2 className="size-3 mr-1" /> Đã thanh toán đủ (PAID)
          </Badge>
        );
      case 'PARTIALLY_PAID':
        return (
          <Badge className="bg-amber-500/10 text-amber-600 border-amber-500/30 text-xs">
            Thanh toán một phần (PARTIALLY_PAID)
          </Badge>
        );
      case 'PENDING':
        return (
          <Badge className="bg-sky-500/10 text-sky-600 border-sky-500/30 text-xs">
            Chờ xác nhận (PENDING)
          </Badge>
        );
      case 'NOTHING_TO_PAY':
        return (
          <Badge variant="outline" className="text-xs">
            Không cần thanh toán (0 đ)
          </Badge>
        );
      default:
        return (
          <Badge className="bg-rose-500/10 text-rose-600 border-rose-500/30 text-xs">
            Chưa thanh toán (UNPAID)
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-4 text-xs">
      {/* 1. Overpaid Warning Banner (if overpaid_amount > 0) */}
      {overpaid > 0 && (
        <div className="p-3.5 rounded-xl border border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 flex items-start gap-2.5">
          <AlertTriangle className="size-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
          <div className="space-y-1">
            <div className="font-semibold text-xs">
              Khách hàng chuyển dư số tiền: {formatVnd(overpaid)}
            </div>
            <p className="text-[11px] text-muted-foreground">
              Văn phòng cần chủ động liên hệ đối soát và thực hiện thủ tục hoàn trả lại số tiền thừa cho khách hàng.
            </p>
          </div>
        </div>
      )}

      {/* 1.1 Cash Claim Pending Notice */}
      {billData.cash_claim_pending && (
        <div className="p-3 rounded-xl border border-sky-500/40 bg-sky-500/10 text-sky-800 dark:text-sky-300 flex items-center gap-2">
          <Clock className="size-4 text-sky-600 shrink-0" />
          <span>Kỹ thuật viên đang giữ tiền mặt và chưa nộp bàn giao về quầy văn phòng.</span>
        </div>
      )}

      {/* 2. Billing Overview Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="rounded-xl border border-border/80 bg-muted/20 p-3 space-y-1">
          <span className="text-[11px] text-muted-foreground">Tổng tiền dịch vụ</span>
          <div className="text-base font-bold font-mono text-foreground">
            {formatVnd(amountDue)}
          </div>
        </div>

        <div className="rounded-xl border border-border/80 bg-muted/20 p-3 space-y-1">
          <span className="text-[11px] text-muted-foreground">Đã thực thu</span>
          <div className="text-base font-bold font-mono text-emerald-600 dark:text-emerald-400">
            {formatVnd(paidAmount)}
          </div>
        </div>

        <div className="rounded-xl border border-border/80 bg-muted/20 p-3 space-y-1">
          <span className="text-[11px] text-muted-foreground">Còn thiếu</span>
          <div
            className={`text-base font-bold font-mono ${
              remaining > 0 ? 'text-destructive' : 'text-muted-foreground'
            }`}
          >
            {formatVnd(remaining)}
          </div>
        </div>

        <div className="rounded-xl border border-border/80 bg-muted/20 p-3 space-y-1 flex flex-col justify-between">
          <span className="text-[11px] text-muted-foreground">Trạng thái thanh toán</span>
          <div>{getPaymentStatusBadge(billData.payment_status)}</div>
        </div>
      </div>

      {/* 3. Action bar if unpaid */}
      {remaining > 0 && onOpenPayment && (
        <div className="p-3 rounded-xl border border-primary/20 bg-primary/5 flex items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">
            Đơn hàng còn nợ <strong className="text-destructive font-mono">{formatVnd(remaining)}</strong>. Khách thanh toán tại quầy?
          </span>
          <Button
            size="sm"
            onClick={() => onOpenPayment(order)}
            className="h-7 text-xs gap-1 bg-primary text-primary-foreground font-medium"
          >
            <DollarSign className="size-3" />
            Xác nhận Thu tiền
          </Button>
        </div>
      )}

      {/* 4. Payments Table */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-foreground flex items-center gap-1.5 text-xs">
            <Receipt className="size-3.5 text-primary" />
            Lịch sử & Đối soát các đợt thanh toán ({payments.length})
          </span>
        </div>

        <div className="rounded-xl border border-border/80 overflow-hidden bg-card">
          {payments.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground space-y-1">
              <CreditCard className="size-6 mx-auto text-muted-foreground/40" />
              <p className="text-xs font-medium">Chưa có giao dịch thanh toán nào được ghi nhận.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border bg-muted/30 text-muted-foreground text-[11px]">
                    <th className="py-2 px-3 text-left font-semibold">Mã GD</th>
                    <th className="py-2 px-3 text-left font-semibold">Phương thức</th>
                    <th className="py-2 px-3 text-left font-semibold">Thời gian</th>
                    <th className="py-2 px-3 text-right font-semibold">Số tiền</th>
                    <th className="py-2 px-3 text-center font-semibold">Trạng thái</th>
                    <th className="py-2 px-3 text-left font-semibold">Mã đối soát</th>
                    <th className="py-2 px-3 text-left font-semibold">Người xử lý</th>
                    <th className="py-2 px-3 text-left font-semibold">Ghi chú</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {payments.map((p) => (
                    <tr key={p.payment_id} className="hover:bg-muted/20">
                      <td className="py-2 px-3 font-mono font-semibold text-foreground">
                        #{p.payment_id}
                      </td>
                      <td className="py-2 px-3">
                        <div className="font-medium text-foreground">
                          {p.method === 'CASH' ? 'Tiền mặt' : 'Chuyển khoản'}
                        </div>
                        {p.channel && (
                          <span className="text-[10px] text-muted-foreground uppercase font-mono">
                            {p.channel}
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-3 font-mono text-[11px] text-muted-foreground whitespace-nowrap">
                        {p.paid_at ? new Date(p.paid_at).toLocaleString('vi-VN') : '—'}
                      </td>
                      <td className="py-2 px-3 text-right font-mono font-bold text-emerald-600">
                        {formatVnd(p.amount)}
                      </td>
                      <td className="py-2 px-3 text-center">
                        <Badge
                          variant="outline"
                          className={`text-[10px] ${
                            p.status === 'CONFIRMED'
                              ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                              : 'bg-muted text-muted-foreground'
                          }`}
                        >
                          {p.status}
                        </Badge>
                      </td>
                      <td className="py-2 px-3">
                        {p.transaction_reference ? (
                          <div className="flex items-center gap-1">
                            <span className="font-mono text-[11px] text-foreground font-semibold">
                              {p.transaction_reference}
                            </span>
                            <button
                              onClick={() => handleCopy(p.transaction_reference!)}
                              className="size-4 inline-flex items-center justify-center text-muted-foreground hover:text-foreground"
                              title="Sao chép mã giao dịch"
                            >
                              {copiedRef === p.transaction_reference ? (
                                <Check className="size-3 text-emerald-500" />
                              ) : (
                                <Copy className="size-3" />
                              )}
                            </button>
                          </div>
                        ) : (
                          <span className="text-muted-foreground/60">—</span>
                        )}
                      </td>
                      <td className="py-2 px-3 text-[11px] text-muted-foreground">
                        {p.received_by ? (
                          <span>Thu: #{p.received_by}</span>
                        ) : p.recorded_by ? (
                          <span>Ghi: #{p.recorded_by}</span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-2 px-3 text-muted-foreground max-w-xs truncate" title={p.notes || ''}>
                        {p.notes || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
