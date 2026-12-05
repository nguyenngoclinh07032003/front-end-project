import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Briefcase,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  RefreshCw,
  ShieldAlert,
  User,
  Users,
  } from 'lucide-react';
import { useAuth } from '@/auth/context/auth-context';
import { Skeleton } from '@/components/ui/skeleton';
import { Container } from '@/components/common/container';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { PERMISSIONS } from '@/config/permissions';
import {
  Toolbar,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/partials/common/toolbar';
import { useDailySchedule } from './api/shifts.queries';
import { ShiftFormDialog } from './components/shift-form-dialog';
import type { ShiftItem } from './types/shift.types';

const getTodayVnDate = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Chuyển đổi giờ ISO sang % trên trục 24 giờ (0 - 1440 phút)
function getTimePosition(isoString: string) {
  const d = new Date(isoString);
  const hours = d.getHours();
  const minutes = d.getMinutes();
  const totalMinutes = hours * 60 + minutes;
  const percent = Math.min(100, Math.max(0, (totalMinutes / 1440) * 100));
  return percent;
}

interface TeamSchedulePageProps {
  standalone?: boolean;
}

export function TeamSchedulePage({ standalone = true }: TeamSchedulePageProps) {
  const { can } = useAuth();
  const canManage =
    can(PERMISSIONS.REQUEST_MANAGE) ||
    can('attendance.config.manage') ||
    can('attendance.manage');
  const canReadAll =
    can(PERMISSIONS.REQUEST_READ_ALL) ||
    can('attendance.read.all') ||
    can('attendance.config.manage');
  const canView = canManage || canReadAll;

  const [selectedDate, setSelectedDate] = useState<string>(getTodayVnDate);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingShift, setEditingShift] = useState<ShiftItem | null>(null);
  const [defaultTechId, setDefaultTechId] = useState<number | undefined>();

  const { data, isLoading, isError, refetch, isFetching } = useDailySchedule(
    { date: selectedDate },
    { enabled: canView },
  );

  const technicians = useMemo(() => data?.technicians || [], [data?.technicians]);

  // Thống kê nhanh
  const stats = useMemo(() => {
    let availableShifts = 0;
    let unavailableShifts = 0;
    let totalJobs = 0;

    technicians.forEach((t) => {
      totalJobs += t.jobs?.length || 0;
      t.shifts?.forEach((s) => {
        if (s.shift_status === 'AVAILABLE') availableShifts++;
        if (s.shift_status === 'UNAVAILABLE') unavailableShifts++;
      });
    });

    return {
      totalTechs: technicians.length,
      availableShifts,
      unavailableShifts,
      totalJobs,
    };
  }, [technicians]);

  const handlePrevDay = () => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() - 1);
    setSelectedDate(d.toISOString().slice(0, 10));
  };

  const handleNextDay = () => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + 1);
    setSelectedDate(d.toISOString().slice(0, 10));
  };

  const handleOpenCreateShift = (techId?: number) => {
    setEditingShift(null);
    setDefaultTechId(techId);
    setIsFormOpen(true);
  };

  const handleOpenEditShift = (shift: ShiftItem) => {
    if (!canManage) return;
    setEditingShift(shift);
    setDefaultTechId(shift.technician.technician_id);
    setIsFormOpen(true);
  };

  if (!canView) {
    if (!standalone) {
      return (
        <Card className="border border-border">
          <CardContent className="flex flex-col items-center justify-center p-8 text-center">
            <ShieldAlert className="size-10 text-destructive mb-2" />
            <h3 className="text-sm font-semibold">Từ chối truy cập</h3>
            <p className="text-xs text-muted-foreground mt-1 max-w-sm">
              Bạn không có quyền xem lịch đội ngũ kỹ thuật viên.
            </p>
          </CardContent>
        </Card>
      );
    }
    return (
      <Container width="fluid" className="py-8">
        <Card>
          <CardContent className="flex flex-col items-center justify-center p-12 text-center">
            <ShieldAlert className="size-12 text-destructive mb-3" />
            <h3 className="text-base font-semibold">Từ chối truy cập</h3>
            <p className="text-xs text-muted-foreground mt-1 max-w-sm">
              Bạn không có quyền xem lịch đội ngũ kỹ thuật viên. Vui lòng liên hệ quản trị viên.
            </p>
          </CardContent>
        </Card>
      </Container>
    );
  }

  // Danh sách mốc giờ trên trục 24h (mỗi 2 tiếng: 0h, 2h, ... 24h)
  const hourMarkers = Array.from({ length: 13 }, (_, i) => i * 2);

  const content = (
    <div className="flex flex-col gap-4">
      {/* 1. Page Header */}
      {!standalone ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Lịch ca làm việc của kỹ thuật viên theo ngày
            </h3>
            <p className="text-xs text-muted-foreground">
              Theo dõi và xếp ca trực thực tế, khung giờ và trạng thái làm việc cho từng thợ.
            </p>
          </div>
          {canManage && (
            <Button
              size="sm"
              className="h-8 text-xs gap-1.5 font-medium bg-primary text-primary-foreground shadow-xs shrink-0"
              onClick={() => handleOpenCreateShift()}
            >
              <Plus className="size-3.5" />
              Xếp ca mới cho thợ
            </Button>
          )}
        </div>
      ) : (
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text="Lịch đội thợ & Ca làm việc" />
            <ToolbarDescription>
              Theo dõi ca trực, lịch nghỉ phép và công việc thực tế trong ngày của toàn bộ đội ngũ kỹ thuật viên.
            </ToolbarDescription>
          </ToolbarHeading>

          <div className="flex items-center gap-2">
            {canManage && (
              <Button
                size="sm"
                className="h-9 text-xs gap-1.5 font-medium bg-primary text-primary-foreground shadow-xs"
                onClick={() => handleOpenCreateShift()}
              >
                <Plus className="size-3.5" />
                Thêm ca trực mới
              </Button>
            )}
          </div>
        </Toolbar>
      )}

      {/* 2. Controls & Date Navigation */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-card p-3 rounded-xl border border-border/80 shadow-2xs">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="size-8 p-0"
            onClick={handlePrevDay}
            title="Ngày trước"
          >
            <ChevronLeft className="size-4" />
          </Button>

          <div className="flex items-center gap-1.5 bg-muted/40 px-3 py-1.5 rounded-lg border border-border/60">
            <Calendar className="size-3.5 text-primary" />
            <Input
              type="date"
              value={selectedDate}
              onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
              className="h-6 w-32 border-0 bg-transparent p-0 text-xs font-semibold focus-visible:ring-0"
            />
          </div>

          <Button
            variant="outline"
            size="sm"
            className="size-8 p-0"
            onClick={handleNextDay}
            title="Ngày tiếp theo"
          >
            <ChevronRight className="size-4" />
          </Button>

          {selectedDate !== getTodayVnDate() && (
            <Button
              variant="ghost"
              size="sm"
              className="h-8 text-xs text-primary"
              onClick={() => setSelectedDate(getTodayVnDate())}
            >
              Hôm nay
            </Button>
          )}
        </div>

        {/* Quick Stats Badges */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Badge variant="outline" className="gap-1.5 py-1 px-2.5 bg-muted/30">
            <Users className="size-3 text-muted-foreground" />
            <span>
              <strong>{stats.totalTechs}</strong> thợ có lịch
            </span>
          </Badge>
          <Badge variant="outline" className="gap-1.5 py-1 px-2.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30">
            <CheckCircle2 className="size-3" />
            <span>
              <strong>{stats.availableShifts}</strong> ca làm việc
            </span>
          </Badge>
          {stats.unavailableShifts > 0 && (
            <Badge variant="outline" className="gap-1.5 py-1 px-2.5 bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30">
              <Clock className="size-3" />
              <span>
                <strong>{stats.unavailableShifts}</strong> ca nghỉ/bận
              </span>
            </Badge>
          )}
          <Badge variant="outline" className="gap-1.5 py-1 px-2.5 bg-primary/10 text-primary border-primary/30">
            <Briefcase className="size-3" />
            <span>
              <strong>{stats.totalJobs}</strong> công việc
            </span>
          </Badge>

          <Button
            variant="outline"
            size="sm"
            className="h-8 text-xs gap-1.5 ml-1"
            onClick={() => refetch()}
            disabled={isFetching}
            title="Làm mới lịch đội thợ"
          >
            <RefreshCw className={`size-3.5 ${isFetching ? 'animate-spin' : ''}`} />
            Làm mới
          </Button>
        </div>
      </div>

      {/* 3. Timeline Board (Trục 24 giờ) */}
      <Card className="border border-border/80 shadow-2xs overflow-hidden">
        <CardHeader className="p-4 pb-2 border-b border-border/60 bg-muted/20">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Clock className="size-4 text-primary" />
              Biểu đồ phân bổ ca trực & Công việc (24 giờ)
            </CardTitle>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
              <div className="flex items-center gap-1">
                <div className="size-2.5 rounded bg-emerald-500" />
                <span>Ca làm việc</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="size-2.5 rounded bg-amber-500" />
                <span>Nghỉ / Bận</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="size-2.5 rounded bg-sky-500" />
                <span>Công việc</span>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {isLoading ? (
            <div className="divide-y divide-border/60 p-4 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4 pt-3 first:pt-0">
                  <div className="flex items-center gap-2.5 w-44 shrink-0">
                    <Skeleton className="size-8 rounded-full" />
                    <div className="space-y-1.5 flex-1">
                      <Skeleton className="h-3.5 w-28" />
                      <Skeleton className="h-2.5 w-20" />
                    </div>
                  </div>
                  <Skeleton className="h-8 flex-1 rounded-md" />
                </div>
              ))}
            </div>
          ) : isError ? (
            <div className="p-8 text-center text-xs text-destructive flex flex-col items-center gap-2">
              <AlertCircle className="size-6" />
              <span>Không thể tải dữ liệu ca trực từ máy chủ.</span>
              <Button variant="outline" size="sm" onClick={() => refetch()} className="h-7 text-xs">
                Thử lại
              </Button>
            </div>
          ) : technicians.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-16 text-center text-muted-foreground">
              <Calendar className="size-10 mb-2 opacity-40 text-muted-foreground" />
              <p className="text-sm font-semibold text-foreground">Không có thợ nào có ca hoặc việc trong ngày này</p>
              <p className="text-xs mt-1 max-w-sm">
                Ngày {selectedDate} chưa có kỹ thuật viên nào được phân ca trực hoặc nhận đơn hẹn.
              </p>
              {canManage && (
                <Button
                  size="sm"
                  className="mt-4 text-xs gap-1.5 bg-primary text-primary-foreground"
                  onClick={() => handleOpenCreateShift()}
                >
                  <Plus className="size-3.5" />
                  Tạo ca trực đầu tiên
                </Button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto min-w-[850px]">
              {/* Header: Timeline Hour Markers */}
              <div className="flex border-b border-border/80 bg-muted/40 text-[10px] font-mono text-muted-foreground">
                <div className="w-[220px] p-2.5 border-r border-border/60 shrink-0 font-sans font-semibold">
                  Kỹ thuật viên
                </div>
                <div className="flex-1 relative h-8 flex items-center">
                  {hourMarkers.map((hour) => {
                    const left = (hour / 24) * 100;
                    return (
                      <div
                        key={hour}
                        className="absolute -translate-x-1/2 flex flex-col items-center"
                        style={{ left: `${left}%` }}
                      >
                        <span>{hour}:00</span>
                        <div className="h-1.5 w-px bg-border/80" />
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Rows: Each Technician */}
              <div className="divide-y divide-border/60">
                {technicians.map((t) => {
                  return (
                    <div key={t.technician.technician_id} className="flex hover:bg-muted/15 transition-colors group">
                      {/* Left Column: Technician Profile */}
                      <div className="w-[220px] p-3 border-r border-border/60 shrink-0 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 overflow-hidden">
                          <div className="size-7 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center shrink-0">
                            <User className="size-3.5" />
                          </div>
                          <div className="flex flex-col truncate">
                            <span className="font-semibold text-xs text-foreground truncate" title={t.technician.full_name}>
                              {t.technician.full_name}
                            </span>
                            <span className="text-[10px] text-muted-foreground font-mono">
                              {t.technician.employee_code || `ID #${t.technician.technician_id}`}
                              {t.technician.phone ? ` • ${t.technician.phone}` : ''}
                            </span>
                          </div>
                        </div>

                        {canManage && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="size-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={() => handleOpenCreateShift(t.technician.technician_id)}
                            title="Thêm ca trực cho thợ này"
                          >
                            <Plus className="size-3.5" />
                          </Button>
                        )}
                      </div>

                      {/* Right Column: 24h Timeline Track */}
                      <div className="flex-1 relative h-16 p-1">
                        {/* Grid vertical lines */}
                        {hourMarkers.map((hour) => (
                          <div
                            key={hour}
                            className="absolute top-0 bottom-0 w-px bg-border/20 pointer-events-none"
                            style={{ left: `${(hour / 24) * 100}%` }}
                          />
                        ))}

                        {/* Shifts Bars */}
                        {t.shifts?.map((shift) => {
                          const left = getTimePosition(shift.starts_at);
                          const right = getTimePosition(shift.ends_at);
                          const width = Math.max(3, right - left);

                          const isAvailable = shift.shift_status === 'AVAILABLE';
                          const isCancelled = shift.shift_status === 'CANCELLED';

                          const startText = new Date(shift.starts_at).toLocaleTimeString('vi-VN', {
                            hour: '2-digit',
                            minute: '2-digit',
                          });
                          const endText = new Date(shift.ends_at).toLocaleTimeString('vi-VN', {
                            hour: '2-digit',
                            minute: '2-digit',
                          });

                          return (
                            <div
                              key={shift.shift_id}
                              onClick={() => handleOpenEditShift(shift)}
                              style={{ left: `${left}%`, width: `${width}%` }}
                              className={`absolute top-1.5 h-6 rounded px-1.5 text-[10px] flex items-center justify-between truncate cursor-pointer transition-transform hover:scale-[1.01] shadow-2xs ${
                                isAvailable
                                  ? 'bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30'
                                  : isCancelled
                                  ? 'bg-muted/60 text-muted-foreground border border-border line-through'
                                  : 'bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/40 hover:bg-amber-500/30'
                              }`}
                              title={`${shift.shift_status === 'AVAILABLE' ? 'Ca làm việc' : 'Ca nghỉ/bận'}: ${startText} - ${endText}${
                                shift.status_reason ? ` (${shift.status_reason})` : ''
                              } ${canManage ? '- Bấm để sửa' : ''}`}
                            >
                              <span className="font-mono font-medium truncate">
                                {startText}-{endText}
                              </span>
                              {shift.status_reason && (
                                <span className="text-[9px] italic truncate ml-1 opacity-80">
                                  {shift.status_reason}
                                </span>
                              )}
                            </div>
                          );
                        })}

                        {/* Jobs Bars */}
                        {t.jobs?.map((job) => {
                          const left = getTimePosition(job.scheduled_start);
                          const right = getTimePosition(job.scheduled_end);
                          const width = Math.max(2.5, right - left);

                          const startText = new Date(job.scheduled_start).toLocaleTimeString('vi-VN', {
                            hour: '2-digit',
                            minute: '2-digit',
                          });
                          const endText = new Date(job.scheduled_end).toLocaleTimeString('vi-VN', {
                            hour: '2-digit',
                            minute: '2-digit',
                          });

                          return (
                            <div
                              key={job.assignment_id}
                              style={{ left: `${left}%`, width: `${width}%` }}
                              className="absolute bottom-1.5 h-5 rounded px-1 text-[9px] font-mono flex items-center gap-1 bg-sky-500/30 text-sky-900 dark:text-sky-200 border border-sky-500/50 truncate shadow-2xs"
                              title={`Việc #${job.request_code} (Lượt ${job.visit_number}): ${startText} - ${endText} [${job.visit_status}]`}
                            >
                              <Briefcase className="size-2.5 shrink-0 text-sky-600 dark:text-sky-400" />
                              <span className="truncate">{job.request_code}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 4. Shift Form Dialog */}
      <ShiftFormDialog
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        selectedDate={selectedDate}
        editingShift={editingShift}
        defaultTechnicianId={defaultTechId}
      />
    </div>
  );

  if (!standalone) {
    return content;
  }

  return (
    <Container width="fluid" className="flex flex-col gap-5 py-5">
      {content}
    </Container>
  );
}
