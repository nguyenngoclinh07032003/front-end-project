import { useMemo, useState } from 'react';
import { Container } from '@/components/common/container';
import {
  Toolbar,
  ToolbarActions,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/partials/common/toolbar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { rankTechniciansForAppointment } from './utils/smart-recommender';
import { officeOrdersApi } from '@/pages/orders/api/orders.api';
import { parseApiError, ERROR_CODE_MESSAGES } from '@/lib/api-error';
import {
  useAppointments,
  useAssignTechnicianMutation,
  useNotifyAssignmentMutation,
  useReassignTechnicianMutation,
  useTechnicians,
} from './api/dispatch.queries';
import { AssignDialog } from './components/assign-dialog';
import { DispatchMetrics } from './components/dispatch-metrics';
import { DispatchToolbar } from './components/dispatch-toolbar';
import { NotifyDialog } from './components/notify-dialog';
import { ReassignDialog } from './components/reassign-dialog';
import { TechnicianWorkloadList } from './components/technician-workload-list';
import { isSpecialtyMatchingCategory } from '@/pages/users/utils/specialty-category-mapper';
import { UnassignedAppointments } from './components/unassigned-appointments';
import { Appointment, Technician } from './types/dispatch.types';
import { ShieldAlert, Users, Wrench, Zap } from 'lucide-react';
import { useAuth } from '@/auth/context/auth-context';
import { PERMISSIONS } from '@/config/permissions';

const getTodayDateString = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export function TechniciansDispatchPage() {
  const [selectedDate, setSelectedDate] = useState(getTodayDateString);
  const [selectedSpecialty, setSelectedSpecialty] = useState('Tất cả chuyên môn');
  const [selectedDistrict, setSelectedDistrict] = useState('Tất cả quận/huyện');
  const [searchQuery, setSearchQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Selected appointment for details or quick assign
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);

  // Auto-dispatch state persisted in localStorage
  const [isAutoDispatch, setIsAutoDispatch] = useState<boolean>(() => {
    try {
      return localStorage.getItem('hrmss_auto_dispatch_enabled') === 'true';
    } catch {
      return false;
    }
  });
  const [isBatchAssigning, setIsBatchAssigning] = useState(false);

  const { can } = useAuth();
  const canReadUsers = can(PERMISSIONS.USER_READ_ALL);
  const canManageRequests = can(PERMISSIONS.REQUEST_MANAGE);

  // Dialog states
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [assignTargetAppointment, setAssignTargetAppointment] = useState<Appointment | null>(null);

  const [reassignDialogOpen, setReassignDialogOpen] = useState(false);
  const [reassignTargetAppointment, setReassignTargetAppointment] = useState<Appointment | null>(null);

  const [notifyDialogOpen, setNotifyDialogOpen] = useState(false);
  const [notifyTargetAppointment, setNotifyTargetAppointment] = useState<Appointment | null>(null);

  // Data fetching - strictly guarded by permissions
  const { data: technicians = [], isLoading: isTechsLoading, refetch: refetchTechs } = useTechnicians({
    enabled: canReadUsers,
  });
  const { data: appointments = [], isLoading: isApptsLoading, refetch: refetchAppts } = useAppointments({
    enabled: canManageRequests,
  });

  // Mutations
  const assignMutation = useAssignTechnicianMutation();
  const reassignMutation = useReassignTechnicianMutation();
  const notifyMutation = useNotifyAssignmentMutation();

  // Filtered Technicians
  const filteredTechnicians = useMemo(() => {
    return technicians.filter((tech) => {
      // 1. Specialty filter
      if (
        selectedSpecialty !== 'Tất cả chuyên môn' &&
        !tech.specialties.some((s) =>
          isSpecialtyMatchingCategory(s, { category_name: selectedSpecialty }),
        )
      ) {
        return false;
      }

      // 2. District filter
      if (
        selectedDistrict !== 'Tất cả quận/huyện' &&
        !tech.currentLocation.district.toLowerCase().includes(selectedDistrict.toLowerCase())
      ) {
        return false;
      }

      // 3. Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchName = tech.name.toLowerCase().includes(q);
        const matchCode = tech.employeeCode.toLowerCase().includes(q);
        const matchPhone = tech.phone.includes(q);
        const matchDistrict = tech.currentLocation.district.toLowerCase().includes(q);
        if (!matchName && !matchCode && !matchPhone && !matchDistrict) return false;
      }

      return true;
    });
  }, [technicians, selectedSpecialty, selectedDistrict, searchQuery]);

  // Filtered Appointments
  const filteredAppointments = useMemo(() => {
    return appointments.filter((appt) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchCode = appt.requestCode.toLowerCase().includes(q);
        const matchCust = appt.customer.name.toLowerCase().includes(q);
        const matchPhone = appt.customer.phone.includes(q);
        const matchService = appt.service.name.toLowerCase().includes(q);
        if (!matchCode && !matchCust && !matchPhone && !matchService) return false;
      }
      return true;
    });
  }, [appointments, searchQuery]);

  // Handler Toggle Auto Dispatch
  const handleToggleAutoDispatch = (enabled: boolean) => {
    setIsAutoDispatch(enabled);
    try {
      localStorage.setItem('hrmss_auto_dispatch_enabled', String(enabled));
    } catch {
      // Ignore localStorage errors
    }
    if (enabled) {
      toast.success('Đã bật chế độ Tự động bắn đơn cho KTV', {
        description: 'Hệ thống sẵn sàng tự động phân bổ KTV phù hợp nhất dựa trên chuyên môn, vị trí và lịch trống.',
      });
    } else {
      toast.info('Đã tắt chế độ Tự động bắn đơn', {
        description: 'Chuyển sang chế độ điều phối thủ công cho từng lịch hẹn.',
      });
    }
  };

  // Đếm danh sách đơn chưa gán:
  // 1. Đơn chưa gán trong ngày được chọn (sử dụng appointmentDate chuẩn của Appointment)
  const dateUnassignedAppointments = useMemo(() => {
    return appointments.filter(
      (appt) =>
        appt.status === 'UNASSIGNED' &&
        (appt.appointmentDate === selectedDate || (appt as any).date === selectedDate),
    );
  }, [appointments, selectedDate]);

  // 2. Toàn bộ đơn chưa gán trong hệ thống (tất cả các ngày)
  const allUnassignedAppointments = useMemo(() => {
    return appointments.filter((appt) => appt.status === 'UNASSIGNED');
  }, [appointments]);

  // Danh sách mục tiêu để bắn đơn: ưu tiên ngày đang chọn, nếu ngày chọn không có đơn thì lấy toàn bộ đơn chờ trong hệ thống
  const targetUnassignedAppointments = useMemo(() => {
    return dateUnassignedAppointments.length > 0
      ? dateUnassignedAppointments
      : allUnassignedAppointments;
  }, [dateUnassignedAppointments, allUnassignedAppointments]);

  // Handler Chạy bắn đơn tự động hàng loạt cho các đơn chưa gán
  const handleBatchAutoDispatch = async () => {
    if (targetUnassignedAppointments.length === 0) {
      toast.info('Hiện không có lịch hẹn nào chưa phân công trong hệ thống');
      return;
    }

    setIsBatchAssigning(true);
    let successCount = 0;
    let failedCount = 0;

    for (const appt of targetUnassignedAppointments) {
      let chosenTechId: string | number | null = null;
      let chosenTechName = '';

      // 1. Hỏi Backend danh sách ứng viên hợp lệ nhất cho chính đơn này (GET /office/requests/:id/candidates)
      try {
        const candidates = await officeOrdersApi.candidates(appt.id);
        const eligibleCandidates = (candidates || []).filter((c) => c.eligible);

        if (eligibleCandidates.length > 0) {
          eligibleCandidates.sort((a, b) => (b.score || 0) - (a.score || 0));
          chosenTechId = eligibleCandidates[0].technician_id;
          chosenTechName = eligibleCandidates[0].technician_name;
        } else if (candidates && candidates.length > 0) {
          // Các ứng viên đều không eligible theo luật của backend (ví dụ TIME_CONFLICT, SPECIALTY_MISMATCH, v.v.)
          const rawReasons = candidates[0].reasons || [];
          const translatedReasons = rawReasons
            .map((r) => ERROR_CODE_MESSAGES[r] || r)
            .join('; ');
          toast.warning(
            `Đơn ${appt.requestCode}: Chưa có KTV đủ điều kiện (${translatedReasons || 'KTV không đủ chuyên môn hoặc trùng lịch'})`,
          );
          failedCount++;
          continue;
        }
      } catch (candErr) {
        console.warn(`Không lấy được candidates từ API cho đơn ${appt.id}, fallback sang thuật toán local:`, candErr);
      }

      // 2. Fallback nếu không có danh sách candidates từ backend: Dùng smart-recommender
      if (!chosenTechId) {
        const ranked = rankTechniciansForAppointment(technicians, appt, appointments);
        const topMatch = ranked.find((r) => !r.hasErrorConflict);
        if (topMatch) {
          chosenTechId = topMatch.technician.id;
          chosenTechName = topMatch.technician.name;
        }
      }

      // 3. Gửi lệnh phân công
      if (chosenTechId) {
        try {
          await assignMutation.mutateAsync({
            appointmentId: appt.id,
            technicianId: String(chosenTechId),
            note: `Auto bắn đơn: Phân bổ cho KTV ${chosenTechName}`,
          });
          successCount++;
        } catch (err: any) {
          const apiErr = parseApiError(err);
          console.warn(`Lỗi khi bắn đơn ${appt.requestCode}:`, apiErr.message);
          toast.error(`Đơn ${appt.requestCode}: ${apiErr.message}`);
          failedCount++;
        }
      } else {
        toast.warning(`Đơn ${appt.requestCode}: Không tìm thấy KTV phù hợp khả dụng`);
        failedCount++;
      }
    }

    setIsBatchAssigning(false);
    await Promise.all([refetchTechs(), refetchAppts()]);

    if (successCount > 0) {
      toast.success(`Đã tự động bắn thành công ${successCount} lịch hẹn cho KTV!`, {
        description:
          failedCount > 0
            ? `Có ${failedCount} đơn chưa tìm được KTV đủ điều kiện.`
            : undefined,
      });
    } else if (failedCount > 0) {
      toast.error('Không thể tự động bắn đơn do các KTV hiện tại không đủ điều kiện nhận đơn.');
    }
  };

  // Handler Refresh
  const handleRefresh = async () => {
    setIsRefreshing(true);
    await Promise.all([refetchTechs(), refetchAppts()]);
    setIsRefreshing(false);
    toast.success('Đã làm mới dữ liệu điều phối từ hệ thống');
  };

  // Quick Assign from Technician card when an unassigned appointment is clicked
  const handleQuickAssign = (_tech: Technician) => {
    if (!selectedAppointment) return;
    setAssignTargetAppointment(selectedAppointment);
    setAssignDialogOpen(true);
  };

  const isLoading = isTechsLoading || isApptsLoading;

  if (!canReadUsers && !canManageRequests) {
    return (
      <Container width="fluid" className="flex flex-col gap-5 py-5">
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text="Điều phối & Lịch hẹn" />
            <ToolbarDescription>
              Theo dõi kỹ thuật viên và phân bổ lịch hẹn dịch vụ.
            </ToolbarDescription>
          </ToolbarHeading>
        </Toolbar>

        <Card className="border border-border">
          <CardContent className="flex flex-col items-center justify-center p-12 text-center">
            <div className="size-16 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mb-4">
              <ShieldAlert className="size-8" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-1">
              Bạn không có quyền xem trang này
            </h3>
            <p className="text-sm text-muted-foreground max-w-md">
              Tài khoản của bạn chưa được cấp quyền truy cập điều phối kỹ thuật viên và lịch hẹn dịch vụ. Vui lòng liên hệ quản trị viên để được cấp quyền.
            </p>
          </CardContent>
        </Card>
      </Container>
    );
  }

  return (
    <Container width="fluid" className="flex flex-col gap-5 py-5">
      {/* 1. Page Header */}
      <Toolbar>
        <ToolbarHeading>
          <ToolbarPageTitle text="Điều phối & Lịch hẹn" />
          <ToolbarDescription>
            Theo dõi kỹ thuật viên khả dụng, đo lường tải công việc, tự động phát hiện xung đột lịch và phân bổ dịch vụ.
          </ToolbarDescription>
        </ToolbarHeading>
        <ToolbarActions>
          <div
            className={cn(
              'flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium transition-all select-none',
              isAutoDispatch
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                : 'bg-muted/40 border-border text-muted-foreground'
            )}
            title={
              isAutoDispatch
                ? 'Đang bật chế độ tự động bắn đơn cho KTV'
                : 'Đang ở chế độ điều phối thủ công'
            }
          >
            <span
              className={cn(
                'size-2 rounded-full shrink-0',
                isAutoDispatch ? 'bg-emerald-500 animate-pulse' : 'bg-muted-foreground'
              )}
            />
            <span>
              Chế độ điều phối: <strong>{isAutoDispatch ? 'Auto bắn đơn (ON)' : 'Thủ công (OFF)'}</strong>
            </span>
          </div>
        </ToolbarActions>
      </Toolbar>

      {/* 2. KPI Metrics Bar */}
      <DispatchMetrics
        technicians={technicians}
        appointments={appointments}
        selectedDate={selectedDate}
      />

      {/* 3. Filter & Search Toolbar */}
      <DispatchToolbar
        selectedDate={selectedDate}
        onDateChange={setSelectedDate}
        selectedSpecialty={selectedSpecialty}
        onSpecialtyChange={setSelectedSpecialty}
        selectedDistrict={selectedDistrict}
        onDistrictChange={setSelectedDistrict}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onRefresh={handleRefresh}
        isRefreshing={isRefreshing}
        isAutoDispatch={isAutoDispatch}
        onToggleAutoDispatch={handleToggleAutoDispatch}
        onBatchAutoDispatch={handleBatchAutoDispatch}
        isBatchAssigning={isBatchAssigning}
        unassignedCount={targetUnassignedAppointments.length}
        canManage={canManageRequests}
      />

      {/* 4. Main Dispatch Workspace (Split-view 2 columns) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* CỘT TRÁI (5/12): LỊCH HẸN DỊCH VỤ */}
        <div className="lg:col-span-5 space-y-3">
          <Card className="border-border/70 shadow-2xs">
            <CardHeader className="p-4 pb-2 border-b border-border/60 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Wrench className="size-4 text-primary" />
                Lịch hẹn ngày {selectedDate}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              {isLoading ? (
                <div className="space-y-3">
                  <Skeleton className="h-24 w-full rounded-xl" />
                  <Skeleton className="h-24 w-full rounded-xl" />
                  <Skeleton className="h-24 w-full rounded-xl" />
                </div>
              ) : (
                <UnassignedAppointments
                  appointments={filteredAppointments}
                  selectedDate={selectedDate}
                  selectedAppointmentId={selectedAppointment?.id}
                  onSelectAppointment={setSelectedAppointment}
                  onOpenAssign={(appt) => {
                    setAssignTargetAppointment(appt);
                    setAssignDialogOpen(true);
                  }}
                  onOpenReassign={(appt) => {
                    setReassignTargetAppointment(appt);
                    setReassignDialogOpen(true);
                  }}
                  onOpenNotify={(appt) => {
                    setNotifyTargetAppointment(appt);
                    setNotifyDialogOpen(true);
                  }}
                />
              )}
            </CardContent>
          </Card>
        </div>

        {/* CỘT PHẢI (7/12): KỸ THUẬT VIÊN & TẢI CÔNG VIỆC */}
        <div className="lg:col-span-7 space-y-3">
          <Card className="border-border/70 shadow-2xs">
            <CardHeader className="p-4 pb-2 border-b border-border/60 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Users className="size-4 text-primary" />
                Đội ngũ Kỹ thuật viên & Tải công việc ({filteredTechnicians.length} KTV)
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              {isLoading ? (
                <div className="space-y-3">
                  <Skeleton className="h-32 w-full rounded-xl" />
                  <Skeleton className="h-32 w-full rounded-xl" />
                  <Skeleton className="h-32 w-full rounded-xl" />
                </div>
              ) : (
                <TechnicianWorkloadList
                  technicians={filteredTechnicians}
                  appointments={appointments}
                  selectedDate={selectedDate}
                  hasUnassignedSelected={
                    Boolean(selectedAppointment && selectedAppointment.status === 'UNASSIGNED')
                  }
                  onQuickAssign={handleQuickAssign}
                />
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* 5. Modals & Dialogs */}
      {/* A. Assign Dialog */}
      <AssignDialog
        open={assignDialogOpen}
        onOpenChange={setAssignDialogOpen}
        appointment={assignTargetAppointment}
        technicians={technicians}
        allAppointments={appointments}
        isLoading={assignMutation.isPending}
        onConfirmAssign={async ({ appointmentId, technicianId, note, sendNotification }) => {
          await assignMutation.mutateAsync({ appointmentId, technicianId, note });
          if (sendNotification) {
            await notifyMutation.mutateAsync({
              appointmentId,
              channels: ['PUSH', 'SMS'],
            });
          }
        }}
      />

      {/* B. Reassign Dialog */}
      <ReassignDialog
        open={reassignDialogOpen}
        onOpenChange={setReassignDialogOpen}
        appointment={reassignTargetAppointment}
        technicians={technicians}
        allAppointments={appointments}
        isLoading={reassignMutation.isPending}
        onConfirmReassign={async ({ appointmentId, newTechnicianId, reason }) => {
          await reassignMutation.mutateAsync({
            appointmentId,
            newTechnicianId,
            reason,
          });
        }}
      />

      {/* C. Notify Dialog */}
      <NotifyDialog
        open={notifyDialogOpen}
        onOpenChange={setNotifyDialogOpen}
        appointment={notifyTargetAppointment}
        isLoading={notifyMutation.isPending}
        onConfirmNotify={async ({ appointmentId, channels }) => {
          await notifyMutation.mutateAsync({ appointmentId, channels });
        }}
      />
    </Container>
  );
}

