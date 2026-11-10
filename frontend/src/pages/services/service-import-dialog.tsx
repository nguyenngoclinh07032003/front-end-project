import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { AlertCircle, FileSpreadsheet, UploadCloud, X } from 'lucide-react';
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { servicesApi } from './api/services.api';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';

interface RowErrorItem {
  row: string;
  field: string;
  message: string;
}

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

export function ServiceImportDialog({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [rowErrors, setRowErrors] = useState<RowErrorItem[]>([]);
  const [generalError, setGeneralError] = useState('');

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    const selected = files[0];
    event.target.value = '';

    if (!selected.name.toLowerCase().endsWith('.xlsx')) {
      toast.error('Chỉ chấp nhận file định dạng Excel (.xlsx)');
      return;
    }

    if (selected.size > MAX_FILE_SIZE) {
      toast.error('File Excel không được vượt quá 10 MB');
      return;
    }

    setFile(selected);
    setRowErrors([]);
    setGeneralError('');
  }

  async function handleImport() {
    if (!file) {
      toast.error('Vui lòng chọn file Excel');
      return;
    }

    setLoading(true);
    setRowErrors([]);
    setGeneralError('');

    try {
      const result = await servicesApi.importExcel(file);
      toast.success(
        `Nhập dữ liệu thành công! Đã tạo: ${result.created}, cập nhật: ${result.updated}, thêm ${result.images} ảnh.`,
      );
      await qc.invalidateQueries({ queryKey: queryKeys.services.all });
      onClose();
    } catch (err: any) {
      const parsed = parseApiError(err);

      // Handle row-level validation errors
      if (Array.isArray(parsed.errors) && parsed.errors.length > 0) {
        const rows: RowErrorItem[] = [];
        parsed.errors.forEach((errItem: any) => {
          const fieldStr = String(errItem?.field || '');
          const match = fieldStr.match(/^row\s*(\d+)\.?(.*)$/i);
          if (match) {
            rows.push({
              row: `Dòng ${match[1]}`,
              field: match[2] || 'Dữ liệu',
              message: String(errItem?.message || 'Không hợp lệ'),
            });
          } else {
            rows.push({
              row: 'Chung',
              field: fieldStr || '—',
              message: String(errItem?.message || 'Không hợp lệ'),
            });
          }
        });
        setRowErrors(rows);
      } else if (parsed.message?.toLowerCase().startsWith('row ')) {
        const match = parsed.message.match(/^row\s*(\d+)[:.]\s*(.*)$/i);
        if (match) {
          setRowErrors([
            {
              row: `Dòng ${match[1]}`,
              field: 'Nghiệp vụ',
              message: match[2],
            },
          ]);
        } else {
          setGeneralError(parsed.message);
        }
      } else {
        setGeneralError(parsed.message);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !loading) onClose();
      }}
    >
      <DialogContent
        className="max-h-[90vh] overflow-y-auto sm:max-w-xl"
        showCloseButton={!loading}
      >
        <DialogHeader>
          <DialogTitle>Nhập danh sách dịch vụ từ Excel</DialogTitle>
          <DialogDescription>
            Tải lên file định dạng .xlsx để tạo mới hoặc cập nhật hàng loạt dịch
            vụ.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx"
            className="hidden"
            onChange={handleFileChange}
          />

          {!file ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-border p-8 text-center transition hover:border-primary/60 hover:bg-muted/40"
            >
              <UploadCloud className="size-10 text-muted-foreground mb-2" />
              <p className="text-sm font-medium">Bấm để chọn file Excel (.xlsx)</p>
              <p className="text-xs text-muted-foreground mt-1">
                Dung lượng tối đa 10 MB (tối đa 500 dòng)
              </p>
            </div>
          ) : (
            <div className="flex items-center justify-between rounded-lg border bg-muted/30 p-3">
              <div className="flex items-center gap-3 overflow-hidden">
                <FileSpreadsheet className="size-8 text-primary shrink-0" />
                <div className="truncate text-sm">
                  <p className="font-medium truncate">{file.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {(file.size / 1024).toFixed(1)} KB
                  </p>
                </div>
              </div>
              {!loading && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="size-8 p-0"
                  onClick={() => {
                    setFile(null);
                    setRowErrors([]);
                    setGeneralError('');
                  }}
                >
                  <X className="size-4" />
                </Button>
              )}
            </div>
          )}

          {generalError && (
            <div className="flex items-start gap-2 rounded-md border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertCircle className="size-4 shrink-0 mt-0.5" />
              <span>{generalError}</span>
            </div>
          )}

          {rowErrors.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-destructive">
                  Danh sách lỗi dữ liệu theo dòng ({rowErrors.length} lỗi)
                </h4>
              </div>
              <div className="max-h-56 overflow-y-auto rounded-md border">
                <Table className="text-xs">
                  <TableHeader className="bg-muted sticky top-0">
                    <TableRow>
                      <TableHead className="w-20">Vị trí</TableHead>
                      <TableHead className="w-28">Trường dữ liệu</TableHead>
                      <TableHead>Nội dung lỗi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rowErrors.map((item, idx) => (
                      <TableRow key={idx}>
                        <TableCell className="font-medium text-destructive">
                          {item.row}
                        </TableCell>
                        <TableCell className="font-mono text-xs">
                          {item.field}
                        </TableCell>
                        <TableCell className="text-destructive">
                          {item.message}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <p className="text-xs text-muted-foreground">
                Gợi ý: Hãy kiểm tra và sửa lại các dòng trên trong file Excel rồi
                chọn file để tải lên lại.
              </p>
            </div>
          )}
        </div>

        <DialogFooter className="mt-4">
          <Button
            variant="outline"
            disabled={loading}
            onClick={onClose}
          >
            Đóng
          </Button>
          <Button
            disabled={!file || loading}
            onClick={handleImport}
          >
            {loading ? 'Đang xử lý…' : 'Bắt đầu nhập'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

