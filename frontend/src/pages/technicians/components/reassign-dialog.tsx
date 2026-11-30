import { useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  Check,
  Loader2,
  MapPin,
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
  Technician,
} from '../types/dispatch.types';
import { CategoryIcon } from '@/pages/services/category-icon';
import { checkScheduleConflict } from '../utils/conflict-detector';
import { ConflictWarningBadge } from './conflict-warning-badge';
import { parseApiError } from '@/lib/api-error';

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

