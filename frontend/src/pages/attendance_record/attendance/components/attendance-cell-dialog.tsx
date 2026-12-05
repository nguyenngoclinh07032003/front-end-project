import { useState } from 'react';
import { extractApiErrorMessage } from '@/lib/api-error';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Lock,
  MapPin,
  MessageSquare,
  Plus,
  Trash2,
  User,
  XCircle,
} from 'lucide-react';
import { AttendanceDay, DayShift, formatCheckedInTime } from '../types';
import { AttendanceRejectDialog } from './attendance-reject-dialog';
import { AttendanceMap } from './attendance-map';
import {
  useApproveShift,
  useRemoveAttendanceShift,
  useUpdateAttendanceDay,
} from '../api';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  dayData?: AttendanceDay | null;
  dateStr: string;
  userName: string;
  userId: number;
  canManage: boolean;
  canApprove: boolean;
  onSuccess?: () => void;
  onOpenAddShift?: () => void;
}

export function AttendanceCellDialog({
  open,
  onOpenChange,
  dayData,
  dateStr,
  userName,
  userId: _userId,
  canManage,
  canApprove,
  onSuccess,
  onOpenAddShift,
}: Props) {
  const updateDayMutation = useUpdateAttendanceDay();
  const approveMutation = useApproveShift();
  const removeShiftMutation = useRemoveAttendanceShift();

  const [rejectTarget, setRejectTarget] = useState<any | null>(null);
  const [mapLocationTarget, setMapLocationTarget] = useState<{
    latitude: number;
    longitude: number;
    accuracy?: number | null;
    shiftName: string;
  } | null>(null);

  const isUpdatingDay = updateDayMutation.isPending;
  const [isDayOff, setIsDayOff] = useState(dayData?.isDayOff ?? false);
  const [note, setNote] = useState(dayData?.note ?? '');

  const isLocked = Boolean(dayData?.isLocked);
  const shifts = dayData?.shifts || [];

  // Update note & dayOff via PATCH /attendance/:id
  const handleSaveDaySettings = async () => {
    if (!dayData?.attendanceId || isLocked || isUpdatingDay) return;

    try {
      await updateDayMutation.mutateAsync({
        id: dayData.attendanceId,
        dto: {
          isDayOff,
          note: note.trim() || undefined,
        },
      });
      toast.success('Đã cập nhật trạng thái ngày làm việc.');
      onSuccess?.();
    } catch (err: unknown) {
      toast.error(extractApiErrorMessage(err, 'Có lỗi xảy ra khi lưu thông tin ngày.'));
    }
  };

  // Quick Approve: POST /attendance/:id/shifts/:entryId/approve
  const handleApproveShift = async (shift: DayShift) => {
    if (!dayData?.attendanceId || isLocked) return;

    try {
      const entryId = shift.entryId ?? shift.shiftId!;
      await approveMutation.mutateAsync({
        attendanceId: dayData.attendanceId,
        entryId,
      });
      toast.success(`Đã duyệt ca "${shift.shiftName}".`);
      onSuccess?.();
    } catch (err: unknown) {
      toast.error(extractApiErrorMessage(err, 'Có lỗi xảy ra khi duyệt ca.'));
    }
  };

  // Remove shift: DELETE /attendance/:id/shifts/:entryId
  const handleDeleteShift = async (shift: DayShift) => {
    if (!dayData?.attendanceId || isLocked) return;

    try {
      const entryId = shift.entryId ?? shift.shiftId!;
      await removeShiftMutation.mutateAsync({
        attendanceId: dayData.attendanceId,
        entryId,
      });
      toast.success(`Đã gỡ ca "${shift.shiftName}".`);
      onSuccess?.();
    } catch (err: unknown) {
      toast.error(extractApiErrorMessage(err, 'Có lỗi xảy ra khi gỡ ca.'));
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-lg max-h-[90vh] flex flex-col">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="size-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <Calendar className="size-5" />
                </div>
                <div>
                  <DialogTitle className="text-base font-semibold text-foreground">
                    Chi tiết công: {userName}
                  </DialogTitle>
                  <DialogDescription className="text-xs text-muted-foreground font-mono">
                    Ngày: {dateStr}
                  </DialogDescription>
                </div>
              </div>

              {isLocked && (
                <Badge
                  variant="outline"
                  size="sm"
                  className="gap-1 border-amber-500/40 text-amber-700 dark:text-amber-300 bg-amber-500/10"
                >
                  <Lock className="size-3 text-amber-500" />
                  <span>Đã khoá</span>
                </Badge>
              )}
            </div>
          </DialogHeader>

          <DialogBody className="space-y-4 py-3 text-xs overflow-y-auto flex-1">
            {/* Locked Warning */}
            {isLocked && (
              <div className="p-3 rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-200 text-xs flex items-center gap-2">
                <Lock className="size-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>
                  Ngày làm việc này đã được chốt sổ. Mọi thao tác ghi hoặc thay đổi quyết định đều bị
                  khoá.
                </span>
              </div>
            )}

            {/* Shifts on this day */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-foreground text-xs">
                  Danh sách ca làm việc ({shifts.length}):
                </span>
                {canManage && !isLocked && onOpenAddShift && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs gap-1"
                    onClick={() => {
                      onOpenChange(false);
                      onOpenAddShift();
                    }}
                  >
                    <Plus className="size-3.5" />
                    <span>Thêm ca</span>
                  </Button>
                )}
              </div>

              {shifts.length === 0 ? (
                <div className="p-4 rounded-lg border border-dashed border-border text-center text-muted-foreground text-xs">
                  {dayData?.isDayOff ? (
                    <span className="text-amber-600 font-medium">
                      Ngày này được đánh dấu là ngày nghỉ.
                    </span>
                  ) : (
                    <span>Không có ca làm việc nào được ghi nhận trong ngày này.</span>
                  )}
                </div>
              ) : (
                <div className="space-y-2.5">
                  {shifts.map((shift) => {
                    const entryId = shift.entryId ?? shift.shiftId!;
                    const hasCheckIn = !!shift.checkIn;
                    const isOutside = Boolean(shift.checkIn?.outsideOfficeArea);

                    return (
                      <div
                        key={entryId}
                        className="p-3 rounded-lg border border-border bg-card space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex flex-col gap-0.5 min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-semibold text-foreground text-xs">
                                {shift.shiftName}
                              </span>
                              <Badge
                                variant="outline"
                                size="xs"
                                className="font-mono text-[10px]"
                              >
                                {shift.shiftCode}
                              </Badge>

                              {/* Outside Office Area Badge */}
                              {isOutside && (
                                <Badge
                                  variant="outline"
                                  size="xs"
                                  className="text-[10px] bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/40"
                                >
                                  Ngoài văn phòng
                                </Badge>
                              )}

                              {/* Status badge */}
                              {shift.status === 'approved' ? (
                                <Badge
                                  variant="secondary"
                                  size="xs"
                                  className="text-[10px] bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20"
                                >
                                  Đã duyệt
                                </Badge>
                              ) : shift.status === 'rejected' ? (
                                <Badge
                                  variant="destructive"
                                  size="xs"
                                  className="text-[10px]"
                                >
                                  Đã từ chối
                                </Badge>
                              ) : (
                                <Badge
                                  variant="outline"
                                  size="xs"
                                  className="text-[10px] border-amber-500/40 text-amber-700 dark:text-amber-300 bg-amber-500/10"
                                >
                                  Chờ duyệt
                                </Badge>
                              )}
                            </div>

                            <span className="text-[11px] text-muted-foreground font-mono">
                              Khung giờ: {shift.startTime} → {shift.endTime}
                            </span>
                          </div>

                          {/* Action Buttons for this shift */}
                          {!isLocked && (
                            <div className="flex items-center gap-1 shrink-0">
                              {/* Approve Button */}
                              {canApprove && shift.status !== 'approved' && (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  className="h-7 text-xs gap-1 border-emerald-500/40 text-emerald-700 hover:bg-emerald-500/15"
                                  onClick={() => handleApproveShift(shift)}
                                  title="Duyệt ca này"
                                >
                                  <CheckCircle2 className="size-3.5 text-emerald-600" />
                                  <span>Duyệt</span>
                                </Button>
                              )}

                              {/* Reject Button */}
                              {canApprove && shift.status !== 'rejected' && (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  className="h-7 text-xs gap-1 border-destructive/40 text-destructive hover:bg-destructive/10"
                                  onClick={() =>
                                    setRejectTarget({
                                      attendanceId: dayData!.attendanceId,
                                      entryId,
                                      shiftId: shift.shiftId ?? undefined,
                                      shiftName: shift.shiftName,
                                      shiftCode: shift.shiftCode,
                                      employeeName: userName,
                                      date: dateStr,
                                    })
                                  }
                                  title="Từ chối ca này"
                                >
                                  <XCircle className="size-3.5" />
                                  <span>Từ chối</span>
                                </Button>
                              )}

                              {/* Remove Shift Button (canManage) */}
                              {canManage && (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="size-7 p-0 text-muted-foreground hover:text-destructive"
                                  onClick={() => handleDeleteShift(shift)}
                                  title="Gỡ ca khỏi ngày này"
                                >
                                  <Trash2 className="size-3.5" />
                                </Button>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Shift details info */}
                        <div className="pt-1.5 border-t border-border/50 grid grid-cols-2 gap-2 text-[11px] text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Clock className="size-3 text-muted-foreground/70" />
                            <span>Giờ vào:</span>
                            <strong className="text-foreground font-mono">
                              {formatCheckedInTime(shift.checkedInAt)}
                            </strong>
                          </div>

                          <div className="flex items-center gap-1">
                            <User className="size-3 text-muted-foreground/70" />
                            <span>Hình thức:</span>
                            <span className="text-foreground font-medium">
                              {shift.source === 'manager'
                                ? 'Quản lý ghi nhận'
                                : 'Tự chấm công'}
                            </span>
                          </div>

                          {/* CheckIn GPS / distance details */}
                          {hasCheckIn && (
                            <div className="col-span-2 flex items-center justify-between gap-2 p-1.5 rounded bg-muted/40 border border-border/40">
                              <div className="flex items-center gap-1.5 truncate">
                                <MapPin className="size-3 text-primary shrink-0" />
                                <span>
                                  {shift.checkIn?.distanceM !== null &&
                                  shift.checkIn?.distanceM !== undefined
                                    ? `Cách VP: ~${shift.checkIn.distanceM}m`
                                    : 'Có toạ độ định vị'}
                                </span>
                              </div>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-6 text-[10px] text-primary gap-1"
                                onClick={() =>
                                  setMapLocationTarget({
                                    latitude: shift.checkIn!.latitude,
                                    longitude: shift.checkIn!.longitude,
                                    accuracy: shift.checkIn!.accuracyM,
                                    shiftName: shift.shiftName,
                                  })
                                }
                              >
                                <span>Xem vị trí</span>
                              </Button>
                            </div>
                          )}

                          {/* Employee Note */}
                          {shift.checkIn?.note && (
                            <div className="col-span-2 p-2 rounded bg-amber-500/10 border border-amber-500/20 text-amber-900 dark:text-amber-200 text-[11px] flex items-start gap-1.5">
                              <MessageSquare className="size-3.5 text-amber-600 shrink-0 mt-0.5" />
                              <div className="space-y-0.5">
                                <span className="font-semibold text-[10px] uppercase">
                                  Ghi chú giải trình:
                                </span>
                                <p className="italic">"{shift.checkIn.note}"</p>
                              </div>
                            </div>
                          )}

                          {shift.rejectReason && (
                            <div className="col-span-2 p-2 rounded bg-destructive/10 text-destructive text-[11px] flex items-start gap-1.5">
                              <AlertCircle className="size-3.5 shrink-0 mt-0.5" />
                              <span>Lý do từ chối: {shift.rejectReason}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Day level controls: Day Off & Note (canManage) */}
            {canManage && (
              <div className="p-3 rounded-lg border border-border bg-muted/20 space-y-3 pt-3">
                <span className="font-semibold text-foreground text-xs block">
                  Cấu hình ngày làm việc:
                </span>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="day-off-toggle" className="text-xs font-medium cursor-pointer">
                      Đánh dấu ngày nghỉ
                    </Label>
                    <p className="text-[11px] text-muted-foreground">
                      Nhân viên không phát sinh công trong ngày này.
                    </p>
                  </div>
                  <Switch
                    id="day-off-toggle"
                    checked={isDayOff}
                    onCheckedChange={setIsDayOff}
                    disabled={isLocked || isUpdatingDay}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="day-note" className="text-xs font-medium">
                    Ghi chú ngày
                  </Label>
                  <Textarea
                    id="day-note"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Ghi chú thêm về ngày làm việc này (nếu có)..."
                    className="text-xs resize-none"
                    rows={2}
                    maxLength={500}
                    disabled={isLocked || isUpdatingDay}
                  />
                </div>

                {!isLocked && (
                  <div className="flex justify-end pt-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="text-xs h-7"
                      onClick={handleSaveDaySettings}
                      disabled={isUpdatingDay}
                    >
                      {isUpdatingDay ? 'Đang lưu...' : 'Lưu ghi chú & ngày nghỉ'}
                    </Button>
                  </div>
                )}
              </div>
            )}
          </DialogBody>

          <DialogFooter className="flex items-center justify-end gap-2 border-t border-border pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
            >
              Đóng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Reason Dialog */}
      <AttendanceRejectDialog
        target={rejectTarget}
        open={Boolean(rejectTarget)}
        onOpenChange={(openVal) => {
          if (!openVal) setRejectTarget(null);
        }}
        onSuccess={() => {
          setRejectTarget(null);
          onSuccess?.();
        }}
      />

      {/* Map Location Viewer Dialog */}
      <Dialog
        open={Boolean(mapLocationTarget)}
        onOpenChange={(o) => {
          if (!o) setMapLocationTarget(null);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-sm font-semibold flex items-center gap-1.5">
              <MapPin className="size-4 text-primary" />
              <span>Vị trí vào ca: {mapLocationTarget?.shiftName}</span>
            </DialogTitle>
          </DialogHeader>
          <div className="py-2">
            {mapLocationTarget && (
              <AttendanceMap
                userLocation={{
                  latitude: mapLocationTarget.latitude,
                  longitude: mapLocationTarget.longitude,
                  accuracy: mapLocationTarget.accuracy ?? undefined,
                }}
                className="h-64 w-full rounded-lg border border-border"
              />
            )}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setMapLocationTarget(null)}
            >
              Đóng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
