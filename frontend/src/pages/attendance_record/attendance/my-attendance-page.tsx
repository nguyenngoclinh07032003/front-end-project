import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '@/auth/context/auth-context';
import { PERMISSIONS } from '@/config/permissions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Clock,
  MapPin,
  Calendar,
  AlertCircle,
  CheckCircle2,
  LogIn,
  LogOut,
  RefreshCw,
  Building2,
  Wrench,
  ShieldAlert,
} from 'lucide-react';
import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
import {
  useTodayStatus,
  useMyAttendance,
  useClockIn,
  useClockOut,
} from './api';
import {
  ATTENDANCE_STATUS_MAP,
  APPROVAL_STATUS_MAP,
  getExceptionLabel,
  getShiftSourceLabel,
  formatVnTime,
  formatVnDateOnly,
  calculateHaversineDistance,
} from './labels';
import { ClockNoteDialog } from './components/clock-note-dialog';
import { AttendanceMap } from './components/attendance-map';
import type { AttendanceRecord } from '@/schemas/attendance.schemas';

function getVnTodayString(): string {
  return new Date().toLocaleDateString('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
  });
}

function getVnMonthStartString(): string {
  const today = getVnTodayString();
  const [year, month] = today.split('-');
  return `${year}-${month}-01`;
}

export function MyAttendancePage() {
  const { can } = useAuth();
  const canClock = can(PERMISSIONS.ATTENDANCE_CLOCK_OWN);

  // Date filters for attendance history (default month start to today)
  const [fromDate, setFromDate] = useState<string>(getVnMonthStartString);
  const [toDate, setToDate] = useState<string>(getVnTodayString);

  // Geolocation state
  const [userLocation, setUserLocation] = useState<{
    latitude: number;
    longitude: number;
    accuracy: number;
  } | null>(null);
  const [isLocating, setIsLocating] = useState(false);

  // Note dialog state (for 409 OUTSIDE_OFFICE_AREA or NO_SHIFT_NOW or unscheduled clock-in)
  const [noteDialogOpen, setNoteDialogOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<'in' | 'out' | null>(null);
  const [dialogWarning, setDialogWarning] = useState<string | undefined>();

  // Fetch today status
  const {
    data: todayStatus,
    isLoading: isTodayLoading,
    isError: isTodayError,
    refetch: refetchToday,
  } = useTodayStatus({
    refetchInterval: (query) => {
      // Refresh every 60 seconds if in an active shift
      return query.state.data?.open_record ? 60000 : false;
    },
    enabled: canClock,
  });

  // Fetch history records
  const {
    data: historyData,
    isLoading: isHistoryLoading,
    refetch: refetchHistory,
  } = useMyAttendance({ from: fromDate, to: toDate });

  // Clock in & out mutations
  const clockInMutation = useClockIn();
  const clockOutMutation = useClockOut();

  // Elapsed working time timer
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);

  useEffect(() => {
    if (!todayStatus?.open_record?.check_in?.at) {
      setElapsedSeconds(0);
      return;
    }

    const checkInTime = new Date(todayStatus.open_record.check_in.at).getTime();

    const updateTimer = () => {
      const now = Date.now();
      const diffSec = Math.max(0, Math.floor((now - checkInTime) / 1000));
      setElapsedSeconds(diffSec);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [todayStatus?.open_record?.check_in?.at]);

  const formattedElapsed = useMemo(() => {
    const hours = Math.floor(elapsedSeconds / 3600);
    const minutes = Math.floor((elapsedSeconds % 3600) / 60);
    const seconds = elapsedSeconds % 60;
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }, [elapsedSeconds]);

  // Current distance to office
  const distanceToOffice = useMemo(() => {
    if (!userLocation || !todayStatus?.office_area) return null;
    return calculateHaversineDistance(
      userLocation.latitude,
      userLocation.longitude,
      todayStatus.office_area.latitude,
      todayStatus.office_area.longitude,
    );
  }, [userLocation, todayStatus?.office_area]);

  // Helper to obtain GPS
  const obtainPosition = (): Promise<{
    latitude: number;
    longitude: number;
    accuracy: number;
  }> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Trình duyệt không hỗ trợ định vị GPS.'));
        return;
      }
      setIsLocating(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setIsLocating(false);
          const coords = {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
          };
          setUserLocation(coords);
          resolve(coords);
        },
        (err) => {
          setIsLocating(false);
          reject(err);
        },
        { enableHighAccuracy: true, timeout: 15000 },
      );
    });
  };

  // Perform clock action
  const executeClock = async (
    action: 'in' | 'out',
    coords: { latitude: number; longitude: number; accuracy?: number },
    note?: string,
  ) => {
    const payload: {
      latitude: number;
      longitude: number;
      accuracy_m?: number;
      note?: string;
    } = {
      latitude: coords.latitude,
      longitude: coords.longitude,
    };
    if (coords.accuracy !== undefined) {
      payload.accuracy_m = coords.accuracy;
    }
    if (note && note.trim().length > 0) {
      payload.note = note.trim();
    }

    try {
      let record: AttendanceRecord;
      if (action === 'in') {
        record = await clockInMutation.mutateAsync(payload);
        toast.success('Đã vào ca thành công!');
      } else {
        record = await clockOutMutation.mutateAsync(payload);
        toast.success('Đã ra ca thành công!');
      }

      // Check approval status & exceptions
      if (record.approval_status === 'PENDING_REVIEW') {
        const reasons =
          record.exception_codes && record.exception_codes.length > 0
            ? record.exception_codes.map(getExceptionLabel).join(', ')
            : 'Đang chờ quản lý xét duyệt';
        toast.warning(`Lượt chấm cần quản lý duyệt: ${reasons}`);
      }

      // Check late
      if (record.is_late && record.late_minutes > 0) {
        toast.warning(`Đi muộn ${record.late_minutes} phút`);
      }

      setNoteDialogOpen(false);
      setPendingAction(null);
      void refetchToday();
      void refetchHistory();
    } catch (err: unknown) {
      const apiErr = parseApiError(err);

      // 409 OUTSIDE_OFFICE_AREA or NO_SHIFT_NOW: prompt for note dialog
      if (
        apiErr.code === 'OUTSIDE_OFFICE_AREA' ||
        apiErr.code === 'NO_SHIFT_NOW'
      ) {
        setPendingAction(action);
        setDialogWarning(apiErr.message);
        setNoteDialogOpen(true);
        return;
      }

      // 409 Already clocked in / not clocked in / shift already recorded: reload today
      if (
        apiErr.code === 'ALREADY_CLOCKED_IN' ||
        apiErr.code === 'NOT_CLOCKED_IN' ||
        apiErr.code === 'SHIFT_ALREADY_RECORDED'
      ) {
        toast.error(apiErr.message);
        void refetchToday();
        return;
      }

      if (apiErr.code === 'ATTENDANCE_NOT_APPLICABLE') {
        toast.error('Tài khoản của bạn không thuộc diện chấm công.');
        return;
      }

      toast.error(apiErr.message || 'Thao tác không thành công.');
    }
  };

  // Main button handler
  const handleClockButtonClick = async (action: 'in' | 'out') => {
    try {
      const coords = await obtainPosition();

      // Client pre-warning for office staff outside office radius
      if (
        todayStatus?.requires_office_area &&
        todayStatus.office_area
      ) {
        const dist = calculateHaversineDistance(
          coords.latitude,
          coords.longitude,
          todayStatus.office_area.latitude,
          todayStatus.office_area.longitude,
        );
        if (dist > todayStatus.office_area.radius_m) {
          toast.info(
            `Bạn đang cách văn phòng ~${dist} m (vượt bán kính ${todayStatus.office_area.radius_m} m)`,
          );
        }
      }

      // If no current shift and clocking in, prompt for note upfront
      if (action === 'in' && !todayStatus?.current_shift) {
        setPendingAction('in');
        setDialogWarning('Hiện không có ca làm việc nào. Cần nhập lý do để vào ca ngoài lịch.');
        setNoteDialogOpen(true);
        return;
      }

      await executeClock(action, coords);
    } catch {
      toast.error('Cần bật định vị GPS để chấm công.');
    }
  };

  const handleNoteDialogSubmit = async (note: string) => {
    if (!pendingAction) return;
    try {
      const coords = userLocation || (await obtainPosition());
      await executeClock(pendingAction, coords, note);
    } catch {
      toast.error('Cần bật định vị GPS để chấm công.');
    }
  };

  if (!canClock) {
    return (
      <div className="container mx-auto p-6 flex flex-col items-center justify-center min-h-[50vh] text-center gap-3">
        <ShieldAlert className="size-12 text-muted-foreground/60" />
        <h2 className="text-lg font-semibold">Không có quyền truy cập</h2>
        <p className="text-sm text-muted-foreground">
          Bạn không có quyền chấm công cá nhân (`attendance.clock.own`).
        </p>
      </div>
    );
  }

  const isOpenRecord = Boolean(todayStatus?.open_record);
  const isMutating = clockInMutation.isPending || clockOutMutation.isPending || isLocating;

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6">
      {/* Top Banner / Today Shift Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 shadow-sm">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-lg flex items-center gap-2">
                <Clock className="size-5 text-primary" />
                Ca làm việc hôm nay
              </CardTitle>
              <CardDescription>
                {todayStatus?.work_date
                  ? `Ngày: ${formatVnDateOnly(todayStatus.work_date)}`
                  : 'Đang tải thông tin...'}
              </CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                void refetchToday();
                void refetchHistory();
              }}
              disabled={isTodayLoading}
              className="h-8 gap-1.5"
            >
              <RefreshCw
                className={`size-3.5 ${isTodayLoading ? 'animate-spin' : ''}`}
              />
              Làm mới
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {isTodayLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            ) : isTodayError ? (
              <div className="p-4 rounded-lg bg-destructive/10 text-destructive text-sm flex items-center gap-2">
                <AlertCircle className="size-5 shrink-0" />
                <span>Không tải được dữ liệu chấm công hôm nay.</span>
              </div>
            ) : (
              <>
                {/* Current Shift Info */}
                <div className="p-4 rounded-lg bg-muted/50 border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm">
                        {todayStatus?.current_shift
                          ? getShiftSourceLabel(
                              todayStatus.current_shift.shift_source,
                            )
                          : 'Hiện không có ca làm việc'}
                      </span>
                      {todayStatus?.current_shift && (
                        <Badge variant="outline" className="text-xs">
                          Cho phép trễ {todayStatus.current_shift.grace_minutes}p
                        </Badge>
                      )}
                    </div>
                    {todayStatus?.current_shift ? (
                      <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                        <Calendar className="size-3.5" />
                        Giờ kế hoạch:{' '}
                        <span className="font-medium text-foreground">
                          {formatVnTime(
                            todayStatus.current_shift.planned_start_at,
                          )}{' '}
                          –{' '}
                          {formatVnTime(
                            todayStatus.current_shift.planned_end_at,
                          )}
                        </span>
                      </p>
                    ) : (
                      <p className="text-xs text-amber-600 dark:text-amber-400">
                        Vẫn có thể chấm vào ca ngoài lịch (cần nhập lý do giải trình).
                      </p>
                    )}
                  </div>

                  {/* Office / Tech Info */}
                  <div className="text-xs text-muted-foreground space-y-1">
                    {todayStatus?.requires_office_area ? (
                      <div className="flex items-center gap-1.5">
                        <Building2 className="size-3.5 text-blue-500" />
                        <span>Yêu cầu vị trí văn phòng</span>
                        {distanceToOffice !== null && (
                          <span
                            className={
                              distanceToOffice >
                              (todayStatus.office_area?.radius_m || 100)
                                ? 'text-amber-600 font-semibold'
                                : 'text-emerald-600 font-semibold'
                            }
                          >
                            (~{distanceToOffice}m)
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <Wrench className="size-3.5 text-emerald-500" />
                        <span>Kỹ thuật viên lưu động (chấm GPS tự do)</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Clock Action & Timer Section */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
                  <div className="text-center sm:text-left">
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">
                      Trạng thái hiện tại
                    </p>
                    {isOpenRecord ? (
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="relative flex h-2.5 w-2.5">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                          </span>
                          <span className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                            Đang trong ca
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Vào ca lúc:{' '}
                          <span className="font-medium text-foreground">
                            {formatVnTime(
                              todayStatus?.open_record?.check_in?.at,
                            )}
                          </span>
                          {' • '}Thời gian làm:{' '}
                          <span className="font-mono font-semibold text-foreground">
                            {formattedElapsed}
                          </span>
                        </p>
                      </div>
                    ) : (
                      <p className="text-base font-semibold text-muted-foreground">
                        Chưa vào ca
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-3 w-full sm:w-auto">
                    {isOpenRecord ? (
                      <Button
                        size="lg"
                        variant="destructive"
                        onClick={() => handleClockButtonClick('out')}
                        disabled={isMutating}
                        className="w-full sm:w-auto gap-2 text-base font-semibold px-8 h-12 shadow"
                      >
                        <LogOut className="size-5" />
                        {isMutating ? 'Đang xử lý...' : 'Ra ca'}
                      </Button>
                    ) : (
                      <Button
                        size="lg"
                        onClick={() => handleClockButtonClick('in')}
                        disabled={isMutating}
                        className="w-full sm:w-auto gap-2 text-base font-semibold px-8 h-12 shadow bg-emerald-600 hover:bg-emerald-700 text-white"
                      >
                        <LogIn className="size-5" />
                        {isMutating ? 'Đang xử lý...' : 'Vào ca'}
                      </Button>
                    )}
                  </div>
                </div>

                {/* Technician notice */}
                {!todayStatus?.requires_office_area && (
                  <div className="text-xs text-muted-foreground bg-muted/40 p-2.5 rounded border flex items-center gap-2">
                    <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                    <span>
                      Kỹ thuật viên: Có check-in tại nhà khách trong ca thì công sẽ tự động được xác nhận hợp lệ.
                    </span>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* Map Card */}
        <Card className="shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <MapPin className="size-4 text-primary" />
                Vị trí & Bán kính
              </span>
              {userLocation && (
                <span className="text-[11px] font-normal text-muted-foreground">
                  GPS: ~{Math.round(userLocation.accuracy)}m
                </span>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3 pt-0">
            <AttendanceMap
              userLocation={userLocation}
              officeArea={todayStatus?.office_area || null}
              className="h-56 w-full rounded-md border"
            />
          </CardContent>
        </Card>
      </div>

      {/* History Table */}
      <Card className="shadow-sm">
        <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Calendar className="size-4 text-primary" />
              Lịch sử chấm công của tôi
            </CardTitle>
            <CardDescription>
              Xem nhật ký ca làm việc, giờ vào/ra và trạng thái phê duyệt
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              <Label htmlFor="from-date" className="text-xs text-muted-foreground">
                Từ
              </Label>
              <Input
                id="from-date"
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="h-8 text-xs w-36"
              />
            </div>
            <div className="flex items-center gap-1.5">
              <Label htmlFor="to-date" className="text-xs text-muted-foreground">
                Đến
              </Label>
              <Input
                id="to-date"
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="h-8 text-xs w-36"
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void refetchHistory()}
              disabled={isHistoryLoading}
              className="h-8 text-xs gap-1"
            >
              <RefreshCw
                className={`size-3 ${isHistoryLoading ? 'animate-spin' : ''}`}
              />
              Xem
            </Button>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-28">Ngày</TableHead>
                  <TableHead>Ca làm</TableHead>
                  <TableHead>Vào ca</TableHead>
                  <TableHead>Ra ca</TableHead>
                  <TableHead>Trễ / Sớm</TableHead>
                  <TableHead className="text-center w-20">KTV</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead>Phê duyệt</TableHead>
                  <TableHead>Ghi chú / Lý do</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isHistoryLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell colSpan={9}>
                        <Skeleton className="h-6 w-full" />
                      </TableCell>
                    </TableRow>
                  ))
                ) : !historyData?.items || historyData.items.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={9}
                      className="text-center py-8 text-muted-foreground text-sm"
                    >
                      Không có bản ghi chấm công nào trong khoảng thời gian này.
                    </TableCell>
                  </TableRow>
                ) : (
                  historyData.items.map((record) => {
                    const statusInfo =
                      ATTENDANCE_STATUS_MAP[record.attendance_status] || {
                        label: record.attendance_status,
                        className: 'bg-muted text-muted-foreground',
                      };
                    const approvalInfo =
                      APPROVAL_STATUS_MAP[record.approval_status] || {
                        label: record.approval_status,
                        className: 'bg-muted text-muted-foreground',
                      };

                    return (
                      <TableRow key={record.attendance_id}>
                        {/* Ngày */}
                        <TableCell className="font-medium whitespace-nowrap text-xs">
                          {formatVnDateOnly(record.work_date)}
                        </TableCell>

                        {/* Ca */}
                        <TableCell className="whitespace-nowrap text-xs">
                          <span className="font-medium">
                            {getShiftSourceLabel(record.shift_source)}
                          </span>
                          {record.planned_start_at && record.planned_end_at && (
                            <div className="text-[11px] text-muted-foreground">
                              {formatVnTime(record.planned_start_at)} –{' '}
                              {formatVnTime(record.planned_end_at)}
                            </div>
                          )}
                        </TableCell>

                        {/* Vào */}
                        <TableCell className="whitespace-nowrap text-xs">
                          {record.check_in?.at ? (
                            <div>
                              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                                {formatVnTime(record.check_in.at)}
                              </span>
                              {record.check_in.distance_m !== null && (
                                <div className="text-[11px] text-muted-foreground">
                                  Cách VP: {record.check_in.distance_m}m
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-muted-foreground">--:--</span>
                          )}
                        </TableCell>

                        {/* Ra */}
                        <TableCell className="whitespace-nowrap text-xs">
                          {record.check_out?.at ? (
                            <div>
                              <span className="font-semibold text-foreground">
                                {formatVnTime(record.check_out.at)}
                              </span>
                              {record.check_out.distance_m !== null && (
                                <div className="text-[11px] text-muted-foreground">
                                  Cách VP: {record.check_out.distance_m}m
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-muted-foreground">--:--</span>
                          )}
                        </TableCell>

                        {/* Trễ / Sớm */}
                        <TableCell className="whitespace-nowrap text-xs">
                          {record.is_late && record.late_minutes > 0 ? (
                            <span className="text-amber-600 dark:text-amber-400 font-medium block">
                              Trễ {record.late_minutes}p
                            </span>
                          ) : null}
                          {record.is_early_leave &&
                          record.early_leave_minutes > 0 ? (
                            <span className="text-rose-600 dark:text-rose-400 font-medium block">
                              Sớm {record.early_leave_minutes}p
                            </span>
                          ) : null}
                          {!record.is_late && !record.is_early_leave && (
                            <span className="text-muted-foreground">Đúng giờ</span>
                          )}
                        </TableCell>

                        {/* KTV check-in nhà khách */}
                        <TableCell className="text-center whitespace-nowrap">
                          {record.verified_by_job ? (
                            <span title="Đã check-in tại nhà khách trong ca">
                              <CheckCircle2 className="size-4 text-emerald-600 inline" />
                            </span>
                          ) : (
                            <span className="text-muted-foreground text-xs">-</span>
                          )}
                        </TableCell>

                        {/* Trạng thái công */}
                        <TableCell className="whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${statusInfo.className}`}
                          >
                            {statusInfo.label}
                          </span>
                        </TableCell>

                        {/* Phê duyệt */}
                        <TableCell className="whitespace-nowrap">
                          <div className="space-y-0.5">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${approvalInfo.className}`}
                            >
                              {approvalInfo.label}
                            </span>
                            {record.exception_codes &&
                              record.exception_codes.length > 0 && (
                                <div className="text-[10px] text-amber-600 dark:text-amber-400 max-w-[160px] truncate">
                                  {record.exception_codes
                                    .map(getExceptionLabel)
                                    .join(', ')}
                                </div>
                              )}
                          </div>
                        </TableCell>

                        {/* Ghi chú */}
                        <TableCell className="text-xs max-w-xs">
                          {record.employee_note && (
                            <div className="text-foreground">
                              {record.employee_note}
                            </div>
                          )}
                          {record.review?.note && (
                            <div className="text-[11px] text-muted-foreground italic mt-0.5">
                              Duyệt: {record.review.note}
                            </div>
                          )}
                          {!record.employee_note && !record.review?.note && (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Note dialog */}
      <ClockNoteDialog
        open={noteDialogOpen}
        onOpenChange={setNoteDialogOpen}
        title={
          pendingAction === 'in'
            ? 'Xác nhận vào ca'
            : 'Xác nhận ra ca'
        }
        description="Vui lòng nhập lý do giải trình để gửi yêu cầu chấm công."
        warningMessage={dialogWarning}
        onSubmit={handleNoteDialogSubmit}
        isLoading={isMutating}
      />
    </div>
  );
}

export default MyAttendancePage;
