import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Container } from '@/components/common/container';
import {
  Toolbar,
  ToolbarActions,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/partials/common/toolbar';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { extractApiErrorMessage, parseApiError } from '@/lib/api-error';
import { dispatchApi } from './api/dispatch.api';
import {
  useAppointments,
  useAssignTechnicianMutation,
  useDispatchSettings,
  useNotifyAssignmentMutation,
  useReassignTechnicianMutation,
  useTechnicians,
  useUpdateDispatchSettingsMutation,
} from './api/dispatch.queries';
import { useAssignTeamMutation } from '@/pages/orders/api/orders.queries';
import { useActiveCategoriesQuery } from '@/pages/services/api/services.queries';
import { AssignDialog } from './components/assign-dialog';
import { DispatchMetrics } from './components/dispatch-metrics';
import { DispatchToolbar } from './components/dispatch-toolbar';
import { NotifyDialog } from './components/notify-dialog';
import { ReassignDialog } from './components/reassign-dialog';
import { TechnicianWorkloadList } from './components/technician-workload-list';
import { isSpecialtyMatchingCategory } from '@/pages/users/utils/specialty-category-mapper';
import { UnassignedAppointments } from './components/unassigned-appointments';
import { Appointment, Technician } from './types/dispatch.types';
import { AlertTriangle, RefreshCw, ShieldAlert, Users, Wrench } from 'lucide-react';
import { useAuth } from '@/auth/context/auth-context';
import { PERMISSIONS } from '@/config/permissions';
import { formatDispatchReason } from './labels';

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

  const [searchParams] = useSearchParams();
  const targetRequestId = searchParams.get('requestId') || searchParams.get('request_id');

  const { can } = useAuth();
  const canReadUsers = can(PERMISSIONS.USER_READ_ALL);
  const canManageRequests = can(PERMISSIONS.REQUEST_MANAGE);
  const canReadRequests = can(PERMISSIONS.REQUEST_READ_ALL);

  // Dispatch Settings từ Backend API (Không dùng localStorage)
  const {
    data: dispatchSettings,
    isLoading: isLoadingSettings,
  } = useDispatchSettings({
    enabled: canManageRequests || canReadRequests,
  });
  const updateSettingsMutation = useUpdateDispatchSettingsMutation();
  const isAutoDispatch = Boolean(dispatchSettings?.auto_assign_enabled);

  // Dialog xác nhận khi TẮT Auto bắn đơn
  const [confirmTurnOffOpen, setConfirmTurnOffOpen] = useState(false);

  // Batch assign loading state
  const [isBatchAssigning, setIsBatchAssigning] = useState(false);

  // Dialog states
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [assignTargetAppointment, setAssignTargetAppointment] = useState<Appointment | null>(null);

  const [reassignDialogOpen, setReassignDialogOpen] = useState(false);
  const [reassignTargetAppointment, setReassignTargetAppointment] = useState<Appointment | null>(null);

  const [notifyDialogOpen, setNotifyDialogOpen] = useState(false);
  const [notifyTargetAppointment, setNotifyTargetAppointment] = useState<Appointment | null>(null);

  // Data fetching - strictly guarded by permissions
  const {
    data: technicians = [],
    isLoading: isTechsLoading,
    isError: isTechsError,
    error: techsError,
    isFetching: isTechsFetching,
    refetch: refetchTechs,
  } = useTechnicians({
    enabled: canReadUsers,
  });
  const {
    data: appointments = [],
    isLoading: isApptsLoading,
    isError: isApptsError,
    error: apptsError,
    isFetching: isApptsFetching,
    refetch: refetchAppts,
  } = useAppointments({
    enabled: canManageRequests || canReadRequests,
  });

  const { data: activeCategories = [] } = useActiveCategoriesQuery();

  // Tự động tìm và chọn đơn nếu có param requestId từ URL (ví dụ bấm từ thông báo)
  useEffect(() => {
    if (targetRequestId && appointments.length > 0) {
      const matched = appointments.find(
        (a) => String(a.id) === String(targetRequestId) || a.requestCode === targetRequestId,
      );
      if (matched) {
        setSelectedAppointment(matched);
        if (matched.appointmentDate && matched.appointmentDate !== selectedDate) {
          setSelectedDate(matched.appointmentDate);
        }
      }
    }
  }, [targetRequestId, appointments, selectedDate]);

  // Mutations
  const assignMutation = useAssignTechnicianMutation();
  const assignTeamMutation = useAssignTeamMutation();
  const reassignMutation = useReassignTechnicianMutation();
  const notifyMutation = useNotifyAssignmentMutation();

  // Filtered Technicians
  const filteredTechnicians = useMemo(() => {
    return technicians.filter((tech) => {
      // 1. Specialty filter
      if (selectedSpecialty !== 'Tất cả chuyên môn') {
        const catObj = activeCategories.find(
          (c) => c.category_name.toLowerCase() === selectedSpecialty.toLowerCase(),
        );
        const targetCategory = catObj || { category_name: selectedSpecialty };
        const hasMatchingSpecialty = tech.specialties.some((s) =>
          isSpecialtyMatchingCategory(s, targetCategory),
        );
        if (!hasMatchingSpecialty) {
          return false;
        }
      }

      // 2. District filter: Khớp vị trí KTV HOẶC KTV đang có lịch hẹn tại quận đó
      if (selectedDistrict !== 'Tất cả quận/huyện') {
        const matchLocation = tech.currentLocation.district
          .toLowerCase()
          .includes(selectedDistrict.toLowerCase());
        const hasJobInDistrict = appointments.some(
          (appt) =>
            (String(appt.assignedTechnicianId) === String(tech.id) ||
              (tech.userId != null && String(appt.assignedTechnicianId) === String(tech.userId)) ||
              (appt.assignedTechnicianName &&
                appt.assignedTechnicianName.trim().toLowerCase() === tech.name.trim().toLowerCase())) &&
            (appt.customer.district.toLowerCase().includes(selectedDistrict.toLowerCase()) ||
              appt.customer.address.toLowerCase().includes(selectedDistrict.toLowerCase())),
        );
        if (!matchLocation && !hasJobInDistrict) {
          return false;
        }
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
  }, [technicians, selectedSpecialty, selectedDistrict, searchQuery, activeCategories]);

  // Filtered Appointments
  const filteredAppointments = useMemo(() => {
    return appointments.filter((appt) => {
      // 1. District filter cho lịch hẹn
      if (
        selectedDistrict !== 'Tất cả quận/huyện' &&
        !appt.customer.district.toLowerCase().includes(selectedDistrict.toLowerCase()) &&
        !appt.customer.address.toLowerCase().includes(selectedDistrict.toLowerCase())
      ) {
        return false;
      }

      // 2. Specialty filter cho lịch hẹn
      if (selectedSpecialty !== 'Tất cả chuyên môn') {
        const catObj = activeCategories.find(
          (c) => c.category_name.toLowerCase() === selectedSpecialty.toLowerCase(),
        );
        const targetCategory = catObj || { category_name: selectedSpecialty };
        if (!isSpecialtyMatchingCategory(appt.service.category, targetCategory)) {
          return false;
        }
      }

      // 3. Search query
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
  }, [appointments, selectedDistrict, selectedSpecialty, searchQuery]);

  // Unique Districts from Appointments and Technicians
  const districtOptions = useMemo(() => {
    const set = new Set<string>();
    appointments.forEach((a) => {
      if (a.customer.district && a.customer.district !== '—') set.add(a.customer.district);
    });
    technicians.forEach((t) => {
      if (t.currentLocation.district) set.add(t.currentLocation.district);
    });
    return Array.from(set).filter(Boolean);
  }, [appointments, technicians]);

  // Handler thực thi bật / tắt cấu hình
  const executeToggleSettings = async (enabled: boolean) => {
    try {
      await updateSettingsMutation.mutateAsync({ auto_assign_enabled: enabled });
      if (enabled) {
        toast.success('Đã bật chế độ Tự động bắn đơn cho KTV', {
          description: 'Hệ thống tự động phân bổ KTV phù hợp nhất khi có đơn mới.',
        });
      } else {
        toast.info('Đã tắt chế độ Tự động bắn đơn', {
          description: 'Chuyển sang chế độ điều phối thủ công. Văn phòng cần gán tay cho từng đơn.',
        });
      }
    } catch (err: unknown) {
      const apiErr = parseApiError(err);
      toast.error(apiErr.message || 'Không thể cập nhật cấu hình điều phối.');
    }
  };

  // Handler Toggle Auto Dispatch
  const handleToggleAutoDispatch = (newVal: boolean) => {
    if (!canManageRequests) return;
    if (!newVal) {
      // Khi TẮT: bắt buộc hiển thị hộp xác nhận
      setConfirmTurnOffOpen(true);
    } else {
      // Khi BẬT: thực thi ngay lập tức
      void executeToggleSettings(true);
    }
  };

  // Đếm danh sách đơn chưa gán:
  // 1. Đơn chưa gán trong ngày được chọn (nếu là hôm nay, gom cả các đơn quá hạn chưa gán)
  const dateUnassignedAppointments = useMemo(() => {
    const todayStr = getTodayDateString();
    return appointments.filter((appt) => {
      if (appt.status !== 'UNASSIGNED') return false;
      if (appt.appointmentDate === selectedDate) return true;
      if (selectedDate === todayStr && appt.appointmentDate <= todayStr) return true;
      return false;
    });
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

  // Handler Chạy bắn đơn tự động hàng loạt (chạy lần lượt, không song song)
  const handleBatchAutoDispatch = async () => {
    if (!canManageRequests) return;
    if (targetUnassignedAppointments.length === 0) {
      toast.info('Hiện không có lịch hẹn nào chưa phân công trong hệ thống');
      return;
    }

    setIsBatchAssigning(true);
    let successCount = 0;
    const failedList: Array<{ requestCode: string; reason: string }> = [];

    // Chạy lần lượt từng đơn một (tuần tự, backend khóa theo thợ)
    for (const appt of targetUnassignedAppointments) {
      try {
        // 1. Lấy danh sách ứng viên từ backend: GET /office/requests/:id/candidates
        const candidates = await dispatchApi.getCandidates(appt.id);
        const eligibleCandidates = (candidates || []).filter((c) => c.eligible);

        // 2. Kiểm tra có ứng viên đủ điều kiện không
        if (eligibleCandidates.length === 0) {
          const firstCand = (candidates || [])[0];
          const reasonText = firstCand?.reasons?.length
            ? firstCand.reasons.map(formatDispatchReason).join(', ')
            : 'Không có KTV đủ điều kiện nhận đơn';
          failedList.push({ requestCode: appt.requestCode, reason: reasonText });
          continue;
        }

        // 3. Lấy ứng viên đầu tiên (backend đã sắp xếp điểm cao nhất, ưu tiên preferred)
        const firstCandidate = eligibleCandidates[0];

        try {
          // 4. Gán thợ: POST /office/requests/:id/assign
          await dispatchApi.assignTechnician(appt.id, firstCandidate.technician_id);
          successCount++;
        } catch (assignErr: unknown) {
          const status = (assignErr as { response?: { status?: number; data?: { code?: string } } })
            ?.response?.status;
          const code = (assignErr as { response?: { data?: { code?: string } } })?.response?.data
            ?.code;

          // 5. Nếu gặp 409 TECHNICIAN_NOT_ELIGIBLE: thử ứng viên đủ điều kiện kế tiếp, một lần
          if (status === 409 && code === 'TECHNICIAN_NOT_ELIGIBLE' && eligibleCandidates.length > 1) {
            const nextCandidate = eligibleCandidates[1];
            try {
              await dispatchApi.assignTechnician(appt.id, nextCandidate.technician_id);
              successCount++;
              continue;
            } catch (nextErr: unknown) {
              const nextApiErr = parseApiError(nextErr);
              failedList.push({
                requestCode: appt.requestCode,
                reason: nextApiErr.message || 'Thợ kế tiếp cũng không còn khả dụng',
              });
              continue;
            }
          }

          const apiErr = parseApiError(assignErr);
          failedList.push({
            requestCode: appt.requestCode,
            reason: apiErr.message || 'KTV được chọn không còn khả dụng',
          });
        }
      } catch (candErr: unknown) {
        const apiErr = parseApiError(candErr);
        failedList.push({
          requestCode: appt.requestCode,
          reason: apiErr.message || 'Không thể lấy danh sách ứng viên từ hệ thống',
        });
      }
    }

    setIsBatchAssigning(false);
    await Promise.all([refetchTechs(), refetchAppts()]);

    const total = targetUnassignedAppointments.length;
    if (failedList.length === 0) {
      toast.success(`Đã tự động bắn thành công ${successCount} / ${total} đơn cho KTV!`);
    } else {
      toast.info(
        `Đã gán ${successCount} / ${total} đơn. Có ${failedList.length} đơn chưa phân công được:`,
        {
          description: failedList.map((f) => `• Đơn ${f.requestCode}: ${f.reason}`).join('\n'),
          duration: 9000,
        },
      );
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
    void _tech;
    if (!selectedAppointment) return;
    setAssignTargetAppointment(selectedAppointment);
    setAssignDialogOpen(true);
  };

  const isLoading = isTechsLoading || isApptsLoading;
  // Lỗi tải dữ liệu: hiện thông báo + nút "Thử lại" thay vì bảng trống (dễ hiểu nhầm là không có đơn).
  const loadErrors = [
    isTechsError ? `Kỹ thuật viên: ${parseApiError(techsError).message}` : null,
    isApptsError ? `Lịch hẹn: ${parseApiError(apptsError).message}` : null,
  ].filter((m): m is string => Boolean(m));
  const isRetrying = isTechsFetching || isApptsFetching;
  // Còn dữ liệu cũ (lỗi ở lần làm mới nền) thì vẫn giữ bảng, chỉ hiện thông báo.
  const hideBoard =
    (isTechsError && technicians.length === 0) ||
    (isApptsError && appointments.length === 0);
  const handleRetryLoad = () => {
    if (isTechsError) void refetchTechs();
    if (isApptsError) void refetchAppts();
  };

  if (!canReadUsers && !canManageRequests && !canReadRequests) {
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
          {/* Badge trạng thái lấy từ API Backend */}
          {(canManageRequests || canReadRequests) && (
            <div
              className={cn(
                'flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium transition-all select-none',
                isAutoDispatch
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                  : 'bg-muted/40 border-border text-muted-foreground',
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
                  isAutoDispatch ? 'bg-emerald-500 animate-pulse' : 'bg-muted-foreground',
                )}
              />
              <span>
                Chế độ điều phối: <strong>{isAutoDispatch ? 'Auto bắn đơn (ON)' : 'Thủ công (OFF)'}</strong>
              </span>
            </div>
          )}
        </ToolbarActions>
      </Toolbar>

      {/* Error Banner when dispatch API fails (FE4) */}
      {(isTechsError || isApptsError) && (
        <div className="mb-4 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-destructive">
            <AlertTriangle className="size-4 shrink-0" />
            <span>
              Không thể tải đầy đủ dữ liệu điều phối:{' '}
              {extractApiErrorMessage(
                techsError || apptsError,
                'Mất kết nối tới máy chủ. Vui lòng thử lại.',
              )}
            </span>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="h-7 text-xs gap-1.5 border-destructive/30 text-destructive hover:bg-destructive/10"
            onClick={handleRefresh}
          >
            Thử lại
          </Button>
        </div>
      )}

      {/* 2. Top Metric KPI Cards */}
      <DispatchMetrics
        technicians={technicians}
        appointments={appointments}
        selectedDate={selectedDate}
      />

      {/* 3. Toolbar & Filters */}
      <DispatchToolbar
        selectedDate={selectedDate}
        onDateChange={setSelectedDate}
        selectedSpecialty={selectedSpecialty}
        onSpecialtyChange={setSelectedSpecialty}
        selectedDistrict={selectedDistrict}
        onDistrictChange={setSelectedDistrict}
        districtOptions={districtOptions}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onRefresh={handleRefresh}
        isRefreshing={isRefreshing}
        isAutoDispatch={isAutoDispatch}
        updatedAt={dispatchSettings?.updated_at}
        onToggleAutoDispatch={handleToggleAutoDispatch}
        onBatchAutoDispatch={handleBatchAutoDispatch}
        isBatchAssigning={isBatchAssigning}
        isUpdatingSettings={updateSettingsMutation.isPending || isLoadingSettings}
        unassignedCount={targetUnassignedAppointments.length}
        canManage={canManageRequests}
        canRead={canReadRequests}
      />

      {loadErrors.length > 0 && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4"
        >
          <AlertTriangle className="size-5 text-destructive shrink-0" />
          <div className="flex-1 min-w-0 space-y-0.5">
            <p className="text-sm font-semibold text-destructive">
              Không tải được dữ liệu điều phối
            </p>
            {loadErrors.map((msg) => (
              <p key={msg} className="text-xs text-muted-foreground break-words">
                {msg}
              </p>
            ))}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRetryLoad}
            disabled={isRetrying}
            className="shrink-0"
          >
            <RefreshCw className={cn('size-3.5', isRetrying && 'animate-spin')} />
            Thử lại
          </Button>
        </div>
      )}

      {/* 4. Main 2-Column Workspace Grid */}
      {!hideBoard && (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Workload KTV List */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          <Card className="border-border/70 shadow-xs">
            <div className="flex items-center justify-between p-4 border-b border-border/70">
              <div className="flex items-center gap-2">
                <Wrench className="size-4 text-primary" />
                <h3 className="font-semibold text-sm text-foreground">
                  Đội kỹ thuật viên ({filteredTechnicians.length}/{technicians.length})
                </h3>
              </div>
              <span className="text-xs text-muted-foreground">
                Hiển thị tải công việc ngày {selectedDate}
              </span>
            </div>

            <CardContent className="p-4">
              {isLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-28 w-full rounded-xl" />
                  ))}
                </div>
              ) : (
                <TechnicianWorkloadList
                  technicians={filteredTechnicians}
                  appointments={appointments}
                  selectedDate={selectedDate}
                  onQuickAssign={handleQuickAssign}
                  hasUnassignedSelected={Boolean(selectedAppointment)}
                />
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Lịch hẹn chưa phân công */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <Card className="border-border/70 shadow-xs">
            <div className="flex items-center justify-between p-4 border-b border-border/70">
              <div className="flex items-center gap-2">
                <Users className="size-4 text-amber-500" />
                <h3 className="font-semibold text-sm text-foreground">
                  Đơn chưa phân công ({dateUnassignedAppointments.length})
                </h3>
              </div>
              <span className="text-xs text-muted-foreground font-mono">
                {selectedDate}
              </span>
            </div>

            <CardContent className="p-4">
              {isLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} className="h-32 w-full rounded-xl" />
                  ))}
                </div>
              ) : (
                <UnassignedAppointments
                  appointments={filteredAppointments}
                  selectedDate={selectedDate}
                  selectedAppointmentId={selectedAppointment?.id}
                  onSelectAppointment={(appt) => {
                    setSelectedAppointment((prev) => (prev?.id === appt.id ? null : appt));
                  }}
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
      </div>

      )}

      {/* 5. Modals & Dialogs */}
      {/* A. Assign Dialog */}
      <AssignDialog
        open={assignDialogOpen}
        onOpenChange={setAssignDialogOpen}
        appointment={assignTargetAppointment}
        isLoading={assignMutation.isPending || assignTeamMutation.isPending}
        onConfirmAssign={async ({
          appointmentId,
          technicianId,
          note,
          sendNotification,
          supportTechnicians,
        }) => {
          if (supportTechnicians && supportTechnicians.length > 0) {
            // Lọc bỏ thợ phụ nếu trùng thợ chính (tránh lỗi 400 VALIDATION_ERROR từ backend)
            const cleanSupports = supportTechnicians
              .filter((s) => Number(s.technician_id) !== Number(technicianId))
              .map((s) => ({
                technician_id: Number(s.technician_id),
                ...(s.category_ids && s.category_ids.length > 0
                  ? { category_ids: s.category_ids }
                  : {}),
              }));

            // Nếu không còn thợ phụ nào khác thợ chính, chuyển sang gán thợ chính bình thường
            if (cleanSupports.length === 0) {
              await assignMutation.mutateAsync({ appointmentId, technicianId, note });
            } else {
              try {
                const res = await assignTeamMutation.mutateAsync({
                  id: appointmentId,
                  payload: {
                    lead_technician_id: Number(technicianId),
                    supports: cleanSupports,
                    ...(note?.trim() ? { note: note.trim().slice(0, 1000) } : {}),
                  },
                });

                if (res?.missing_category_ids && res.missing_category_ids.length > 0) {
                  toast.warning('Đã phân công đội thợ thành công', {
                    description: `Còn ${res.missing_category_ids.length} danh mục dịch vụ chưa có thợ phụ trách.`,
                  });
                }
              } catch (teamErr: unknown) {
                const status = (teamErr as { response?: { status?: number } })?.response?.status;
                // Nếu backend trên VPS chưa deploy endpoint /assign-team (404), tự động fallback gán thợ chính
                if (status === 404) {
                  await assignMutation.mutateAsync({ appointmentId, technicianId, note });
                  toast.warning('Máy chủ Backend chưa triển khai API ghép đội (/assign-team)', {
                    description:
                      'Hệ thống đã tự động gán Thợ chính cho đơn hàng để không làm gián đoạn công việc.',
                  });
                } else {
                  throw teamErr;
                }
              }
            }
          } else {
            await assignMutation.mutateAsync({ appointmentId, technicianId, note });
          }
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

      {/* D. Confirmation Dialog khi TẮT Auto Bắn đơn */}
      <AlertDialog open={confirmTurnOffOpen} onOpenChange={setConfirmTurnOffOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-semibold">
              Xác nhận tắt Auto bắn đơn?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs leading-relaxed text-muted-foreground">
              Đơn mới sẽ không tự giao cho thợ và thợ không tự nhận được; văn phòng phải gán tay. Đơn quá giờ hẹn chưa có thợ vẫn bị tự hủy. Tiếp tục?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="text-xs">Hủy</AlertDialogCancel>
            <AlertDialogAction
              className="text-xs bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                void executeToggleSettings(false);
              }}
            >
              Xác nhận tắt
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Container>
  );
}
