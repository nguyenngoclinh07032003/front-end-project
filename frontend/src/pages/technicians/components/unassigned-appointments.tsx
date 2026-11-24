import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  Bell,
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  UserPlus,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Appointment,
  AppointmentPriority,
  NotificationStatus,
} from '../types/dispatch.types';
import { CategoryIcon } from '@/pages/services/category-icon';

interface UnassignedAppointmentsProps {
  appointments: Appointment[];
  selectedDate: string;
  onOpenAssign: (appointment: Appointment) => void;
  onOpenReassign: (appointment: Appointment) => void;
  onOpenNotify: (appointment: Appointment) => void;
  selectedAppointmentId?: string | null;
  onSelectAppointment?: (appointment: Appointment) => void;
}

function getPriorityBadge(priority: AppointmentPriority) {
  switch (priority) {
    case 'URGENT':
    case 'HIGH':
      return {
        label: 'Khẩn cấp',
        className: 'bg-destructive/10 text-destructive border-destructive/20',
      };
    case 'MEDIUM':
      return {
        label: 'Ưu tiên vừa',
        className: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
      };
    default:
      return {
        label: 'Bình thường',
        className: 'bg-muted text-muted-foreground border-border',
      };
  }
}

function getNotificationBadge(status: NotificationStatus | null, notified: boolean) {
  if (!notified || !status || status === 'PENDING') {
    return {
      label: 'Chưa thông báo',
      className: 'bg-muted/60 text-muted-foreground',
    };
  }
  if (status === 'CONFIRMED') {
    return {
      label: 'KTV đã nhận',
      className: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
    };
  }
  return {
    label: 'Đã gửi tin',
    className: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20',
  };
}

const getTodayDateString = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export function UnassignedAppointments({
  appointments,
  selectedDate,
  onOpenAssign,
  onOpenReassign,
  onOpenNotify,
  selectedAppointmentId,
  onSelectAppointment,
}: UnassignedAppointmentsProps) {
  const [tab, setTab] = useState<'UNASSIGNED' | 'ASSIGNED' | 'ALL'>('UNASSIGNED');
  const [showAllDatesUnassigned, setShowAllDatesUnassigned] = useState(false);
  const [showAllDatesAssigned, setShowAllDatesAssigned] = useState(false);

  const todayStr = getTodayDateString();
  const dateAppointments = appointments.filter((a) => {
    if (a.status === 'CANCELLED') return false;
    if (a.appointmentDate === selectedDate) return true;
    if (selectedDate === todayStr && (a.status === 'IN_PROGRESS' || a.status === 'ASSIGNED')) {
      return true;
    }
    return false;
  });

  const allUnassignedList = appointments.filter((a) => a.status === 'UNASSIGNED');
  const dateUnassignedList = dateAppointments.filter((a) => a.status === 'UNASSIGNED');
  const unassignedList = showAllDatesUnassigned ? allUnassignedList : dateUnassignedList;

  const allAssignedList = appointments.filter(
    (a) => a.status === 'ASSIGNED' || a.status === 'IN_PROGRESS',
  );
  const dateAssignedList = dateAppointments.filter(
    (a) => a.status === 'ASSIGNED' || a.status === 'IN_PROGRESS',
  );
  const assignedList = showAllDatesAssigned ? allAssignedList : dateAssignedList;

  const displayedList =
    tab === 'UNASSIGNED'
      ? unassignedList
      : tab === 'ASSIGNED'
      ? assignedList
      : dateAppointments;

  return (
    <div className="space-y-3">
      {/* Sub Tabs */}
      <Tabs value={tab} onValueChange={(v) => setTab(v as any)} className="w-full">
        <TabsList className="grid grid-cols-3 w-full h-9">
          <TabsTrigger value="UNASSIGNED" className="text-xs gap-1.5">
            Chờ điều phối
            {unassignedList.length > 0 && (
              <Badge
                variant="secondary"
                className="size-5 p-0 flex items-center justify-center text-[10px] rounded-full bg-amber-500 text-white font-bold"
              >
                {unassignedList.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="ASSIGNED" className="text-xs gap-1.5">
            Đã phân công ({assignedList.length})
          </TabsTrigger>
          <TabsTrigger value="ALL" className="text-xs">
            Tất cả ({dateAppointments.length})
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Thông báo nếu có đơn chờ điều phối ở các ngày khác */}
      {tab === 'UNASSIGNED' && allUnassignedList.length > dateUnassignedList.length && (
        <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-xs flex items-center justify-between gap-2">
          <span className="text-amber-800 dark:text-amber-300">
            {showAllDatesUnassigned
              ? `Đang hiển thị toàn bộ ${allUnassignedList.length} đơn chờ điều phối.`
              : `Có ${allUnassignedList.length - dateUnassignedList.length} đơn chờ điều phối vào các ngày khác.`}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-6 text-[11px] px-2 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 font-medium"
            onClick={() => setShowAllDatesUnassigned((prev) => !prev)}
          >
            {showAllDatesUnassigned ? `Chỉ xem ngày ${selectedDate}` : 'Xem tất cả'}
          </Button>
        </div>
      )}

      {/* Thông báo nếu có đơn đã phân công ở các ngày khác */}
      {tab === 'ASSIGNED' && allAssignedList.length > dateAssignedList.length && (
        <div className="p-2.5 rounded-lg bg-sky-500/10 border border-sky-500/20 text-xs flex items-center justify-between gap-2">
          <span className="text-sky-800 dark:text-sky-300">
            {showAllDatesAssigned
              ? `Đang hiển thị toàn bộ ${allAssignedList.length} đơn đã phân công.`
              : `Có ${allAssignedList.length - dateAssignedList.length} đơn đã phân công ở các ngày khác.`}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-6 text-[11px] px-2 text-sky-700 dark:text-sky-300 hover:bg-sky-500/20 font-medium"
            onClick={() => setShowAllDatesAssigned((prev) => !prev)}
          >
            {showAllDatesAssigned ? `Chỉ xem ngày ${selectedDate}` : 'Xem tất cả'}
          </Button>
        </div>
      )}

      {/* Appointment Cards List */}
      <div className="space-y-2.5 max-h-[720px] overflow-y-auto pr-1">
        {displayedList.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed p-8 text-center text-muted-foreground">
            <CheckCircle2 className="size-9 mb-2 text-emerald-500/70" />
            <p className="text-sm font-medium">Không có lịch hẹn nào</p>
            <p className="text-xs">
              {tab === 'UNASSIGNED'
                ? 'Tất cả các đơn trong ngày đã được phân công thành công!'
                : 'Chưa có lịch hẹn được ghi nhận cho ngày này.'}
            </p>
          </div>
        ) : (
          displayedList.map((appt) => {
            const isSelected = selectedAppointmentId === appt.id;
            const priorityInfo = getPriorityBadge(appt.priority);
            const notifInfo = getNotificationBadge(
              appt.notificationStatus,
              appt.notified,
            );

            return (
              <Card
                key={appt.id}
                onClick={() => onSelectAppointment?.(appt)}
                className={`cursor-pointer transition-all border ${
                  isSelected
                    ? 'border-primary ring-2 ring-primary/20 shadow-xs'
                    : 'border-border/70 hover:border-border hover:shadow-2xs'
                }`}
              >
                <CardContent className="p-3.5 space-y-2.5">
                  {/* Top Bar: Code, Time & Priority */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-xs text-primary">
                        {appt.requestCode}
                      </span>
                      <Badge
                        variant="outline"
                        className={`text-[10px] py-0 px-1.5 ${priorityInfo.className}`}
                      >
                        {priorityInfo.label}
                      </Badge>
                    </div>

                    <div className="flex items-center gap-1 font-mono text-xs font-semibold text-foreground bg-muted/60 px-2 py-0.5 rounded">
                      <Clock className="size-3 text-primary shrink-0" />
                      {appt.timeSlot.start} - {appt.timeSlot.end}
                    </div>
                  </div>

                  {/* Service Info with Category Icon */}
                  <div className="flex items-start gap-2.5">
                    <CategoryIcon
                      name={appt.service.categoryIcon}
                      color={appt.service.categoryColor}
                      className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg mt-0.5"
                      iconClassName="size-3.5"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-semibold text-foreground truncate" title={appt.service.name}>
                        {appt.service.name}
                      </div>
                      <div className="text-[11px] text-muted-foreground flex items-center gap-1.5 mt-0.5">
                        <span className="font-medium text-foreground/85">{appt.service.category}</span>
                        <span>•</span>
                        <span>Dự kiến ~{appt.service.estimatedDurationMinutes}p</span>
                      </div>
                    </div>
                  </div>

                  {/* Customer Info */}
                  <div className="rounded-lg bg-muted/30 p-2 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-foreground">{appt.customer.name}</span>
                      <span className="text-muted-foreground font-mono flex items-center gap-1">
                        <Phone className="size-3" />
                        {appt.customer.phone}
                      </span>
                    </div>
                    <div className="text-[11px] text-muted-foreground flex items-center gap-1 truncate">
                      <MapPin className="size-3 text-primary shrink-0" />
                      <span className="truncate">
                        {appt.customer.address}, {appt.customer.district}
                      </span>
                    </div>
                  </div>

                  {/* Note if any */}
                  {appt.note && (
                    <div className="text-[11px] text-amber-700 dark:text-amber-300 bg-amber-500/10 p-1.5 rounded border border-amber-500/20 italic">
                      Ghi chú: {appt.note}
                    </div>
                  )}

                  {/* Bottom Action Footer */}
                  <div className="flex items-center justify-between pt-1 border-t border-border/50">
                    {appt.status === 'UNASSIGNED' ? (
                      <>
                        <span className="text-[11px] font-medium text-amber-600 dark:text-amber-400 flex items-center gap-1">
                          <AlertTriangle className="size-3" />
                          Chưa có KTV phụ trách
                        </span>
                        <Button
                          size="sm"
                          className="h-7 text-xs gap-1 font-medium shadow-xs"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenAssign(appt);
                          }}
                        >
                          <UserPlus className="size-3.5" />
                          Phân công KTV
                        </Button>
                      </>
                    ) : (
                      <>
                        <div className="flex items-center gap-1.5 text-xs truncate">
                          <div className="size-5 rounded-full bg-primary/10 text-primary font-bold text-[10px] flex items-center justify-center shrink-0">
                            KTV
                          </div>
                          <span className="font-medium text-foreground truncate">
                            {appt.assignedTechnicianName}
                          </span>
                          <Badge
                            variant="outline"
                            className={`text-[9px] py-0 px-1 ${notifInfo.className}`}
                          >
                            {notifInfo.label}
                          </Badge>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-6 text-[11px] px-2 gap-1"
                            title="Gửi thông báo phân công cho KTV & Khách"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenNotify(appt);
                            }}
                          >
                            <Bell className="size-3" />
                            Báo KTV
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-6 text-[11px] px-2 gap-1 text-muted-foreground hover:text-foreground"
                            title="Điều phối lại / Chuyển KTV khác"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenReassign(appt);
                            }}
                          >
                            <ArrowRightLeft className="size-3" />
                            Đổi KTV
                          </Button>
                        </div>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}

