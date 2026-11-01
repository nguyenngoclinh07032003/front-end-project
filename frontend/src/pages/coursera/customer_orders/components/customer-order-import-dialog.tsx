import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileUp,
  Loader2,
  Lock,
  ShieldAlert,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { useImportCustomerOrdersConfirm, useImportCustomerOrdersPreview } from '../api';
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
import {
  formatCurrencyVND,
  ImportConfirmResponse,
  ImportPreviewResponse,
} from '../types';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

type Step = 'upload' | 'preview' | 'result';

export function CustomerOrderImportDialog({
  open,
  onOpenChange,
  onSuccess,
}: Props) {
  const { mutateAsync: uploadPreview } = useImportCustomerOrdersPreview();
  const { mutateAsync: confirmImport } = useImportCustomerOrdersConfirm();
  const [step, setStep] = useState<Step>('upload');
  const [isUploading, setIsUploading] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);

  const [previewData, setPreviewData] = useState<ImportPreviewResponse | null>(
    null,
  );
  const [confirmData, setConfirmData] = useState<ImportConfirmResponse | null>(
    null,
  );
  const [filterStatus, setFilterStatus] = useState<
    'all' | 'ready' | 'duplicate' | 'invalid'
  >('all');

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Reset state on open
  useEffect(() => {
    if (open) {
      setStep('upload');
      setPreviewData(null);
      setConfirmData(null);
      setFilterStatus('all');
      setIsUploading(false);
      setIsConfirming(false);
    }
  }, [open]);

  // Download Sample Template CSV (10 standard columns preserved!)
  const handleDownloadSample = () => {
    const csvContent =
      '\uFEFF' + // UTF-8 BOM for Excel to display Vietnamese correctly
      'Tên khách,Mã môn,Tài khoản,Mật khẩu,Giá,Nhân viên,Hoàn thành,Chứng chỉ,Đã thanh toán,Ghi chú\n' +
      'Nguyễn Văn A,CS101,vana@gmail.com,MatKhau123,1500000,admin,x,,x,Khách VIP\n' +
      'Trần Thị B,ENG202,thib@gmail.com,Pass456,1200000,Đoàn Trung Hiếu,,,,Cần hỗ trợ tuần sau\n' +
      'Nguyễn Văn A,DS301,vana@gmail.com,,1800000,,x,x,x,Môn thứ 2 cùng tài khoản\n';

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'mau_import_don_khach.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success('Sample template downloaded.');
  };

  // Step 1: Upload File & Get Preview
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Reset input value so same file can be re-selected if needed
    e.target.value = '';

    // Check size limit: 2MB
    if (file.size > 2 * 1024 * 1024) {
      toast.error('File exceeds maximum size of 2 MB.');
      return;
    }

    setIsUploading(true);

    try {
      const res = await uploadPreview(file);

      setPreviewData(res);
      setStep('preview');
      const newAccInfo =
        res.summary.newAccounts !== undefined
          ? `, ${res.summary.newAccounts} new customer(s)`
          : '';
      toast.success(
        `Read ${res.summary.totalRows} rows (${res.summary.ready} valid${newAccInfo})`,
      );
    } catch (err: any) {
      const code = err?.response?.data?.code;
      const msg = err?.response?.data?.message;

      if (code === 'IMPORT_MISSING_COLUMNS') {
        // Section 5: Show backend's exact message for 422 IMPORT_MISSING_COLUMNS
        toast.error(msg || 'File thiếu cột bắt buộc. Vui lòng kiểm tra lại tiêu đề cột.');
      } else if (code === 'IMPORT_EMPTY_FILE') {
        toast.error(msg || 'File is empty or has no data rows.');
      } else if (code === 'IMPORT_UNREADABLE_FILE') {
        toast.error(msg || 'Corrupted file or invalid format (.xlsx or .csv required).');
      } else if (code === 'PAYLOAD_TOO_LARGE') {
        toast.error(msg || 'File exceeds the allowed 2 MB size.');
      } else if (code === 'FORBIDDEN') {
        toast.error(
          msg || 'You do not have permission to create customer orders (customer_orders:create).',
        );
        onOpenChange(false);
      } else {
        toast.error(msg || 'Failed to read import file. Please check again.');
      }
    } finally {
      setIsUploading(false);
    }
  };

  // Step 2: Confirm Import with importId
  const handleConfirmImport = async () => {
    if (!previewData || !previewData.importId || isConfirming) return;

    setIsConfirming(true);

    try {
      const res = await confirmImport(previewData.importId);

      setConfirmData(res);
      setStep('result');
      toast.success(`Successfully created ${res.created} orders.`);
    } catch (err: any) {
      const code = err?.response?.data?.code;
      const msg = err?.response?.data?.message;

      if (code === 'IMPORT_EXPIRED') {
        toast.error(
          'Import ticket has expired or already been used. Please select the file again.',
        );
        // Reset back to upload step per requirement
        setStep('upload');
        setPreviewData(null);
      } else {
        toast.error(msg || 'An error occurred while confirming order creation.');
      }
    } finally {
      setIsConfirming(false);
    }
  };

  const handleClose = () => {
    if (step === 'result') {
      onSuccess?.();
    }
    onOpenChange(false);
  };

  // Filter preview items by tab
  const filteredPreviewItems = useMemo(() => {
    if (!previewData) return [];
    if (filterStatus === 'all') return previewData.items;
    return previewData.items.filter((item) => item.status === filterStatus);
  }, [previewData, filterStatus]);

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col p-0 overflow-hidden">
        {/* Header */}
        <DialogHeader className="p-5 border-b border-border">
          <DialogTitle className="flex items-center gap-2 text-foreground">
            <FileSpreadsheet className="size-5 text-primary" />
            <span>Import Orders from Excel / CSV</span>
          </DialogTitle>
          <DialogDescription>
            {step === 'upload' &&
              'Step 1: Choose an Excel or CSV file (maximum 2 MB, 1000 rows).'}
            {step === 'preview' &&
              'Step 2: Review preview data and account analysis before confirming order creation.'}
            {step === 'result' && 'Step 3: Order creation results.'}
          </DialogDescription>
        </DialogHeader>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {/* STEP 1: Upload */}
          {step === 'upload' && (
            <div className="flex flex-col items-center justify-center py-8">
              {/* Security Alert Banner */}
              <div className="w-full max-w-lg mb-6 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-foreground flex items-start gap-3">
                <ShieldAlert className="size-4.5 text-amber-500 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-semibold text-amber-600 dark:text-amber-400">
                    Customer Account Security
                  </p>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Import files may contain customer Coursera passwords. Please
                    delete the file from your computer after completing the
                    import and never share files through public chat channels.
                  </p>
                </div>
              </div>

              {/* Upload Drop Zone */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="w-full max-w-lg p-8 border-2 border-dashed border-border hover:border-primary/50 bg-muted/20 hover:bg-muted/40 rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-all text-center"
              >
                <div className="size-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-3">
                  {isUploading ? (
                    <Loader2 className="size-7 animate-spin" />
                  ) : (
                    <FileUp className="size-7" />
                  )}
                </div>
                <h4 className="font-semibold text-sm mb-1 text-foreground">
                  {isUploading
                    ? 'Analyzing file data...'
                    : 'Click to upload file'}
                </h4>
                <p className="text-xs text-muted-foreground mb-4 max-w-xs">
                  Supports <strong>.xlsx</strong> or <strong>.csv</strong>{' '}
                  format. Max 2 MB and 1000 rows.
                </p>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDownloadSample();
                    }}
                    className="gap-1.5 text-xs h-8"
                  >
                    <Download className="size-3.5" />
                    Download Sample (.csv)
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    disabled={isUploading}
                    className="gap-1.5 text-xs h-8"
                  >
                    <FileUp className="size-3.5" />
                    Choose File
                  </Button>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
                  className="hidden"
                  onChange={handleFileChange}
                />

                {/* Column rules note */}
                <div className="w-full text-left space-y-2 text-[11px] text-muted-foreground border-t border-border pt-3 mt-4">
                  <p className="font-semibold text-foreground text-xs">
                    Column requirements in file:
                  </p>
                  <ul className="list-disc pl-4 space-y-1.5">
                    <li>
                      <strong>Customer Name / Tên khách</strong> &amp;{' '}
                      <strong>Coursera Account / Tài khoản</strong> (required): Customer identifier and Coursera email.
                    </li>
                    <li>
                      <strong>Course Code / Mã môn</strong> (required): Must match an existing course code in the system.
                    </li>
                    <li>
                      <strong>Nhân viên phụ trách</strong> — nhập username (<code>InJ</code>) hoặc họ tên (<code>Đoàn Trung Hiếu</code>). Để trống nếu chưa phân công. Nếu có hai nhân viên trùng tên, phải gõ username để phân biệt.
                    </li>
                    <li>
                      <strong>Completed / Certificate / Paid</strong>: Enter <code>x</code> if checked, leave empty if not.
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Preview & Validation */}
          {step === 'preview' && previewData && (
            <div className="flex flex-col gap-4">
              {/* Summary Cards (Section 4.2: Added newAccounts) */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="p-3 rounded-xl bg-muted/30 border border-border text-center">
                  <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider block">
                    Total Rows
                  </span>
                  <span className="text-xl font-bold font-mono text-foreground mt-0.5 block">
                    {previewData.summary.totalRows}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-center">
                  <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 uppercase tracking-wider block">
                    Valid (Ready)
                  </span>
                  <span className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-0.5 block">
                    {previewData.summary.ready}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/30 text-center">
                  <span className="text-[11px] font-medium text-blue-600 dark:text-blue-400 uppercase tracking-wider block">
                    New Customers
                  </span>
                  <span className="text-xl font-bold font-mono text-blue-600 dark:text-blue-400 mt-0.5 block">
                    {previewData.summary.newAccounts ?? 0}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-center">
                  <span className="text-[11px] font-medium text-amber-600 dark:text-amber-400 uppercase tracking-wider block">
                    Duplicate (Skip)
                  </span>
                  <span className="text-xl font-bold font-mono text-amber-600 dark:text-amber-400 mt-0.5 block">
                    {previewData.summary.duplicate}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/30 text-center">
                  <span className="text-[11px] font-medium text-destructive uppercase tracking-wider block">
                    Invalid Errors
                  </span>
                  <span className="text-xl font-bold font-mono text-destructive mt-0.5 block">
                    {previewData.summary.invalid}
                  </span>
                </div>
              </div>

              {/* Status Filter Tabs */}
              <div className="flex items-center justify-between border-b border-border pb-2 text-xs">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setFilterStatus('all')}
                    className={`px-2.5 py-1 rounded-md font-medium text-xs transition-colors ${
                      filterStatus === 'all'
                        ? 'bg-primary text-primary-foreground font-semibold'
                        : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                    }`}
                  >
                    All ({previewData.items.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterStatus('ready')}
                    className={`px-2.5 py-1 rounded-md font-medium text-xs transition-colors ${
                      filterStatus === 'ready'
                        ? 'bg-emerald-600 text-white font-semibold'
                        : 'text-muted-foreground hover:text-emerald-600 hover:bg-emerald-500/10'
                    }`}
                  >
                    Valid ({previewData.summary.ready})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterStatus('duplicate')}
                    className={`px-2.5 py-1 rounded-md font-medium text-xs transition-colors ${
                      filterStatus === 'duplicate'
                        ? 'bg-amber-600 text-white font-semibold'
                        : 'text-muted-foreground hover:text-amber-600 hover:bg-amber-500/10'
                    }`}
                  >
                    Duplicate ({previewData.summary.duplicate})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterStatus('invalid')}
                    className={`px-2.5 py-1 rounded-md font-medium text-xs transition-colors ${
                      filterStatus === 'invalid'
                        ? 'bg-destructive text-destructive-foreground font-semibold'
                        : 'text-muted-foreground hover:text-destructive hover:bg-destructive/10'
                    }`}
                  >
                    Errors ({previewData.summary.invalid})
                  </button>
                </div>

                <span className="text-[11px] text-muted-foreground italic">
                  Showing {filteredPreviewItems.length} rows
                </span>
              </div>

              {/* Preview Table with accountAction and warnings */}
              <div className="border border-border rounded-xl overflow-hidden max-h-72 overflow-y-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead className="sticky top-0 bg-muted z-10 border-b border-border">
                    <tr className="text-muted-foreground font-semibold">
                      <th className="py-2 px-3 w-12 text-center border-e border-border">
                        Row
                      </th>
                      <th className="py-2 px-3 border-e border-border min-w-[120px]">
                        Customer Name
                      </th>
                      <th className="py-2 px-3 border-e border-border min-w-16 text-center">
                        Course Code
                      </th>
                      <th className="py-2 px-3 border-e border-border min-w-[130px]">
                        Account
                      </th>
                      <th className="py-2 px-2 border-e border-border w-14 text-center">
                        Pass
                      </th>
                      <th className="py-2 px-2.5 border-e border-border min-w-24 text-center">
                        Account
                      </th>
                      <th className="py-2 px-3 border-e border-border min-w-20 text-right">
                        Price
                      </th>
                      <th className="py-2 px-3 border-e border-border min-w-20">
                        Assignee
                      </th>
                      <th className="py-2 px-3 min-w-[150px]">
                        Status / Note
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredPreviewItems.length === 0 ? (
                      <tr>
                        <td
                          colSpan={9}
                          className="py-6 text-center text-muted-foreground italic"
                        >
                          No rows match this filter.
                        </td>
                      </tr>
                    ) : (
                      filteredPreviewItems.map((item, idx) => (
                        <tr
                          key={idx}
                          className={`hover:bg-muted/30 transition-colors ${
                            item.status === 'invalid'
                              ? 'bg-destructive/5'
                              : item.status === 'duplicate'
                                ? 'bg-amber-500/5'
                                : item.warnings && item.warnings.length > 0
                                  ? 'bg-amber-500/5 hover:bg-amber-500/10'
                                  : ''
                          }`}
                        >
                          <td className="py-2 px-3 text-center border-e border-border font-mono text-[11px] text-muted-foreground">
                            <div className="flex items-center justify-center gap-1">
                              {item.warnings && item.warnings.length > 0 && (
                                <span title="Row has warning(s)" className="inline-flex items-center">
                                  <AlertTriangle className="size-3 text-amber-500 shrink-0" />
                                </span>
                              )}
                              <span>{item.rowNumber}</span>
                            </div>
                          </td>
                          <td className="py-2 px-3 border-e border-border font-medium text-foreground truncate max-w-[130px]">
                            {item.customerName}
                          </td>
                          <td className="py-2 px-3 border-e border-border font-mono text-xs text-primary font-semibold text-center">
                            {item.courseCode}
                          </td>
                          <td className="py-2 px-3 border-e border-border font-mono text-xs truncate max-w-[140px]">
                            {item.courseraAccount}
                          </td>
                          <td className="py-2 px-2 border-e border-border text-center">
                            {item.hasPassword ? (
                              <span
                                className="inline-flex items-center text-muted-foreground justify-center"
                                title="Password provided"
                              >
                                <Lock className="size-3 text-primary" />
                              </span>
                            ) : (
                              <span className="text-muted-foreground/50">
                                —
                              </span>
                            )}
                          </td>

                          {/* Section 4.1: accountAction Column */}
                          <td className="py-2 px-2.5 border-e border-border text-center">
                            {item.accountAction === 'create' && (
                              <Badge
                                variant="secondary"
                                className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-[10px] py-0 px-1.5 font-normal"
                              >
                                New
                              </Badge>
                            )}
                            {item.accountAction === 'reuse' && (
                              <Badge
                                variant="secondary"
                                className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30 text-[10px] py-0 px-1.5 font-normal"
                              >
                                Reuse
                              </Badge>
                            )}
                            {item.accountAction === 'fill-password' && (
                              <Badge
                                variant="secondary"
                                className="bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/30 text-[10px] py-0 px-1.5 font-normal"
                              >
                                Fill pass
                              </Badge>
                            )}
                            {!item.accountAction && (
                              <span className="text-muted-foreground/40">
                                —
                              </span>
                            )}
                          </td>

                          <td className="py-2 px-3 border-e border-border text-right font-mono text-xs">
                            {item.price ? formatCurrencyVND(item.price) : '0 ₫'}
                          </td>
                          <td className="py-2 px-3 border-e border-border text-muted-foreground text-xs font-mono truncate max-w-20">
                            {item.assignee || '—'}
                          </td>
                          <td className="py-2 px-3">
                            <div className="space-y-1">
                              {item.status === 'ready' && (
                                <div className="flex flex-col items-start gap-1">
                                  <Badge
                                    variant="secondary"
                                    className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-[10px] py-0 px-1.5"
                                  >
                                    Valid
                                  </Badge>
                                  {item.warnings && item.warnings.length > 0 && (
                                    <Badge
                                      variant="outline"
                                      className="bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30 text-[9px] py-0 px-1 gap-0.5"
                                    >
                                      <AlertTriangle className="size-2.5" />
                                      <span>{item.warnings.length} warning{item.warnings.length > 1 ? 's' : ''}</span>
                                    </Badge>
                                  )}
                                </div>
                              )}
                              {item.status === 'duplicate' && (
                                <Badge
                                  variant="secondary"
                                  className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30 text-[10px] py-0 px-1.5"
                                  title="Order already exists for this course"
                                >
                                  Duplicate
                                </Badge>
                              )}
                              {item.status === 'invalid' && (
                                <div className="space-y-0.5">
                                  <Badge
                                    variant="destructive"
                                    className="text-[10px] py-0 px-1.5"
                                  >
                                    Error
                                  </Badge>
                                  {item.errors && item.errors.length > 0 && (
                                    <p className="text-[10px] text-destructive leading-tight">
                                      {item.errors.join(', ')}
                                    </p>
                                  )}
                                </div>
                              )}

                              {/* Warnings rendered in yellow (non-blocking, render all elements) */}
                              {item.warnings && item.warnings.length > 0 && (
                                <div className="space-y-1 mt-1">
                                  {item.warnings.map((warn, warnIdx) => (
                                    <div
                                      key={warnIdx}
                                      className="flex items-start gap-1 p-1 rounded bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-300 text-[10px] leading-tight"
                                    >
                                      <AlertTriangle className="size-3 shrink-0 text-amber-600 mt-0.5" />
                                      <span>{warn}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* STEP 3: Result Breakdown (Section 4.3: Added accountsCreated) */}
          {step === 'result' && confirmData && (
            <div className="flex flex-col gap-4 py-2">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-3">
                  <CheckCircle2 className="size-8 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <div>
                    <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400 uppercase tracking-wider block">
                      Orders Created
                    </span>
                    <span className="text-2xl font-bold font-mono text-emerald-700 dark:text-emerald-300">
                      {confirmData.created} orders
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center gap-3">
                  <UserCheck className="size-8 text-blue-600 dark:text-blue-400 shrink-0" />
                  <div>
                    <span className="text-xs font-medium text-blue-600 dark:text-blue-400 uppercase tracking-wider block">
                      New Customers
                    </span>
                    <span className="text-2xl font-bold font-mono text-blue-700 dark:text-blue-300">
                      {confirmData.accountsCreated ?? 0} customers
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-muted/40 border border-border flex items-center gap-3">
                  {confirmData.failed > 0 ? (
                    <XCircle className="size-8 text-destructive shrink-0" />
                  ) : (
                    <Check className="size-8 text-muted-foreground shrink-0" />
                  )}
                  <div>
                    <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider block">
                      Failed
                    </span>
                    <span className="text-2xl font-bold font-mono text-foreground">
                      {confirmData.failed} orders
                    </span>
                  </div>
                </div>
              </div>

              {/* Items List */}
              <div className="border border-border rounded-xl overflow-hidden max-h-72 overflow-y-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead className="sticky top-0 bg-muted z-10 border-b border-border">
                    <tr className="text-muted-foreground font-semibold">
                      <th className="py-2 px-3 w-16 text-center border-e border-border">
                        File Row
                      </th>
                      <th className="py-2 px-3 border-e border-border">
                        Customer Name
                      </th>
                      <th className="py-2 px-3 border-e border-border w-28 text-center">
                        Order ID
                      </th>
                      <th className="py-2 px-3">Result</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {confirmData.items.map((it, idx) => (
                      <tr key={idx} className="hover:bg-muted/30">
                        <td className="py-2 px-3 text-center border-e border-border font-mono text-xs text-muted-foreground">
                          {it.rowNumber}
                        </td>
                        <td className="py-2 px-3 border-e border-border font-medium text-foreground">
                          {it.customerName}
                        </td>
                        <td className="py-2 px-3 border-e border-border text-center font-mono text-xs font-semibold text-primary">
                          {it.id ? `#${it.id}` : '—'}
                        </td>
                        <td className="py-2 px-3">
                          {it.status === 'created' ? (
                            <span className="text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1 text-[11px]">
                              <Check className="size-3" /> Successful
                            </span>
                          ) : (
                            <span className="text-destructive font-medium text-[11px]">
                              {it.error || 'Unknown error'}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <DialogFooter className="p-4 border-t border-border flex items-center justify-between gap-2 bg-muted/10">
          {step === 'upload' && (
            <div className="flex w-full justify-end">
              <Button variant="outline" onClick={handleClose}>
                Close
              </Button>
            </div>
          )}

          {step === 'preview' && (
            <>
              <Button
                variant="outline"
                onClick={() => {
                  setStep('upload');
                  setPreviewData(null);
                }}
                disabled={isConfirming}
              >
                Choose Another File
              </Button>
              <Button
                onClick={handleConfirmImport}
                disabled={
                  isConfirming ||
                  !previewData ||
                  previewData.summary.ready === 0
                }
                className="gap-1.5"
              >
                {isConfirming ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    <span>Creating orders...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="size-4" />
                    <span>
                      Create {previewData ? previewData.summary.ready : 0} orders
                    </span>
                  </>
                )}
              </Button>
            </>
          )}

          {step === 'result' && (
            <div className="flex w-full justify-end">
              <Button onClick={handleClose} className="gap-1.5">
                <Check className="size-4" />
                <span>Complete & Refresh List</span>
              </Button>
            </div>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
