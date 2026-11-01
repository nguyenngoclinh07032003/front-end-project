import { useState, useEffect, useMemo } from 'react';
import { toast } from 'sonner';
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
import { Badge } from '@/components/ui/badge';
import { Clock, Loader2, LogIn, Moon, Sunrise, SunMedium, Sunset } from 'lucide-react';
import { Shift, formatShiftDuration, formatShiftTime } from '@/pages/attendance_record/shifts';
import { useShifts } from '@/pages/attendance_record/shifts/api';
import { useCheckIn } from '../api';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

function toMinutes(time?: string | null): number {
  if (!time) return 0;
  const [h, m] = time.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

/** Phân loại buổi của ca dựa theo giờ bắt đầu */
function getShiftPeriod(shift: Shift) {
  if (shift.crossesMidnight) {
    return {
      label: 'Qua đêm',
      icon: Moon,
      iconClassName: 'text-indigo-500',
      className: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30',
    };
  }
  const start = toMinutes(shift.startTime);
  if (start < 12 * 60) {
    return {
      label: 'Sáng',
      icon: Sunrise,
      iconClassName: 'text-amber-500',
      className: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30',
    };
  }
  if (start < 18 * 60) {
    return {
      label: 'Chiều',
      icon: SunMedium,
      iconClassName: 'text-orange-500',
      className: 'bg-orange-500/10 text-orange-700 dark:text-orange-300 border-orange-500/30',
    };
  }
  return {
    label: 'Tối',
    icon: Sunset,
    iconClassName: 'text-violet-500',
    className: 'bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/30',
  };
}

/**
 * Chọn ca mặc định theo giờ hiện tại:
 * 1. Ca đang diễn ra (now nằm trong [start, end], hỗ trợ ca qua đêm)
 * 2. Nếu không có, ca sắp bắt đầu gần nhất trong ngày
 * 3. Nếu đã qua hết, ca cuối cùng
 */
function pickDefaultShift(shifts: Shift[]): Shift | undefined {
  if (shifts.length === 0) return undefined;
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();

  const current = shifts.find((s) => {
    const start = toMinutes(s.startTime);
    const end = toMinutes(s.endTime);
    return s.crossesMidnight || end <= start
      ? nowMin >= start || nowMin <= end
      : nowMin >= start && nowMin <= end;
  });
  if (current) return current;

  const upcoming = [...shifts]
    .filter((s) => toMinutes(s.startTime) > nowMin)
    .sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime))[0];
  if (upcoming) return upcoming;

  return [...shifts].sort((a, b) => toMinutes(b.startTime) - toMinutes(a.startTime))[0];
}

export function CheckInDialog({ open, onOpenChange, onSuccess }: Props) {
  const [selectedShiftId, setSelectedShiftId] = useState<number | null>(null);
  const checkInMutation = useCheckIn();
  const isSubmitting = checkInMutation.isPending;
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Fetch available shifts
  const { data: allShifts = [] as Shift[], isLoading: isLoadingShifts } = useShifts({
    enabled: open,
    staleTime: 60 * 1000,
  });

  // Only show active shifts in check-in dialog
  const activeShifts = useMemo(() => allShifts.filter((s) => s.isActive), [allShifts]);

  // Auto-select the shift matching the current time (or the nearest upcoming one)
  useEffect(() => {
    if (!open) {
      setSelectedShiftId(null);
      setErrorMessage(null);
      return;
    }
    if (activeShifts.length === 0) return;
    setSelectedShiftId((prev) =>
      prev !== null && activeShifts.some((s) => s.id === prev)
        ? prev
        : pickDefaultShift(activeShifts)?.id ?? null,
    );
  }, [open, activeShifts]);

  const handleCheckIn = async () => {
    if (!selectedShiftId || isSubmitting) return;

    setErrorMessage(null);

    try {
      // ⚠ CRITICAL: check-in CHỈ gửi { shiftId }, không gửi workDate, userId, checkedInAt!
      const res = await checkInMutation.mutateAsync({
        shiftId: selectedShiftId,
      });

      const msg = res?.message || 'Chấm công vào ca thành công!';
      toast.success(msg);
      onOpenChange(false);
      onSuccess?.();
    } catch (error: any) {
      const respData = error?.response?.data;
      const code = respData?.code;

      let userMsg = respData?.message || 'Có lỗi xảy ra khi chấm công.';
      if (code === 'ATTENDANCE_SHIFT_DUPLICATE') {
        userMsg = 'Bạn đã chấm công ca này trong ngày hôm nay rồi.';
      } else if (code === 'ATTENDANCE_DAY_OFF') {
        userMsg = 'Hôm nay bạn đang được đánh dấu nghỉ, không thể chấm công.';
      } else if (code === 'SHIFT_NOT_USABLE') {
        userMsg = 'Ca làm việc đã bị tắt hoặc không còn hiệu lực.';
      } else if (code === 'ATTENDANCE_LOCKED') {
        userMsg = 'Ngày này đã được chốt sổ chấm công / lương.';
      }

      setErrorMessage(userMsg);
      toast.error(userMsg);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <div className="size-9 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <LogIn className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-base font-semibold text-foreground">
                Chấm công vào ca
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Ghi nhận thời gian bắt đầu làm việc ca của bạn hôm nay.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <DialogBody className="space-y-3.5 py-3">
          {errorMessage && (
            <div className="p-3 rounded-lg border border-destructive/30 bg-destructive/10 text-destructive text-xs leading-relaxed">
              {errorMessage}
            </div>
          )}

          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold text-foreground">
              Chọn ca làm việc của bạn:
            </span>

            {isLoadingShifts ? (
              <div className="flex items-center justify-center py-8 text-muted-foreground gap-2 text-xs">
                <Loader2 className="size-4 animate-spin text-primary" />
                <span>Đang tải danh sách ca...</span>
              </div>
            ) : activeShifts.length === 0 ? (
              <div className="p-4 text-center rounded-lg border border-border bg-muted/20 text-xs text-muted-foreground">
                Hiện không có ca làm việc nào đang áp dụng. Vui lòng liên hệ quản lý.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2 max-h-[300px] overflow-y-auto pe-1">
                {activeShifts.map((shift) => {
                  const isSelected = selectedShiftId === shift.id;
                  return (
                    <div
                      key={shift.id}
                      onClick={() => setSelectedShiftId(shift.id)}
                      className={`p-3 rounded-lg border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                        isSelected
                          ? 'border-primary bg-primary/5 ring-1 ring-primary'
                          : 'border-border bg-card hover:bg-muted/40'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`size-4 rounded-full border flex items-center justify-center shrink-0 ${
                            isSelected
                              ? 'border-primary bg-primary text-primary-foreground'
                              : 'border-muted-foreground/40'
                          }`}
                        >
                          {isSelected && <div className="size-1.5 rounded-full bg-white" />}
                        </div>

                        <div className="flex flex-col min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-xs text-foreground truncate">
                              {shift.name}
                            </span>
                            <Badge
                              variant="outline"
                              size="xs"
                              className="font-mono text-[10px]"
                            >
                              {shift.code}
                            </Badge>
                          </div>
                          <span className="text-[11px] text-muted-foreground font-mono flex items-center gap-1">
                            <Clock className="size-3 text-muted-foreground/70" />
                            {formatShiftTime(shift.startTime)} →{' '}
                            {formatShiftTime(shift.endTime)} (
                            {formatShiftDuration(shift.durationMinutes)})
                          </span>
                        </div>
                      </div>

                      {(() => {
                        const period = getShiftPeriod(shift);
                        const PeriodIcon = period.icon;
                        return (
                          <Badge
                            variant="outline"
                            size="xs"
                            className={`shrink-0 text-[10px] gap-1 ${period.className}`}
                          >
                            <PeriodIcon className={`size-2.5 ${period.iconClassName}`} />
                            <span>{period.label}</span>
                          </Badge>
                        );
                      })()}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </DialogBody>

        <DialogFooter className="flex items-center justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Hủy
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={handleCheckIn}
            disabled={!selectedShiftId || isSubmitting || activeShifts.length === 0}
            className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                <span>Đang chấm công...</span>
              </>
            ) : (
              <>
                <LogIn className="size-3.5" />
                <span>Xác nhận vào ca</span>
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
