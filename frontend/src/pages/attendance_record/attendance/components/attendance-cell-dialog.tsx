import { useState } from 'react';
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
  Plus,
  Trash2,
  User,
  XCircle,
} from 'lucide-react';
import { AttendanceDay, DayShift, formatCheckedInTime } from '../types';
import { AttendanceRejectDialog } from './attendance-reject-dialog';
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
  const isUpdatingDay = updateDayMutation.isPending;
  const [isDayOff, setIsDayOff] = useState(dayData?.isDayOff ?? false);
  const [note, setNote] = useState(dayData?.note ?? '');

  const isLocked = Boolean(dayData?.isLocked);
  const shifts = dayData?.shifts || [];

  // Update note & dayOff via PATCH /attendance/:id
  const handleSaveDaySettings = async () => {
    if (!dayData?.attendanceId || isLocked || isUpdatingDay) return;

    try {
      // PATCH /attendance/:id { isDayOff, note }
      await updateDayMutation.mutateAsync({
        id: dayData.attendanceId,
        dto: {
          isDayOff,
          note: note.trim() || undefined,
        },
      });
      toast.success('Đã cập nhật trạng thái ngày làm việc.');
      onSuccess?.();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Có lỗi xảy ra khi lưu thông tin ngày.');
    }
  };

  // Quick Approve: POST /attendance/:id/shifts/:shiftId/approve
  const handleApproveShift = async (shift: DayShift) => {
    if (!dayData?.attendanceId || isLocked) return;

    try {
      await approveMutation.mutateAsync({
        attendanceId: dayData.attendanceId,
        shiftId: shift.shiftId,
      });
      toast.success(`Đã duyệt ca "${shift.shiftName}".`);
      onSuccess?.();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Có lỗi xảy ra khi duyệt ca.');
    }
  };

  // Remove shift: DELETE /attendance/:id/shifts/:shiftId
  const handleDeleteShift = async (shift: DayShift) => {
    if (!dayData?.attendanceId || isLocked) return;

    try {
      await removeShiftMutation.mutateAsync({
        attendanceId: dayData.attendanceId,
        shiftId: shift.shiftId,
      });
      toast.success(`Đã gỡ ca "${shift.shiftName}".`);
      onSuccess?.();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Có lỗi xảy ra khi gỡ ca.');
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-lg">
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

          <DialogBody className="space-y-4 py-3 text-xs">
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
                    const isSelfApproval =
                      shift.recordedBy?.id &&
                      shift.approvedBy?.id &&
                      shift.recordedBy.id === shift.approvedBy.id;

                    return (
                      <div
                        key={shift.shiftId}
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

                              {isSelfApproval && (
                                <Badge
                                  variant="secondary"
                                  size="xs"
                                  className="text-[9px] bg-muted text-muted-foreground"
                                >
                                  Tự duyệt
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
                                      shiftId: shift.shiftId,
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
                        <div className="pt-1 border-t border-border/50 grid grid-cols-2 gap-2 text-[11px] text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Clock className="size-3 text-muted-foreground/70" />
                            <span>Giờ vào thực tế:</span>
                            <strong className="text-foreground font-mono">
                              {formatCheckedInTime(shift.checkedInAt)}
                            </strong>
                          </div>

                          <div className="flex items-center gap-1">
                            <User className="size-3 text-muted-foreground/70" />
                            <span>Hình thức:</span>
                            <span className="text-foreground">
                              {shift.source === 'self' ? 'Tự chấm công' : 'Quản lý nhập'}
                            </span>
                          </div>

                          {shift.rejectReason && (
                            <div className="col-span-2 p-2 rounded bg-destructive/10 text-destructive text-[11px] flex items-start gap-1.5">
                              <AlertCircle className="size-3.5 shrink-0 mt-0.5" />
                              <div>
                                <span className="font-semibold">Lý do từ chối: </span>
                                {shift.rejectReason}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Day Settings: isDayOff & Note (if dayData exists and user has canManage) */}
            {canManage && dayData && !isLocked && (
              <div className="p-3 rounded-lg border border-border bg-muted/20 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-foreground text-xs">
                    Cấu hình ngày & Ghi chú
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs"
                    onClick={handleSaveDaySettings}
                    disabled={isUpdatingDay}
                  >
                    {isUpdatingDay ? 'Đang lưu...' : 'Lưu ghi chú'}
                  </Button>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <div className="flex flex-col">
                    <Label htmlFor="dayoff-switch" className="text-xs font-medium cursor-pointer">
                      Đánh dấu ngày nghỉ
                    </Label>
                    <span className="text-[10px] text-muted-foreground">
                      Không tính vi phạm vắng mặt nếu nhân viên nghỉ ngày này
                    </span>
                  </div>
                  <Switch
                    id="dayoff-switch"
                    checked={isDayOff}
                    onCheckedChange={setIsDayOff}
                    disabled={isUpdatingDay}
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <Label className="text-[11px] text-muted-foreground">Ghi chú ngày</Label>
                  <Textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="VD: Nghỉ phép có lương, đi học tập huấn..."
                    rows={2}
                    maxLength={500}
                    className="text-xs resize-none"
                    disabled={isUpdatingDay}
                  />
                </div>
              </div>
            )}
          </DialogBody>

          <DialogFooter className="flex justify-end pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              Đóng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject reason dialog */}
      <AttendanceRejectDialog
        target={rejectTarget}
        open={Boolean(rejectTarget)}
        onOpenChange={(op) => !op && setRejectTarget(null)}
        onSuccess={() => {
          setRejectTarget(null);
          onSuccess?.();
        }}
      />
    </>
  );
}
