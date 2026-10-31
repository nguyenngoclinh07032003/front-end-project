import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-picker';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import {
  AlertTriangle,
  CalendarPlus,
  Check,
  CheckCheck,
  Layers,
  Loader2,
  User,
  UserCheck,
} from 'lucide-react';
import { useApiQuery } from '@/hooks/use-api-query';
import { queryKeys } from '@/lib/query-keys';
import { Shift, formatShiftDuration, formatShiftTime } from '@/pages/attendance_record/shifts';
import { useShifts } from '@/pages/attendance_record/shifts/api';
import { useInvalidateAttendance, useRecordAttendance } from '../api';
import { recordAttendanceSchema } from '../schemas';
import {
  BulkExecutionProgress,
  BulkTaskItem,
  UserOption,
} from './attendance-bulk-types';
import {
  fetchExistingAttendanceForMonths,
  formatLocalDateStr,
  getDatesRange,
  getUniqueMonthsYears,
  runBulkAttendanceTasks,
} from './attendance-bulk-utils';
import { AttendanceBulkForm } from './attendance-bulk-form';
import { AttendanceBulkResults } from './attendance-bulk-results';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultUserId?: number | null;
  defaultDate?: string | null;
  onSuccess?: () => void;
}

export function AttendanceRecordDialog({
  open,
  onOpenChange,
  defaultUserId,
  defaultDate,
  onSuccess,
}: Props) {
  const recordMutation = useRecordAttendance();
  const invalidateAttendance = useInvalidateAttendance();
  // Tabs: 'single' (Một nhân viên) vs 'bulk' (Nhập hàng loạt)
  const [activeTab, setActiveTab] = useState<'single' | 'bulk'>('single');

  // Single form states
  const [userId, setUserId] = useState<string>('');
  const [workDate, setWorkDate] = useState<string>('');
  const [selectedShiftIds, setSelectedShiftIds] = useState<number[]>([]);
  const [note, setNote] = useState<string>('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const isSubmittingSingle = recordMutation.isPending;

  // Bulk execution states
  const [bulkMode, setBulkMode] = useState<'form' | 'executing' | 'results'>('form');
  const [bulkTasks, setBulkTasks] = useState<BulkTaskItem[]>([]);
  const [bulkProgress, setBulkProgress] = useState<BulkExecutionProgress>({
    total: 0,
    completed: 0,
    running: 0,
    success: 0,
    skipped: 0,
    error: 0,
    isRunning: false,
    isFinished: false,
    isCancelled: false,
  });
  const [isPreparingBulk, setIsPreparingBulk] = useState(false);
  const isCancelledRef = useRef(false);

  // Day Off Alert Confirmation state
  const [pendingBulkConfig, setPendingBulkConfig] = useState<any>(null);
  const [dayOffConfirmCount, setDayOffConfirmCount] = useState<number | null>(null);

  // Fetch employees list adhering strictly to UserQueryDto whitelist
  const { data: usersData } = useApiQuery<any>(
    queryKeys.users.list({ scope: 'attendance-select', limit: 100, employmentStatus: 'active' }),
    '/users',
    {
      params: { limit: 100, employmentStatus: 'active' },
      staleTime: 5 * 60 * 1000,
      enabled: open,
    },
  );

  // Safely extract users array
  const users: UserOption[] = useMemo(() => {
    if (Array.isArray(usersData)) return usersData;
    return usersData?.items || usersData?.data || [];
  }, [usersData]);

  // Fetch active shifts list
  const { data: allShifts = [] as Shift[], isLoading: isLoadingShifts } = useShifts({
    enabled: open,
    staleTime: 60 * 1000,
  });
  const activeShifts = allShifts.filter((s) => s.isActive);

  // Reset or initialize values when dialog opens
  useEffect(() => {
    if (open) {
      const localTodayStr = formatLocalDateStr(new Date());

      setUserId(defaultUserId ? String(defaultUserId) : '');
      setWorkDate(defaultDate || localTodayStr);
      setSelectedShiftIds([]);
      setNote('');
      setFieldErrors({});

      // Reset bulk state
      setBulkMode('form');
      setBulkTasks([]);
      setPendingBulkConfig(null);
      setDayOffConfirmCount(null);
      isCancelledRef.current = false;
      setBulkProgress({
        total: 0,
        completed: 0,
        running: 0,
        success: 0,
        skipped: 0,
        error: 0,
        isRunning: false,
        isFinished: false,
        isCancelled: false,
      });

      // Default to single if preset from cell or toolbar
      setActiveTab('single');
    }
  }, [open, defaultUserId, defaultDate]);

  // Single tab shift toggle
  const toggleSingleShift = (shiftId: number) => {
    setSelectedShiftIds((prev) => {
      if (prev.includes(shiftId)) {
        return prev.filter((id) => id !== shiftId);
      }
      if (prev.length >= 6) {
        toast.warning('Tối đa 6 ca làm việc trong 1 ngày');
        return prev;
      }
      return [...prev, shiftId];
    });
    if (fieldErrors.shiftIds) {
      setFieldErrors((prev) => ({ ...prev, shiftIds: '' }));
    }
  };

  // Submit Single Employee Attendance
  const handleSubmitSingle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingSingle) return;

    setFieldErrors({});

    const valResult = recordAttendanceSchema.safeParse({
      userId: Number(userId),
      workDate,
      shiftIds: selectedShiftIds,
      note: note.trim() || undefined,
    });

    if (!valResult.success) {
      const errs: Record<string, string> = {};
      for (const issue of valResult.error.issues) {
        const field = issue.path[0] as string;
        if (!errs[field]) errs[field] = issue.message;
      }
      setFieldErrors(errs);
      return;
    }

    try {
      await recordMutation.mutateAsync({
        userId: Number(userId),
        workDate,
        shiftIds: selectedShiftIds,
        note: note.trim() || undefined,
      });

      toast.success('Đã ghi nhận ca làm việc (đang chờ duyệt).');
      onOpenChange(false);
      onSuccess?.();
    } catch (error: any) {
      const respData = error?.response?.data;
      const code = respData?.code;

      if (code === 'USER_INACTIVE') {
        toast.error('Tài khoản nhân viên này đang bị khóa.');
      } else if (code === 'SHIFT_NOT_USABLE') {
        toast.error('Có ca làm việc không tồn tại hoặc đã bị tắt.');
      } else if (code === 'ATTENDANCE_SHIFT_DUPLICATE') {
        toast.error('Ca làm việc này đã được ghi nhận cho nhân viên trong ngày đã chọn.');
      } else if (code === 'ATTENDANCE_LOCKED') {
        toast.error('Ngày này đã chốt sổ lương, không thể ghi nhận công mới.');
      } else if (code === 'USER_NOT_IN_ATTENDANCE') {
        toast.error('Nhân viên không thuộc diện chấm công theo ca.');
      } else {
        toast.error(respData?.message || 'Có lỗi xảy ra khi nhập công hộ.');
      }
    }
  };

  // Start Matrix Bulk Attendance Process
  const handleStartBulk = async (config: {
    matrix: Record<string, number[]>;
    startDate: string;
    endDate: string;
    note?: string;
  }) => {
    setIsPreparingBulk(true);

    try {
      const dates = getDatesRange(config.startDate, config.endDate);
      const monthsYears = getUniqueMonthsYears(dates);
      const existingAttendanceMap = await fetchExistingAttendanceForMonths(monthsYears);

      // Check if any of the configured matrix cells fall on Day Off
      let dayOffCount = 0;
      for (const [cellKey, shiftIds] of Object.entries(config.matrix)) {
        if (!shiftIds || shiftIds.length === 0) continue;
        const existingDay = existingAttendanceMap.get(cellKey);
        if (existingDay?.isDayOff) {
          dayOffCount++;
        }
      }

      if (dayOffCount > 0 && dayOffConfirmCount === null) {
        setPendingBulkConfig(config);
        setDayOffConfirmCount(dayOffCount);
        setIsPreparingBulk(false);
        return;
      }

      // Build task items from matrix cells
      const userMap = new Map(users.map((u) => [u.id, u]));
      const shiftMap = new Map(activeShifts.map((s) => [s.id, s.name]));

      const tasks: BulkTaskItem[] = [];

      for (const [cellKey, shiftIds] of Object.entries(config.matrix)) {
        if (!shiftIds || shiftIds.length === 0) continue;

        const [userIdStr, dateStr] = cellKey.split('_');
        const userIdNum = Number(userIdStr);
        const userObj = userMap.get(userIdNum);
        const userName = userObj?.fullName || `Nhân viên #${userIdNum}`;
        const userCode = userObj?.employeeCode;

        const existingDay = existingAttendanceMap.get(cellKey);

        // Check if day is locked
        if (existingDay?.isLocked) {
          tasks.push({
            id: cellKey,
            userId: userIdNum,
            userName,
            userCode,
            date: dateStr,
            shiftIds,
            shiftNames: shiftIds.map((id) => shiftMap.get(id) || `Ca #${id}`),
            note: config.note,
            status: 'skipped',
            skipReason: 'Ngày đã chốt sổ lương',
          });
          continue;
        }

        // Filter out already recorded shifts to prevent duplicate errors
        const existingShiftIds = new Set(
          (existingDay?.shifts || []).map((s) => s.shiftId),
        );
        const availableShiftIds = shiftIds.filter((id) => !existingShiftIds.has(id));

        if (availableShiftIds.length === 0) {
          tasks.push({
            id: cellKey,
            userId: userIdNum,
            userName,
            userCode,
            date: dateStr,
            shiftIds,
            shiftNames: shiftIds.map((id) => shiftMap.get(id) || `Ca #${id}`),
            note: config.note,
            status: 'skipped',
            skipReason: 'Ca làm việc đã được ghi nhận trước đó',
          });
          continue;
        }

        tasks.push({
          id: cellKey,
          userId: userIdNum,
          userName,
          userCode,
          date: dateStr,
          shiftIds: availableShiftIds,
          shiftNames: availableShiftIds.map((id) => shiftMap.get(id) || `Ca #${id}`),
          note: config.note,
          status: 'pending',
        });
      }

      setBulkTasks(tasks);
      setBulkMode('executing');
      isCancelledRef.current = false;

      // Run worker pool with safe concurrency (2) and pacing delay
      await runBulkAttendanceTasks({
        tasks,
        concurrencyLimit: 2,
        pacingDelayMs: 180,
        onProgress: (p) => setBulkProgress({ ...p }),
        checkCancelled: () => isCancelledRef.current,
      });

      setBulkMode('results');
    } catch (err) {
      console.error('Error starting bulk attendance:', err);
      toast.error('Có lỗi xảy ra khi chuẩn bị dữ liệu ghi nhận.');
    } finally {
      setIsPreparingBulk(false);
      setPendingBulkConfig(null);
      setDayOffConfirmCount(null);
    }
  };

  // Retry Failed Tasks
  const handleRetryErrors = async () => {
    isCancelledRef.current = false;
    setBulkMode('executing');

    const updatedTasks = bulkTasks.map((t) => {
      if (t.status === 'error') {
        return {
          ...t,
          status: 'pending' as const,
          errorMessage: undefined,
        };
      }
      return t;
    });

    setBulkTasks(updatedTasks);

    await runBulkAttendanceTasks({
      tasks: updatedTasks,
      concurrencyLimit: 2,
      pacingDelayMs: 200,
      onProgress: (p) => setBulkProgress({ ...p }),
      checkCancelled: () => isCancelledRef.current,
    });

    setBulkMode('results');
  };

  // Close and refetch
  const handleBulkClose = async () => {
    if (bulkProgress.success > 0) {
      await invalidateAttendance();
      onSuccess?.();
    }
    onOpenChange(false);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && bulkProgress.isRunning) {
      toast.warning('Đang trong quá trình ghi nhận hàng loạt. Vui lòng bấm Dừng lại trước khi đóng.');
      return;
    }
    onOpenChange(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className={`transition-all duration-200 max-h-[90vh] flex flex-col ${
          activeTab === 'bulk' ? 'max-w-5xl' : 'max-w-lg'
        }`}
        showCloseButton={!bulkProgress.isRunning}
        onInteractOutside={(e) => {
          if (bulkProgress.isRunning) e.preventDefault();
        }}
        onEscapeKeyDown={(e) => {
          if (bulkProgress.isRunning) e.preventDefault();
        }}
      >
        <DialogHeader className="pb-3 border-b border-border shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="size-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <CalendarPlus className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-base font-semibold text-foreground">
                Quản lý nhập công hộ
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Nhập ca làm việc trực tiếp cho nhân viên (Quyền <code>attendance:manage</code>).
              </DialogDescription>
            </div>
          </div>

          {/* Navigation Tabs (Only when not executing) */}
          {!bulkProgress.isRunning && bulkMode === 'form' && (
            <Tabs
              value={activeTab}
              onValueChange={(val) => setActiveTab(val as 'single' | 'bulk')}
              className="w-full pt-2"
            >
              <TabsList className="grid grid-cols-2 h-9 w-full">
                <TabsTrigger value="single" className="text-xs gap-1.5">
                  <User className="size-3.5" />
                  <span>Một nhân viên</span>
                </TabsTrigger>
                <TabsTrigger value="bulk" className="text-xs gap-1.5">
                  <Layers className="size-3.5" />
                  <span>Ma trận phân ca nhiều ngày</span>
                </TabsTrigger>
              </TabsList>
            </Tabs>
          )}
        </DialogHeader>

        {/* Tab 1: Một nhân viên (Giữ nguyên form gốc) */}
        {activeTab === 'single' && (
          <form onSubmit={handleSubmitSingle} className="flex flex-col flex-1 min-h-0">
            <DialogBody className="space-y-4 py-3 flex-1 overflow-y-auto min-h-0">
              {/* Nhân viên & Ngày làm việc */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Nhân viên */}
                <div className="flex flex-col gap-1.5">
                  <Label className="text-xs font-semibold">
                    Nhân viên <span className="text-destructive">*</span>
                  </Label>
                  <Select value={userId} onValueChange={setUserId}>
                    <SelectTrigger
                      className={`h-9 text-xs ${
                        fieldErrors.userId ? 'border-destructive' : ''
                      }`}
                    >
                      <SelectValue placeholder="Chọn nhân viên" />
                    </SelectTrigger>
                    <SelectContent className="max-h-56">
                      {users.map((u) => (
                        <SelectItem key={u.id} value={String(u.id)}>
                          {u.fullName} {u.employeeCode ? `(${u.employeeCode})` : `@${u.username}`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {fieldErrors.userId && (
                    <span className="text-destructive text-[11px]">{fieldErrors.userId}</span>
                  )}
                </div>

                {/* Ngày làm việc */}
                <div className="flex flex-col gap-1.5">
                  <Label className="text-xs font-semibold">
                    Ngày làm việc <span className="text-destructive">*</span>
                  </Label>
                  <DatePicker
                    value={workDate}
                    onChange={setWorkDate}
                    invalid={!!fieldErrors.workDate}
                    className="h-9 text-xs"
                    disabled={isSubmittingSingle}
                  />
                  {fieldErrors.workDate && (
                    <span className="text-destructive text-[11px]">{fieldErrors.workDate}</span>
                  )}
                </div>
              </div>

              {/* Chọn các ca làm việc */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-semibold">
                    Chọn ca làm việc <span className="text-destructive">*</span>
                  </Label>
                  <span className="text-[11px] text-muted-foreground">
                    Đã chọn: <strong>{selectedShiftIds.length}</strong> / 6 ca
                  </span>
                </div>

                {isLoadingShifts ? (
                  <div className="flex items-center justify-center py-6 text-muted-foreground text-xs gap-2">
                    <Loader2 className="size-4 animate-spin text-primary" />
                    <span>Đang tải ca...</span>
                  </div>
                ) : activeShifts.length === 0 ? (
                  <div className="p-3 text-xs text-muted-foreground rounded-lg border border-border">
                    Không có ca làm việc nào đang hoạt động.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pe-1">
                    {activeShifts.map((s) => {
                      const isSelected = selectedShiftIds.includes(s.id);
                      return (
                        <div
                          key={s.id}
                          onClick={() => toggleSingleShift(s.id)}
                          className={`p-2.5 rounded-lg border text-xs cursor-pointer transition-all flex items-center justify-between gap-2 ${
                            isSelected
                              ? 'border-primary bg-primary/5 ring-1 ring-primary'
                              : 'border-border bg-card hover:bg-muted/40'
                          }`}
                        >
                          <div className="flex flex-col min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-semibold text-foreground truncate">
                                {s.name}
                              </span>
                              <Badge variant="outline" size="xs" className="font-mono text-[9px]">
                                {s.code}
                              </Badge>
                            </div>
                            <span className="text-[10px] text-muted-foreground font-mono">
                              {formatShiftTime(s.startTime)} → {formatShiftTime(s.endTime)} (
                              {formatShiftDuration(s.durationMinutes)})
                            </span>
                          </div>

                          <div
                            className={`size-4.5 rounded border flex items-center justify-center shrink-0 ${
                              isSelected
                                ? 'bg-primary border-primary text-primary-foreground'
                                : 'border-muted-foreground/40'
                            }`}
                          >
                            {isSelected && <Check className="size-3" />}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
                {fieldErrors.shiftIds && (
                  <span className="text-destructive text-[11px]">{fieldErrors.shiftIds}</span>
                )}
              </div>

              {/* Ghi chú */}
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs font-semibold flex items-center justify-between">
                  <span>Ghi chú công việc</span>
                  <span className="text-[10px] text-muted-foreground font-normal">(Tùy chọn)</span>
                </Label>
                <Textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="VD: Làm bù ca chủ nhật, công tác đột xuất..."
                  rows={2}
                  maxLength={1000}
                  className="text-xs resize-none"
                  disabled={isSubmittingSingle}
                />
              </div>
            </DialogBody>

            <DialogFooter className="flex items-center justify-end gap-2 pt-3 border-t border-border shrink-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onOpenChange(false)}
                disabled={isSubmittingSingle}
                className="text-xs"
              >
                Hủy
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={!userId || selectedShiftIds.length === 0 || isSubmittingSingle}
                className="gap-1.5 text-xs shadow-xs"
              >
                {isSubmittingSingle ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" />
                    <span>Đang ghi nhận...</span>
                  </>
                ) : (
                  <>
                    <UserCheck className="size-3.5" />
                    <span>Lưu chấm công</span>
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        )}

        {/* Tab 2: Ma trận phân ca nhiều ngày */}
        {activeTab === 'bulk' && (
          <DialogBody className="py-2 flex-1 min-h-0 flex flex-col">
            {/* Day Off Confirmation Prompt */}
            {dayOffConfirmCount !== null && pendingBulkConfig && (
              <div className="p-4 my-2 rounded-xl border border-amber-500/30 bg-amber-500/10 space-y-3">
                <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-semibold text-xs">
                  <AlertTriangle className="size-4 shrink-0" />
                  <span>Cảnh báo ngày đánh dấu nghỉ (Day Off)</span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Có <strong>{dayOffConfirmCount} lượt ngày</strong> trong bảng ma trận đang được
                  đánh dấu nghỉ. Backend vẫn cho phép ghi nhận công hộ cho các ngày này. Bạn có chắc
                  chắn muốn tiếp tục ghi nhận?
                </p>
                <div className="flex items-center justify-end gap-2 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setDayOffConfirmCount(null);
                      setPendingBulkConfig(null);
                    }}
                    className="text-xs"
                  >
                    Hủy bỏ
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      const cfg = pendingBulkConfig;
                      setDayOffConfirmCount(null);
                      setPendingBulkConfig(null);
                      handleStartBulk(cfg);
                    }}
                    className="gap-1.5 text-xs bg-amber-600 hover:bg-amber-700 text-white"
                  >
                    <CheckCheck className="size-3.5" />
                    <span>Vẫn tiếp tục ghi</span>
                  </Button>
                </div>
              </div>
            )}

            {/* Matrix Bulk Form */}
            {bulkMode === 'form' && dayOffConfirmCount === null && (
              <AttendanceBulkForm
                users={users}
                activeShifts={activeShifts}
                isLoadingShifts={isLoadingShifts}
                onStartBulk={handleStartBulk}
                onCancel={() => onOpenChange(false)}
                isPreparing={isPreparingBulk}
              />
            )}

            {/* Executing / Results Screen */}
            {(bulkMode === 'executing' || bulkMode === 'results') && (
              <AttendanceBulkResults
                tasks={bulkTasks}
                progress={bulkProgress}
                onStop={() => {
                  isCancelledRef.current = true;
                  toast.info('Đang dừng các request tiếp theo...');
                }}
                onRetryErrors={handleRetryErrors}
                onClose={handleBulkClose}
              />
            )}
          </DialogBody>
        )}
      </DialogContent>
    </Dialog>
  );
}
