import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { ExternalLink, CheckCircle2, AlertTriangle, Clock, MapPin, User, Calendar } from 'lucide-react';
import type { AttendanceRecord } from '@/schemas/attendance.schemas';
import {
  ATTENDANCE_STATUS_MAP,
  APPROVAL_STATUS_MAP,
  getExceptionLabel,
  getShiftSourceLabel,
  formatVnTime,
  formatVnDateTime,
  formatVnDateOnly,
} from '../labels';

interface AttendanceDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  record: AttendanceRecord | null;
}

export function AttendanceDetailDialog({
  open,
  onOpenChange,
  record,
}: AttendanceDetailDialogProps) {
  if (!record) return null;

  const statusInfo = ATTENDANCE_STATUS_MAP[record.attendance_status] || {
    label: record.attendance_status,
    className: 'bg-muted text-muted-foreground',
  };
  const approvalInfo = APPROVAL_STATUS_MAP[record.approval_status] || {
    label: record.approval_status,
    className: 'bg-muted text-muted-foreground',
  };

  const getMapUrl = (lat: number | null, lng: number | null) => {
    if (lat === null || lng === null) return '#';
    return `https://www.google.com/maps?q=${lat},${lng}`;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Clock className="size-5 text-primary" />
            Chi tiết lượt chấm công #{record.attendance_id}
          </DialogTitle>
          <DialogDescription>
            {formatVnDateOnly(record.work_date)} • {getShiftSourceLabel(record.shift_source)}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 text-xs">
          {/* Employee Info */}
          <div className="p-3 rounded-lg border bg-muted/40 space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-sm text-foreground flex items-center gap-1.5">
                <User className="size-4 text-muted-foreground" />
                {record.user.full_name || 'Chưa cập nhật tên'}
              </span>
              <Badge variant="outline" className="text-[11px]">
                {record.user.role_code || 'N/A'}
              </Badge>
            </div>
            <div className="text-muted-foreground text-[11px]">
              Mã NV: <span className="font-mono text-foreground">{record.user.employee_code || `ID ${record.user.user_id}`}</span>
            </div>
          </div>

          {/* Status Badges */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-lg border space-y-1">
              <span className="text-muted-foreground block text-[11px]">Trạng thái chấm công</span>
              <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${statusInfo.className}`}>
                {statusInfo.label}
              </span>
            </div>
            <div className="p-3 rounded-lg border space-y-1">
              <span className="text-muted-foreground block text-[11px]">Trạng thái phê duyệt</span>
              <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${approvalInfo.className}`}>
                {approvalInfo.label}
              </span>
            </div>
          </div>

          {/* Shift Schedule vs Actual */}
          <div className="p-3 rounded-lg border space-y-2">
            <span className="font-semibold text-foreground flex items-center gap-1">
              <Calendar className="size-3.5 text-primary" />
              Thời gian ca làm việc
            </span>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="text-muted-foreground block">Giờ kế hoạch:</span>
                <span className="font-medium text-foreground">
                  {record.planned_start_at && record.planned_end_at
                    ? `${formatVnTime(record.planned_start_at)} – ${formatVnTime(record.planned_end_at)}`
                    : 'Ngoài ca (UNSCHEDULED)'}
                </span>
                <div className="text-muted-foreground text-[10px]">
                  Cho phép trễ: {record.grace_minutes} phút
                </div>
              </div>
              <div>
                <span className="text-muted-foreground block">Đi muộn / Về sớm:</span>
                <div className="space-y-0.5">
                  {record.is_late ? (
                    <span className="text-amber-600 dark:text-amber-400 font-medium block">
                      Đi muộn {record.late_minutes} phút
                    </span>
                  ) : (
                    <span className="text-emerald-600 dark:text-emerald-400 block">Đúng giờ vào</span>
                  )}
                  {record.is_early_leave ? (
                    <span className="text-rose-600 dark:text-rose-400 font-medium block">
                      Về sớm {record.early_leave_minutes} phút
                    </span>
                  ) : (
                    <span className="text-emerald-600 dark:text-emerald-400 block">Đúng giờ ra</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Check-in & Check-out Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Vào ca */}
            <div className="p-3 rounded-lg border space-y-1.5">
              <span className="font-semibold text-emerald-600 dark:text-emerald-400 block">
                Vào ca
              </span>
              <div>
                <span className="text-muted-foreground">Thời điểm: </span>
                <span className="font-medium text-foreground">
                  {formatVnDateTime(record.check_in?.at)}
                </span>
              </div>
              {record.check_in?.distance_m !== null && record.check_in?.distance_m !== undefined && (
                <div>
                  <span className="text-muted-foreground">Khoảng cách VP: </span>
                  <span className="font-medium text-foreground">
                    {record.check_in.distance_m} m
                  </span>
                </div>
              )}
              {record.check_in?.latitude && record.check_in?.longitude ? (
                <div className="pt-1">
                  <a
                    href={getMapUrl(record.check_in.latitude, record.check_in.longitude)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary hover:underline inline-flex items-center gap-1 font-medium"
                  >
                    <MapPin className="size-3" />
                    Xem bản đồ ({record.check_in.latitude.toFixed(5)}, {record.check_in.longitude.toFixed(5)})
                    <ExternalLink className="size-3" />
                  </a>
                </div>
              ) : null}
            </div>

            {/* Ra ca */}
            <div className="p-3 rounded-lg border space-y-1.5">
              <span className="font-semibold text-foreground block">
                Ra ca
              </span>
              <div>
                <span className="text-muted-foreground">Thời điểm: </span>
                <span className="font-medium text-foreground">
                  {formatVnDateTime(record.check_out?.at)}
                </span>
              </div>
              {record.check_out?.distance_m !== null && record.check_out?.distance_m !== undefined && (
                <div>
                  <span className="text-muted-foreground">Khoảng cách VP: </span>
                  <span className="font-medium text-foreground">
                    {record.check_out.distance_m} m
                  </span>
                </div>
              )}
              {record.check_out?.latitude && record.check_out?.longitude ? (
                <div className="pt-1">
                  <a
                    href={getMapUrl(record.check_out.latitude, record.check_out.longitude)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary hover:underline inline-flex items-center gap-1 font-medium"
                  >
                    <MapPin className="size-3" />
                    Xem bản đồ ({record.check_out.latitude.toFixed(5)}, {record.check_out.longitude.toFixed(5)})
                    <ExternalLink className="size-3" />
                  </a>
                </div>
              ) : null}
            </div>
          </div>

          {/* Exceptions */}
          {record.exception_codes && record.exception_codes.length > 0 && (
            <div className="p-3 rounded-lg border border-amber-500/30 bg-amber-500/10 space-y-1">
              <span className="font-semibold text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                <AlertTriangle className="size-4" />
                Lý do cần phê duyệt
              </span>
              <ul className="list-disc list-inside space-y-0.5 text-amber-700 dark:text-amber-400">
                {record.exception_codes.map((code) => (
                  <li key={code}>{getExceptionLabel(code)}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Notes */}
          {record.employee_note && (
            <div className="p-3 rounded-lg border bg-muted/30 space-y-1">
              <span className="font-semibold text-muted-foreground">Ghi chú nhân viên:</span>
              <p className="text-foreground whitespace-pre-wrap">{record.employee_note}</p>
            </div>
          )}

          {/* Technician Verified By Job */}
          <div className="p-2.5 rounded-lg border flex items-center justify-between">
            <span className="text-muted-foreground">KTV xác nhận qua đơn việc:</span>
            {record.verified_by_job ? (
              <span className="text-emerald-600 dark:text-emerald-400 font-medium inline-flex items-center gap-1">
                <CheckCircle2 className="size-4" /> Đã check-in nhà khách
              </span>
            ) : (
              <span className="text-muted-foreground">Không</span>
            )}
          </div>

          {/* Review Details */}
          {record.review && (
            <div className="p-3 rounded-lg border bg-muted/40 space-y-1">
              <span className="font-semibold text-foreground">Thông tin phê duyệt:</span>
              <div className="text-muted-foreground">
                Thời điểm duyệt: <span className="text-foreground font-medium">{formatVnDateTime(record.review.reviewed_at)}</span>
              </div>
              {record.review.reviewed_by && (
                <div className="text-muted-foreground">
                  Người duyệt ID: <span className="font-mono text-foreground">{record.review.reviewed_by}</span>
                </div>
              )}
              {record.review.note && (
                <div className="text-muted-foreground">
                  Ghi chú duyệt: <span className="text-foreground italic">{record.review.note}</span>
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
