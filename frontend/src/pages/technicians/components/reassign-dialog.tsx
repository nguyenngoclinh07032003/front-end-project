import { useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  Check,
  History,
  Loader2,
  MapPin,
  RotateCcw,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  Appointment,
  DispatchLog,
  Technician,
} from '../types/dispatch.types';
import { CategoryIcon } from '@/pages/services/category-icon';
import { checkScheduleConflict } from '../utils/conflict-detector';
import { ConflictWarningBadge } from './conflict-warning-badge';
import { parseApiError } from '@/lib/api-error';
import { useDispatchLogs } from '../api/dispatch.queries';

const LOG_ROLE_LABELS: Record<DispatchLog['role'], string> = {
  LEAD: 'Thợ chính',
  SUPPORT: 'Thợ phụ',
};

const LOG_STATUS_META: Record<string, { label: string; className: string }> = {
  ACTIVE: {
    label: 'Đang phụ trách',
    className: 'border-emerald-500/30 text-emerald-600 bg-emerald-500/10',
  },
  ENDED: {
    label: 'Đã kết thúc',
    className: 'border-border text-muted-foreground bg-muted/40',
  },
  CANCELLED: {
    label: 'Đã hủy',
    className: 'border-destructive/30 text-destructive bg-destructive/5',
  },
};

const formatLogTime = (value: string | null) => {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleString('vi-VN');
};

/** Người gán: null hoặc nguồn SYSTEM = "Hệ thống"; SELF_ACCEPT = thợ tự nhận. */
const assignedByLabel = (log: DispatchLog) => {
  if (log.source === 'SYSTEM' || !log.assignedByName) return 'Hệ thống';
  if (log.source === 'SELF_ACCEPT') return `${log.assignedByName} (tự nhận)`;
  return log.assignedByName;
};

interface ReassignDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  appointment: Appointment | null;
  technicians: Technician[];
  allAppointments: Appointment[];
  onConfirmReassign: (params: {
    appointmentId: string;
    newTechnicianId: string;
    reason: string;
  }) => Promise<void>;
  isLoading?: boolean;
}

const REASSIGN_REASONS = [
  'KTV xin nghỉ đột xuất / ốm / hỏng xe',
  'Xung đột lịch với ca bảo dưỡng phát sinh',
  'Khách hàng yêu cầu đổi KTV / đổi khung giờ',
  'Tối ưu hóa tuyến đường di chuyển trong ngày',
  'Chuyển sang KTV có chuyên môn chuyên sâu hơn',
  'Lý do khác',
];

export function ReassignDialog({
  open,
  onOpenChange,
  appointment,
  technicians,
  allAppointments,
  onConfirmReassign,
  isLoading = false,
}: ReassignDialogProps) {
  const [selectedTechId, setSelectedTechId] = useState<string | null>(null);
  const [selectedReason, setSelectedReason] = useState<string>(REASSIGN_REASONS[0]);
  const [customReason, setCustomReason] = useState('');

  // Candidates: Exclude current assigned technician
  const availableCandidates = useMemo(() => {
    if (!appointment) return [];
    return technicians
      .filter((t) => t.id !== appointment.assignedTechnicianId)
      .map((t) => {
        const conflicts = checkScheduleConflict(t, appointment, allAppointments);
        const hasError = conflicts.some((c) => c.severity === 'ERROR');
        return {
          technician: t,
          conflicts,
          hasError,
        };
      })
      .sort((a, b) => (a.hasError ? 1 : 0) - (b.hasError ? 1 : 0));
  }, [technicians, appointment, allAppointments]);

  // Lịch sử điều phối lấy từ server (GET /office/requests/:id/assignments), không lưu ở trình duyệt.
  const {
    data: dispatchLogs = [],
    isLoading: isLoadingLogs,
    isError: isLogsError,
    isFetching: isFetchingLogs,
    refetch: refetchLogs,
  } = useDispatchLogs(appointment?.id, { enabled: open });

  if (!appointment) return null;

  const currentTech = technicians.find(
    (t) => t.id === appointment.assignedTechnicianId,
  );
  const targetTechCandidate = availableCandidates.find(
    (c) => c.technician.id === selectedTechId,
  );

  const handleSubmit = async () => {
    if (!selectedTechId) {
      toast.error('Vui lòng chọn kỹ thuật viên thay thế.');
      return;
    }

    if (targetTechCandidate?.hasError) {
      toast.error('Kỹ thuật viên mới đang có xung đột lịch nghiêm trọng.');
      return;
    }

    const finalReason =
      selectedReason === 'Lý do khác'
        ? customReason.trim() || 'Lý do khác'
        : selectedReason;

    try {
      await onConfirmReassign({
        appointmentId: appointment.id,
        newTechnicianId: selectedTechId,
        reason: finalReason,
      });
      toast.success(
        `Đã điều phối lại đơn ${appointment.requestCode} sang KTV ${targetTechCandidate?.technician.name}!`,
      );
      onOpenChange(false);
      setSelectedTechId(null);
      setCustomReason('');
    } catch (err: any) {
      const apiErr = parseApiError(err);
      toast.error(apiErr.message || 'Có lỗi xảy ra khi điều phối lại.');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[90vh] flex flex-col p-0">
        <DialogHeader className="p-5 pb-3 border-b border-border">
          <DialogTitle className="text-base font-semibold flex items-center gap-2">
            <ArrowRightLeft className="size-5 text-amber-500" />
            Điều phối lại Lịch hẹn (Đổi KTV)
          </DialogTitle>
          <DialogDescription className="text-xs">
            Chuyển giao đơn dịch vụ sang kỹ thuật viên khác và ghi nhận lý do điều phối.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Appointment Target Summary */}
          <div className="rounded-xl border border-border bg-muted/30 p-3 space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-mono font-bold text-primary">
                {appointment.requestCode}
              </span>
              <span className="text-muted-foreground font-mono">
                {appointment.appointmentDate} ({appointment.timeSlot.start} - {appointment.timeSlot.end})
              </span>
            </div>
            <div className="flex items-center gap-2 font-medium text-foreground">
              <CategoryIcon
                name={appointment.service.categoryIcon}
                color={appointment.service.categoryColor}
                className="inline-flex size-5 shrink-0 items-center justify-center rounded-md"
                iconClassName="size-3"
              />
              <span className="truncate">{appointment.service.name}</span>
              <Badge variant="outline" className="text-[10px] py-0 px-1.5 shrink-0 font-medium">
                {appointment.service.category}
              </Badge>
            </div>
            <div className="text-muted-foreground">
              Khách hàng: {appointment.customer.name} • {appointment.customer.district}
            </div>
          </div>

          {/* Current Technician Card */}
          <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 flex items-center justify-between text-xs">
            <div>
              <span className="text-muted-foreground block text-[11px]">KTV đang phụ trách hiện tại:</span>
              <span className="font-semibold text-foreground text-sm">
                {currentTech?.name || appointment.assignedTechnicianName || 'Chưa rõ'}
              </span>
              <span className="text-muted-foreground text-xs ml-1 font-mono">
                ({currentTech?.employeeCode})
              </span>
            </div>
            <Badge variant="outline" className="border-amber-500/30 text-amber-600 bg-amber-500/10 text-xs">
              Sẽ gỡ khỏi lịch
            </Badge>
          </div>

          {/* Dispatch history from server */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold flex items-center gap-1.5">
              <History className="size-3.5 text-muted-foreground" />
              Lịch sử điều phối
            </Label>
            {isLoadingLogs ? (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin" />
                Đang tải lịch sử...
              </div>
            ) : isLogsError ? (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-2 text-xs">
                <span className="text-destructive">
                  Không tải được lịch sử điều phối.
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 gap-1.5 text-xs"
                  onClick={() => void refetchLogs()}
                  disabled={isFetchingLogs}
                >
                  {isFetchingLogs ? (
                    <Loader2 className="size-3 animate-spin" />
                  ) : (
                    <RotateCcw className="size-3" />
                  )}
                  Thử lại
                </Button>
              </div>
            ) : dispatchLogs.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Chưa có lịch sử điều phối.
              </p>
            ) : (
              <ul className="rounded-lg border border-border/70 divide-y divide-border/60 max-h-[200px] overflow-y-auto text-xs">
                {dispatchLogs.map((log) => {
                  const statusMeta = LOG_STATUS_META[log.status];
                  return (
                    <li key={log.id} className="p-2 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-semibold text-foreground truncate">
                            {log.technicianName}
                          </span>
                          {log.employeeCode && (
                            <span className="text-[11px] text-muted-foreground font-mono shrink-0">
                              ({log.employeeCode})
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-muted-foreground font-mono shrink-0">
                          {formatLogTime(log.assignedAt)}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge
                          variant="outline"
                          className={`text-[10px] py-0 px-1.5 font-medium ${
                            log.role === 'LEAD'
                              ? 'border-primary/30 text-primary bg-primary/5'
                              : ''
                          }`}
                        >
                          {LOG_ROLE_LABELS[log.role]}
                        </Badge>
                        <Badge
                          variant="outline"
                          className={`text-[10px] py-0 px-1.5 font-medium ${statusMeta?.className ?? ''}`}
                        >
                          {statusMeta?.label ?? (log.status || '—')}
                        </Badge>
                        {log.visitNumber != null && log.visitNumber > 1 && (
                          <span className="text-[11px] text-muted-foreground">
                            Lượt {log.visitNumber}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        Người gán:{' '}
                        <span className="text-foreground">{assignedByLabel(log)}</span>
                      </p>
                      {(log.endedAt || log.endReason) && (
                        <p className="text-[11px] text-muted-foreground">
                          Kết thúc: {log.endedAt ? formatLogTime(log.endedAt) : '—'}
                          {log.endReason ? ` • ${log.endReason}` : ''}
                        </p>
                      )}
                      {log.officeNote && (
                        <p className="text-[11px] text-foreground">
                          <span className="text-muted-foreground">Lý do:</span> {log.officeNote}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Reason Selection */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">
              Lý do điều phối lại <span className="text-destructive">*</span>
            </Label>
            <Select value={selectedReason} onValueChange={setSelectedReason}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="Chọn lý do chuyển KTV" />
              </SelectTrigger>
              <SelectContent>
                {REASSIGN_REASONS.map((r) => (
                  <SelectItem key={r} value={r} className="text-xs">
                    {r}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {selectedReason === 'Lý do khác' && (
              <Textarea
                placeholder="Nhập chi tiết lý do chuyển đổi..."
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                maxLength={500}
                className="text-xs min-h-[60px] mt-2"
              />
            )}
          </div>

          {/* Replacement Technician List */}
          <div className="space-y-2">
            <Label className="text-xs font-semibold">Chọn Kỹ thuật viên thay thế</Label>
            <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
              {availableCandidates.map((item) => {
                const tech = item.technician;
                const isSelected = selectedTechId === tech.id;
                const isErr = item.hasError;
                const techJob = allAppointments.find(
                  (a) =>
                    (String(a.assignedTechnicianId) === String(tech.id) ||
                      (tech.userId != null && String(a.assignedTechnicianId) === String(tech.userId))) &&
                    a.status !== 'CANCELLED' &&
                    a.customer.district &&
                    a.customer.district !== '—',
                );
                const displayDistrict = techJob?.customer.district || tech.currentLocation.district;

                return (
                  <div
                    key={tech.id}
                    onClick={() => {
                      if (!isErr) setSelectedTechId(tech.id);
                    }}
                    className={`rounded-lg border p-3 transition-all cursor-pointer text-xs space-y-1.5 ${
                      isSelected
                        ? 'border-primary bg-primary/5 ring-1 ring-primary'
                        : isErr
                        ? 'border-destructive/30 bg-destructive/5 opacity-70 cursor-not-allowed'
                        : 'border-border/70 hover:border-primary/40 bg-card'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div
                          className={`size-4 rounded-full border flex items-center justify-center shrink-0 ${
                            isSelected
                              ? 'border-primary bg-primary text-primary-foreground'
                              : 'border-muted-foreground/40'
                          }`}
                        >
                          {isSelected && <Check className="size-2.5 stroke-3" />}
                        </div>

                        <div>
                          <span className="font-semibold text-foreground">{tech.name}</span>
                          <span className="text-[11px] text-muted-foreground ml-1 font-mono">
                            ({tech.employeeCode})
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-muted-foreground">
                          {tech.assignedJobsCount}/{tech.maxDailyCapacity} đơn
                        </span>
                        <ConflictWarningBadge conflicts={item.conflicts} />
                      </div>
                    </div>

                    <div className="flex items-center gap-3 text-[11px] text-muted-foreground pl-6">
                      <span className="flex items-center gap-1">
                        <MapPin className="size-2.5 text-primary" />
                        {displayDistrict}
                      </span>
                      <span>•</span>
                      <span>{tech.specialties.slice(0, 2).join(', ')}</span>
                    </div>

                    {item.conflicts.length > 0 && isSelected && (
                      <div className="pl-6 pt-1">
                        <ConflictWarningBadge conflicts={item.conflicts} showDetails />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <DialogFooter className="p-4 border-t border-border bg-muted/20 gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
          >
            Hủy
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleSubmit}
            disabled={!selectedTechId || isLoading || targetTechCandidate?.hasError}
            className="gap-1.5"
          >
            {isLoading && <Loader2 className="size-3.5 animate-spin" />}
            Xác nhận Đổi KTV
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

