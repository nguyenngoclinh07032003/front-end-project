import { useState, useEffect, useMemo, useCallback } from 'react';
import { extractApiErrorMessage } from '@/lib/api-error';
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
import {
  AlertCircle,
  Clock,
  Loader2,
  LogIn,
  MapPin,
  Moon,
  RefreshCw,
  Sunrise,
  SunMedium,
  Sunset,
} from 'lucide-react';
import { useCheckIn, useShiftOptionsMe } from '../api';
import { useGeolocation, calculateHaversineDistance } from '@/hooks/use-geolocation';
import { AttendanceMap } from './attendance-map';
import { ClockNoteDialog } from './clock-note-dialog';
import type { ShiftOptionItem } from '@/schemas/attendance.schemas';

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

function formatShiftTime(timeStr?: string | null): string {
  if (!timeStr) return '--:--';
  return timeStr.slice(0, 5);
}

/** Phân loại buổi của ca dựa theo giờ bắt đầu */
function getShiftPeriod(shift: ShiftOptionItem) {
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

function pickDefaultShift(shifts: ShiftOptionItem[]): ShiftOptionItem | undefined {
  const available = shifts.filter((s) => !s.alreadyRecorded);
  if (available.length === 0) return undefined;

  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();

  const current = available.find((s) => {
    const start = toMinutes(s.startTime);
    const end = toMinutes(s.endTime);
    return s.crossesMidnight || end <= start
      ? nowMin >= start || nowMin <= end
      : nowMin >= start && nowMin <= end;
  });
  if (current) return current;

  const upcoming = [...available]
    .filter((s) => toMinutes(s.startTime) > nowMin)
    .sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime))[0];
  if (upcoming) return upcoming;

  return [...available].sort((a, b) => toMinutes(b.startTime) - toMinutes(a.startTime))[0];
}

export function CheckInDialog({ open, onOpenChange, onSuccess }: Props) {
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [noteDialogOpen, setNoteDialogOpen] = useState(false);
  const [outsideWarning, setOutsideWarning] = useState<string | undefined>();

  const checkInMutation = useCheckIn();
  const isSubmitting = checkInMutation.isPending;

  // Geolocation hook
  const { coords, isLocating, error: geoError, obtainPosition } = useGeolocation();

  // Fetch shift options from /attendance/me/shift-options
  const {
    data: shiftOptions,
    isLoading: isLoadingOptions,
  } = useShiftOptionsMe(open);

  const items = useMemo(() => shiftOptions?.items || [], [shiftOptions?.items]);

  // Request location when dialog opens
  useEffect(() => {
    if (open) {
      setErrorMessage(null);
      void obtainPosition().catch(() => {
        // Error is set inside useGeolocation
      });
    } else {
      setSelectedKey(null);
      setErrorMessage(null);
      setNoteDialogOpen(false);
    }
  }, [open, obtainPosition]);

  // Auto-select shift
  useEffect(() => {
    if (!open || items.length === 0) return;
    const defaultShift = pickDefaultShift(items);
    if (defaultShift) {
      const key =
        defaultShift.type === 'CATALOG'
          ? `CATALOG_${defaultShift.shiftId}`
          : `TECH_${defaultShift.technicianShiftId}`;
      setSelectedKey(key);
    }
  }, [open, items]);

  const selectedItem = useMemo(() => {
    if (!selectedKey) return null;
    return items.find((item) => {
      const key =
        item.type === 'CATALOG'
          ? `CATALOG_${item.shiftId}`
          : `TECH_${item.technicianShiftId}`;
      return key === selectedKey;
    });
  }, [selectedKey, items]);

  // Calculate distance to office if office area is required & configured
  const distanceToOffice = useMemo(() => {
    if (!coords || !shiftOptions?.officeArea) return null;
    return calculateHaversineDistance(
      coords.latitude,
      coords.longitude,
      shiftOptions.officeArea.latitude,
      shiftOptions.officeArea.longitude,
    );
  }, [coords, shiftOptions?.officeArea]);

  const isOutsideOffice = useMemo(() => {
    if (!shiftOptions?.requiresOfficeArea || !shiftOptions.officeArea || distanceToOffice === null) {
      return false;
    }
    return distanceToOffice > shiftOptions.officeArea.radiusM;
  }, [shiftOptions, distanceToOffice]);

  // Submit check in with optional note
  const submitCheckIn = useCallback(
    async (note?: string) => {
      if (!selectedItem || !coords || isSubmitting) return;

      const payload = {
        shiftId: selectedItem.type === 'CATALOG' ? (selectedItem.shiftId ?? undefined) : undefined,
        technicianShiftId:
          selectedItem.type === 'TECHNICIAN_SHIFT'
            ? (selectedItem.technicianShiftId ?? undefined)
            : undefined,
        latitude: coords.latitude,
        longitude: coords.longitude,
        accuracyM: coords.accuracy,
        note: note ? note.trim() : undefined,
      };

      setErrorMessage(null);

      try {
        const res = await checkInMutation.mutateAsync(payload);

        toast.success(`Đã vào ca ${selectedItem.name}`);
        if (res.outsideOfficeArea || note) {
          toast.info('Đã ghi chú: ngoài văn phòng, chờ duyệt');
        }

        setNoteDialogOpen(false);
        onOpenChange(false);
        onSuccess?.();
      } catch (err: any) {
        const respData = err?.response?.data;
        const code = respData?.code;

        if (code === 'OUTSIDE_OFFICE_AREA') {
          setOutsideWarning(
            `Bạn đang cách văn phòng ~${distanceToOffice || 0}m. Cần nhập lý do giải trình để tiếp tục vào ca.`,
          );
          setNoteDialogOpen(true);
          return;
        }

        let userMsg = extractApiErrorMessage(err, 'Có lỗi xảy ra khi chấm công.');
        if (code === 'ATTENDANCE_SHIFT_DUPLICATE') {
          userMsg = 'Ca này hôm nay đã được chấm.';
        } else if (code === 'ATTENDANCE_DAY_OFF') {
          userMsg = 'Ngày này đã đánh dấu nghỉ.';
        } else if (code === 'SHIFT_NOT_USABLE') {
          userMsg = 'Ca đã tắt hoặc không tồn tại.';
        } else if (code === 'ATTENDANCE_LOCKED') {
          userMsg = 'Ngày này đã chốt lương.';
        } else if (code === 'TECHNICIAN_SHIFT_NOT_USABLE') {
          userMsg = 'Ca thợ không thuộc bạn / không phải hôm nay / đã hủy.';
        } else if (code === 'ATTENDANCE_NOT_APPLICABLE') {
          userMsg = 'Tài khoản này không chấm công (ADMIN).';
        } else if (code === 'CANNOT_REVIEW_OWN') {
          userMsg = 'Không thể tự duyệt ca của mình.';
        } else if (code === 'VALIDATION_ERROR') {
          userMsg = 'Thiếu hoặc sai toạ độ. Kiểm tra lại quyền định vị.';
        } else if (code === 'ATTENDANCE_SHIFT_LIMIT') {
          userMsg = 'Một ngày tối đa 6 ca.';
        }

        setErrorMessage(userMsg);
        toast.error(userMsg);
      }
    },
    [selectedItem, coords, isSubmitting, distanceToOffice, checkInMutation, onOpenChange, onSuccess],
  );

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-lg max-h-[90vh] flex flex-col">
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
                  {shiftOptions?.kind === 'TECHNICIAN'
                    ? 'Chọn ca thợ được phân công hôm nay để vào ca.'
                    : 'Chọn ca làm việc và xác nhận vị trí định vị.'}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <DialogBody className="space-y-3.5 py-2 overflow-y-auto flex-1">
            {errorMessage && (
              <div className="p-3 rounded-lg border border-destructive/30 bg-destructive/10 text-destructive text-xs leading-relaxed flex items-start gap-2">
                <AlertCircle className="size-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* GPS Map & Status */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-foreground flex items-center gap-1.5">
                  <MapPin className="size-3.5 text-primary" />
                  Vị trí của bạn:
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="gap-1 h-6 text-xs text-muted-foreground"
                  onClick={() => obtainPosition()}
                  disabled={isLocating}
                >
                  <RefreshCw className={`size-3 ${isLocating ? 'animate-spin' : ''}`} />
                  <span>{isLocating ? 'Đang định vị...' : 'Lấy lại vị trí'}</span>
                </Button>
              </div>

              {geoError ? (
                <div className="p-3 rounded-lg border border-destructive/30 bg-destructive/10 text-destructive text-xs space-y-1">
                  <div className="font-medium flex items-center gap-1.5">
                    <AlertCircle className="size-4 shrink-0" />
                    <span>Cần bật định vị để chấm công</span>
                  </div>
                  <p className="text-[11px] text-destructive/90">{geoError}</p>
                </div>
              ) : isLocating ? (
                <div className="h-40 rounded-lg border border-border bg-muted/30 flex flex-col items-center justify-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="size-5 animate-spin text-primary" />
                  <span>Đang lấy toạ độ GPS chính xác...</span>
                </div>
              ) : coords ? (
                <div className="space-y-2">
                  <AttendanceMap
                    userLocation={coords}
                    officeArea={shiftOptions?.requiresOfficeArea ? shiftOptions.officeArea : null}
                    className="h-44 w-full rounded-lg border border-border"
                  />
                  {isOutsideOffice && shiftOptions?.officeArea && (
                    <div className="p-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300 text-xs flex items-start gap-2">
                      <AlertCircle className="size-4 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-medium">Cảnh báo: Ngoài bán kính văn phòng!</span>
                        <p className="text-[11px] mt-0.5">
                          Bạn đang cách văn phòng ~{distanceToOffice}m (bán kính cho phép{' '}
                          {shiftOptions.officeArea.radiusM}m). Khi xác nhận, bạn sẽ cần nhập lý do
                          giải trình.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="h-32 rounded-lg border border-border bg-muted/20 flex flex-col items-center justify-center gap-2 text-xs text-muted-foreground">
                  <MapPin className="size-5 text-muted-foreground/50" />
                  <span>Chưa có toạ độ vị trí. Bấm "Lấy lại vị trí" để bắt đầu.</span>
                </div>
              )}
            </div>

            {/* Shift List Selection */}
            <div className="space-y-2 pt-1">
              <span className="text-xs font-semibold text-foreground">
                Chọn ca làm việc hôm nay:
              </span>

              {isLoadingOptions ? (
                <div className="flex items-center justify-center py-6 text-muted-foreground gap-2 text-xs">
                  <Loader2 className="size-4 animate-spin text-primary" />
                  <span>Đang tải danh sách ca...</span>
                </div>
              ) : items.length === 0 ? (
                <div className="p-4 text-center rounded-lg border border-border bg-muted/20 text-xs text-muted-foreground">
                  {shiftOptions?.kind === 'TECHNICIAN'
                    ? 'Hôm nay bạn chưa được xếp ca. Liên hệ điều phối.'
                    : 'Chưa có ca làm việc. Liên hệ quản lý tạo ca.'}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-2 max-h-56 overflow-y-auto pe-1">
                  {items.map((item) => {
                    const key =
                      item.type === 'CATALOG'
                        ? `CATALOG_${item.shiftId}`
                        : `TECH_${item.technicianShiftId}`;
                    const isSelected = selectedKey === key;
                    const isDisabled = item.alreadyRecorded;

                    return (
                      <div
                        key={key}
                        onClick={() => {
                          if (!isDisabled) setSelectedKey(key);
                        }}
                        className={`p-3 rounded-lg border transition-all flex items-center justify-between gap-3 ${
                          isDisabled
                            ? 'opacity-60 bg-muted/30 border-dashed cursor-not-allowed'
                            : isSelected
                            ? 'border-primary bg-primary/5 ring-1 ring-primary cursor-pointer'
                            : 'border-border bg-card hover:bg-muted/40 cursor-pointer'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`size-4 rounded-full border flex items-center justify-center shrink-0 ${
                              isDisabled
                                ? 'border-muted-foreground/30 bg-muted'
                                : isSelected
                                ? 'border-primary bg-primary text-primary-foreground'
                                : 'border-muted-foreground/40'
                            }`}
                          >
                            {isSelected && <div className="size-1.5 rounded-full bg-primary-foreground" />}
                          </div>

                          <div className="flex flex-col min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-semibold text-xs text-foreground truncate">
                                {item.name}
                              </span>
                              <Badge
                                variant="outline"
                                size="xs"
                                className="font-mono text-[10px]"
                              >
                                {item.code}
                              </Badge>
                            </div>
                            <span className="text-[11px] text-muted-foreground font-mono flex items-center gap-1">
                              <Clock className="size-3 text-muted-foreground/70" />
                              {formatShiftTime(item.startTime)} → {formatShiftTime(item.endTime)}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {isDisabled ? (
                            <Badge
                              variant="secondary"
                              size="xs"
                              className="text-[10px] bg-muted text-muted-foreground"
                            >
                              Đã chấm
                            </Badge>
                          ) : (
                            (() => {
                              const period = getShiftPeriod(item);
                              const PeriodIcon = period.icon;
                              return (
                                <Badge
                                  variant="outline"
                                  size="xs"
                                  className={`text-[10px] gap-1 ${period.className}`}
                                >
                                  <PeriodIcon className={`size-2.5 ${period.iconClassName}`} />
                                  <span>{period.label}</span>
                                </Badge>
                              );
                            })()
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </DialogBody>

          <DialogFooter className="flex items-center justify-end gap-2 pt-2 border-t border-border">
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
              onClick={() => submitCheckIn()}
              disabled={
                !selectedKey ||
                !coords ||
                isLocating ||
                isSubmitting ||
                items.length === 0 ||
                selectedItem?.alreadyRecorded
              }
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

      {/* Note dialog for Outside Office Area (409) */}
      <ClockNoteDialog
        open={noteDialogOpen}
        onOpenChange={setNoteDialogOpen}
        title="Ghi chú vào ca ngoài văn phòng"
        description="Bạn đang ở ngoài khu vực văn phòng. Vui lòng cung cấp lý do để quản lý xét duyệt."
        warningMessage={outsideWarning}
        onSubmit={(note) => submitCheckIn(note)}
        isLoading={isSubmitting}
      />
    </>
  );
}
