import { useState, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router';
import { useAuth } from '@/auth/context/auth-context';
import { PERMISSIONS } from '@/config/permissions';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import {
  CheckCircle2,
  Clock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Eye,
  Check,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { toast } from 'sonner';
import { useUsers } from '@/pages/users/api/users.queries';
import { parseApiError } from '@/lib/api-error';
import {
  useAttendanceRecords,
  useReviewAttendance,
} from './api';
import {
  ATTENDANCE_STATUS_MAP,
  APPROVAL_STATUS_MAP,
  getExceptionLabel,
  getShiftSourceLabel,
  formatVnTime,
  formatVnDateOnly,
} from './labels';
import { AttendanceDetailDialog } from './components/attendance-detail-dialog';
import { AttendanceReviewDialog } from './components/attendance-review-dialog';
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

interface StaffUserOption {
  id: number;
  fullName?: string | null;
  employeeCode?: string | null;
  roleCode?: string | null;
}

export function AttendancePage() {
  const { can, user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const canReadAll = can(PERMISSIONS.ATTENDANCE_READ_ALL);
  const canReview = can(PERMISSIONS.ATTENDANCE_REVIEW);

  // Active tab: 'all' or 'approvals'
  const activeTab = searchParams.get('tab') === 'approvals' && canReview ? 'approvals' : 'all';

  // Filters
  const [fromDate, setFromDate] = useState<string>(getVnMonthStartString);
  const [toDate, setToDate] = useState<string>(getVnTodayString);
  const [selectedUserId, setSelectedUserId] = useState<string>('all');
  const [attendanceStatus, setAttendanceStatus] = useState<string>('all');
  const [approvalStatus, setApprovalStatus] = useState<string>('all');
  const [page, setPage] = useState<number>(1);
  const limit = 20;

  // Dialog states
  const [detailRecord, setDetailRecord] = useState<AttendanceRecord | null>(null);
  const [reviewRecord, setReviewRecord] = useState<AttendanceRecord | null>(null);
  const [reviewDecision, setReviewDecision] = useState<'APPROVED' | 'REJECTED' | null>(null);

  // Fetch staff list for dropdown filter
  const { data: usersResponse } = useUsers({ type: 'staff', limit: 100 });
  const staffList: StaffUserOption[] = useMemo(() => {
    return (usersResponse?.items || []).map((u) => ({
      id: Number(u.id),
      fullName: u.fullName,
      employeeCode: u.employeeCode,
      roleCode: u.roles?.[0]?.name,
    }));
  }, [usersResponse]);

  // Query params for GET /attendance/records
  const queryParams = useMemo(() => {
    const p: {
      from?: string;
      to?: string;
      user_id?: number;
      attendance_status?: string;
      approval_status?: string;
      page: number;
      limit: number;
    } = {
      from: fromDate || undefined,
      to: toDate || undefined,
      page,
      limit,
    };

    if (selectedUserId !== 'all') {
      p.user_id = Number(selectedUserId);
    }

    if (activeTab === 'approvals') {
      p.approval_status = 'PENDING_REVIEW';
    } else if (approvalStatus !== 'all') {
      p.approval_status = approvalStatus;
    }

    if (attendanceStatus !== 'all') {
      p.attendance_status = attendanceStatus;
    }

    return p;
  }, [fromDate, toDate, selectedUserId, activeTab, approvalStatus, attendanceStatus, page, limit]);

  const {
    data: recordsData,
    isLoading,
    refetch,
  } = useAttendanceRecords(queryParams);

  const reviewMutation = useReviewAttendance();

  const handleTabChange = (newTab: string) => {
    setPage(1);
    const newParams = new URLSearchParams(searchParams);
    if (newTab === 'approvals') {
      newParams.set('tab', 'approvals');
    } else {
      newParams.delete('tab');
    }
    setSearchParams(newParams);
  };

  const handleReviewSubmit = async (
    id: number,
    decision: 'APPROVED' | 'REJECTED',
    note?: string,
  ) => {
    try {
      await reviewMutation.mutateAsync({
        id,
        body: { decision, note },
      });
      toast.success(
        decision === 'APPROVED'
          ? 'Đã duyệt lượt chấm công thành công!'
          : 'Đã từ chối lượt chấm công.',
      );
      setReviewRecord(null);
      setReviewDecision(null);
      void refetch();
    } catch (err: unknown) {
      const apiErr = parseApiError(err);
      if (apiErr.code === 'CANNOT_REVIEW_OWN') {
        toast.error('Bạn không được tự duyệt lượt chấm công của chính mình.');
      } else if (apiErr.code === 'ATTENDANCE_STILL_OPEN') {
        toast.error('Lượt chấm này nhân viên chưa ra ca, không thể duyệt.');
        void refetch();
      } else if (apiErr.code === 'ATTENDANCE_NOT_PENDING') {
        toast.error('Lượt chấm không còn ở trạng thái chờ duyệt.');
        void refetch();
      } else {
        toast.error(apiErr.message || 'Thao tác phê duyệt thất bại.');
      }
    }
  };

  if (!canReadAll) {
    return (
      <div className="container mx-auto p-6 flex flex-col items-center justify-center min-h-[50vh] text-center gap-3">
        <ShieldAlert className="size-12 text-muted-foreground/60" />
        <h2 className="text-lg font-semibold">Không có quyền truy cập</h2>
        <p className="text-sm text-muted-foreground">
          Bạn cần quyền xem bảng chấm công (`attendance.read.all`).
        </p>
        {can(PERMISSIONS.ATTENDANCE_CLOCK_OWN) && (
          <Button asChild variant="outline" className="mt-2">
            <Link to="/attendance/me">Đến trang Chấm công của tôi</Link>
          </Button>
        )}
      </div>
    );
  }

  const currentUserId = user?.id ? Number(user.id) : null;
  const totalPages = recordsData?.meta.total_pages || 1;

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Clock className="size-6 text-primary" />
            Bảng chấm công
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Quản lý nhật ký vào/ra ca, kiểm tra vi phạm và phê duyệt công nhân viên
          </p>
        </div>

        {canReview && (
          <Tabs value={activeTab} onValueChange={handleTabChange} className="w-auto">
            <TabsList className="grid grid-cols-2 h-9">
              <TabsTrigger value="all" className="text-xs">
                Tất cả lượt chấm
              </TabsTrigger>
              <TabsTrigger value="approvals" className="text-xs flex items-center gap-1.5">
                <ShieldCheck className="size-3.5 text-amber-500" />
                Chờ duyệt
              </TabsTrigger>
            </TabsList>
          </Tabs>
        )}
      </div>

      {/* Filter Card */}
      <Card className="shadow-sm">
        <CardContent className="p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {/* From Date */}
            <div className="space-y-1">
              <Label htmlFor="filter-from" className="text-xs text-muted-foreground">
                Từ ngày
              </Label>
              <Input
                id="filter-from"
                type="date"
                value={fromDate}
                onChange={(e) => {
                  setFromDate(e.target.value);
                  setPage(1);
                }}
                className="h-8 text-xs"
              />
            </div>

            {/* To Date */}
            <div className="space-y-1">
              <Label htmlFor="filter-to" className="text-xs text-muted-foreground">
                Đến ngày
              </Label>
              <Input
                id="filter-to"
                type="date"
                value={toDate}
                onChange={(e) => {
                  setToDate(e.target.value);
                  setPage(1);
                }}
                className="h-8 text-xs"
              />
            </div>

            {/* Staff Dropdown */}
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Nhân viên</Label>
              <Select
                value={selectedUserId}
                onValueChange={(val) => {
                  setSelectedUserId(val);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue placeholder="Tất cả nhân viên" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả nhân viên</SelectItem>
                  {staffList?.map((s) => (
                    <SelectItem key={s.id} value={String(s.id)}>
                      {s.fullName || s.employeeCode || `ID ${s.id}`} ({s.roleCode || 'N/A'})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Attendance Status */}
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Trạng thái công</Label>
              <Select
                value={attendanceStatus}
                onValueChange={(val) => {
                  setAttendanceStatus(val);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue placeholder="Tất cả trạng thái" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả</SelectItem>
                  <SelectItem value="WORKING">Đang trong ca</SelectItem>
                  <SelectItem value="COMPLETED">Đã ra ca</SelectItem>
                  <SelectItem value="MISSING_CLOCK_OUT">Quên ra ca</SelectItem>
                  <SelectItem value="ABSENT">Vắng mặt</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Approval Status (only when in 'all' tab) */}
            {activeTab === 'all' && (
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Trạng thái duyệt</Label>
                <Select
                  value={approvalStatus}
                  onValueChange={(val) => {
                    setApprovalStatus(val);
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue placeholder="Tất cả" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tất cả</SelectItem>
                    <SelectItem value="AUTO_APPROVED">Hợp lệ</SelectItem>
                    <SelectItem value="PENDING_REVIEW">Chờ duyệt</SelectItem>
                    <SelectItem value="APPROVED">Đã duyệt</SelectItem>
                    <SelectItem value="REJECTED">Từ chối</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between pt-1 border-t text-xs text-muted-foreground">
            <span>
              Tổng số bản ghi: <strong className="text-foreground">{recordsData?.meta.total ?? 0}</strong>
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => void refetch()}
              disabled={isLoading}
              className="h-7 text-xs gap-1.5"
            >
              <RefreshCw className={`size-3 ${isLoading ? 'animate-spin' : ''}`} />
              Làm mới
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Main Table Card */}
      <Card className="shadow-sm">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nhân viên</TableHead>
                  <TableHead className="w-24">Ngày</TableHead>
                  <TableHead>Ca làm</TableHead>
                  <TableHead>Vào ca</TableHead>
                  <TableHead>Ra ca</TableHead>
                  <TableHead>Trễ / Sớm</TableHead>
                  <TableHead className="text-center w-16">KTV</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead>Phê duyệt</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell colSpan={10}>
                        <Skeleton className="h-7 w-full" />
                      </TableCell>
                    </TableRow>
                  ))
                ) : !recordsData?.items || recordsData.items.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={10}
                      className="text-center py-10 text-muted-foreground text-sm"
                    >
                      {activeTab === 'approvals'
                        ? 'Không có lượt chấm công nào đang chờ duyệt.'
                        : 'Không tìm thấy bản ghi chấm công nào phù hợp với bộ lọc.'}
                    </TableCell>
                  </TableRow>
                ) : (
                  recordsData.items.map((record) => {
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

                    // Check if current user can review this row
                    const isOwnRow = currentUserId !== null && record.user.user_id === currentUserId;
                    const isWorking = record.attendance_status === 'WORKING';
                    const isPending = record.approval_status === 'PENDING_REVIEW';
                    const canActOnRow = canReview && !isOwnRow && !isWorking && isPending;

                    return (
                      <TableRow key={record.attendance_id}>
                        {/* Nhân viên */}
                        <TableCell className="whitespace-nowrap">
                          <div className="flex flex-col">
                            <span className="font-semibold text-xs text-foreground">
                              {record.user.full_name || 'Chưa cập nhật tên'}
                            </span>
                            <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                              <span className="font-mono">
                                {record.user.employee_code || `ID ${record.user.user_id}`}
                              </span>
                              <span>•</span>
                              <span>{record.user.role_code || 'N/A'}</span>
                            </div>
                          </div>
                        </TableCell>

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
                                  ~{record.check_in.distance_m}m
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
                                  ~{record.check_out.distance_m}m
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-muted-foreground">--:--</span>
                          )}
                        </TableCell>

                        {/* Trễ / Sớm */}
                        <TableCell className="whitespace-nowrap text-xs">
                          {record.is_late && record.late_minutes > 0 && (
                            <span className="text-amber-600 dark:text-amber-400 font-medium block">
                              Trễ {record.late_minutes}p
                            </span>
                          )}
                          {record.is_early_leave && record.early_leave_minutes > 0 && (
                            <span className="text-rose-600 dark:text-rose-400 font-medium block">
                              Sớm {record.early_leave_minutes}p
                            </span>
                          )}
                          {!record.is_late && !record.is_early_leave && (
                            <span className="text-muted-foreground">Đúng giờ</span>
                          )}
                        </TableCell>

                        {/* KTV check-in */}
                        <TableCell className="text-center whitespace-nowrap">
                          {record.verified_by_job ? (
                            <span title="Có check-in nhà khách">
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
                                <div
                                  className="text-[10px] text-amber-600 dark:text-amber-400 max-w-[150px] truncate"
                                  title={record.exception_codes
                                    .map(getExceptionLabel)
                                    .join(', ')}
                                >
                                  {record.exception_codes
                                    .map(getExceptionLabel)
                                    .join(', ')}
                                </div>
                              )}
                          </div>
                        </TableCell>

                        {/* Thao tác */}
                        <TableCell className="text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setDetailRecord(record)}
                              className="h-7 text-xs px-2 gap-1 text-muted-foreground hover:text-foreground"
                            >
                              <Eye className="size-3.5" />
                              Chi tiết
                            </Button>

                            {canActOnRow && (
                              <>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setReviewRecord(record);
                                    setReviewDecision('APPROVED');
                                  }}
                                  className="h-7 text-xs px-2 gap-1 border-emerald-500/40 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950"
                                >
                                  <Check className="size-3.5" />
                                  Duyệt
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setReviewRecord(record);
                                    setReviewDecision('REJECTED');
                                  }}
                                  className="h-7 text-xs px-2 gap-1 border-rose-500/40 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950"
                                >
                                  <X className="size-3.5" />
                                  Từ chối
                                </Button>
                              </>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="p-3 border-t flex items-center justify-between text-xs text-muted-foreground">
              <span>
                Trang {recordsData?.meta.page} / {totalPages}
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1 || isLoading}
                  className="h-7 text-xs gap-1"
                >
                  <ChevronLeft className="size-3.5" />
                  Trước
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages || isLoading}
                  className="h-7 text-xs gap-1"
                >
                  Sau
                  <ChevronRight className="size-3.5" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Record Detail Dialog */}
      <AttendanceDetailDialog
        open={Boolean(detailRecord)}
        onOpenChange={(open) => {
          if (!open) setDetailRecord(null);
        }}
        record={detailRecord}
      />

      {/* Review Dialog */}
      <AttendanceReviewDialog
        open={Boolean(reviewRecord && reviewDecision)}
        onOpenChange={(open) => {
          if (!open) {
            setReviewRecord(null);
            setReviewDecision(null);
          }
        }}
        record={reviewRecord}
        decision={reviewDecision}
        onSubmit={handleReviewSubmit}
        isLoading={reviewMutation.isPending}
      />
    </div>
  );
}

export default AttendancePage;
