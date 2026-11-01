import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Loader2, Power, PowerOff } from 'lucide-react';
import { Shift } from '../types';
import { useUpdateShift } from '../api';

interface Props {
  shift: Shift | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function ShiftStatusDialog({ shift, open, onOpenChange, onSuccess }: Props) {
  const updateShift = useUpdateShift();
  const isProcessing = updateShift.isPending;

  if (!shift) return null;

  const willActivate = !shift.isActive;

  const handleToggle = async () => {
    try {
      await updateShift.mutateAsync({
        id: shift.id,
        dto: { isActive: willActivate },
      });
      toast.success(
        willActivate
          ? `Đã kích hoạt ca làm việc "${shift.name}" thành công`
          : `Đã tắt ca làm việc "${shift.name}" thành công`,
      );
      onOpenChange(false);
      onSuccess?.();
    } catch (error) {
      toast.error(
        parseApiError(error, 'Có lỗi xảy ra khi cập nhật trạng thái ca làm việc.')
          .message,
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div
              className={`size-10 rounded-full flex items-center justify-center shrink-0 ${
                willActivate
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                  : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
              }`}
            >
              {willActivate ? <Power className="size-5" /> : <PowerOff className="size-5" />}
            </div>
            <div>
              <DialogTitle className="text-base font-semibold text-foreground">
                {willActivate ? 'Kích hoạt ca làm việc' : 'Tắt ca làm việc'}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Mã ca: <strong className="font-mono text-foreground">{shift.code}</strong> — {shift.name}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <DialogBody className="py-2 text-xs text-muted-foreground space-y-2.5">
          {willActivate ? (
            <p className="leading-relaxed">
              Bạn có muốn kích hoạt lại ca làm việc{' '}
              <strong className="text-foreground">"{shift.name}" ({shift.code})</strong>?
              Sau khi kích hoạt, ca làm việc này sẽ xuất hiện trở lại trong danh sách phân ca và dropdown chấm công.
            </p>
          ) : (
            <div className="space-y-2">
              <p className="leading-relaxed">
                Bạn có muốn tắt ca làm việc{' '}
                <strong className="text-foreground">"{shift.name}" ({shift.code})</strong>?
              </p>
              <div className="p-3 rounded-lg border border-border bg-muted/40 text-[11px] space-y-1">
                <span className="font-semibold text-foreground block">
                  Hiệu lực sau khi tắt:
                </span>
                <ul className="list-disc list-inside space-y-0.5 text-muted-foreground">
                  <li>Ca này sẽ ẩn khỏi các dropdown chọn ca mới khi chấm công.</li>
                  <li>Tất cả các bản ghi chấm công cũ trong lịch sử vẫn giữ nguyên vẹn.</li>
                  <li>Bạn có thể bật lại ca bất cứ lúc nào tại màn hình này.</li>
                </ul>
              </div>
            </div>
          )}
        </DialogBody>

        <DialogFooter className="flex items-center justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            disabled={isProcessing}
          >
            Hủy
          </Button>
          <Button
            type="button"
            variant={willActivate ? 'primary' : 'secondary'}
            size="sm"
            onClick={handleToggle}
            disabled={isProcessing}
            className="gap-1.5"
          >
            {isProcessing ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                <span>Đang xử lý...</span>
              </>
            ) : willActivate ? (
              <>
                <Power className="size-3.5" />
                <span>Kích hoạt ca</span>
              </>
            ) : (
              <>
                <PowerOff className="size-3.5" />
                <span>Tắt ca làm việc</span>
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
