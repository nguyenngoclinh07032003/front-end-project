import { useMemo, useState } from 'react';
import {
  Bell,
  Check,
  Clock,
  Loader2,
  MapPin,
  Sparkles,
  Star,
  UserCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Appointment,
  Technician,
} from '../types/dispatch.types';
import { CategoryIcon } from '@/pages/services/category-icon';
import { rankTechniciansForAppointment } from '../utils/smart-recommender';
import { ConflictWarningBadge } from './conflict-warning-badge';
import { parseApiError } from '@/lib/api-error';

interface AssignDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  appointment: Appointment | null;
  technicians: Technician[];
  allAppointments: Appointment[];
  onConfirmAssign: (params: {
    appointmentId: string;
    technicianId: string;
    note?: string;
    sendNotification?: boolean;
  }) => Promise<void>;
  isLoading?: boolean;
}

export function AssignDialog({
  open,
  onOpenChange,
  appointment,
  technicians,
  allAppointments,
  onConfirmAssign,
  isLoading = false,
}: AssignDialogProps) {
  const [selectedTechId, setSelectedTechId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [sendNotification, setSendNotification] = useState(false);

  // Rank technicians using smart recommender
  const rankedTechnicians = useMemo(() => {
    if (!appointment) return [];
    return rankTechniciansForAppointment(technicians, appointment, allAppointments);
  }, [technicians, appointment, allAppointments]);

  // Set default selection to best match if available
  useMemo(() => {
    if (rankedTechnicians.length > 0 && !selectedTechId) {
      const best = rankedTechnicians.find((r) => r.isBestMatch && !r.hasErrorConflict);
      if (best) {
        setSelectedTechId(best.technician.id);
      } else {
        const firstAvailable = rankedTechnicians.find((r) => !r.hasErrorConflict);
        if (firstAvailable) setSelectedTechId(firstAvailable.technician.id);
      }
    }
  }, [rankedTechnicians, selectedTechId]);

  if (!appointment) return null;

  const selectedRank = rankedTechnicians.find((r) => r.technician.id === selectedTechId);

  const handleSubmit = async () => {
    if (!selectedTechId) {
      toast.error('Vui lòng chọn một kỹ thuật viên để phân công.');
      return;
    }

    if (selectedRank?.hasErrorConflict) {
      toast.error('Không thể phân công cho KTV đang có xung đột lịch nghiêm trọng.');
      return;
    }

    try {
      await onConfirmAssign({
        appointmentId: appointment.id,
        technicianId: selectedTechId,
        note: note.trim() || undefined,
        sendNotification,
      });
      toast.success(
        `Đã phân công đơn ${appointment.requestCode} cho KTV ${selectedRank?.technician.name}!`,
      );
      onOpenChange(false);
      setSelectedTechId(null);
      setNote('');
    } catch (err: any) {
      const apiErr = parseApiError(err);
      toast.error(apiErr.message || 'Có lỗi xảy ra khi phân công KTV.');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col p-0">
        <DialogHeader className="p-5 pb-3 border-b border-border">
          <DialogTitle className="text-base font-semibold flex items-center gap-2">
            <UserCheck className="size-5 text-primary" />
            Phân công Kỹ thuật viên
          </DialogTitle>
          <DialogDescription className="text-xs">
            Hệ thống tự động chấm điểm và kiểm tra xung đột lịch để gợi ý KTV phù hợp nhất.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Appointment Target Summary */}
          <div className="rounded-xl border border-primary/20 bg-primary/5 p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-mono font-bold text-xs text-primary">
                {appointment.requestCode}
              </span>
              <span className="font-mono text-xs font-semibold text-foreground flex items-center gap-1">
                <Clock className="size-3.5 text-primary" />
                {appointment.appointmentDate} • {appointment.timeSlot.start} - {appointment.timeSlot.end}
              </span>
            </div>

            <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
              <CategoryIcon
                name={appointment.service.categoryIcon}
                color={appointment.service.categoryColor}
                className="inline-flex size-6 shrink-0 items-center justify-center rounded-md"
                iconClassName="size-3.5"
              />
              <span className="truncate">{appointment.service.name}</span>
              <Badge variant="outline" className="text-[10px] py-0 px-1.5 shrink-0 font-medium">
                {appointment.service.category}
              </Badge>
            </div>

            <div className="flex items-center justify-between text-xs text-muted-foreground pt-1 border-t border-primary/10">
              <span className="font-medium text-foreground">{appointment.customer.name}</span>
              <span className="flex items-center gap-1">
                <MapPin className="size-3 text-primary" />
                {appointment.customer.address}, {appointment.customer.district}
              </span>
            </div>
          </div>

          {/* Technicians Selection List */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold">
                Chọn Kỹ thuật viên ({rankedTechnicians.length} KTV trong đội)
              </Label>
              <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                <Sparkles className="size-3 text-amber-500" />
                Xếp hạng theo độ phù hợp
              </span>
            </div>

            <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
              {rankedTechnicians.map((item) => {
                const tech = item.technician;
                const isSelected = selectedTechId === tech.id;
                const isError = item.hasErrorConflict;

                return (
                  <div
                    key={tech.id}
                    onClick={() => {
                      if (!isError) setSelectedTechId(tech.id);
                    }}
                    className={`rounded-lg border p-3 transition-all cursor-pointer text-xs space-y-2 ${
                      isSelected
                        ? 'border-primary bg-primary/5 ring-1 ring-primary'
                        : isError
                        ? 'border-destructive/30 bg-destructive/5 opacity-80 cursor-not-allowed'
                        : 'border-border/70 hover:border-primary/40 bg-card'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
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
                          <div className="flex items-center gap-1.5 font-semibold text-foreground">
                            <span>{tech.name}</span>
                            <span className="text-muted-foreground text-[11px] font-mono">
                              ({tech.employeeCode})
                            </span>
                            {item.isBestMatch && (
                              <Badge className="bg-amber-500 hover:bg-amber-500 text-white text-[10px] py-0 px-1.5 gap-0.5 font-semibold">
                                <Sparkles className="size-2.5" />
                                Khuyên dùng
                              </Badge>
                            )}
                          </div>

                          <div className="flex items-center gap-2 text-[11px] text-muted-foreground mt-0.5">
                            <span className="flex items-center gap-1">
                              <MapPin className="size-2.5 text-primary" />
                              {tech.currentLocation.district}
                            </span>
                            <span>•</span>
                            <span className="flex items-center gap-1">
                              <Star className="size-2.5 fill-amber-500 text-amber-500" />
                              {tech.rating}
                            </span>
                            <span>•</span>
                            <span>
                              Đã nhận {tech.assignedJobsCount}/{tech.maxDailyCapacity} đơn
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Conflict Badge if any */}
                      <ConflictWarningBadge conflicts={item.conflicts} />
                    </div>

                    {/* Match Reasons / Specialties */}
                    {item.matchReasons.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1 pl-6">
                        {item.matchReasons.map((r, i) => (
                          <span
                            key={i}
                            className="text-[10px] bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 px-1.5 py-0.5 rounded font-medium"
                          >
                            ✓ {r}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Conflict Alert Details */}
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

          {/* Note Input */}
          <div className="space-y-1.5">
            <Label htmlFor="assign-note" className="text-xs">
              Ghi chú điều phối (tùy chọn)
            </Label>
            <Textarea
              id="assign-note"
              placeholder="Nhập dặn dò riêng cho KTV (mang thêm linh kiện, liên hệ trước...)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="text-xs min-h-[60px]"
            />
          </div>

          {/* Auto Notification Option */}
          <div className="flex items-center space-x-2 rounded-lg border border-border/60 bg-muted/20 p-2.5">
            <Checkbox
              id="notify-tech"
              disabled
              checked={sendNotification}
              onCheckedChange={(checked) => setSendNotification(Boolean(checked))}
            />
            <label
              htmlFor="notify-tech"
              className="text-xs font-medium cursor-pointer text-foreground flex items-center gap-1.5"
            >
              <Bell className="size-3.5 text-primary" />
              Thông báo App/SMS chưa được tích hợp backend
            </label>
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
            disabled={!selectedTechId || isLoading || selectedRank?.hasErrorConflict}
            className="gap-1.5"
          >
            {isLoading && <Loader2 className="size-3.5 animate-spin" />}
            Xác nhận Phân công
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

