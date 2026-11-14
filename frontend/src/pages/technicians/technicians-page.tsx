import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Container } from '@/components/common/container';
import {
  Toolbar,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/partials/common/toolbar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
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
import { ShieldAlert, Users, Wrench } from 'lucide-react';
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

  const { can } = useAuth();
  const hasRequestManagePermission =
    can(PERMISSIONS.REQUEST_MANAGE) || can(PERMISSIONS.REQUEST_READ_ALL);

  // Dialog states
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [assignTargetAppointment, setAssignTargetAppointment] = useState<Appointment | null>(null);

  const [reassignDialogOpen, setReassignDialogOpen] = useState(false);
  const [reassignTargetAppointment, setReassignTargetAppointment] = useState<Appointment | null>(null);

  const [notifyDialogOpen, setNotifyDialogOpen] = useState(false);
  const [notifyTargetAppointment, setNotifyTargetAppointment] = useState<Appointment | null>(null);

  // Data fetching
  const { data: technicians = [], isLoading: isTechsLoading, refetch: refetchTechs } = useTechnicians();
  const { data: appointments = [], isLoading: isApptsLoading, refetch: refetchAppts } = useAppointments();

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
      </Toolbar>

      {/* 2. KPI Metrics Bar */}
      <DispatchMetrics
        technicians={technicians}
        appointments={appointments}
        selectedDate={selectedDate}
      />

      {/* Permission Warning Banner if user lacks permission to fetch real orders */}
      {!hasRequestManagePermission && (
        <div className="p-3.5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <ShieldAlert className="size-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
            <div>
              <p className="font-semibold text-amber-800 dark:text-amber-300">
                Tài khoản chưa được cấp quyền đọc & điều phối đơn hàng (`request.manage` / `request.read.all`)
              </p>
              <p className="text-amber-700/80 dark:text-amber-400/80 text-[11px] mt-0.5">
                Backend trả về mã lỗi 403 (Forbidden) khi tải đơn hàng. Giao diện đang tạm hiển thị dữ liệu mô phỏng dự phòng. Hãy gán quyền cho vai trò của bạn rồi đăng nhập lại để xem dữ liệu đơn hàng thật từ server.
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            asChild
            className="h-8 text-xs font-medium border-amber-500/40 text-amber-900 dark:text-amber-200 hover:bg-amber-500/20 shrink-0"
          >
            <Link to="/admin/roles">Phân quyền tại đây</Link>
          </Button>
        </div>
      )}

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

