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
      <Card className="border-border/60 shadow-2xs">
        <CardContent className="p-3.5 flex items-center justify-between">
          <div className="space-y-0.5">
            <span className="text-xs font-medium text-muted-foreground">KTV Trực ca</span>
            <div className="text-xl font-bold text-foreground">
              {onDutyCount}{' '}
              <span className="text-xs font-normal text-muted-foreground">/ {totalTechs}</span>
            </div>
            <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
              <CheckCircle className="size-3" />
              {availableTechs} KTV đang rảnh ({busyTechsCount} đang bận, {onLeaveTechs} nghỉ phép)
            </div>
          </div>
          <div className="size-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Users className="size-5" />
          </div>
        </CardContent>
      </Card>

      {/* 2. Đơn chờ điều phối */}
      <Card
        className={`shadow-2xs transition-colors ${
          unassignedCount > 0 ? 'border-amber-500/40 bg-amber-500/5' : 'border-border/60'
        }`}
      >
        <CardContent className="p-3.5 flex items-center justify-between">
          <div className="space-y-0.5">
            <span className="text-xs font-medium text-muted-foreground">Chờ điều phối</span>
            <div
              className={`text-xl font-bold ${
                unassignedCount > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-foreground'
              }`}
            >
              {unassignedCount} <span className="text-xs font-normal text-muted-foreground">đơn</span>
            </div>
            <div className="text-[11px] text-muted-foreground flex items-center gap-1">
              {unassignedCount > 0 ? (
                <>
                  <AlertCircle className="size-3 text-amber-500" />
                  Cần phân công ngay
                </>
              ) : (
                <>
                  <CheckCircle className="size-3 text-emerald-500" />
                  Đã phân công hết
                </>
              )}
            </div>
          </div>
          <div
            className={`size-10 rounded-lg flex items-center justify-center shrink-0 ${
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
      <Card className="border-border/60 shadow-2xs">
        <CardContent className="p-3.5 flex items-center justify-between">
          <div className="space-y-0.5">
            <span className="text-xs font-medium text-muted-foreground">Tải công việc</span>
            <div className="text-xl font-bold text-foreground">
              {utilizationPercent}%{' '}
              <span className="text-xs font-normal text-muted-foreground">
                ({totalAssignedJobs}/{totalCapacity})
              </span>
            </div>
            <div className="text-[11px] text-muted-foreground">
              Định mức: Tối đa 4 đơn/KTV/ngày
            </div>
          </div>
          <div className="size-10 rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
            <Gauge className="size-5" />
          </div>
        </CardContent>
      </Card>

      {/* 4. Trạng thái xác nhận */}
      <Card className="border-border/60 shadow-2xs">
        <CardContent className="p-3.5 flex items-center justify-between">
          <div className="space-y-0.5">
            <span className="text-xs font-medium text-muted-foreground">KTV Xác nhận</span>
            <div className="text-xl font-bold text-foreground">
              {confirmedNotifications}{' '}
              <span className="text-xs font-normal text-muted-foreground">
                / {assignedAppointments.length} đơn
              </span>
            </div>
            <div className="text-[11px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <BellRing className="size-3" />
              Thông báo phân công tức thời
            </div>
          </div>
          <div className="size-10 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <CalendarCheck className="size-5" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

