import { useMemo } from 'react';
import {
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  Star,
  UserCheck,
  UserX,
  Wrench,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Appointment,
  Technician,
} from '../types/dispatch.types';
import { useActiveCategoriesQuery } from '@/pages/services/api/services.queries';
import { CategoryIcon } from '@/pages/services/category-icon';
import { findMatchingCategory } from '@/pages/users/utils/specialty-category-mapper';

interface TechnicianWorkloadListProps {
  technicians: Technician[];
  appointments: Appointment[];
  selectedDate: string;
  onSelectTechnician?: (technician: Technician) => void;
  onQuickAssign?: (technician: Technician) => void;
  hasUnassignedSelected?: boolean;
}

const getTodayDateString = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export function TechnicianWorkloadList({
  technicians,
  appointments,
  selectedDate,
  onQuickAssign,
  hasUnassignedSelected = false,
}: TechnicianWorkloadListProps) {
  const { data: activeCategories = [] } = useActiveCategoriesQuery();

  // Map appointments to each technician
  const apptsByTech = useMemo(() => {
    const map = new Map<string, Appointment[]>();
    const todayStr = getTodayDateString();

    for (const tech of technicians) {
      const techKey = String(tech.id);
      const matched = appointments.filter((appt) => {
        // Chỉ tính các đơn không bị hủy
        if (appt.status === 'CANCELLED') return false;

        // 1. Kiểm tra xem đơn có thuộc về KTV này không
        const isMatchedTech =
          (appt.assignedTechnicianId != null &&
            (String(appt.assignedTechnicianId) === String(tech.id) ||
             (tech.userId != null && String(appt.assignedTechnicianId) === String(tech.userId)))) ||
          (appt.assignedTechnicianCode &&
            tech.employeeCode &&
            appt.assignedTechnicianCode.trim().toLowerCase() === tech.employeeCode.trim().toLowerCase()) ||
          (appt.assignedTechnicianName &&
            tech.name &&
            appt.assignedTechnicianName.trim().toLowerCase() === tech.name.trim().toLowerCase());

        if (!isMatchedTech) return false;

        // 2. Kiểm tra ngày: Đúng ngày đang chọn, HOẶC đơn đang trong tiến trình hôm nay
        if (appt.appointmentDate === selectedDate) return true;
        if (selectedDate === todayStr && (appt.status === 'IN_PROGRESS' || appt.status === 'ASSIGNED')) {
          return true;
        }

        return false;
      });

      map.set(techKey, matched);
    }

    return map;
  }, [technicians, appointments, selectedDate]);

  return (
    <div className="space-y-4">
      {technicians.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed p-8 text-center text-muted-foreground">
          <UserX className="size-10 mb-2 opacity-50" />
          <p className="text-sm font-medium">Không tìm thấy kỹ thuật viên phù hợp</p>
          <p className="text-xs">Vui lòng thử điều chỉnh bộ lọc tìm kiếm hoặc chuyên môn.</p>
        </div>
      ) : (
        technicians.map((tech) => {
          const techAppointments = (
            apptsByTech.get(String(tech.id)) ||
            (tech.userId != null ? apptsByTech.get(String(tech.userId)) : []) ||
            []
          ).sort((a, b) => a.timeSlot.start.localeCompare(b.timeSlot.start));
          const assignedCount = techAppointments.length;
          const maxCapacity = tech.maxDailyCapacity || 4;
          const percent = Math.min(Math.round((assignedCount / maxCapacity) * 100), 100);

          const hasActiveWork = techAppointments.some(
            (a) => a.status === 'IN_PROGRESS',
          );

          // Xác định vị trí hiển thị:
          // Ưu tiên 1: Đơn đang thực hiện (IN_PROGRESS)
          // Ưu tiên 2: Đơn được gán gần nhất / tiếp theo trong ngày
          // Ưu tiên 3: Vị trí của tech (nếu có từ GPS/tài khoản)
          // Ưu tiên 4: Mặc định Quận Cầu Giấy
          const activeAppt = techAppointments.find((a) => a.status === 'IN_PROGRESS');
          const nextAppt = techAppointments.find((a) => a.status !== 'CANCELLED' && a.status !== 'COMPLETED');
          const referenceAppt = activeAppt || nextAppt || techAppointments[0];

          const displayDistrict =
            referenceAppt?.customer.district && referenceAppt.customer.district !== '—'
              ? referenceAppt.customer.district
              : tech.currentLocation.district;

          let realStatus: 'AVAILABLE' | 'BUSY' | 'ON_LEAVE' = tech.status;
          let workloadBadge = {
            label: 'Rảnh rỗi',
            color: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
            barColor: 'bg-emerald-500',
          };

          if (tech.status === 'ON_LEAVE') {
            realStatus = 'ON_LEAVE';
            workloadBadge = {
              label: 'Nghỉ phép',
              color: 'bg-muted text-muted-foreground border-border',
              barColor: 'bg-muted-foreground/40',
            };
          } else if (assignedCount > maxCapacity) {
            realStatus = 'BUSY';
            workloadBadge = {
              label: 'Quá tải',
              color: 'bg-destructive/10 text-destructive border-destructive/20',
              barColor: 'bg-destructive',
            };
          } else if (assignedCount === maxCapacity) {
            realStatus = 'BUSY';
            workloadBadge = {
              label: 'Đầy tải',
              color: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
              barColor: 'bg-amber-500',
            };
          } else if (hasActiveWork) {
            realStatus = 'BUSY';
            workloadBadge = {
              label: 'Đang làm việc',
              color: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
              barColor: 'bg-amber-500',
            };
          } else if (assignedCount >= 2) {
            realStatus = 'BUSY';
            workloadBadge = {
              label: 'Tối ưu',
              color: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20',
              barColor: 'bg-sky-500',
            };
          } else if (assignedCount === 1) {
            realStatus = 'BUSY';
            workloadBadge = {
              label: 'Đã nhận 1 đơn',
              color: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
              barColor: 'bg-blue-500',
            };
          } else {
            // assignedCount === 0
            realStatus = 'AVAILABLE';
            workloadBadge = {
              label: 'Rảnh rỗi',
              color: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
              barColor: 'bg-emerald-500',
            };
          }

          return (
            <Card
              key={tech.id}
              className="transition-all hover:border-primary/40 hover:shadow-xs"
            >
              <CardContent className="p-4 space-y-3.5">
                {/* Header: Info & Status */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <div className="size-11 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center text-sm ring-2 ring-background shrink-0">
                        {tech.name.split(' ').slice(-2).map((n) => n[0]).join('')}
                      </div>
                      <span
                        className={`absolute bottom-0 right-0 size-3 rounded-full ring-2 ring-card ${
                          realStatus === 'AVAILABLE'
                            ? 'bg-emerald-500'
                            : realStatus === 'BUSY'
                            ? 'bg-amber-500'
                            : 'bg-muted-foreground'
                        }`}
                        title={
                          realStatus === 'AVAILABLE'
                            ? 'Khả dụng (Rảnh rỗi - 0 đơn trong ngày)'
                            : realStatus === 'BUSY'
                            ? `Đang bận (${assignedCount} đơn trong ngày)`
                            : 'Nghỉ phép'
                        }
                      />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-foreground">
                          {tech.name}
                        </span>
                        <span className="text-xs font-mono text-muted-foreground">
                          ({tech.employeeCode})
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground mt-0.5">
                        <span className="flex items-center gap-1" title={referenceAppt ? `Theo địa chỉ đơn: ${referenceAppt.requestCode}` : undefined}>
                          <MapPin className="size-3 text-primary" />
                          {displayDistrict}
                        </span>
                        <span className="flex items-center gap-1">
                          <Phone className="size-3" />
                          {tech.phone}
                        </span>
                        <span
                          className="flex items-center gap-1 text-amber-500 font-medium"
                          title="Đánh giá sao và tổng số đơn đã hoàn thành trong lịch sử"
                        >
                          <Star className="size-3 fill-amber-500 text-amber-500" />
                          {tech.rating} ({tech.completedJobs} đơn xong)
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <Badge variant="outline" className={`text-xs ${workloadBadge.color}`}>
                      {workloadBadge.label}
                    </Badge>
                    <span className="text-xs text-muted-foreground font-mono">
                      {tech.shift.startTime === '--:--' ? (
                        <span className="text-amber-500 font-sans">Chưa xếp ca</span>
                      ) : (
                        `Ca: ${tech.shift.startTime} - ${tech.shift.endTime}`
                      )}
                    </span>
                  </div>
                </div>

                {/* Specialties list */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {tech.specialties.length > 0 ? (
                    tech.specialties.map((spec, i) => {
                      const cat = findMatchingCategory(spec, activeCategories);
                      return (
                        <Badge
                          key={i}
                          variant="secondary"
                          className="text-[11px] font-normal py-0.5 px-2 bg-secondary/60 text-secondary-foreground inline-flex items-center gap-1"
                        >
                          {cat ? (
                            <CategoryIcon
                              name={cat.icon || cat.type_icon}
                              color={cat.color_icon}
                              className="inline-flex size-3.5 shrink-0 items-center justify-center rounded"
                              iconClassName="size-2"
                            />
                          ) : (
                            <Wrench className="size-2.5 mr-0.5 opacity-70" />
                          )}
                          <span>{cat ? cat.category_name : spec}</span>
                        </Badge>
                      );
                    })
                  ) : (
                    <span className="text-[11px] text-muted-foreground/70 italic flex items-center gap-1 py-0.5">
                      <Wrench className="size-3 opacity-40" />
                      Chưa gán chuyên môn
                    </span>
                  )}
                </div>

                {/* Workload Capacity Meter */}
                <div className="rounded-lg bg-muted/40 p-2.5 border border-border/60 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-muted-foreground flex items-center gap-1.5">
                      <Clock className="size-3.5 text-primary" />
                      Tải công việc trong ngày
                    </span>
                    <span className="font-bold text-foreground">
                      {assignedCount} / {maxCapacity} đơn ({percent}%)
                    </span>
                  </div>
                  <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 rounded-full ${workloadBadge.barColor}`}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>

                {/* Schedule timeline slots */}
                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-muted-foreground">
                    Lịch trình ngày {selectedDate}:
                  </div>
                  {techAppointments.length === 0 ? (
                    <div className="text-xs text-emerald-600 dark:text-emerald-400 bg-emerald-500/5 rounded p-2 border border-emerald-500/20 flex items-center gap-1.5">
                      <CheckCircle2 className="size-3.5" />
                      Chưa có lịch hẹn nào — Sẵn sàng tiếp nhận đơn mới.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {techAppointments.map((appt) => (
                        <div
                          key={appt.id}
                          className="flex items-center justify-between p-2 rounded border border-border/80 bg-background text-xs"
                        >
                          <div className="flex items-center gap-2 truncate">
                            <span className="font-mono font-bold text-primary shrink-0">
                              {appt.timeSlot.start} - {appt.timeSlot.end}
                            </span>
                            <CategoryIcon
                              name={appt.service.categoryIcon}
                              color={appt.service.categoryColor}
                              className="inline-flex size-4 shrink-0 items-center justify-center rounded"
                              iconClassName="size-2.5"
                            />
                            <span className="truncate text-muted-foreground" title={appt.service.name}>
                              {appt.requestCode} • {appt.service.name}
                            </span>
                          </div>
                          <Badge
                            variant="outline"
                            className="text-[10px] py-0 px-1.5 shrink-0 ml-1 font-mono"
                          >
                            {appt.customer.district}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Quick Action when unassigned appointment is selected */}
                {hasUnassignedSelected && tech.status !== 'ON_LEAVE' && (
                  <div className="pt-1 flex justify-end">
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs h-7 gap-1 border-primary/30 text-primary hover:bg-primary hover:text-primary-foreground"
                      onClick={() => onQuickAssign?.(tech)}
                    >
                      <UserCheck className="size-3.5" />
                      Phân công đơn đang chọn cho KTV này
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })
      )}
    </div>
  );
}

