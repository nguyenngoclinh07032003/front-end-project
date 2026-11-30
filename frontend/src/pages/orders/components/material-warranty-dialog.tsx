import { useState, useEffect } from 'react';
import { RotateCcw, Ban, AlertCircle, Loader2, Pencil, ShieldCheck } from 'lucide-react';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { extractApiErrorMessage } from '@/lib/api-error';
import {
  useUpdateMaterialWarranty,
  useReplaceMaterialWarranty,
  useVoidMaterialWarranty,
} from '../api/orders.queries';
import type { MaterialWarrantyItem } from '../types/order.types';

export interface MaterialWarrantyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  warranty: MaterialWarrantyItem | null;
  mode: 'edit' | 'replace' | 'void';
  itemName?: string;
  orderId?: number | string;
}

const COMMON_MONTHS = [
  { value: '1', label: '1 tháng (30 ngày)' },
  { value: '3', label: '3 tháng (90 ngày)' },
  { value: '6', label: '6 tháng (180 ngày)' },
  { value: '12', label: '12 tháng (1 năm)' },
  { value: '24', label: '24 tháng (2 năm)' },
  { value: '36', label: '36 tháng (3 năm)' },
];

export function MaterialWarrantyDialog({
  open,
  onOpenChange,
  warranty,
  mode,
  itemName,
  orderId,
}: MaterialWarrantyDialogProps) {
  // Edit mode states
  const [editSerial, setEditSerial] = useState('');
  const [editMonths, setEditMonths] = useState('6');
  const [customDays, setCustomDays] = useState('');

  // Replace mode states
  const [newSerialNumber, setNewSerialNumber] = useState('');

  // Common states
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const updateMutation = useUpdateMaterialWarranty();
  const replaceMutation = useReplaceMaterialWarranty();
  const voidMutation = useVoidMaterialWarranty();

  const isSubmitting =
    updateMutation.isPending || replaceMutation.isPending || voidMutation.isPending;

  useEffect(() => {
    if (open && warranty) {
      setEditSerial(warranty.serial_number || '');
      const months =
        warranty.warranty_months ||
        (warranty.warranty_days ? Math.round(warranty.warranty_days / 30) : 6);
      setEditMonths(String(months));
      setCustomDays(warranty.warranty_days ? String(warranty.warranty_days) : '');
      setNewSerialNumber('');
      setReason('');
      setNotes(warranty.notes || '');
      setErrorMsg(null);
    }
  }, [open, warranty]);

  if (!warranty) return null;

  const isEdit = mode === 'edit';
  const isReplace = mode === 'replace';
  const isVoid = mode === 'void';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    try {
      if (isEdit) {
        const monthsNum = Number(editMonths) || 6;
        const daysNum = customDays ? Number(customDays) : monthsNum * 30;

        await updateMutation.mutateAsync({
          warrantyId: warranty.warranty_id,
          payload: {
            serial_number: editSerial.trim() || undefined,
            warranty_months: monthsNum,
            warranty_days: daysNum,
            notes: notes.trim() || undefined,
          },
          orderId,
        });

        toast.success('Đã cập nhật số Seri và thời gian bảo hành thành công!', {
          description: `Số Seri: ${editSerial.trim() || 'Không có'} • Bảo hành: ${monthsNum} tháng (${daysNum} ngày).`,
        });
      } else if (isReplace) {
        const trimmedReason = reason.trim();
        if (!trimmedReason || trimmedReason.length < 5) {
          setErrorMsg('Lý do thay thế phải có ít nhất 5 ký tự.');
          return;
        }

        await replaceMutation.mutateAsync({
          warrantyId: warranty.warranty_id,
          payload: {
            new_serial_number: newSerialNumber.trim() || undefined,
            reason: trimmedReason,
            notes: notes.trim() || undefined,
          },
        });
        toast.success('Đã đổi linh kiện bảo hành mới thành công', {
          description: `Linh kiện đã được cập nhật bảo hành chu kỳ mới.`,
        });
      } else if (isVoid) {
        const trimmedReason = reason.trim();
        if (!trimmedReason || trimmedReason.length < 5) {
          setErrorMsg('Lý do hủy bảo hành phải có ít nhất 5 ký tự.');
          return;
        }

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
          <div className="flex items-center gap-2.5">
            {isEdit && (
              <div className="p-2 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400">
                <Pencil className="size-5" />
              </div>
            )}
            {isReplace && (
              <div className="p-2 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400">
                <RotateCcw className="size-5" />
              </div>
            )}
            {isVoid && (
              <div className="p-2 rounded-full bg-destructive/10 text-destructive">
                <Ban className="size-5" />
              </div>
            )}
            <div>
              <DialogTitle className="text-base font-semibold">
                {isEdit
                  ? 'Sửa số Seri & Thời gian bảo hành'
                  : isReplace
                    ? 'Đổi linh kiện bảo hành'
                    : 'Hủy bảo hành linh kiện'}
              </DialogTitle>
              <DialogDescription className="text-xs">
                {isEdit
                  ? 'Điều chỉnh số Serial hoặc thời hạn bảo hành cho linh kiện vật tư này.'
                  : isReplace
                    ? 'Ghi nhận linh kiện mới thay thế và khởi tạo chu kỳ bảo hành mới.'
                    : 'Đóng hiệu lực bảo hành của linh kiện này vĩnh viễn.'}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Thông tin linh kiện hiện tại */}
          <div className="p-3 rounded-lg border bg-muted/40 space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Linh kiện / Vật tư:</span>
              <span className="font-semibold text-foreground">
                {itemName || `Linh kiện #${warranty.quotation_item_id || warranty.warranty_id}`}
              </span>
            </div>
            {warranty.serial_number && !isEdit && (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Số Serial hiện tại:</span>
                <span className="font-mono font-medium">{warranty.serial_number}</span>
              </div>
            )}
            {!isEdit && (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Thời hạn bảo hành:</span>
                <span>{warranty.warranty_months ? `${warranty.warranty_months} tháng` : `${warranty.warranty_days || 30} ngày`}</span>
              </div>
            )}
            {warranty.expires_at && !isEdit && (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Ngày hết hạn:</span>
                <span>{new Date(warranty.expires_at).toLocaleDateString('vi-VN')}</span>
              </div>
            )}
          </div>

          {/* CHẾ ĐỘ 1: CHỈNH SỬA SỐ SERI VÀ THỜI GIAN BẢO HÀNH */}
          {isEdit && (
            <div className="space-y-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="edit-serial" className="text-xs font-medium">
                  Số Serial linh kiện <span className="text-muted-foreground font-normal">(In trên tem / vỏ máy)</span>
                </Label>
                <Input
                  id="edit-serial"
                  placeholder="VD: SN-1234567890 hoặc mã vạch linh kiện"
                  value={editSerial}
                  onChange={(e) => setEditSerial(e.target.value)}
                  className="text-xs font-mono"
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1.5">
                  <Label htmlFor="warranty-months" className="text-xs font-medium">
                    Gói bảo hành (Tháng)
                  </Label>
                  <Select
                    value={COMMON_MONTHS.some((m) => m.value === editMonths) ? editMonths : 'custom'}
                    onValueChange={(val) => {
                      if (val !== 'custom') {
                        setEditMonths(val);
                        setCustomDays(String(Number(val) * 30));
                      }
                    }}
                  >
                    <SelectTrigger id="warranty-months" className="text-xs h-9">
                      <SelectValue placeholder="Chọn số tháng" />
                    </SelectTrigger>
                    <SelectContent>
                      {COMMON_MONTHS.map((m) => (
                        <SelectItem key={m.value} value={m.value} className="text-xs">
                          {m.label}
                        </SelectItem>
                      ))}
                      <SelectItem value="custom" className="text-xs">
                        Tùy chỉnh số ngày...
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="custom-days" className="text-xs font-medium">
                    Số ngày bảo hành
                  </Label>
                  <Input
                    id="custom-days"
                    type="number"
                    min={1}
                    max={3650}
                    placeholder="VD: 180"
                    value={customDays}
                    onChange={(e) => {
                      setCustomDays(e.target.value);
                      const d = Number(e.target.value);
                      if (d > 0) {
                        setEditMonths(String(Math.round(d / 30)));
                      }
                    }}
                    className="text-xs h-9"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit-notes" className="text-xs font-medium">
                  Ghi chú điều chỉnh (tùy chọn)
                </Label>
                <Textarea
                  id="edit-notes"
                  placeholder="Nhập ghi chú hoặc lý do thay đổi số Seri / thời hạn bảo hành..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  className="text-xs"
                />
              </div>
            </div>
          )}

          {/* CHẾ ĐỘ 2: ĐỔI LINH KIỆN MỚI */}
          {isReplace && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="new-serial" className="text-xs font-medium">
                  Số Serial mới thay thế (tùy chọn)
                </Label>
                <Input
                  id="new-serial"
                  placeholder="VD: SN-2026-XYZ890"
                  value={newSerialNumber}
                  onChange={(e) => setNewSerialNumber(e.target.value)}
                  className="text-xs font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="replace-reason" className="text-xs font-medium">
                  Lý do thay thế linh kiện <span className="text-destructive">*</span>
                </Label>
                <Textarea
                  id="replace-reason"
                  placeholder="Nhập lý do đổi linh kiện mới (VD: Hỏng vi mạch, chập cuộn dây nguồn...)"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  rows={2}
                  className="text-xs"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="replace-notes" className="text-xs font-medium">
                  Ghi chú thêm (tùy chọn)
                </Label>
                <Textarea
                  id="replace-notes"
                  placeholder="Ghi chú thêm về linh kiện hoặc hướng dẫn kỹ thuật..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  className="text-xs"
                />
              </div>
            </div>
          )}

          {/* CHẾ ĐỘ 3: HỦY BẢO HÀNH */}
          {isVoid && (
            <div className="space-y-1.5">
              <Label htmlFor="void-reason" className="text-xs font-medium">
                Lý do hủy bảo hành <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="void-reason"
                placeholder="Nhập lý do hủy bảo hành (VD: Rách tem niêm phong, ngập nước, can thiệp bên ngoài...)"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
                className="text-xs"
                required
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
              variant={isVoid ? 'destructive' : 'primary'}
              disabled={isSubmitting || (!isEdit && !reason.trim())}
              className="gap-1.5"
            >
              {isSubmitting ? (
                <Loader2 className="size-4 animate-spin" />
              ) : isEdit ? (
                <ShieldCheck className="size-3.5" />
              ) : isReplace ? (
                <RotateCcw className="size-3.5" />
              ) : (
                <Ban className="size-3.5" />
              )}
              {isEdit
                ? 'Lưu thay đổi Seri & Bảo hành'
                : isReplace
                  ? 'Xác nhận đổi linh kiện'
                  : 'Xác nhận hủy bảo hành'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
