import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { Card, CardContent, CardFooter, CardTable } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import {
  CalendarCheck,
  CalendarOff,
  ChevronLeft,
  ChevronRight,
  Clock,
  Lock,
  LogIn,
  Plus,
  RefreshCw,
  Search,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '@/auth/context/auth-context';
import { useMinDelay } from '@/hooks/use-min-delay';
import { useAttendanceGrid, type AttendanceGridParams } from '../api';
import { TooltipProvider } from '@/components/ui/tooltip';

import {
  AttendanceDay,
  AttendanceGridResponse,
  AttendanceRow,
  getDaysInPeriod,
} from '../types';
import { AttendanceGridSkeleton } from './attendance-grid-skeleton';
import { AttendanceCellDialog } from './attendance-cell-dialog';
import { AttendanceRecordDialog } from './attendance-record-dialog';
import { CheckInDialog } from './check-in-dialog';

interface Props {
  mode?: 'company' | 'me';
  onNavigateToApprovals?: () => void;
  isActive?: boolean;
}

export function AttendanceGrid({ mode = 'company', onNavigateToApprovals, isActive }: Props) {
  const navigate = useNavigate();
  const { user: _currentUser, can } = useAuth();

  const canManage = can('attendance.manage');
  const canApprove = can('attendance.review');

  // Effective mode: personal attendance (/attendance/me) vs company-wide (/attendance)
  const isMeMode = mode === 'me';

  // Date selectors (month & year)
  const now = new Date();
  const [currentMonth, setCurrentMonth] = useState<number>(now.getMonth() + 1);
  const [currentYear, setCurrentYear] = useState<number>(now.getFullYear());

  // Search and filters
  const [search, setSearch] = useState('');
  const [includeInactive, setIncludeInactive] = useState(false);

  // Dialog states
  const [cellDialogData, setCellDialogData] = useState<{
    open: boolean;
    dayData?: AttendanceDay | null;
    dateStr: string;
    userName: string;
    userId: number;
  } | null>(null);

  const [recordDialogOpen, setRecordDialogOpen] = useState(false);
  const [recordDialogPreset, setRecordDialogPreset] = useState<{
    userId?: number;
    workDate?: string;
  } | null>(null);

  const [checkInOpen, setCheckInOpen] = useState(false);

  // Month navigation helpers
  const handlePrevMonth = () => {
    if (currentMonth === 1) {
      setCurrentMonth(12);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 12) {
      setCurrentMonth(1);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  const handleToday = () => {
    setCurrentMonth(now.getMonth() + 1);
    setCurrentYear(now.getFullYear());
  };

  // Build query params
  const queryParams: AttendanceGridParams = {
    month: currentMonth,
    year: currentYear,
  };
  if (!isMeMode && includeInactive) {
    queryParams.includeInactive = true;
  }

  // Query Backend
  const { data, isLoading, isFetching, error, refetch } = useAttendanceGrid(isMeMode, queryParams);

  // Auto-refresh when tab becomes active
  useEffect(() => {
    if (isActive) {
      void refetch();
    }
  }, [isActive, refetch]);

  // If 403 error occurs when querying company grid, redirect to /attendance/me
  useEffect(() => {
    if (!isMeMode && error) {
      const err = error as any;
      if (err?.status === 403 || err?.response?.status === 403) {
        navigate('/attendance/me', { replace: true });
      }
    }
  }, [isMeMode, error, navigate]);

  // Normalize data response:
  // /attendance returns AttendanceGridResponse { month, year, periodStart, periodEnd, rows }
  // /attendance/me returns AttendanceRow | null
  const gridData: AttendanceGridResponse = useMemo(() => {
    const rawData =
      data && typeof data === 'object' && 'data' in data && (data as any).data !== undefined
        ? (data as any).data
        : data;

    if (!rawData) {
      const pStart = `${currentYear}-${String(currentMonth).padStart(2, '0')}-01`;
      const lastDay = new Date(currentYear, currentMonth, 0).getDate();
      const pEnd = `${currentYear}-${String(currentMonth).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
      return {
        month: currentMonth,
        year: currentYear,
        periodStart: pStart,
        periodEnd: pEnd,
        rows: [],
      };
    }

    if (isMeMode) {
      const pStart = `${currentYear}-${String(currentMonth).padStart(2, '0')}-01`;
      const lastDay = new Date(currentYear, currentMonth, 0).getDate();
      const pEnd = `${currentYear}-${String(currentMonth).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
      return {
        month: currentMonth,
        year: currentYear,
        periodStart: pStart,
        periodEnd: pEnd,
        rows: [rawData as AttendanceRow],
      };
    }

    return rawData as AttendanceGridResponse;
  }, [data, isMeMode, currentMonth, currentYear]);

  // Min-delay UX
  const { showInitialSkeleton, isTableLoading } = useMinDelay({
    isLoading,
    isFetching,
    hasData: Boolean(data),
    triggerKey: queryParams,
    options: {
      initialDelay: 600,
      subsequentDelay: 400,
    },
  });

  // Calculate days in period
  const calendarDays = useMemo(() => {
    return getDaysInPeriod(gridData.periodStart, gridData.periodEnd);
  }, [gridData.periodStart, gridData.periodEnd]);

  // Filter rows by search
  const filteredRows = useMemo(() => {
    if (!search.trim()) return gridData.rows;
    const q = search.trim().toLowerCase();
    return gridData.rows.filter(
      (r) =>
        r.user.fullName.toLowerCase().includes(q) ||
        (r.user.username && r.user.username.toLowerCase().includes(q)) ||
        (r.user.employeeCode && r.user.employeeCode.toLowerCase().includes(q)),
    );
  }, [gridData.rows, search]);

  const todayDateStr = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }, []);

  const summaryStats = useMemo(() => {
    let totalWorkedDays = 0;
    let totalPendingShifts = 0;
    let totalDayOffs = 0;
    for (const r of filteredRows) {
      totalWorkedDays += r.summary.workedDays || 0;
      totalPendingShifts += r.summary.pendingShifts || 0;
      totalDayOffs += r.summary.dayOffCount || 0;
    }
    return {
      employeeCount: filteredRows.length,
      totalWorkedDays,
      totalPendingShifts,
      totalDayOffs,
    };
  }, [filteredRows]);

  if (showInitialSkeleton) {
    return <AttendanceGridSkeleton />;
  }

  return (
    <TooltipProvider delayDuration={150}>
      <div className="flex flex-col gap-4">
        {/* Quick KPI Summary Strip (Company Mode) */}
        {!isMeMode && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <Card className="border border-border/70 shadow-xs">
              <CardContent className="p-4 flex items-center justify-between gap-2">
                <div className="space-y-1">
                  <span className="text-xs font-medium text-muted-foreground">
                    Nhân sự hiển thị
                  </span>
                  <div className="text-2xl font-bold font-mono tabular-nums text-foreground">
                    {summaryStats.employeeCount}{' '}
                    <span className="font-sans text-xs font-normal text-muted-foreground">
                      người
                    </span>
                  </div>
                </div>
                <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <Users className="size-5" />
                </div>
              </CardContent>
            </Card>

            <Card className="border border-border/70 shadow-xs">
              <CardContent className="p-4 flex items-center justify-between gap-2">
                <div className="space-y-1">
                  <span className="text-xs font-medium text-muted-foreground">
                    Tổng công đã duyệt
                  </span>
                  <div className="text-2xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                    {summaryStats.totalWorkedDays}{' '}
                    <span className="font-sans text-xs font-normal text-muted-foreground">
                      ngày
                    </span>
                  </div>
                </div>
                <div className="size-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <CalendarCheck className="size-5" />
                </div>
              </CardContent>
            </Card>

            <Card
              onClick={() => {
                if (canApprove && onNavigateToApprovals && summaryStats.totalPendingShifts > 0) {
                  onNavigateToApprovals();
                }
              }}
              className={`border shadow-xs transition-colors ${
                summaryStats.totalPendingShifts > 0
                  ? 'border-amber-500/35 bg-amber-500/5'
                  : 'border-border/70'
              } ${
                canApprove && onNavigateToApprovals && summaryStats.totalPendingShifts > 0
                  ? 'cursor-pointer hover:bg-amber-500/10'
                  : ''
              }`}
            >
              <CardContent className="p-4 flex items-center justify-between gap-2">
                <div className="space-y-1">
                  <span
                    className={`text-xs font-medium ${
                      summaryStats.totalPendingShifts > 0
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-muted-foreground'
                    }`}
                  >
                    Ca đang chờ duyệt
                  </span>
                  <div
                    className={`text-2xl font-bold font-mono tabular-nums ${
                      summaryStats.totalPendingShifts > 0
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-foreground'
                    }`}
                  >
                    {summaryStats.totalPendingShifts}{' '}
                    <span className="font-sans text-xs font-normal text-muted-foreground">
                      ca
                    </span>
                  </div>
                </div>
                <div
                  className={`size-10 rounded-xl flex items-center justify-center shrink-0 ${
                    summaryStats.totalPendingShifts > 0
                      ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                      : 'bg-muted text-muted-foreground'
                  }`}
                >
                  <Clock className="size-5" />
                </div>
              </CardContent>
            </Card>

            <Card className="border border-border/70 shadow-xs">
              <CardContent className="p-4 flex items-center justify-between gap-2">
                <div className="space-y-1">
                  <span className="text-xs font-medium text-muted-foreground">
                    Tổng ngày nghỉ
                  </span>
                  <div className="text-2xl font-bold font-mono tabular-nums text-foreground">
                    {summaryStats.totalDayOffs}{' '}
                    <span className="font-sans text-xs font-normal text-muted-foreground">
                      ngày
                    </span>
                  </div>
                </div>
                <div className="size-10 rounded-xl bg-muted text-muted-foreground flex items-center justify-center shrink-0">
                  <CalendarOff className="size-5" />
                </div>
              </CardContent>
            </Card>
          </div>
        )}

      <Card className="border border-border/80 shadow-xs overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 sm:p-5 border-b border-border flex flex-col gap-3.5 bg-card w-full">
          <div className="w-full flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            {/* Left: Month Navigator */}
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center gap-1 bg-muted/40 p-1 rounded-lg border border-border">
                <Button
                  variant="ghost"
                  mode="icon"
                  size="sm"
                  className="size-7 rounded"
                  onClick={handlePrevMonth}
                  title="Tháng trước"
                >
                  <ChevronLeft className="size-4" />
                </Button>
                <span className="font-semibold text-xs px-2.5 font-mono text-foreground min-w-[110px] text-center">
                  Tháng {String(currentMonth).padStart(2, '0')}/{currentYear}
                </span>
                <Button
                  variant="ghost"
                  mode="icon"
                  size="sm"
                  className="size-7 rounded"
                  onClick={handleNextMonth}
                  title="Tháng sau"
                >
                  <ChevronRight className="size-4" />
                </Button>
              </div>

              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs font-medium"
                onClick={handleToday}
              >
                Hôm nay
              </Button>

              <Button
                variant="ghost"
                size="sm"
                className="h-8 text-xs gap-1.5 text-muted-foreground hover:text-foreground"
                onClick={() => void refetch()}
                disabled={isTableLoading}
                title="Tải lại bảng chấm công"
              >
                <RefreshCw className={`size-3.5 ${isTableLoading ? 'animate-spin' : ''}`} />
                <span>Tải lại</span>
              </Button>
            </div>

            {/* Right: Actions */}
            <div className="flex items-center gap-2 flex-wrap">
              {/* Check-In Button (All users) */}
              <Button
                variant="primary"
                size="sm"
                className="h-8.5 text-xs gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                onClick={() => setCheckInOpen(true)}
              >
                <LogIn className="size-3.5" />
                <span>Vào ca</span>
              </Button>

              {/* Record Shift Button (attendance:manage) - Only on company grid */}
              {!isMeMode && canManage && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8.5 text-xs gap-1.5"
                  onClick={() => {
                    setRecordDialogPreset(null);
                    setRecordDialogOpen(true);
                  }}
                >
                  <Plus className="size-3.5" />
                  <span>Nhập công hộ</span>
                </Button>
              )}
            </div>
          </div>

          {/* Row 2: Search and Legend */}
          {!isMeMode && (
            <div className="w-full flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2.5 flex-wrap">
                {/* Search */}
                <div className="relative w-full sm:w-64">
                  <Search className="size-3.5 text-muted-foreground absolute start-3 top-1/2 -translate-y-1/2" />
                  <Input
                    placeholder="Tìm theo tên hoặc mã nhân viên..."
                    className="ps-8 h-8 text-xs bg-background w-full"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                  {search && (
                    <button
                      type="button"
                      className="absolute end-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      onClick={() => setSearch('')}
                    >
                      <X className="size-3" />
                    </button>
                  )}
                </div>

                {/* Include Inactive Toggle */}
                {canManage && (
                  <label className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground cursor-pointer select-none">
                    <Checkbox
                      checked={includeInactive}
                      onCheckedChange={(v) => setIncludeInactive(Boolean(v))}
                    />
                    <span>Hiện cả nhân viên đã nghỉ</span>
                  </label>
                )}
              </div>

              {/* Status Legend */}
              <div className="flex items-center gap-3 text-[11px] text-muted-foreground flex-wrap">
                <span className="flex items-center gap-1">
                  <span className="size-2 rounded-full bg-emerald-500" />
                  <span>Đã duyệt</span>
                </span>
                <span className="flex items-center gap-1">
                  <span className="size-2 rounded-full bg-amber-500" />
                  <span>Chờ duyệt</span>
                </span>
                <span className="flex items-center gap-1">
                  <span className="size-2 rounded-full bg-destructive" />
                  <span>Từ chối</span>
                </span>
                <span className="flex items-center gap-1">
                  <span className="size-2 rounded-full bg-muted-foreground/40" />
                  <span>Nghỉ</span>
                </span>
                <span className="flex items-center gap-1">
                  <Lock className="size-2.5 text-amber-600" />
                  <span>Khoá sổ</span>
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Matrix Grid Table */}
        <CardTable>
          <div className="w-full overflow-x-auto max-h-[650px] relative">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="sticky top-0 z-20">
                <tr className="border-b border-border bg-muted font-bold text-foreground text-xs uppercase tracking-wider select-none shadow-xs">
                  {/* Sticky Employee Column Header */}
                  <th className="py-2.5 px-3 min-w-[190px] border-e border-border sticky left-0 bg-muted z-30 shadow-xs">
                    Nhân viên
                  </th>

                  {/* Calendar Days Headers */}
                  {calendarDays.map((d) => {
                    const isToday = d.dateStr === todayDateStr;
                    return (
                      <th
                        key={d.dateStr}
                        className={`py-1.5 px-1 min-w-[50px] max-w-[50px] text-center border-e border-border font-mono ${
                          isToday
                            ? 'bg-primary/15 text-primary ring-1 ring-inset ring-primary/30'
                            : d.isSunday
                              ? 'bg-amber-500/10 text-amber-800 dark:text-amber-300'
                              : ''
                        }`}
                        title={isToday ? 'Hôm nay' : undefined}
                      >
                        <div className="flex flex-col items-center gap-0.5">
                          <span
                            className={`text-[10px] font-normal ${
                              isToday ? 'text-primary font-semibold' : 'text-muted-foreground'
                            }`}
                          >
                            {d.dayName}
                          </span>
                          <span className="text-xs font-semibold">
                            {String(d.dayOfMonth).padStart(2, '0')}
                          </span>
                        </div>
                      </th>
                    );
                  })}

                  {/* Summary Columns Headers */}
                  <th
                    className="py-2 px-2 min-w-[65px] text-center border-e border-border bg-muted sticky right-[180px] z-30 shadow-[-4px_0_8px_-4px_rgba(0,0,0,0.08)]"
                    title="Số ngày có ít nhất 1 ca được duyệt"
                  >
                    Công
                  </th>
                  <th
                    className="py-2 px-2 min-w-[60px] text-center border-e border-border bg-muted sticky right-[120px] z-30"
                    title="Tổng số ca đã được duyệt"
                  >
                    Ca duyệt
                  </th>
                  <th
                    className="py-2 px-2 min-w-[60px] text-center border-e border-border bg-muted sticky right-[60px] z-30"
                    title="Tổng số ca đang chờ duyệt"
                  >
                    Chờ
                  </th>
                  <th
                    className="py-2 px-2 min-w-[60px] text-center bg-muted sticky right-0 z-30"
                    title="Số ngày đánh dấu nghỉ"
                  >
                    Nghỉ
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {filteredRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={calendarDays.length + 5}
                      className="py-14 text-center text-muted-foreground"
                    >
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Users className="size-8 text-muted-foreground/40" />
                        <span className="text-sm font-medium">
                          {isMeMode
                            ? 'Bạn chưa có dữ liệu chấm công trong tháng này.'
                            : 'Không tìm thấy dữ liệu chấm công phù hợp.'}
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          className="mt-2 text-xs gap-1.5"
                          onClick={() => setCheckInOpen(true)}
                        >
                          <LogIn className="size-3.5" />
                          <span>Vào ca ngay</span>
                        </Button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredRows.map((row) => {
                    // Map days by dateStr for O(1) lookup
                    const byDate = new Map<string, AttendanceDay>();
                    for (const d of row.days || []) {
                      byDate.set(d.date, d);
                    }

                    return (
                      <tr key={row.user.id} className="hover:bg-muted/30 transition-colors">
                        {/* Sticky Employee Column */}
                        <td className="py-2.5 px-3 min-w-[190px] border-e border-border sticky left-0 bg-background z-10 shadow-xs">
                          <div className="flex items-center gap-2.5">
                            <div className="size-7 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center shrink-0">
                              {row.user.fullName.charAt(0) || (row.user.username ? row.user.username.charAt(0) : 'U')}
                            </div>
                            <div className="flex flex-col min-w-0">
                              <span
                                className="font-semibold text-foreground text-xs truncate"
                                title={row.user.fullName}
                              >
                                {row.user.fullName}
                              </span>
                              <span className="text-[10px] text-muted-foreground font-mono truncate">
                                {row.user.positionName ? (
                                  <span className="text-primary font-sans font-medium">{row.user.positionName} · </span>
                                ) : null}
                                {row.user.employeeCode ? `${row.user.employeeCode}` : row.user.username ? `@${row.user.username}` : ''}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Days Cells */}
                        {calendarDays.map((day) => {
                          const dayData = byDate.get(day.dateStr);
                          const isLocked = Boolean(dayData?.isLocked);
                          const isDayOff = Boolean(dayData?.isDayOff);
                          const isToday = day.dateStr === todayDateStr;
                          const shifts = dayData?.shifts || [];

                          return (
                            <td
                              key={day.dateStr}
                              onClick={() => {
                                setCellDialogData({
                                  open: true,
                                  dayData,
                                  dateStr: day.dateStr,
                                  userName: row.user.fullName,
                                  userId: row.user.id,
                                });
                              }}
                              className={`p-1 min-w-[50px] max-w-[50px] text-center border-e border-border cursor-pointer transition-colors relative select-none ${
                                isToday
                                  ? 'bg-primary/[0.05]'
                                  : day.isSunday
                                    ? 'bg-amber-500/[0.04]'
                                    : ''
                              } ${
                                isLocked
                                  ? 'bg-muted/40 cursor-not-allowed'
                                  : 'hover:bg-primary/10'
                              }`}
                            >
                              <div className="flex flex-col items-center justify-center min-h-[36px] gap-1">
                                {isLocked && (
                                  <Lock className="size-3 text-amber-600/70" />
                                )}

                                {isDayOff && (
                                  <span className="text-[9px] font-semibold px-1 py-0.2 rounded bg-muted text-muted-foreground border border-border">
                                    Nghỉ
                                  </span>
                                )}

                                {shifts.length > 0 ? (
                                  <div className="flex flex-wrap gap-0.5 justify-center">
                                    {shifts.map((s) => {
                                      const isApproved = s.status === 'approved';
                                      const isPending = s.status === 'pending';
                                      const isOutside = Boolean(s.checkIn?.outsideOfficeArea);
                                      const entryId = s.entryId ?? s.shiftId!;

                                      return (
                                        <span
                                          key={entryId}
                                          className={`text-[9px] font-mono px-1 py-0.2 rounded font-semibold transition-all inline-flex items-center gap-0.5 ${
                                            isApproved
                                              ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                                              : isPending
                                                ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/40'
                                                : 'bg-destructive/15 text-destructive line-through border border-destructive/20'
                                          }`}
                                          title={`Ca ${s.shiftName} (${s.shiftCode}): ${s.startTime} → ${s.endTime}${
                                            isOutside ? ' [Ngoài VP]' : ''
                                          } — ${
                                            isApproved
                                              ? 'Đã duyệt'
                                              : isPending
                                                ? 'Chờ duyệt'
                                                : `Từ chối: ${s.rejectReason || ''}`
                                          }`}
                                        >
                                          {isOutside && (
                                            <span className="size-1 rounded-full bg-amber-500 shrink-0 inline-block" />
                                          )}
                                          <span>{s.shiftCode}</span>
                                        </span>
                                      );
                                    })}
                                  </div>
                                ) : (
                                  !isDayOff &&
                                  !isLocked && (
                                    <span className="text-muted-foreground/20 text-[10px] group-hover:text-primary">
                                      —
                                    </span>
                                  )
                                )}
                              </div>
                            </td>
                          );
                        })}

                        {/* Sticky Right Summaries */}
                        <td
                          className="py-2.5 px-2 min-w-[65px] text-center border-e border-border font-bold text-xs text-foreground bg-background sticky right-[180px] z-10 shadow-xs"
                          title="Số ngày có ít nhất 1 ca được duyệt"
                        >
                          {row.summary.workedDays}
                        </td>
                        <td
                          className="py-2.5 px-2 min-w-[60px] text-center border-e border-border font-mono text-xs text-emerald-600 dark:text-emerald-400 bg-background sticky right-[120px] z-10 shadow-xs"
                          title="Tổng ca đã duyệt"
                        >
                          {row.summary.approvedShifts}
                        </td>
                        <td
                          className="py-2.5 px-2 min-w-[60px] text-center border-e border-border font-mono text-xs text-amber-600 dark:text-amber-400 bg-background sticky right-[60px] z-10 shadow-xs"
                          title="Tổng ca đang chờ duyệt"
                        >
                          {row.summary.pendingShifts}
                        </td>
                        <td
                          className="py-2.5 px-2 min-w-[60px] text-center font-mono text-xs text-muted-foreground bg-background sticky right-0 z-10 shadow-xs"
                          title="Số ngày nghỉ"
                        >
                          {row.summary.dayOffCount}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </CardTable>

        {/* Footer */}
        <CardFooter className="py-3 px-5 border-t border-border flex flex-col sm:flex-row justify-between items-center gap-2 text-xs text-muted-foreground">
          <span>
            {isMeMode
              ? 'Đang hiển thị bảng chấm công của cá nhân bạn.'
              : `Hiển thị ${filteredRows.length} nhân viên trong kỳ công tháng ${currentMonth}/${currentYear}.`}
          </span>
          <span className="text-[11px] font-mono">
            Kỳ công: {gridData.periodStart} → {gridData.periodEnd}
          </span>
        </CardFooter>

        {/* Cell Details Dialog */}
        {cellDialogData && (
          <AttendanceCellDialog
            open={cellDialogData.open}
            onOpenChange={(op) => !op && setCellDialogData(null)}
            dayData={cellDialogData.dayData}
            dateStr={cellDialogData.dateStr}
            userName={cellDialogData.userName}
            userId={cellDialogData.userId}
            canManage={canManage}
            canApprove={canApprove}
            onSuccess={() => setCellDialogData(null)}
            onOpenAddShift={() => {
              setRecordDialogPreset({
                userId: cellDialogData.userId,
                workDate: cellDialogData.dateStr,
              });
              setRecordDialogOpen(true);
            }}
          />
        )}

        {/* Record Attendance Dialog */}
        <AttendanceRecordDialog
          open={recordDialogOpen}
          onOpenChange={setRecordDialogOpen}
          defaultUserId={recordDialogPreset?.userId}
          defaultDate={recordDialogPreset?.workDate}
        />

        {/* Check-In Dialog */}
        <CheckInDialog open={checkInOpen} onOpenChange={setCheckInOpen} />
      </Card>
      </div>
    </TooltipProvider>
  );
}
