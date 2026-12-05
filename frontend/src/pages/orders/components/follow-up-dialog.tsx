import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Loader2,
  RotateCcw,
  User,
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
import { parseApiError } from '@/lib/api-error';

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
  const [selectedTechId, setSelectedTechId] = useState<string>('__KEEP__');
  const [noteOrReason, setNoteOrReason] = useState('');
  const [allowNonWorkingDay, setAllowNonWorkingDay] = useState(false);
  const [allowOutsideWindow, setAllowOutsideWindow] = useState(false);
  const [holidayWarning, setHolidayWarning] = useState<{
    open: boolean;
    title?: string;
    message: string;
    flagToEnable?: 'allow_non_working_day' | 'allow_outside_booking_window';
  }>({
    open: false,
    title: '',
    message: '',
  });

  const orderId = order?.request_id;
  const previousTech = order?.technician || order?.assigned_technician;

  // Lấy danh sách thợ phù hợp theo đơn
  const { data: candidates = [] } =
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
      setSelectedTechId('__KEEP__');
      setNoteOrReason('');
      setAllowNonWorkingDay(false);
      setAllowOutsideWindow(false);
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

  const toLocalDateTimeStr = (d: Date) =>
    new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  const minDateTime = toLocalDateTimeStr(new Date(now.getFullYear(), now.getMonth(), now.getDate(), 8, 0));
  const maxDateObj = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 6, 20, 0);
  const maxDateTime = toLocalDateTimeStr(maxDateObj);

  const getBookingWarning = () => {
    if (!startsAt) return null;
    const startObj = new Date(startsAt);
    if (isNaN(startObj.getTime())) return null;
    const h = startObj.getHours();
    const m = startObj.getMinutes();
    if (h < 8 || h > 20 || (h === 20 && m > 0)) {
      return 'Giờ hẹn ngoài khung giờ 08:00–20:00 (giờ VN). Cần bật đặc cách "Vượt khung giờ nhận lịch".';
    }
    const diffMinutes = (startObj.getTime() - now.getTime()) / (1000 * 60);
    if (diffMinutes < 0) {
      return 'Lịch hẹn nằm trong quá khứ. Vui lòng chọn giờ trong tương lai hoặc bật đặc cách "Vượt khung giờ nhận lịch".';
    }
    if (diffMinutes < 45) {
      return 'Lịch hẹn cách hiện tại dưới 45 phút. Cần bật đặc cách "Vượt khung giờ nhận lịch".';
    }
    const maxDays = new Date();
    maxDays.setDate(maxDays.getDate() + 6);
    maxDays.setHours(23, 59, 59, 999);
    if (startObj > maxDays) {
      return 'Lịch hẹn xa hơn 7 ngày (tính cả hôm nay). Cần bật đặc cách "Vượt khung giờ nhận lịch".';
    }
    return null;
  };
  const bookingWarning = getBookingWarning();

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
            technician_id:
              selectedTechId && selectedTechId !== '__KEEP__'
                ? Number(selectedTechId)
                : undefined,
            reason: noteOrReason.trim(),
            allow_non_working_day: allowNonWorkingDay || undefined,
            allow_outside_booking_window: allowOutsideWindow || undefined,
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
            technician_id:
              selectedTechId && selectedTechId !== '__KEEP__'
                ? Number(selectedTechId)
                : undefined,
            note: noteOrReason.trim() || undefined,
            allow_non_working_day: allowNonWorkingDay || undefined,
            allow_outside_booking_window: allowOutsideWindow || undefined,
          },
        });
        toast.success(`Đã xếp lịch tái khám (lượt 2) cho đơn ${order?.request_code} thành công!`);
        onOpenChange(false);
      }
    } catch (err: unknown) {
      const parsed = parseApiError(err);
      const errorCode = parsed.code;
      const msg = parsed.message;

      if (errorCode === 'NON_WORKING_DAY' || errorCode === 'NOT_A_WORKING_DAY') {
        setHolidayWarning({
          open: true,
          title: 'Ngày hẹn trùng ngày nghỉ / lễ',
          message:
            msg ||
            'Ngày bạn chọn là ngày nghỉ của công ty (Chủ nhật hoặc Ngày lễ). Bạn có muốn xếp lịch tái khám ngoài giờ không?',
          flagToEnable: 'allow_non_working_day',
        });
        return;
      } else if (errorCode === 'OUTSIDE_BOOKING_WINDOW') {
        setHolidayWarning({
          open: true,
          title: 'Giờ hẹn ngoài khung giờ nhận lịch',
          message: `${msg} Bạn có muốn áp dụng quyền đặc cách Văn phòng để xếp lịch tái khám không?`,
          flagToEnable: 'allow_outside_booking_window',
        });
        return;
      } else if (errorCode === 'TECHNICIAN_NOT_ELIGIBLE' || errorCode === 'NO_SHIFT') {
        if (msg === 'NO_SHIFT' || errorCode === 'NO_SHIFT') {
          toast.error(
            'Kỹ thuật viên không có ca làm vào giờ hẹn tái khám mới. Vui lòng xếp ca trực cho thợ tại mục Lịch ca trước!',
          );
        } else {
          toast.error(`Kỹ thuật viên không đủ điều kiện nhận việc: ${msg || 'Lý do hệ thống'}.`);
        }
      } else if (errorCode === 'QUOTATION_PENDING') {
        toast.error('Đơn đang chờ khách duyệt báo giá phát sinh. Vui lòng đợi khách quyết định trước!');
      } else if (errorCode === 'EXTENSION_PENDING') {
        toast.error('Đơn còn đề nghị gia hạn chưa duyệt. Vui lòng duyệt hoặc từ chối gia hạn trước!');
      } else {
        toast.error(msg || 'Không thể xếp lịch tái khám. Vui lòng kiểm tra lại!');
      }
    }
  };

  const handleConfirmHolidayBooking = async () => {
    if (!orderId) return;
    try {
      const flag = holidayWarning.flagToEnable || 'allow_outside_booking_window';
      const extraFlags = {
        allow_non_working_day: flag === 'allow_non_working_day' ? true : (allowNonWorkingDay || undefined),
        allow_outside_booking_window: flag === 'allow_outside_booking_window' ? true : (allowOutsideWindow || undefined),
      };

      if (isReschedule) {
        await rescheduleMutation.mutateAsync({
          id: orderId,
          payload: {
            scheduled_start: new Date(startsAt).toISOString(),
            scheduled_end: new Date(endsAt).toISOString(),
            technician_id:
              selectedTechId && selectedTechId !== '__KEEP__'
                ? Number(selectedTechId)
                : undefined,
            reason: noteOrReason.trim(),
            ...extraFlags,
          },
        });
        toast.success(`Đã cập nhật lịch tái khám ngoài giờ thành công!`);
      } else {
        await scheduleMutation.mutateAsync({
          id: orderId,
          payload: {
            scheduled_start: new Date(startsAt).toISOString(),
            scheduled_end: new Date(endsAt).toISOString(),
            technician_id:
              selectedTechId && selectedTechId !== '__KEEP__'
                ? Number(selectedTechId)
                : undefined,
            note: noteOrReason.trim() || undefined,
            ...extraFlags,
          },
        });
        toast.success(`Đã xếp lịch tái khám ngoài giờ thành công!`);
      }
      setHolidayWarning({ open: false, title: '', message: '' });
      onOpenChange(false);
    } catch (err: unknown) {
      const parsed = parseApiError(err);
      toast.error(parsed.message || 'Không thể xếp lịch tái khám ngoài giờ.');
    }
  };

  const isPending = scheduleMutation.isPending || rescheduleMutation.isPending;

  return (
    <>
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
                  min={minDateTime}
                  max={maxDateTime}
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
                  min={minDateTime}
                  max={maxDateTime}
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
                  <SelectItem value="__KEEP__" className="text-xs font-medium text-primary">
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

            {bookingWarning && (
              <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1.5 bg-amber-500/10 p-2 rounded-md border border-amber-500/20">
                <AlertTriangle className="size-3.5 shrink-0" />
                {bookingWarning}
              </p>
            )}

            {/* Quyền đặc cách của Văn phòng */}
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-2.5 space-y-2">
              <span className="font-semibold text-[11px] text-amber-800 dark:text-amber-300">
                🛡️ Quyền đặc cách của Văn phòng (Office Overrides):
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allowNonWorkingDay}
                    onChange={(e) => setAllowNonWorkingDay(e.target.checked)}
                    className="rounded border-border size-3.5 text-primary"
                  />
                  <span>Cho phép đặt Chủ nhật / Lễ</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allowOutsideWindow}
                    onChange={(e) => setAllowOutsideWindow(e.target.checked)}
                    className="rounded border-border size-3.5 text-primary"
                  />
                  <span>Vượt khung giờ (&lt;45p, 08–20h, &gt;7d)</span>
                </label>
              </div>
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
            {holidayWarning.title || 'Lịch tái khám ngoài quy định'}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-xs">
            {holidayWarning.message ||
              'Ngày/giờ bạn chọn không thuộc khung giờ tiêu chuẩn. Bạn có muốn áp dụng quyền đặc cách Văn phòng để tiếp tục không?'}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel
            onClick={() => setHolidayWarning({ open: false, title: '', message: '' })}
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
