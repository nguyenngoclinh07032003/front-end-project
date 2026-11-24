import { useEffect, useState } from 'react';
import { AlertTriangle, Loader2, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { OfficeRequestItem, ReworkPayload } from '../types/order.types';

const getTodayDateString = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

interface ReworkDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: OfficeRequestItem | null;
  onConfirmRework: (id: number | string, payload: ReworkPayload) => Promise<void>;
  isLoading?: boolean;
}

export function ReworkDialog({
  open,
  onOpenChange,
  order,
  onConfirmRework,
  isLoading = false,
}: ReworkDialogProps) {
  const [preferredDate, setPreferredDate] = useState(getTodayDateString);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('11:00');
  const [note, setNote] = useState('');
  const [holidayWarning, setHolidayWarning] = useState<{
    open: boolean;
    message: string;
    pendingPayload: ReworkPayload | null;
  }>({
    open: false,
    message: '',
    pendingPayload: null,
  });

  useEffect(() => {
    if (open) {
      setPreferredDate(getTodayDateString());
    }
  }, [open]);

  if (!order) return null;

  const originalTech = order.assigned_technician;

  const handleSubmit = async () => {
    if (!note.trim()) {
      toast.error('Vui lòng nhập mô tả sự cố tái phát để thợ nắm thông tin.');
      return;
    }

    const payload: ReworkPayload = {
      preferred_time: `${preferredDate}T${startTime}:00.000Z`,
      preferred_time_end: `${preferredDate}T${endTime}:00.000Z`,
      note: note.trim(),
    };

    try {
      await onConfirmRework(order.request_id, payload);
      toast.success(
        `Đã tạo đơn khắc phục KP-... và ưu tiên cử lại KTV ${originalTech?.technician_name || 'gốc'}!`,
      );
      onOpenChange(false);
      setNote('');
    } catch (err: unknown) {
      const parsed = parseApiError(err);
      if (
        parsed.code === 'NON_WORKING_DAY' ||
        parsed.code === 'NOT_A_WORKING_DAY'
      ) {
        setHolidayWarning({
          open: true,
          message:
            parsed.message ||
            'Ngày bạn chọn là ngày nghỉ của công ty (Chủ nhật hoặc Ngày lễ). Bạn có muốn tạo đơn khắc phục khẩn cấp ngoài giờ không?',
          pendingPayload: payload,
        });
        return;
      }
      toast.error(parsed.message || 'Có lỗi xảy ra khi tạo đơn khắc phục.');
    }
  };

  const handleConfirmHolidayBooking = async () => {
    if (!holidayWarning.pendingPayload) return;
    try {
      await onConfirmRework(order.request_id, {
        ...holidayWarning.pendingPayload,
        allow_non_working_day: true,
      });
      toast.success(
        `Đã tạo đơn khắc phục khẩn cấp ngoài giờ và ưu tiên cử lại KTV ${originalTech?.technician_name || 'gốc'}!`,
      );
      setHolidayWarning({ open: false, message: '', pendingPayload: null });
      onOpenChange(false);
      setNote('');
    } catch (err: unknown) {
      const parsed = parseApiError(err);
      toast.error(parsed.message || 'Có lỗi xảy ra khi đặt lịch ngoài giờ.');
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-0 overflow-hidden">
        <DialogHeader className="p-4 pb-2 border-b border-border bg-amber-500/10">
          <DialogTitle className="text-sm font-semibold flex items-center gap-2 text-amber-700 dark:text-amber-300">
            <RotateCcw className="size-4" />
            Tạo Đơn Khắc Phục (Xử lý trong 3 ngày)
          </DialogTitle>
          <DialogDescription className="text-xs">
            Khách báo máy lỗi lại sau khi hoàn thành đơn <span className="font-mono font-bold text-foreground">{order.request_code}</span>. Đơn khắc phục được miễn phí 100%.
          </DialogDescription>
        </DialogHeader>

        <div className="p-4 space-y-3.5 text-xs">
          {/* Target Info */}
          <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 space-y-1.5">
            <div className="flex items-center justify-between text-muted-foreground">
              <span>Khách hàng:</span>
              <span className="font-semibold text-foreground">{order.contact_name} ({order.contact_phone})</span>
            </div>
            <div className="flex items-center justify-between text-muted-foreground">
              <span>Thợ đã sửa đơn gốc:</span>
              <span className="font-semibold text-primary">
                {originalTech?.technician_name || 'KTV Ban đầu'}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground pt-1 border-t border-amber-500/10">
              Chính sách: Hệ thống sẽ tự động cử lại đúng thợ đã làm đơn gốc để chịu trách nhiệm khắc phục.
            </p>
          </div>

          {/* Schedule */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Ngày hẹn đến khắc phục</Label>
              <Input
                type="date"
                value={preferredDate}
                onChange={(e) => setPreferredDate(e.target.value)}
                className="h-9 text-xs cursor-pointer font-mono"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Khung giờ hẹn</Label>
              <div className="flex items-center gap-1 font-mono">
                <Input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="h-9 text-xs"
                />
                <span>-</span>
                <Input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>
            </div>
          </div>

          {/* Note */}
          <div className="space-y-1.5">
            <Label htmlFor="rework-note" className="text-xs font-semibold">
              Mô tả chi tiết lỗi tái phát <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="rework-note"
              placeholder="Khách báo điều hòa rỉ nước lại, máy giặt lại kêu rè rè sau 1 hôm..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="text-xs min-h-[70px]"
            />
          </div>
        </div>

        <DialogFooter className="p-3 border-t border-border bg-muted/10 gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
            className="text-xs"
          >
            Hủy
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleSubmit}
            disabled={isLoading || !note.trim()}
            className="text-xs gap-1 bg-amber-600 hover:bg-amber-700 text-white font-medium"
          >
            {isLoading && <Loader2 className="size-3.5 animate-spin" />}
            Tạo Đơn Khắc Phục (0đ)
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <AlertDialog
      open={holidayWarning.open}
      onOpenChange={(openAlert) =>
        setHolidayWarning((prev) => ({ ...prev, open: openAlert }))
      }
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
            <AlertTriangle className="size-5" />
            Lịch khắc phục vào ngày nghỉ / ngày lễ
          </AlertDialogTitle>
          <AlertDialogDescription className="text-xs">
            {holidayWarning.message ||
              'Ngày bạn chọn là ngày nghỉ của công ty (Chủ nhật hoặc Ngày lễ). Bạn có muốn tạo đơn khắc phục khẩn cấp ngoài giờ không?'}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel
            onClick={() =>
              setHolidayWarning({ open: false, message: '', pendingPayload: null })
            }
          >
            Hủy bỏ
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={handleConfirmHolidayBooking}
            className="bg-amber-600 hover:bg-amber-700 text-white"
          >
            Tiếp tục đặt lịch ngoài giờ
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </>
  );
}

