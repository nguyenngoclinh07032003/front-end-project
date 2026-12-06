import {
  AlertCircle,
  BellRing,
  CalendarCheck,
  CheckCircle,
  Clock,
  Gauge,
  Users,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Appointment, Technician } from '../types/dispatch.types';

interface DispatchMetricsProps {
  technicians: Technician[];
  appointments: Appointment[];
  selectedDate: string;
}

const getTodayDateString = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export function DispatchMetrics({
  technicians,
  appointments,
  selectedDate,
}: DispatchMetricsProps) {
  const todayStr = getTodayDateString();
  const dateAppointments = appointments.filter((a) => {
    if (a.status === 'CANCELLED') return false;
    if (a.appointmentDate === selectedDate) return true;
    if (selectedDate === todayStr && (a.status === 'IN_PROGRESS' || a.status === 'ASSIGNED')) {
      return true;
    }
    return false;
  });

  const totalTechs = technicians.length;
  const onLeaveTechs = technicians.filter((t) => t.status === 'ON_LEAVE').length;

  // Xác định thợ có đơn trong ngày đang chọn
  const busyTechKeys = new Set<string>();
  for (const appt of dateAppointments) {
    if ((appt.status === 'ASSIGNED' || appt.status === 'IN_PROGRESS') && appt.assignedTechnicianId) {
      busyTechKeys.add(String(appt.assignedTechnicianId));
    }
  }

  const busyTechsCount = technicians.filter((t) => {
    if (t.status === 'ON_LEAVE') return false;
    if (busyTechKeys.has(String(t.id))) return true;
    if (t.userId != null && busyTechKeys.has(String(t.userId))) return true;
    return false;
  }).length;

  const onDutyCount = Math.max(0, totalTechs - onLeaveTechs);
  const availableTechs = Math.max(0, onDutyCount - busyTechsCount);

  const unassignedCount = dateAppointments.filter(
    (a) => a.status === 'UNASSIGNED',
  ).length;

  const assignedAppointments = dateAppointments.filter(
    (a) => a.status === 'ASSIGNED' || a.status === 'IN_PROGRESS',
  );

  const confirmedNotifications = assignedAppointments.filter(
    (a) => a.notificationStatus === 'CONFIRMED',
  ).length;

  // Calculate overall capacity utilization
  const totalCapacity = technicians
    .filter((t) => t.status !== 'ON_LEAVE')
    .reduce((acc, t) => acc + (t.maxDailyCapacity || 4), 0);
  const totalAssignedJobs = assignedAppointments.length;
  const utilizationPercent =
    totalCapacity > 0 ? Math.round((totalAssignedJobs / totalCapacity) * 100) : 0;

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
      {/* 1. KTV trực ca */}
      <Card className="border-border/70 shadow-xs">
        <CardContent className="p-4 flex items-center justify-between gap-2">
          <div className="space-y-1 min-w-0">
            <span className="text-xs font-medium text-muted-foreground">KTV trực ca</span>
            <div className="text-2xl font-bold tracking-tight tabular-nums text-foreground">
              {onDutyCount}{' '}
              <span className="text-xs font-normal text-muted-foreground">/ {totalTechs}</span>
            </div>
            <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1 truncate">
              <CheckCircle className="size-3 shrink-0" />
              <span className="truncate">
                {availableTechs} rảnh · {busyTechsCount} bận · {onLeaveTechs} nghỉ
              </span>
            </div>
          </div>
          <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Users className="size-5" />
          </div>
        </CardContent>
      </Card>

      {/* 2. Đơn chờ điều phối */}
      <Card
        className={`shadow-xs transition-colors ${
          unassignedCount > 0 ? 'border-amber-500/40 bg-amber-500/5' : 'border-border/70'
        }`}
      >
        <CardContent className="p-4 flex items-center justify-between gap-2">
          <div className="space-y-1 min-w-0">
            <span className="text-xs font-medium text-muted-foreground">Chờ điều phối</span>
            <div
              className={`text-2xl font-bold tracking-tight tabular-nums ${
                unassignedCount > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-foreground'
              }`}
            >
              {unassignedCount}{' '}
              <span className="text-xs font-normal text-muted-foreground">đơn</span>
            </div>
            <div className="text-[11px] text-muted-foreground flex items-center gap-1">
              {unassignedCount > 0 ? (
                <>
                  <AlertCircle className="size-3 shrink-0 text-amber-500" />
                  <span className="truncate">Cần phân công ngay</span>
                </>
              ) : (
                <>
                  <CheckCircle className="size-3 shrink-0 text-emerald-500" />
                  <span className="truncate">Đã phân công hết</span>
                </>
              )}
            </div>
          </div>
          <div
            className={`size-10 rounded-xl flex items-center justify-center shrink-0 ${
              unassignedCount > 0
                ? 'bg-amber-500/20 text-amber-600 dark:text-amber-400'
                : 'bg-muted text-muted-foreground'
            }`}
          >
            <Clock className="size-5" />
          </div>
        </CardContent>
      </Card>

      {/* 3. Tỷ lệ lấp đầy ca */}
      <Card className="border-border/70 shadow-xs">
        <CardContent className="p-4 flex items-center justify-between gap-2">
          <div className="space-y-1 min-w-0 flex-1">
            <span className="text-xs font-medium text-muted-foreground">Tải công việc</span>
            <div className="text-2xl font-bold tracking-tight tabular-nums text-foreground">
              {utilizationPercent}%{' '}
              <span className="text-xs font-normal text-muted-foreground">
                ({totalAssignedJobs}/{totalCapacity})
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className={`h-full rounded-full transition-all ${
                  utilizationPercent >= 90
                    ? 'bg-destructive'
                    : utilizationPercent >= 70
                      ? 'bg-amber-500'
                      : 'bg-sky-500'
                }`}
                style={{ width: `${Math.min(100, utilizationPercent)}%` }}
              />
            </div>
          </div>
          <div className="size-10 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
            <Gauge className="size-5" />
          </div>
        </CardContent>
      </Card>

      {/* 4. Trạng thái xác nhận */}
      <Card className="border-border/70 shadow-xs">
        <CardContent className="p-4 flex items-center justify-between gap-2">
          <div className="space-y-1 min-w-0">
            <span className="text-xs font-medium text-muted-foreground">KTV xác nhận</span>
            <div className="text-2xl font-bold tracking-tight tabular-nums text-foreground">
              {confirmedNotifications}{' '}
              <span className="text-xs font-normal text-muted-foreground">
                / {assignedAppointments.length} đơn
              </span>
            </div>
            <div className="text-[11px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1 truncate">
              <BellRing className="size-3 shrink-0" />
              <span className="truncate">Thông báo phân công tức thời</span>
            </div>
          </div>
          <div className="size-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <CalendarCheck className="size-5" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

