import {
  CreditCard,
  CheckCircle2,
  AlertTriangle,
  Clock,
  DollarSign,
  Receipt,
  AlertCircle,
  Copy,
  Check,
  PhoneCall,
  Plus,
  Calendar,
  Trash2,
  CalendarClock,
  RefreshCw,
  Loader2,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { useAuth } from '@/auth/context/auth-context';
import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { formatVnd } from './orders-table';
import { useOfficeOrderBill, useCheckPayos } from '../api/orders.queries';
import type { OfficeRequestItem } from '../types/order.types';

interface ReceivableFollowUpItem {
  id: string;
  createdAt: string;
  author: string;
  note: string;
  promiseDate?: string;
}

interface OrderBillingTabProps {
  order: OfficeRequestItem;
  onOpenPayment?: (order: OfficeRequestItem) => void;
}

export function OrderBillingTab({ order, onOpenPayment }: OrderBillingTabProps) {
  const { user } = useAuth();
  const { data: billData, isLoading, isError, refetch } = useOfficeOrderBill(
    order.request_id,
  );
  const checkPayosMutation = useCheckPayos();
  const [copiedRef, setCopiedRef] = useState<string | null>(null);

  // Follow-up state
  const storageKey = `hrmss_receivable_followup_${order.request_id}`;
  const [followUpLogs, setFollowUpLogs] = useState<ReceivableFollowUpItem[]>([]);
  const [isAddingFollowUp, setIsAddingFollowUp] = useState(false);
  const [followUpNote, setFollowUpNote] = useState('');
  const [followUpPromiseDate, setFollowUpPromiseDate] = useState('');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        setFollowUpLogs(JSON.parse(saved) as ReceivableFollowUpItem[]);
      }
    } catch {
      // ignore JSON parse error
    }
  }, [storageKey]);

  const handleSaveFollowUp = () => {
    if (!followUpNote.trim()) {
      toast.error('Vui lòng nhập nội dung đôn đốc nợ');
      return;
    }

    const newItem: ReceivableFollowUpItem = {
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
      author: user?.fullname || user?.username || 'Quản lý',
      note: followUpNote.trim(),
      promiseDate: followUpPromiseDate || undefined,
    };

    const nextLogs = [newItem, ...followUpLogs];
    setFollowUpLogs(nextLogs);
    try {
      localStorage.setItem(storageKey, JSON.stringify(nextLogs));
    } catch {
      // ignore
    }

    toast.success('Đã lưu ghi nhận đôn đốc thu hồi công nợ!');
    setFollowUpNote('');
    setFollowUpPromiseDate('');
    setIsAddingFollowUp(false);
  };

  const handleDeleteFollowUp = (id: string) => {
    const nextLogs = followUpLogs.filter((item) => item.id !== id);
    setFollowUpLogs(nextLogs);
    try {
      localStorage.setItem(storageKey, JSON.stringify(nextLogs));
    } catch {
      // ignore
    }
    toast.success('Đã xóa ghi nhận đôn đốc.');
  };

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

  // Due / Overdue status calculation for receivables
  const isReceivable = remaining > 0;
  const baseDateStr = order.updated_at || order.created_at;
  const baseDate = baseDateStr ? new Date(baseDateStr) : new Date();
  // Standard credit term: 3 days after completion/creation
  const dueDate = new Date(baseDate.getTime() + 3 * 24 * 60 * 60 * 1000);
  const now = new Date();
  const isOverdue = isReceivable && now.getTime() > dueDate.getTime();
  const diffDays = isReceivable
    ? Math.abs(Math.floor((now.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24)))
    : 0;

  const canCheckPayos =
    order.request_status !== 'CANCELLED_BY_CUSTOMER' &&
    order.request_status !== 'CANCELLED_BY_STAFF' &&
    billData.payment_status !== 'PAID' &&
    billData.payment_status !== 'NOTHING_TO_PAY' &&
    payments.some((p) => p.status === 'PENDING' && p.method !== 'CASH');

  const handleCheckPayos = async () => {
    try {
      const res = await checkPayosMutation.mutateAsync(order.request_id);
      if (res.credited_transactions > 0) {
        const autoDone =
          res.bill?.request_status === 'COMPLETED' &&
          res.bill?.payment_summary?.auto_accepted;
        toast.success(
          `Đã ghi nhận ${res.credited_transactions} giao dịch payOS.${autoDone ? ' Đơn đã tự động nghiệm thu và hoàn thành.' : ''}`,
        );
      } else if (res.links?.some((l) => l.results?.includes('DESCRIPTION_MISMATCH'))) {
        toast.warning(
          'Có giao dịch sai nội dung chuyển khoản, cần đối soát sao kê rồi Xác nhận Thu tiền.',
        );
      } else if (res.checked_links === 0) {
        toast.info('Đơn chưa tạo mã thanh toán payOS nào.');
      } else {
        const firstLink = res.links?.[0];
        if (firstLink?.link_status === 'EXPIRED') {
          toast.info('payOS chưa nhận được tiền cho đơn này (mã QR đã hết hạn).');
        } else if (firstLink?.link_status === 'CANCELLED') {
          toast.info('payOS chưa nhận được tiền cho đơn này (mã QR đã bị hủy).');
        } else {
          toast.info('payOS chưa nhận được tiền cho đơn này.');
        }
      }
    } catch (err: unknown) {
      const parsed = parseApiError(err);
      if (parsed.status === 502) {
        toast.error('Không kết nối được payOS, thử lại sau');
      } else if (parsed.status === 503) {
        toast.error('Máy chủ chưa cấu hình payOS');
      } else if (parsed.status === 404) {
        toast.error('Không tìm thấy đơn');
      } else {
        toast.error(parsed.message || 'Lỗi khi kiểm tra giao dịch payOS');
      }
    }
  };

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
      {/* 0. PayOS Auto-Accepted Notice */}
      {billData.payment_summary?.auto_accepted && (
        <div className="p-3.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 flex items-center gap-2.5">
          <CheckCircle2 className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span className="font-medium text-xs">
            Đơn đã được hệ thống tự động nghiệm thu khi nhận đủ tiền payOS.
          </span>
        </div>
      )}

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

      {/* 1.2 Receivable & Overdue / Due Status Alert */}
      {isReceivable && (
        <div
          className={`p-3.5 rounded-xl border flex items-start justify-between gap-3 ${
            isOverdue
              ? 'border-rose-500/40 bg-rose-500/10 text-rose-900 dark:text-rose-200'
              : 'border-amber-500/40 bg-amber-500/10 text-amber-900 dark:text-amber-200'
          }`}
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle
              className={`size-4 shrink-0 mt-0.5 ${
                isOverdue ? 'text-rose-600 dark:text-rose-400' : 'text-amber-600 dark:text-amber-400'
              }`}
            />
            <div className="space-y-1">
              <div className="font-semibold text-xs flex flex-wrap items-center gap-2">
                <span>Khoản nợ công nợ: {formatVnd(remaining)}</span>
                <Badge
                  className={`text-[10px] uppercase font-bold ${
                    isOverdue
                      ? 'bg-rose-600 text-white border-transparent'
                      : 'bg-amber-600 text-white border-transparent'
                  }`}
                >
                  {isOverdue ? `QUÁ HẠN (${diffDays} ngày)` : `TRONG HẠN (Còn ${diffDays} ngày)`}
                </Badge>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Hạn thanh toán dự kiến: {dueDate.toLocaleDateString('vi-VN')} (3 ngày kể từ ngày tạo/hoàn tất đơn).
              </p>
            </div>
          </div>
          {onOpenPayment && (
            <Button
              size="sm"
              onClick={() => onOpenPayment(order)}
              className="h-7 text-xs gap-1 shrink-0 bg-primary text-primary-foreground font-medium"
            >
              <DollarSign className="size-3" />
              Thu tiền ngay
            </Button>
          )}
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
          {canCheckPayos && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={checkPayosMutation.isPending}
              onClick={handleCheckPayos}
              className="h-7 text-xs gap-1 border-primary/30 text-primary hover:bg-primary/10"
            >
              {checkPayosMutation.isPending ? (
                <Loader2 className="size-3 animate-spin" />
              ) : (
                <RefreshCw className="size-3" />
              )}
              Kiểm tra giao dịch PayOS
            </Button>
          )}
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

      {/* 5. Receivable Follow-up Log (Đôn đốc thu nợ & Hẹn thanh toán) */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 font-semibold text-foreground text-xs">
            <PhoneCall className="size-3.5 text-primary" />
            <span>Tiến độ & Nhật ký Đôn đốc Thu nợ ({followUpLogs.length})</span>
          </div>
          {!isAddingFollowUp && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsAddingFollowUp(true)}
              className="h-7 text-xs gap-1 border-dashed"
            >
              <Plus className="size-3" />
              Thêm nhật ký đôn đốc
            </Button>
          )}
        </div>

        {/* Form add follow-up */}
        {isAddingFollowUp && (
          <div className="p-3.5 rounded-xl border border-primary/30 bg-primary/5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-xs text-foreground flex items-center gap-1.5">
                <CalendarClock className="size-3.5 text-primary" />
                Ghi nhận lượt đôn đốc / liên hệ khách hàng
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsAddingFollowUp(false)}
                className="h-6 px-2 text-[11px] text-muted-foreground hover:text-foreground"
              >
                Hủy
              </Button>
            </div>

            <div className="space-y-2">
              <div className="space-y-1">
                <Label className="text-[11px]">Nội dung cuộc gọi / liên hệ *</Label>
                <Textarea
                  placeholder="Ví dụ: Đã gọi khách nhắc nợ, khách hẹn thanh toán chuyển khoản trước 17h ngày mai..."
                  value={followUpNote}
                  onChange={(e) => setFollowUpNote(e.target.value)}
                  className="text-xs min-h-[60px] bg-background"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-[11px]">Ngày khách hẹn thanh toán (Nếu có)</Label>
                  <Input
                    type="date"
                    value={followUpPromiseDate}
                    onChange={(e) => setFollowUpPromiseDate(e.target.value)}
                    className="h-8 text-xs bg-background"
                  />
                </div>
                <div className="flex items-end">
                  <Button
                    size="sm"
                    onClick={handleSaveFollowUp}
                    className="h-8 text-xs w-full bg-primary text-primary-foreground font-medium"
                  >
                    Lưu nhật ký đôn đốc
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Log list */}
        <div className="rounded-xl border border-border/80 overflow-hidden bg-card">
          {followUpLogs.length === 0 ? (
            <div className="p-6 text-center text-muted-foreground space-y-1">
              <Calendar className="size-5 mx-auto text-muted-foreground/40" />
              <p className="text-xs">Chưa có lịch sử đôn đốc thu nợ nào cho đơn hàng này.</p>
              <p className="text-[11px] text-muted-foreground/70">
                Ghi nhận các cuộc gọi, tin nhắn nhắc nợ hoặc hẹn ngày thanh toán để quản lý dòng tiền.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border/60">
              {followUpLogs.map((log) => (
                <div key={log.id} className="p-3 hover:bg-muted/20 flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-foreground text-xs">{log.author}</span>
                      <span className="text-[11px] text-muted-foreground font-mono">
                        {new Date(log.createdAt).toLocaleString('vi-VN')}
                      </span>
                      {log.promiseDate && (
                        <Badge variant="outline" className="text-[10px] bg-sky-500/10 text-sky-600 border-sky-500/30">
                          Hẹn trả: {new Date(log.promiseDate).toLocaleDateString('vi-VN')}
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-foreground/90 whitespace-pre-wrap">{log.note}</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDeleteFollowUp(log.id)}
                    className="size-6 text-muted-foreground hover:text-destructive shrink-0"
                    title="Xóa ghi nhận"
                  >
                    <Trash2 className="size-3" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
