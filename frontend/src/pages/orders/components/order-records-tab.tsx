import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  FileCheck,
  Plus,
  Edit2,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Loader2,
  Receipt,
  FileSignature,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
import { formatVnd } from './orders-table';
import {
  useAcceptanceRecords,
  useCreateAcceptanceRecord,
  useUpdateAcceptanceRecord,
  useInvoices,
  useCreateInvoice,
  useUpdateInvoice,
} from '../api/orders.queries';
import type {
  AcceptanceRecordItem,
  CreateAcceptanceRecordPayload,
  InvoiceRecordItem,
  OfficeRequestItem,
} from '../types/order.types';

interface OrderRecordsTabProps {
  order: OfficeRequestItem;
}

export function OrderRecordsTab({ order }: OrderRecordsTabProps) {
  const navigate = useNavigate();
  const orderId = order.request_id;

  // Điều kiện backend: chỉ lập biên bản/hóa đơn khi đơn đã sửa xong
  const isFinished = [
    'PENDING_PAYMENT',
    'PARTIALLY_PAID_RECEIVABLE',
    'PENDING_REVIEW',
    'READY_FOR_ACCEPTANCE',
    'COMPLETED',
  ].includes(order.request_status);

  // Queries
  const { data: acceptanceRecords = [], isLoading: isLoadingAcc } =
    useAcceptanceRecords(orderId);
  const { data: invoices = [], isLoading: isLoadingInv } =
    useInvoices(orderId);

  // Mutations
  const createAccMutation = useCreateAcceptanceRecord();
  const updateAccMutation = useUpdateAcceptanceRecord();
  const createInvMutation = useCreateInvoice();
  const updateInvMutation = useUpdateInvoice();

  // Acceptance Modal State
  const [accDialogOpen, setAccDialogOpen] = useState(false);
  const [editingAcc, setEditingAcc] = useState<AcceptanceRecordItem | null>(null);
  const [accOutcome, setAccOutcome] = useState<'PASSED' | 'FAILED'>('PASSED');
  const [accMethod, setAccMethod] = useState<'APP_SIGNATURE' | 'OTP' | 'PAPER'>('PAPER');
  const [accDate, setAccDate] = useState('');
  const [accNotes, setAccNotes] = useState('');
  const [accError, setAccError] = useState<string | null>(null);

  const passedRecord = acceptanceRecords.find((r) => r.acceptance_outcome === 'PASSED');
  const isPassedDisabled = !editingAcc
    ? !!passedRecord
    : !!passedRecord && passedRecord.acceptance_id !== editingAcc.acceptance_id;

  // Invoice Modal State
  const [invDialogOpen, setInvDialogOpen] = useState(false);
  const [editingInv, setEditingInv] = useState<InvoiceRecordItem | null>(null);
  const [invRef, setInvRef] = useState('');
  const [invAmount, setInvAmount] = useState('');
  const [invIssuedDate, setInvIssuedDate] = useState('');
  const [invStatus, setInvStatus] = useState<'ISSUED' | 'PAID' | 'CANCELLED'>('ISSUED');
  const [invNotes, setInvNotes] = useState('');
  const [invError, setInvError] = useState<string | null>(null);

  const toLocalInputValue = (d: Date) =>
    new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

  // Open Create Acceptance
  const handleOpenCreateAcc = () => {
    setEditingAcc(null);
    setAccOutcome(passedRecord ? 'FAILED' : 'PASSED');
    setAccMethod('PAPER');
    setAccDate(toLocalInputValue(new Date()));
    setAccNotes('');
    setAccError(null);
    setAccDialogOpen(true);
  };

  // Open Edit Acceptance
  const handleOpenEditAcc = (acc: AcceptanceRecordItem) => {
    setEditingAcc(acc);
    setAccOutcome(acc.acceptance_outcome);
    setAccMethod(
      acc.customer_confirmation_method === 'PAYOS_AUTO'
        ? 'APP_SIGNATURE'
        : acc.customer_confirmation_method,
    );
    setAccDate(
      acc.acceptance_date ? toLocalInputValue(new Date(acc.acceptance_date)) : '',
    );
    setAccNotes(acc.notes || '');
    setAccError(null);
    setAccDialogOpen(true);
  };

  const handleSubmitAcc = async (e: React.FormEvent) => {
    e.preventDefault();
    setAccError(null);

    const payload: CreateAcceptanceRecordPayload = {
      acceptance_outcome: accOutcome,
      customer_confirmation_method: accMethod,
      acceptance_date: accDate ? new Date(accDate).toISOString() : undefined,
      notes: accNotes.trim() || undefined,
    };

    try {
      if (editingAcc) {
        const res = await updateAccMutation.mutateAsync({
          id: orderId,
          recordId: editingAcc.acceptance_id,
          payload,
        });
        const wStarted = (res as Record<string, unknown>)?.warranty_started;
        const rawCode =
          (res as Record<string, unknown>)?.warranty_code ||
          order.warranty?.warranty_code;
        const wCode = rawCode ? String(rawCode) : null;

        if (accOutcome === 'PASSED') {
          if (wCode) {
            toast.success(
              `Đã nghiệm thu ĐẠT! Kích hoạt thẻ bảo hành điện tử: ${wCode}`,
              {
                description: wStarted
                  ? `Hiệu lực từ ${new Date(String(wStarted)).toLocaleDateString('vi-VN')} và đã ghi vào Sổ Thẻ bảo hành.`
                  : 'Đã kích hoạt và ghi vào Sổ Thẻ bảo hành điện tử.',
                action: {
                  label: 'Quản lý bảo hành ↗',
                  onClick: () =>
                    navigate(
                      `/admin/warranties?tab=REGISTRY&search=${encodeURIComponent(wCode)}`,
                    ),
                },
                duration: 10000,
              },
            );
          } else {
            toast.success(
              'Đã nghiệm thu ĐẠT thành công!',
              {
                description: 'Dịch vụ trong đơn áp dụng chính sách khắc phục miễn phí trong 72 giờ.',
                duration: 6000,
              },
            );
          }
        } else {
          toast.success('Đã cập nhật biên bản nghiệm thu thành công.');
        }
      } else {
        const res = await createAccMutation.mutateAsync({
          id: orderId,
          payload,
        });
        const wStarted = (res as Record<string, unknown>)?.warranty_started;
        const rawCode =
          (res as Record<string, unknown>)?.warranty_code ||
          order.warranty?.warranty_code;
        const wCode = rawCode ? String(rawCode) : null;

        if (accOutcome === 'PASSED') {
          if (wCode) {
            toast.success(
              `Đã nghiệm thu ĐẠT! Phát hành thẻ bảo hành điện tử: ${wCode}`,
              {
                description: wStarted
                  ? `Hiệu lực từ ${new Date(String(wStarted)).toLocaleDateString('vi-VN')} và đã ghi vào Sổ Thẻ bảo hành.`
                  : 'Đã kích hoạt và ghi vào Sổ Thẻ bảo hành điện tử.',
                action: {
                  label: 'Quản lý bảo hành ↗',
                  onClick: () =>
                    navigate(
                      `/admin/warranties?tab=REGISTRY&search=${encodeURIComponent(wCode)}`,
                    ),
                },
                duration: 10000,
              },
            );
          } else {
            toast.success(
              'Đã nghiệm thu ĐẠT thành công!',
              {
                description: 'Dịch vụ trong đơn áp dụng chính sách khắc phục miễn phí trong 72 giờ.',
                duration: 6000,
              },
            );
          }
        } else {
          toast.success('Đã lập biên bản nghiệm thu mới thành công.');
        }
      }
      setAccDialogOpen(false);
    } catch (err: unknown) {
      const parsed = parseApiError(err);
      const apiCode = (err as { response?: { data?: { code?: string } } })?.response?.data?.code;
      if (apiCode === 'ACCEPTANCE_ALREADY_PASSED') {
        setAccError(parsed.message || 'Đơn hàng đã có biên bản nghiệm thu đạt (PASSED). Vui lòng chỉnh sửa biên bản đó.');
      } else if (apiCode === 'REQUEST_NOT_FINISHED') {
        setAccError('Đơn hàng chưa hoàn thành sửa chữa, không thể lưu biên bản.');
      } else {
        setAccError(parsed.message || 'Lỗi khi lưu biên bản.');
      }
    }
  };

  // Open Create Invoice
  const handleOpenCreateInv = () => {
    setEditingInv(null);
    setInvRef('');
    const suggested = order.bill?.amount_due || order.goods_amount || 0;
    setInvAmount(suggested > 0 ? String(suggested) : '');
    const today = new Date().toISOString().slice(0, 10);
    setInvIssuedDate(today);
    setInvStatus('ISSUED');
    setInvNotes('');
    setInvError(null);
    setInvDialogOpen(true);
  };

  // Open Edit Invoice
  const handleOpenEditInv = (inv: InvoiceRecordItem) => {
    setEditingInv(inv);
    setInvRef(inv.invoice_reference);
    setInvAmount(String(inv.invoice_amount));
    setInvIssuedDate(inv.issued_date ? inv.issued_date.slice(0, 10) : '');
    setInvStatus(inv.invoice_status);
    setInvNotes(inv.notes || '');
    setInvError(null);
    setInvDialogOpen(true);
  };

  const handleSubmitInv = async (e: React.FormEvent) => {
    e.preventDefault();
    setInvError(null);

    const numAmount = Number(invAmount);
    if (isNaN(numAmount) || numAmount < 0) {
      setInvError('Số tiền hóa đơn không hợp lệ.');
      return;
    }

    try {
      if (editingInv) {
        await updateInvMutation.mutateAsync({
          id: orderId,
          invoiceId: editingInv.invoice_id,
          payload: {
            invoice_reference: invRef.trim(),
            invoice_amount: numAmount,
            issued_date: invIssuedDate || undefined,
            invoice_status: invStatus,
            notes: invNotes.trim() || undefined,
          },
        });
        toast.success('Đã cập nhật hóa đơn chứng từ.');
      } else {
        await createInvMutation.mutateAsync({
          id: orderId,
          payload: {
            invoice_reference: invRef.trim(),
            invoice_amount: numAmount,
            issued_date: invIssuedDate || undefined,
            notes: invNotes.trim() || undefined,
          },
        });
        toast.success('Đã xuất hóa đơn chứng từ mới.');
      }
      setInvDialogOpen(false);
    } catch (err: any) {
      const parsed = parseApiError(err);
      const code = err?.response?.data?.code;
      if (code === 'INVOICE_REFERENCE_EXISTS' || parsed.status === 409) {
        setInvError('Số hóa đơn này đã tồn tại trong hệ thống (vui lòng chọn số khác).');
      } else if (code === 'INVOICE_CANCELLED') {
        setInvError('Hóa đơn đã hủy, không thể chỉnh sửa.');
      } else {
        setInvError(parsed.message || 'Lỗi khi lưu hóa đơn.');
      }
    }
  };

  return (
    <div className="space-y-6 text-xs">
      {/* Cảnh báo khi đơn chưa sửa xong */}
      {!isFinished && (
        <div className="p-3.5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300 flex items-start gap-2.5">
          <AlertCircle className="size-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
          <div className="space-y-0.5">
            <p className="font-semibold text-xs">
              Đơn hàng chưa hoàn thành sửa chữa (Trạng thái hiện tại: {order.status_label || order.request_status})
            </p>
            <p className="text-[11px] text-muted-foreground">
              Theo quy chuẩn hệ thống, Biên bản nghiệm thu và Hóa đơn chứng từ chỉ được khởi tạo khi đơn đã hoàn thành sửa chữa (Chờ thanh toán / Chờ nghiệm thu / Đã đóng đơn).
            </p>
          </div>
        </div>
      )}

      {/* SECTION 1: BIÊN BẢN NGHIỆM THU */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-foreground flex items-center gap-1.5 text-xs">
              <FileSignature className="size-3.5 text-primary" />
              Biên bản Nghiệm thu Kỹ thuật
            </h3>
            <p className="text-[11px] text-muted-foreground">
              Hồ sơ chứng từ xác nhận chất lượng dịch vụ và phương thức ký nhận của khách hàng
            </p>
          </div>

          <Button
            size="sm"
            onClick={handleOpenCreateAcc}
            disabled={!isFinished}
            className="h-7 text-xs gap-1 font-medium"
          >
            <Plus className="size-3" />
            Lập biên bản mới
          </Button>
        </div>

        <div className="rounded-xl border border-border/80 overflow-hidden bg-card">
          {isLoadingAcc ? (
            <div className="p-4 space-y-2">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          ) : acceptanceRecords.length === 0 ? (
            <div className="p-6 text-center text-muted-foreground space-y-1">
              <FileCheck className="size-6 mx-auto text-muted-foreground/40" />
              <p className="text-xs font-medium">Chưa có biên bản nghiệm thu nào được lập cho đơn này.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border bg-muted/30 text-muted-foreground text-[11px]">
                    <th className="py-2 px-3 text-left font-semibold">Mã BB</th>
                    <th className="py-2 px-3 text-center font-semibold">Kết quả</th>
                    <th className="py-2 px-3 text-left font-semibold">Phương thức ký</th>
                    <th className="py-2 px-3 text-left font-semibold">Ngày nghiệm thu</th>
                    <th className="py-2 px-3 text-left font-semibold">Ghi chú</th>
                    <th className="py-2 px-3 text-right font-semibold">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {acceptanceRecords.map((acc) => (
                    <tr key={acc.acceptance_id} className="hover:bg-muted/20">
                      <td className="py-2 px-3 font-mono font-semibold text-foreground">
                        #BB-{acc.acceptance_id}
                      </td>
                      <td className="py-2 px-3 text-center">
                        <Badge
                          variant="outline"
                          className={`text-[10px] ${
                            acc.acceptance_outcome === 'PASSED'
                              ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                              : 'bg-destructive/10 text-destructive border-destructive/20'
                          }`}
                        >
                          {acc.acceptance_outcome === 'PASSED' ? (
                            <>
                              <CheckCircle2 className="size-2.5 mr-1" /> Đạt (PASSED)
                            </>
                          ) : (
                            <>
                              <XCircle className="size-2.5 mr-1" /> Không đạt (FAILED)
                            </>
                          )}
                        </Badge>
                      </td>
                      <td className="py-2 px-3">
                        <span className="font-medium text-foreground">
                          {acc.customer_confirmation_method === 'PAYOS_AUTO'
                            ? 'Tự động (payOS)'
                            : acc.customer_confirmation_method === 'PAPER'
                            ? 'Ký giấy xác nhận'
                            : acc.customer_confirmation_method === 'OTP'
                            ? 'Xác thực mã OTP'
                            : 'Chữ ký trên App'}
                        </span>
                      </td>
                      <td className="py-2 px-3 font-mono text-[11px] text-muted-foreground whitespace-nowrap">
                        {acc.acceptance_date
                          ? new Date(acc.acceptance_date).toLocaleString('vi-VN')
                          : new Date(acc.created_at).toLocaleString('vi-VN')}
                      </td>
                      <td className="py-2 px-3 text-muted-foreground max-w-xs truncate" title={acc.notes || ''}>
                        {acc.notes || '—'}
                      </td>
                      <td className="py-2 px-3 text-right">
                        {acc.customer_confirmation_method !== 'PAYOS_AUTO' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenEditAcc(acc)}
                            className="h-6 text-[11px] px-2 gap-1 text-primary hover:text-primary hover:bg-primary/10"
                          >
                            <Edit2 className="size-2.5" />
                            Sửa
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* SECTION 2: HÓA ĐƠN CHỨNG TỪ */}
      <div className="space-y-2.5 pt-2 border-t border-border">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-foreground flex items-center gap-1.5 text-xs">
              <Receipt className="size-3.5 text-primary" />
              Hóa đơn & Chứng từ Kế toán
            </h3>
            <p className="text-[11px] text-muted-foreground">
              Theo dõi việc xuất hóa đơn VAT, chứng từ thu tiền liên kết với đơn dịch vụ
            </p>
          </div>

          <Button
            size="sm"
            onClick={handleOpenCreateInv}
            disabled={!isFinished}
            className="h-7 text-xs gap-1 font-medium bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            <Plus className="size-3" />
            Xuất hóa đơn mới
          </Button>
        </div>

        <div className="rounded-xl border border-border/80 overflow-hidden bg-card">
          {isLoadingInv ? (
            <div className="p-4 space-y-2">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          ) : invoices.length === 0 ? (
            <div className="p-6 text-center text-muted-foreground space-y-1">
              <Receipt className="size-6 mx-auto text-muted-foreground/40" />
              <p className="text-xs font-medium">Chưa có hóa đơn nào được xuất cho đơn dịch vụ này.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border bg-muted/30 text-muted-foreground text-[11px]">
                    <th className="py-2 px-3 text-left font-semibold">Số hóa đơn</th>
                    <th className="py-2 px-3 text-left font-semibold">Ngày phát hành</th>
                    <th className="py-2 px-3 text-right font-semibold">Số tiền</th>
                    <th className="py-2 px-3 text-center font-semibold">Trạng thái</th>
                    <th className="py-2 px-3 text-left font-semibold">Ghi chú</th>
                    <th className="py-2 px-3 text-right font-semibold">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {invoices.map((inv) => (
                    <tr key={inv.invoice_id} className="hover:bg-muted/20">
                      <td className="py-2 px-3 font-mono font-bold text-foreground">
                        {inv.invoice_reference}
                      </td>
                      <td className="py-2 px-3 font-mono text-[11px] text-muted-foreground whitespace-nowrap">
                        {inv.issued_date || inv.created_at.slice(0, 10)}
                      </td>
                      <td className="py-2 px-3 text-right font-mono font-bold text-foreground">
                        {formatVnd(inv.invoice_amount)}
                      </td>
                      <td className="py-2 px-3 text-center">
                        <Badge
                          variant="outline"
                          className={`text-[10px] ${
                            inv.invoice_status === 'PAID'
                              ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                              : inv.invoice_status === 'CANCELLED'
                              ? 'bg-muted text-muted-foreground line-through'
                              : 'bg-sky-500/10 text-sky-600 border-sky-500/20'
                          }`}
                        >
                          {inv.invoice_status === 'PAID'
                            ? 'Đã thanh toán (PAID)'
                            : inv.invoice_status === 'CANCELLED'
                            ? 'Đã hủy (CANCELLED)'
                            : 'Đã xuất (ISSUED)'}
                        </Badge>
                      </td>
                      <td className="py-2 px-3 text-muted-foreground max-w-xs truncate" title={inv.notes || ''}>
                        {inv.notes || '—'}
                      </td>
                      <td className="py-2 px-3 text-right">
                        {inv.invoice_status !== 'CANCELLED' ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenEditInv(inv)}
                            className="h-6 text-[11px] px-2 gap-1 text-primary hover:text-primary hover:bg-primary/10"
                          >
                            <Edit2 className="size-2.5" />
                            Sửa
                          </Button>
                        ) : (
                          <span className="text-[10px] text-muted-foreground italic">Không thể sửa</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* DIALOG 1: LẬP / SỬA BIÊN BẢN NGHIỆM THU */}
      <Dialog open={accDialogOpen} onOpenChange={setAccDialogOpen}>
        <DialogContent className="max-w-md">
          <form onSubmit={handleSubmitAcc} className="space-y-4">
            <DialogHeader>
              <DialogTitle className="text-sm font-semibold flex items-center gap-2">
                <FileSignature className="size-4 text-primary" />
                {editingAcc ? `Chỉnh sửa Biên bản #BB-${editingAcc.acceptance_id}` : 'Lập Biên bản Nghiệm thu Mới'}
              </DialogTitle>
              <DialogDescription className="text-xs">
                Đơn hàng <span className="font-mono font-bold text-foreground">{order.request_code}</span>
              </DialogDescription>
            </DialogHeader>

            {accError && (
              <div className="p-2.5 rounded-lg border border-destructive/30 bg-destructive/10 text-destructive text-xs flex items-center gap-2">
                <AlertCircle className="size-3.5 shrink-0" />
                <span>{accError}</span>
              </div>
            )}

            {passedRecord && !editingAcc && (
              <div className="p-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300 flex items-start gap-2 text-xs">
                <AlertCircle className="size-4 shrink-0 mt-0.5 text-amber-600" />
                <div>
                  <span className="font-semibold">Đơn hàng đã có biên bản ĐẠT (#BB-{passedRecord.acceptance_id})</span>
                  <p className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">
                    Mỗi đơn chỉ được có một biên bản ĐẠT. Bạn có thể lập biên bản KHÔNG ĐẠT (FAILED) để yêu cầu kiểm tra lại, hoặc{' '}
                    <button
                      type="button"
                      onClick={() => handleOpenEditAcc(passedRecord)}
                      className="text-primary font-medium hover:underline inline cursor-pointer"
                    >
                      chỉnh sửa biên bản #BB-{passedRecord.acceptance_id} tại đây
                    </button>.
                  </p>
                </div>
              </div>
            )}

            <div className="space-y-3 text-xs">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">
                  Kết quả nghiệm thu <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={accOutcome}
                  onValueChange={(val) => setAccOutcome(val as 'PASSED' | 'FAILED')}
                >
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PASSED" disabled={isPassedDisabled}>
                      Đạt yêu cầu chất lượng (PASSED){isPassedDisabled ? ` (Đã có #BB-${passedRecord?.acceptance_id})` : ''}
                    </SelectItem>
                    <SelectItem value="FAILED">Không đạt yêu cầu (FAILED)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-semibold">
                  Phương thức xác nhận của khách <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={accMethod}
                  onValueChange={(val) =>
                    setAccMethod(val as 'APP_SIGNATURE' | 'OTP' | 'PAPER')
                  }
                >
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PAPER">Khách ký biên bản giấy (PAPER)</SelectItem>
                    <SelectItem value="OTP">Xác thực qua mã OTP (OTP)</SelectItem>
                    <SelectItem value="APP_SIGNATURE">Chữ ký trực tiếp trên App (APP_SIGNATURE)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-semibold">Thời gian nghiệm thu</Label>
                <Input
                  type="datetime-local"
                  value={accDate}
                  onChange={(e) => setAccDate(e.target.value)}
                  className="h-8 text-xs"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-semibold">Ghi chú nghiệm thu</Label>
                <Textarea
                  placeholder="Ghi chú chi tiết kết quả chạy thử, hiện trạng máy..."
                  value={accNotes}
                  onChange={(e) => setAccNotes(e.target.value)}
                  className="text-xs min-h-[60px]"
                />
              </div>
            </div>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setAccDialogOpen(false)}
                className="text-xs"
              >
                Hủy
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={createAccMutation.isPending || updateAccMutation.isPending}
                className="text-xs gap-1"
              >
                {(createAccMutation.isPending || updateAccMutation.isPending) && (
                  <Loader2 className="size-3.5 animate-spin" />
                )}
                Lưu biên bản
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DIALOG 2: XUẤT / CẬP NHẬT HÓA ĐƠN */}
      <Dialog open={invDialogOpen} onOpenChange={setInvDialogOpen}>
        <DialogContent className="max-w-md">
          <form onSubmit={handleSubmitInv} className="space-y-4">
            <DialogHeader>
              <DialogTitle className="text-sm font-semibold flex items-center gap-2">
                <Receipt className="size-4 text-primary" />
                {editingInv ? `Cập nhật Hóa đơn ${editingInv.invoice_reference}` : 'Xuất Hóa đơn Chứng từ Mới'}
              </DialogTitle>
              <DialogDescription className="text-xs">
                Đơn hàng <span className="font-mono font-bold text-foreground">{order.request_code}</span>
              </DialogDescription>
            </DialogHeader>

            {invError && (
              <div className="p-2.5 rounded-lg border border-destructive/30 bg-destructive/10 text-destructive text-xs flex items-center gap-2">
                <AlertCircle className="size-3.5 shrink-0" />
                <span>{invError}</span>
              </div>
            )}

            <div className="space-y-3 text-xs">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">
                  Số hóa đơn chứng từ <span className="text-destructive">*</span>
                </Label>
                <Input
                  placeholder="Ví dụ: HD-0001, VAT-2026-001..."
                  value={invRef}
                  onChange={(e) => setInvRef(e.target.value)}
                  required
                  className="h-8 text-xs font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-xs font-semibold">
                    Số tiền hóa đơn (VND) <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    type="number"
                    min="0"
                    step="1000"
                    placeholder="300000"
                    value={invAmount}
                    onChange={(e) => setInvAmount(e.target.value)}
                    required
                    className="h-8 text-xs font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-semibold">Ngày phát hành</Label>
                  <Input
                    type="date"
                    value={invIssuedDate}
                    onChange={(e) => setInvIssuedDate(e.target.value)}
                    className="h-8 text-xs"
                  />
                </div>
              </div>

              {editingInv && (
                <div className="space-y-1">
                  <Label className="text-xs font-semibold">Trạng thái hóa đơn</Label>
                  <Select
                    value={invStatus}
                    onValueChange={(val) =>
                      setInvStatus(val as 'ISSUED' | 'PAID' | 'CANCELLED')
                    }
                  >
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ISSUED">Đã xuất (ISSUED)</SelectItem>
                      <SelectItem value="PAID">Đã thanh toán (PAID)</SelectItem>
                      <SelectItem value="CANCELLED">Hủy bỏ hóa đơn (CANCELLED)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="space-y-1">
                <Label className="text-xs font-semibold">Ghi chú hóa đơn</Label>
                <Textarea
                  placeholder="Nội dung xuất: Hóa đơn GTGT dịch vụ sửa chữa..."
                  value={invNotes}
                  onChange={(e) => setInvNotes(e.target.value)}
                  className="text-xs min-h-[60px]"
                />
              </div>
            </div>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setInvDialogOpen(false)}
                className="text-xs"
              >
                Hủy
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={createInvMutation.isPending || updateInvMutation.isPending}
                className="text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                {(createInvMutation.isPending || updateInvMutation.isPending) && (
                  <Loader2 className="size-3.5 animate-spin" />
                )}
                Lưu hóa đơn
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
