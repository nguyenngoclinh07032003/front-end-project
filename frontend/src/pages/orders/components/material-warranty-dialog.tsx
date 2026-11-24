import { useState, useEffect } from 'react';
import { RotateCcw, Ban, AlertCircle, Loader2 } from 'lucide-react';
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
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { extractApiErrorMessage } from '@/lib/api-error';
import { useReplaceMaterialWarranty, useVoidMaterialWarranty } from '../api/orders.queries';
import type { MaterialWarrantyItem } from '../types/order.types';

export interface MaterialWarrantyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  warranty: MaterialWarrantyItem | null;
  mode: 'replace' | 'void';
  itemName?: string;
}

export function MaterialWarrantyDialog({
  open,
  onOpenChange,
  warranty,
  mode,
  itemName,
}: MaterialWarrantyDialogProps) {
  const [newSerialNumber, setNewSerialNumber] = useState('');
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const replaceMutation = useReplaceMaterialWarranty();
  const voidMutation = useVoidMaterialWarranty();

  const isSubmitting = replaceMutation.isPending || voidMutation.isPending;

  useEffect(() => {
    if (open) {
      setNewSerialNumber('');
      setReason('');
      setNotes('');
      setErrorMsg(null);
    }
  }, [open]);

  if (!warranty) return null;

  const isReplace = mode === 'replace';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedReason = reason.trim();
    if (!trimmedReason) {
      setErrorMsg('Vui lòng nhập lý do thực hiện.');
      return;
    }
    if (trimmedReason.length < 5) {
      setErrorMsg('Lý do phải có ít nhất 5 ký tự.');
      return;
    }

    try {
      if (isReplace) {
        await replaceMutation.mutateAsync({
          warrantyId: warranty.warranty_id,
          payload: {
            new_serial_number: newSerialNumber.trim() || undefined,
            reason: trimmedReason,
            notes: notes.trim() || undefined,
          },
        });
        toast.success('Đã đổi linh kiện bảo hành mới thành công', {
          description: `Linh kiện đã được cập nhật bảo hành.`,
        });
      } else {
        await voidMutation.mutateAsync({
          warrantyId: warranty.warranty_id,
          payload: {
            reason: trimmedReason,
          },
        });
        toast.success('Đã hủy bảo hành linh kiện', {
          description: `Bảo hành mã #${warranty.warranty_id} đã bị đóng.`,
        });
      }
      onOpenChange(false);
    } catch (err) {
      const msg = extractApiErrorMessage(err, 'Thao tác bảo hành thất bại. Vui lòng thử lại.');
      setErrorMsg(msg);
      toast.error('Lỗi thao tác bảo hành', { description: msg });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2">
            {isReplace ? (
              <div className="p-2 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400">
                <RotateCcw className="size-5" />
              </div>
            ) : (
              <div className="p-2 rounded-full bg-destructive/10 text-destructive">
                <Ban className="size-5" />
              </div>
            )}
            <div>
              <DialogTitle className="text-base font-semibold">
                {isReplace ? 'Đổi linh kiện bảo hành' : 'Hủy bảo hành linh kiện'}
              </DialogTitle>
              <DialogDescription className="text-xs">
                {isReplace
                  ? 'Ghi nhận linh kiện mới thay thế và khởi tạo chu kỳ bảo hành mới.'
                  : 'Đóng hiệu lực bảo hành của linh kiện này vĩnh viễn.'}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Thông tin linh kiện hiện tại */}
          <div className="p-3 rounded-lg border bg-muted/40 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Linh kiện / Vật tư:</span>
              <span className="font-semibold text-foreground">
                {itemName || `Linh kiện #${warranty.quotation_item_id || warranty.warranty_id}`}
              </span>
            </div>
            {warranty.serial_number && (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Số Serial hiện tại:</span>
                <span className="font-mono font-medium">{warranty.serial_number}</span>
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Thời hạn bảo hành:</span>
              <span>{warranty.warranty_months} tháng</span>
            </div>
            {warranty.expires_at && (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Ngày hết hạn:</span>
                <span>{new Date(warranty.expires_at).toLocaleDateString('vi-VN')}</span>
              </div>
            )}
          </div>

          {isReplace && (
            <div className="space-y-1.5">
              <Label htmlFor="new-serial" className="text-xs font-medium">
                Số Serial mới (tùy chọn)
              </Label>
              <Input
                id="new-serial"
                placeholder="VD: SN-2026-XYZ890"
                value={newSerialNumber}
                onChange={(e) => setNewSerialNumber(e.target.value)}
                className="text-xs font-mono"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="reason" className="text-xs font-medium">
              Lý do {isReplace ? 'thay thế' : 'hủy bảo hành'}{' '}
              <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="reason"
              placeholder={
                isReplace
                  ? 'Nhập lý do đổi linh kiện mới (VD: Hỏng vi mạch, chập cuộn dây nguồn...)'
                  : 'Nhập lý do hủy bảo hành (VD: Rách tem niêm phong, ngập nước, can thiệp bên ngoài...)'
              }
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              className="text-xs"
              required
            />
          </div>

          {isReplace && (
            <div className="space-y-1.5">
              <Label htmlFor="notes" className="text-xs font-medium">
                Ghi chú thêm (tùy chọn)
              </Label>
              <Textarea
                id="notes"
                placeholder="Ghi chú thêm về linh kiện hoặc hướng dẫn kỹ thuật..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                className="text-xs"
              />
            </div>
          )}

          {errorMsg && (
            <div className="flex items-center gap-2 p-2.5 rounded-lg border border-destructive/20 bg-destructive/10 text-destructive text-xs">
              <AlertCircle className="size-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Hủy bỏ
            </Button>
            <Button
              type="submit"
              size="sm"
              variant={isReplace ? 'primary' : 'destructive'}
              disabled={isSubmitting || !reason.trim()}
            >
              {isSubmitting && <Loader2 className="size-4 mr-1.5 animate-spin" />}
              {isReplace ? 'Xác nhận đổi linh kiện' : 'Xác nhận hủy bảo hành'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
