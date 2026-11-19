import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Clock,
  HelpCircle,
  Loader2,
  RefreshCw,
  RotateCcw,
  User,
  Wrench,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  useRescheduleFollowUpMutation,
  useScheduleFollowUpMutation,
  useTechnicianCandidates,
} from '../api/orders.queries';
import type { OfficeRequestItem } from '../types/order.types';
import { toast } from 'sonner';

interface FollowUpDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: OfficeRequestItem | null;
  mode?: 'SCHEDULE' | 'RESCHEDULE';
}

export function FollowUpDialog({
  open,
  onOpenChange,
  order,
  mode = 'SCHEDULE',
}: FollowUpDialogProps) {
  const isReschedule = mode === 'RESCHEDULE';

  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [selectedTechId, setSelectedTechId] = useState<string>('');
  const [noteOrReason, setNoteOrReason] = useState('');

  const orderId = order?.request_id;
  const previousTech = order?.technician || order?.assigned_technician;

  // Lấy danh sách thợ phù hợp theo đơn
  const { data: candidates = [], isLoading: isCandidatesLoading } =
    useTechnicianCandidates(open && orderId ? orderId : null);

  const scheduleMutation = useScheduleFollowUpMutation();
  const rescheduleMutation = useRescheduleFollowUpMutation();

  useEffect(() => {
    if (open) {
      // Default: Ngày mai 09:00 - 11:00
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const yyyy = tomorrow.getFullYear();
      const mm = String(tomorrow.getMonth() + 1).padStart(2, '0');
      const dd = String(tomorrow.getDate()).padStart(2, '0');

      setStartsAt(`${yyyy}-${mm}-${dd}T09:00`);
      setEndsAt(`${yyyy}-${mm}-${dd}T11:00`);
      setSelectedTechId('');
      setNoteOrReason('');
    }
  }, [open]);

  // Validation
  const startDate = startsAt ? new Date(startsAt) : null;
  const endDate = endsAt ? new Date(endsAt) : null;
  const now = new Date();

  const isFuture = startDate ? startDate > now : false;
  const durationHours =
    startDate && endDate ? (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60) : 0;
  const isValidDuration = durationHours > 0 && durationHours <= 12;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderId) return;

    if (!isFuture) {
      toast.error('Thời gian bắt đầu lượt tái khám phải nằm trong tương lai!');
      return;
    }
    if (!isValidDuration) {
      toast.error('Khung giờ tái khám tối đa 12 tiếng và kết thúc sau giờ bắt đầu!');
      return;
    }

    try {
      if (isReschedule) {
        if (!noteOrReason.trim() || noteOrReason.trim().length < 5) {
          toast.error('Lý do đổi lịch / đổi thợ tái khám phải có ít nhất 5 ký tự!');
          return;
        }

        await rescheduleMutation.mutateAsync({
          id: orderId,
          payload: {
            scheduled_start: new Date(startsAt).toISOString(),
            scheduled_end: new Date(endsAt).toISOString(),
            technician_id: selectedTechId ? Number(selectedTechId) : undefined,
            reason: noteOrReason.trim(),
          },
        });
        toast.success(`Đã cập nhật lịch tái khám cho đơn ${order?.request_code} thành công!`);
        onOpenChange(false);
      } else {
        await scheduleMutation.mutateAsync({
          id: orderId,
          payload: {
            scheduled_start: new Date(startsAt).toISOString(),
            scheduled_end: new Date(endsAt).toISOString(),
            technician_id: selectedTechId ? Number(selectedTechId) : undefined,
            note: noteOrReason.trim() || undefined,
          },
        });
        toast.success(`Đã xếp lịch tái khám (lượt 2) cho đơn ${order?.request_code} thành công!`);
        onOpenChange(false);
      }
    } catch (err: any) {
      const errData = err?.response?.data;
      const errorCode = errData?.code;
      const msg = errData?.message || errData?.errors?.[0]?.message;

      if (errorCode === 'TECHNICIAN_NOT_ELIGIBLE') {
        const reasonDetail = errData?.errors?.[0]?.message || 'Thợ không đủ điều kiện nhận việc.';
        toast.error(`Kỹ thuật viên không đủ điều kiện: ${reasonDetail}`);
      } else if (errorCode === 'QUOTATION_PENDING') {
        toast.error('Đơn đang chờ khách duyệt báo giá phát sinh. Vui lòng đợi khách quyết định trước!');
      } else if (errorCode === 'EXTENSION_PENDING') {
        toast.error('Đơn còn đề nghị gia hạn chưa duyệt. Vui lòng duyệt hoặc từ chối gia hạn trước!');
      } else {
        toast.error(msg || 'Không thể xếp lịch tái khám. Vui lòng kiểm tra lại!');
      }
    }
  };

  const isPending = scheduleMutation.isPending || rescheduleMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle className="text-base font-semibold flex items-center gap-2">
              <RotateCcw className="size-4 text-primary" />
              {isReschedule ? 'Đổi Lịch / Đổi Thợ Tái Khám' : 'Xếp Lịch Tái Khám (Lượt 2)'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Đơn hàng: <strong>{order?.request_code}</strong> — Khách:{' '}
              <strong>{order?.contact_name || order?.customer?.customer_name}</strong>
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3.5 py-3 text-xs">
            {/* Lịch thợ trước đó */}
            {previousTech && (
              <div className="p-2.5 rounded-lg border border-border/80 bg-muted/30 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <User className="size-3.5 text-muted-foreground" />
                  <span>
                    Thợ lượt trước: <strong>{(previousTech as any).full_name || (previousTech as any).technician_name}</strong>
                  </span>
                </div>
                <span className="text-[10px] text-muted-foreground italic">Mặc định giữ thợ này</span>
              </div>
            )}

            {/* Khung giờ: Bắt đầu & Kết thúc */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Bắt đầu tái khám *</Label>
                <Input
                  type="datetime-local"
                  value={startsAt}
                  onChange={(e) => setStartsAt(e.target.value)}
                  className="text-xs h-9 font-mono"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Kết thúc dự kiến *</Label>
                <Input
                  type="datetime-local"
                  value={endsAt}
                  onChange={(e) => setEndsAt(e.target.value)}
                  className="text-xs h-9 font-mono"
                  required
                />
              </div>
            </div>

            {/* Duration info */}
            {startDate && endDate && (
              <div className="text-[11px] text-muted-foreground flex items-center justify-between px-1">
                <span>
                  Thời lượng:{' '}
                  <strong className={!isValidDuration ? 'text-destructive' : 'text-foreground'}>
                    {durationHours.toFixed(1)} giờ
                  </strong>
                </span>
                {!isFuture ? (
                  <span className="text-destructive font-semibold">Phải trong tương lai</span>
                ) : durationHours > 12 ? (
                  <span className="text-destructive font-semibold">Tối đa 12 giờ</span>
                ) : durationHours <= 0 ? (
                  <span className="text-destructive font-semibold">Kết thúc sau bắt đầu</span>
                ) : null}
              </div>
            )}

            {/* Chọn Kỹ thuật viên phụ trách */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-medium">Kỹ thuật viên thực hiện</Label>
                <span className="text-[10px] text-muted-foreground">
                  (Bỏ trống = Giữ thợ làm lượt trước)
                </span>
              </div>

              <Select value={selectedTechId} onValueChange={setSelectedTechId}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="-- Giữ thợ lượt 1 hoặc chọn thợ mới --" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="" className="text-xs font-medium text-primary">
                    -- Giữ nguyên thợ đã làm lượt trước --
                  </SelectItem>
                  {candidates.map((cand) => (
                    <SelectItem
                      key={cand.technician_id}
                      value={String(cand.technician_id)}
                      className="text-xs"
                    >
                      {cand.technician_name} ({cand.technician_code}){' '}
                      {cand.eligible ? '🟢 Phù hợp' : '⚠️ Bận/Chưa phù hợp'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Note hoặc Lý do */}
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">
                {isReschedule ? 'Lý do đổi lịch / đổi thợ * (bắt buộc tối thiểu 5 ký tự)' : 'Ghi chú dặn dò thợ (tùy chọn)'}
              </Label>
              <Textarea
                placeholder={
                  isReschedule
                    ? 'VD: Khách bận buổi sáng, đổi sang chiều / Đổi thợ gần nhà khách hơn...'
                    : 'VD: Mang linh kiện bo mạch mới, chuẩn bị dây dẫn...'
                }
                value={noteOrReason}
                onChange={(e) => setNoteOrReason(e.target.value)}
                className="text-xs min-h-[70px]"
                required={isReschedule}
              />
              {isReschedule && noteOrReason.trim().length > 0 && noteOrReason.trim().length < 5 && (
                <span className="text-[10px] text-destructive">Lý do phải có ít nhất 5 ký tự.</span>
              )}
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
              className="text-xs"
            >
              Hủy bỏ
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={
                isPending ||
                !isFuture ||
                !isValidDuration ||
                (isReschedule && noteOrReason.trim().length < 5)
              }
              className="text-xs gap-1.5 font-medium bg-primary text-primary-foreground"
            >
              {isPending && <Loader2 className="size-3 animate-spin" />}
              {isReschedule ? 'Xác nhận Đổi lịch' : 'Xác nhận Xếp lịch tái khám'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
