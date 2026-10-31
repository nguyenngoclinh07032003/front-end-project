import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileUp,
  Handshake,
  Loader2,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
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
  CollaboratorOrderImportConfirmResponse,
  CollaboratorOrderImportPreviewResponse,
  formatCurrencyVND,
} from '../types';
import {
  useImportCollaboratorOrdersConfirm,
  useImportCollaboratorOrdersPreview,
} from '../api';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

type Step = 'upload' | 'preview' | 'result';

export function CollaboratorOrderImportDialog({
  open,
  onOpenChange,
  onSuccess,
}: Props) {
  const [step, setStep] = useState<Step>('upload');
  const [isUploading, setIsUploading] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const { mutateAsync: importPreview } = useImportCollaboratorOrdersPreview();
  const { mutateAsync: importConfirm } = useImportCollaboratorOrdersConfirm();

  const [previewData, setPreviewData] =
    useState<CollaboratorOrderImportPreviewResponse | null>(null);
  const [confirmData, setConfirmData] =
    useState<CollaboratorOrderImportConfirmResponse | null>(null);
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

  // Download Sample Template CSV with Collaborator column first!
  const handleDownloadSample = () => {
    const csvContent =
      '\uFEFF' + // UTF-8 BOM for Excel to display Vietnamese correctly
      'Cộng tác viên,Mã môn,Tài khoản,Mật khẩu,Giá,Nhân viên,Hoàn thành,Chứng chỉ,Đã thanh toán,Ghi chú\n' +
      'Nguyễn Văn A,CS101,binhtt@gmail.com,Pass123,1500000,Đoàn Trung Hiếu,x,,x,Đơn qua CTV A\n' +
      'Nguyễn Văn A,CS102,binhtt@gmail.com,,1500000,admin,,,Môn thứ 2 của cùng khách qua CTV A\n' +
      'Lê Thị Thu,DS301,binhtt@gmail.com,,1800000,,x,,Đơn của khách cũ qua CTV Thu\n' +
      'Nguyễn Văn A,MATH201,cuonglv@gmail.com,MatKhau456,2000000,,x,x,x,Khách mới hoàn toàn\n' +
      'Phạm Văn D,AI501,anhht@gmail.com,Pass789,2500000,Đoàn Trung Hiếu,,,,CTV Phạm Văn D\n';

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'mau_import_don_ctv.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success('Collaborator order import template downloaded.');
  };

  // Step 1: Upload File & Get Preview
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Reset input value so same file can be re-selected if needed
    e.target.value = '';

    // Check size limit: 2MB
    if (file.size > 2 * 1024 * 1024) {
      toast.error('File exceeds maximum allowed size of 2 MB.');
      return;
    }

    setIsUploading(true);

    try {
      const res = await importPreview(file);

      setPreviewData(res);
      setStep('preview');
      const newAccInfo =
        res.summary.newAccounts !== undefined
          ? `, ${res.summary.newAccounts} new accounts`
          : '';
      const ctvInfo =
        res.summary.collaborators !== undefined
          ? `, ${res.summary.collaborators} collaborators`
          : '';
      toast.success(
        `Parsed ${res.summary.totalRows} rows (${res.summary.ready} valid${ctvInfo}${newAccInfo})`,
      );
    } catch (err: any) {
      const code = err?.response?.data?.code;
      const msg = err?.response?.data?.message;

      // Section 5: Directly display backend message for 422 IMPORT_MISSING_COLUMNS
      if (code === 'IMPORT_MISSING_COLUMNS') {
        toast.error(msg || 'File thiếu cột bắt buộc. Vui lòng kiểm tra lại tiêu đề cột.');
      } else if (code === 'IMPORT_EMPTY_FILE') {
        toast.error(msg || 'File is empty or contains no data rows.');
      } else if (code === 'IMPORT_UNREADABLE_FILE') {
        toast.error(msg || 'File is corrupted or invalid format (.xlsx or .csv).');
      } else if (code === 'PAYLOAD_TOO_LARGE') {
        toast.error(msg || 'File exceeds maximum allowed size of 2 MB.');
      } else if (code === 'FORBIDDEN') {
        toast.error(
          msg || 'You do not have permission to manage collaborator orders (collaborator_orders:manage).',
        );
        onOpenChange(false);
      } else {
        toast.error(msg || 'Unable to parse import file. Please check again.');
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
      const res = await importConfirm(previewData.importId);

      setConfirmData(res);
      setStep('result');
      toast.success(`Successfully created ${res.created} collaborator orders.`);
    } catch (err: any) {
      const code = err?.response?.data?.code;
      const msg = err?.response?.data?.message;

      if (code === 'IMPORT_EXPIRED') {
        toast.error(
          'Import ticket has expired or already been used (15-minute validity). Please re-upload the file.',
        );
        setStep('upload');
      } else {
        toast.error(msg || 'Unable to confirm order import.');
      }
    } finally {
      setIsConfirming(false);
    }
  };

  // Filter preview items by status
  const filteredItems = useMemo(() => {
    if (!previewData?.items) return [];
    if (filterStatus === 'all') return previewData.items;
    return previewData.items.filter((item) => item.status === filterStatus);
  }, [previewData?.items, filterStatus]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[92vh] flex flex-col p-0 overflow-hidden">
        {/* Header */}
        <DialogHeader className="p-5 pb-3 border-b border-border">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="size-5 text-emerald-600 dark:text-emerald-400" />
            <DialogTitle className="text-base text-foreground">
              {step === 'upload' && 'Import Collaborator Orders from Excel / CSV'}
              {step === 'preview' && 'Preview Collaborator Order Data'}
              {step === 'result' && 'Collaborator Order Import Results'}
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs text-muted-foreground">
            {step === 'upload' &&
              'Upload an Excel (.xlsx) or CSV file to batch create collaborator orders. Up to 1,000 rows per batch.'}
            {step === 'preview' &&
              'Review order details before saving to the system. The import ticket is valid for 15 minutes.'}
            {step === 'result' &&
              'The system has finished processing the submitted orders.'}
          </DialogDescription>
        </DialogHeader>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 text-xs">
          {/* STEP 1: UPLOAD */}
          {step === 'upload' && (
            <div className="flex flex-col gap-5 py-2">
              {/* Important Rule Banner */}
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-300 text-xs flex items-start gap-2.5">
                <AlertTriangle className="size-4 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-semibold">
                    CREATE NEW ONLY — Existing orders are not updated
                  </p>
                  <p className="text-[11px] leading-relaxed text-amber-800/90 dark:text-amber-300/90">
                    This file is only used to create new orders. Rows with matching customer accounts
                    and course codes will be marked as duplicate and skipped (existing orders will not be modified).
                    Collaborator name must match an active collaborator in the system.
                  </p>
                </div>
              </div>

              {/* Upload Drop Zone */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all hover:bg-muted/40 hover:border-primary/50 ${
                  isUploading
                    ? 'pointer-events-none opacity-60 bg-muted/20'
                    : 'border-border'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.csv"
                  onChange={handleFileChange}
                  className="hidden"
                />

                {isUploading ? (
                  <div className="flex flex-col items-center gap-2">
                    <Loader2 className="size-10 text-primary animate-spin" />
                    <span className="font-medium text-foreground">
                      Reading and parsing file data...
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      Please wait a moment
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2.5">
                    <div className="size-12 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                      <FileUp className="size-6" />
                    </div>
                    <div>
                      <span className="font-semibold text-foreground text-sm block">
                        Choose Excel (.xlsx) or .csv file
                      </span>
                      <span className="text-xs text-muted-foreground mt-0.5 block">
                        Drag and drop file here or click to browse from computer
                      </span>
                    </div>
                    <span className="text-[11px] text-muted-foreground/70">
                      Maximum size 2 MB · Up to 1,000 rows
                    </span>
                  </div>
                )}
              </div>

              {/* Template Download and Specifications */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-muted/30 border border-border">
                <div className="space-y-0.5">
                  <span className="font-semibold text-xs text-foreground block">
                    Don't have the template?
                  </span>
                  <span className="text-[11px] text-muted-foreground block">
                    Download the standard Excel/CSV template with Collaborator column and 5 sample rows.
                  </span>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleDownloadSample}
                  className="gap-1.5 text-xs h-8 shrink-0"
                >
                  <Download className="size-3.5" />
                  <span>Download CSV Template</span>
                </Button>
              </div>

              {/* Column rules note */}
              <div className="space-y-2 text-[11px] text-muted-foreground border-t border-border pt-3">
                <p className="font-semibold text-foreground text-xs">
                  Column requirements in file:
                </p>
                <ul className="list-disc pl-4 space-y-1.5">
                  <li>
                    <strong>Collaborator / Cộng tác viên</strong> (required): Accepts collaborator name{' '}
                    <i>(ctv, collaborator, tên ctv, người giới thiệu)</i>. Must match an active collaborator in the system.
                  </li>
                  <li>
                    <strong>Coursera Account / Tài khoản</strong> (required): Customer Coursera email/account.
                  </li>
                  <li>
                    <strong>Course Code / Mã môn</strong> (required): Must match an existing course code in the system.
                  </li>
                  <li>
                    <strong>Nhân viên phụ trách</strong> — nhập username (<code>InJ</code>) hoặc họ tên (<code>Đoàn Trung Hiếu</code>). Để trống nếu chưa phân công. Nếu có hai nhân viên trùng tên, phải gõ username để phân biệt.
                  </li>
                  <li>
                    <strong>Completed / Certificate / Paid</strong>: Enter{' '}
                    <code>x</code> if checked, leave empty if not.
                  </li>
                </ul>
              </div>
            </div>
          )}

          {/* STEP 2: PREVIEW */}
          {step === 'preview' && previewData && (
            <div className="flex flex-col gap-4">
              {/* Summary Highlights Card */}
              <div className="p-3.5 rounded-xl bg-primary/5 border border-primary/20 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Handshake className="size-4 text-primary" />
                    <span className="text-xs font-semibold text-foreground">
                      Import Summary:
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-muted-foreground">
                    Ticket valid for:{' '}
                    <strong className="text-foreground">
                      {Math.round(previewData.expiresInSeconds / 60)} min
                    </strong>
                  </span>
                </div>

                <p className="text-xs text-foreground font-medium">
                  👉 <strong className="text-primary font-bold">{previewData.summary.ready} orders will be created</strong>{' '}
                  · <strong className="font-semibold">{previewData.summary.collaborators || 0} collaborators</strong>{' '}
                  · <strong className="font-semibold">{previewData.summary.newAccounts || 0} new customer accounts</strong>{' '}
                  · {previewData.summary.duplicate} duplicates (skipped){' '}
                  · {previewData.summary.invalid} errors
                </p>
              </div>

              {/* Status Filter Tabs */}
              <div className="flex items-center gap-1.5 border-b border-border pb-2">
                <Button
                  type="button"
                  variant={filterStatus === 'all' ? 'primary' : 'ghost'}
                  size="sm"
                  onClick={() => setFilterStatus('all')}
                  className="h-7 text-xs px-2.5"
                >
                  All ({previewData.summary.totalRows})
                </Button>
                <Button
                  type="button"
                  variant={filterStatus === 'ready' ? 'primary' : 'ghost'}
                  size="sm"
                  onClick={() => setFilterStatus('ready')}
                  className={`h-7 text-xs px-2.5 ${
                    filterStatus === 'ready'
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                      : 'text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10'
                  }`}
                >
                  Valid ({previewData.summary.ready})
                </Button>
                <Button
                  type="button"
                  variant={filterStatus === 'duplicate' ? 'primary' : 'ghost'}
                  size="sm"
                  onClick={() => setFilterStatus('duplicate')}
                  className={`h-7 text-xs px-2.5 ${
                    filterStatus === 'duplicate'
                      ? 'bg-amber-600 text-white hover:bg-amber-700'
                      : 'text-amber-600 dark:text-amber-400 hover:bg-amber-500/10'
                  }`}
                >
                  Duplicate ({previewData.summary.duplicate})
                </Button>
                <Button
                  type="button"
                  variant={filterStatus === 'invalid' ? 'destructive' : 'ghost'}
                  size="sm"
                  onClick={() => setFilterStatus('invalid')}
                  className={`h-7 text-xs px-2.5 ${
                    filterStatus === 'invalid'
                      ? ''
                      : 'text-destructive hover:bg-destructive/10'
                  }`}
                >
                  Error ({previewData.summary.invalid})
                </Button>
              </div>

              {/* Preview Table */}
              <div className="border border-border rounded-lg overflow-hidden overflow-x-auto max-h-[380px]">
                <table className="w-full text-xs text-left border-collapse">
                  <thead className="bg-muted/80 sticky top-0 border-b border-border text-[11px] font-semibold text-foreground uppercase tracking-wider">
                    <tr>
                      <th className="py-2.5 px-3 w-12 text-center">Row</th>
                      <th className="py-2.5 px-3 min-w-[130px]">Collaborator</th>
                      <th className="py-2.5 px-3 min-w-[130px]">Customer</th>
                      <th className="py-2.5 px-3 min-w-[80px]">Course Code</th>
                      <th className="py-2.5 px-3 min-w-[150px]">Coursera Account</th>
                      <th className="py-2.5 px-3 min-w-[90px] text-right">Price</th>
                      <th className="py-2.5 px-3 min-w-[120px]">Assignee</th>
                      <th className="py-2.5 px-3 min-w-[100px]">Customer Account</th>
                      <th className="py-2.5 px-3 min-w-[90px] text-center">Status</th>
                      <th className="py-2.5 px-3 min-w-[200px]">Warnings / Errors</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredItems.length === 0 ? (
                      <tr>
                        <td
                          colSpan={10}
                          className="py-8 text-center text-muted-foreground italic text-xs"
                        >
                          No data rows found in this filter
                        </td>
                      </tr>
                    ) : (
                      filteredItems.map((item) => (
                        <tr
                          key={item.rowNumber}
                          className={
                            item.status === 'invalid'
                              ? 'bg-destructive/5'
                              : item.status === 'duplicate'
                                ? 'bg-amber-500/5'
                                : item.warnings && item.warnings.length > 0
                                  ? 'bg-amber-500/5 hover:bg-amber-500/10'
                                  : 'hover:bg-muted/30'
                          }
                        >
                          <td className="py-2 px-3 text-center font-mono text-muted-foreground">
                            <div className="flex items-center justify-center gap-1">
                              {item.warnings && item.warnings.length > 0 && (
                                <span title="Row has warning(s)" className="inline-flex items-center">
                                  <AlertTriangle className="size-3 text-amber-500 shrink-0" />
                                </span>
                              )}
                              <span>{item.rowNumber}</span>
                            </div>
                          </td>
                          {/* CTV column */}
                          <td className="py-2 px-3 font-medium text-foreground">
                            {item.collaboratorName || '—'}
                          </td>
                          {/* Customer Name */}
                          <td className="py-2 px-3 font-semibold text-foreground">
                            {item.customerName}
                          </td>
                          {/* Course */}
                          <td className="py-2 px-3">
                            <Badge
                              variant="secondary"
                              className="font-mono text-[10px] py-0 px-1.5"
                            >
                              {item.courseCode}
                            </Badge>
                          </td>
                          {/* Coursera Account */}
                          <td className="py-2 px-3 font-mono text-[11px] text-muted-foreground truncate max-w-[160px]">
                            {item.courseraAccount}
                          </td>
                          {/* Price */}
                          <td className="py-2 px-3 text-right font-mono">
                            {formatCurrencyVND(item.price)}
                          </td>
                          {/* Assignee */}
                          <td className="py-2 px-3 font-mono text-xs">
                            {item.assignee ? (
                              <span className="font-medium text-foreground">
                                {item.assignee}
                              </span>
                            ) : (
                              <span className="text-muted-foreground/40 italic">
                                —
                              </span>
                            )}
                          </td>
                          {/* Account Action */}
                          <td className="py-2 px-3">
                            {item.accountAction === 'create' && (
                              <Badge
                                variant="outline"
                                className="text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-[10px] py-0 px-1.5"
                              >
                                New Account
                              </Badge>
                            )}
                            {item.accountAction === 'reuse' && (
                              <Badge
                                variant="secondary"
                                className="text-[10px] py-0 px-1.5"
                              >
                                Reuse Account
                              </Badge>
                            )}
                            {item.accountAction === 'fill-password' && (
                              <Badge
                                variant="outline"
                                className="text-blue-600 dark:text-blue-400 border-blue-500/30 text-[10px] py-0 px-1.5"
                              >
                                Add Password
                              </Badge>
                            )}
                            {!item.accountAction && '—'}
                          </td>
                          {/* Status */}
                          <td className="py-2 px-3 text-center">
                            {item.status === 'ready' && (
                              <div className="flex flex-col items-center gap-1">
                                <Badge
                                  variant="secondary"
                                  className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-[10px] py-0 px-1.5 gap-1"
                                >
                                  <Check className="size-2.5" /> Ready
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
                                variant="outline"
                                className="text-amber-600 dark:text-amber-400 border-amber-500/30 text-[10px] py-0 px-1.5"
                              >
                                Duplicate
                              </Badge>
                            )}
                            {item.status === 'invalid' && (
                              <Badge
                                variant="destructive"
                                className="text-[10px] py-0 px-1.5"
                              >
                                Error
                              </Badge>
                            )}
                          </td>
                          {/* Warnings / Errors */}
                          <td className="py-2 px-3">
                            {item.errors && item.errors.length > 0 && (
                              <div className="space-y-1 mb-1">
                                {item.errors.map((err, errIdx) => (
                                  <div
                                    key={errIdx}
                                    className="text-destructive font-medium text-[11px] flex items-start gap-1 p-1 rounded bg-destructive/10 border border-destructive/20 leading-tight"
                                  >
                                    <XCircle className="size-3 shrink-0 mt-0.5" />
                                    <span>{err}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                            {item.warnings && item.warnings.length > 0 && (
                              <div className="space-y-1">
                                {item.warnings.map((warn, warnIdx) => (
                                  <div
                                    key={warnIdx}
                                    className="text-amber-700 dark:text-amber-300 text-[11px] flex items-start gap-1 p-1 rounded bg-amber-500/10 border border-amber-500/20 leading-tight"
                                  >
                                    <AlertTriangle className="size-3 shrink-0 mt-0.5 text-amber-500" />
                                    <span>{warn}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                            {(!item.errors || item.errors.length === 0) &&
                              (!item.warnings || item.warnings.length === 0) && (
                                <span className="text-muted-foreground/50 text-[11px]">
                                  —
                                </span>
                              )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* STEP 3: RESULT */}
          {step === 'result' && confirmData && (
            <div className="flex flex-col gap-4 py-2">
              <div className="p-4 rounded-xl bg-muted/30 border border-border flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="size-10 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                    <CheckCircle2 className="size-5" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm text-foreground">
                      Import Completed
                    </h4>
                    <p className="text-xs text-muted-foreground">
                      Successfully created{' '}
                      <strong className="text-emerald-600 dark:text-emerald-400 font-semibold">
                        {confirmData.created}
                      </strong>{' '}
                      collaborator orders
                      {confirmData.accountsCreated !== undefined &&
                        ` and ${confirmData.accountsCreated} new customer accounts`}
                      .
                    </p>
                  </div>
                </div>

                {confirmData.failed > 0 && (
                  <Badge variant="destructive" className="text-xs py-1 px-2.5">
                    {confirmData.failed} rows failed
                  </Badge>
                )}
              </div>

              {/* Results Detail Table */}
              <div className="border border-border rounded-lg overflow-hidden max-h-[350px] overflow-y-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead className="bg-muted/80 sticky top-0 border-b border-border text-[11px] font-semibold text-foreground uppercase tracking-wider">
                    <tr>
                      <th className="py-2 px-3 w-12 text-center">Row</th>
                      <th className="py-2 px-3">Collaborator</th>
                      <th className="py-2 px-3">Customer</th>
                      <th className="py-2 px-3 text-center w-28">Status</th>
                      <th className="py-2 px-3">Details / Error</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {confirmData.items.map((r) => (
                      <tr
                        key={r.rowNumber}
                        className={
                          r.status === 'failed' ? 'bg-destructive/5' : ''
                        }
                      >
                        <td className="py-2 px-3 text-center font-mono text-muted-foreground">
                          {r.rowNumber}
                        </td>
                        <td className="py-2 px-3 font-medium text-foreground">
                          {r.collaboratorName || '—'}
                        </td>
                        <td className="py-2 px-3 font-semibold text-foreground">
                          {r.customerName}
                        </td>
                        <td className="py-2 px-3 text-center">
                          {r.status === 'created' ? (
                            <Badge
                              variant="secondary"
                              className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-[10px] py-0 px-1.5"
                            >
                              Success
                            </Badge>
                          ) : (
                            <Badge
                              variant="destructive"
                              className="text-[10px] py-0 px-1.5"
                            >
                              Failed
                            </Badge>
                          )}
                        </td>
                        <td className="py-2 px-3 text-[11px] text-muted-foreground">
                          {r.error ? (
                            <span className="text-destructive font-medium">
                              {r.error}
                            </span>
                          ) : (
                            <span>Order #{r.id}</span>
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

        {/* Dialog Footer Actions */}
        <DialogFooter className="p-4 border-t border-border flex items-center justify-between gap-2">
          {step === 'upload' && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="text-xs"
            >
              Close
            </Button>
          )}

          {step === 'preview' && (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setStep('upload')}
                disabled={isConfirming}
                className="text-xs"
              >
                Choose Another File
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleConfirmImport}
                disabled={
                  isConfirming ||
                  !previewData ||
                  previewData.summary.ready === 0
                }
                className="gap-1.5 text-xs"
              >
                {isConfirming ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" />
                    <span>Saving data...</span>
                  </>
                ) : (
                  <>
                    <Check className="size-3.5" />
                    <span>
                      Confirm & Save ({previewData?.summary.ready || 0} orders)
                    </span>
                  </>
                )}
              </Button>
            </>
          )}

          {step === 'result' && (
            <Button
              type="button"
              size="sm"
              onClick={() => {
                onSuccess?.();
                onOpenChange(false);
              }}
              className="ml-auto text-xs"
            >
              Done &amp; Close
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
