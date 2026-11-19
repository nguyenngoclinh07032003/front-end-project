import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Clock,
  Loader2,
  Trash2,
  User,
  Wrench,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useTechnicians } from '@/pages/technicians/api/dispatch.queries';
import {
  useCreateShiftMutation,
  useUpdateShiftMutation,
} from '../api/shifts.queries';
import type { ShiftItem, ShiftStatus } from '../types/shift.types';

interface ShiftFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedDate: string; // YYYY-MM-DD
  editingShift?: ShiftItem | null;
  defaultTechnicianId?: number;
}

export function ShiftFormDialog({
  open,
  onOpenChange,
  selectedDate,
  editingShift,
  defaultTechnicianId,
}: ShiftFormDialogProps) {
  const isEditing = Boolean(editingShift);

  const [technicianId, setTechnicianId] = useState<string>('');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [shiftStatus, setShiftStatus] = useState<'AVAILABLE' | 'UNAVAILABLE'>('AVAILABLE');
  const [statusReason, setStatusReason] = useState('');
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  const { data: technicians = [] } = useTechnicians({ enabled: open });
  const createMutation = useCreateShiftMutation();
  const updateMutation = useUpdateShiftMutation();

  useEffect(() => {
    if (editingShift) {
      setTechnicianId(String(editingShift.technician.technician_id));
      setStartsAt(new Date(editingShift.starts_at).toISOString().slice(0, 16));
      setEndsAt(new Date(editingShift.ends_at).toISOString().slice(0, 16));
      setShiftStatus(editingShift.shift_status === 'UNAVAILABLE' ? 'UNAVAILABLE' : 'AVAILABLE');
      setStatusReason(editingShift.status_reason || '');
      setIsCancelling(false);
      setCancelReason('');
    } else {
      setTechnicianId(defaultTechnicianId ? String(defaultTechnicianId) : '');
      // Default: 08:00 - 17:00 of selectedDate
      setStartsAt(`${selectedDate}T08:00`);
      setEndsAt(`${selectedDate}T17:00`);
      setShiftStatus('AVAILABLE');
      setStatusReason('');
      setIsCancelling(false);
      setCancelReason('');
    }
  }, [editingShift, selectedDate, defaultTechnicianId, open]);

  // Validation
  const startDate = startsAt ? new Date(startsAt) : null;
  const endDate = endsAt ? new Date(endsAt) : null;
  const durationHours =
    startDate && endDate ? (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60) : 0;
  const isValidTimes = startDate && endDate && endDate > startDate && durationHours <= 24;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isValidTimes) return;

    if (isEditing && editingShift) {
      if (isCancelling) {
        if (!cancelReason.trim()) return;
        await updateMutation.mutateAsync({
          id: editingShift.shift_id,
          payload: {
            shift_status: 'CANCELLED',
            status_reason: cancelReason.trim(),
          },
        });
        onOpenChange(false);
        return;
      }

      await updateMutation.mutateAsync({
        id: editingShift.shift_id,
        payload: {
          starts_at: new Date(startsAt).toISOString(),
          ends_at: new Date(endsAt).toISOString(),
          shift_status: shiftStatus,
          status_reason: shiftStatus === 'UNAVAILABLE' ? statusReason.trim() : undefined,
        },
      });
      onOpenChange(false);
      return;
    }

    // Create new shift
    if (!technicianId) return;

    await createMutation.mutateAsync({
      technician_id: Number(technicianId),
      starts_at: new Date(startsAt).toISOString(),
      ends_at: new Date(endsAt).toISOString(),
      shift_status: shiftStatus,
      status_reason: shiftStatus === 'UNAVAILABLE' ? statusReason.trim() : undefined,
    });
    onOpenChange(false);
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle className="text-base font-semibold flex items-center gap-2">
              <Calendar className="size-4 text-primary" />
              {isEditing ? 'Chỉnh sửa Ca làm việc' : 'Thêm Ca làm việc mới'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {isEditing
                ? `Cập nhật khung giờ hoặc hủy ca làm việc #${editingShift?.shift_id}`
                : `Phân công ca trực cho kỹ thuật viên trong ngày ${selectedDate}`}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-3 text-xs">
            {/* Chọn Kỹ thuật viên */}
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Kỹ thuật viên *</Label>
              {isEditing ? (
                <div className="p-2.5 rounded-lg border border-border/80 bg-muted/40 font-medium flex items-center gap-2">
                  <User className="size-3.5 text-muted-foreground" />
                  <span>{editingShift?.technician.full_name}</span>
                  {editingShift?.technician.employee_code && (
                    <span className="text-muted-foreground font-mono text-[11px]">
                      ({editingShift?.technician.employee_code})
                    </span>
                  )}
                </div>
              ) : (
                <Select value={technicianId} onValueChange={setTechnicianId}>
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue placeholder="-- Chọn kỹ thuật viên phân ca --" />
                  </SelectTrigger>
                  <SelectContent>
                    {technicians.map((tech) => (
                      <SelectItem key={tech.id} value={String(tech.id)} className="text-xs">
                        {tech.name} {tech.employeeCode ? `(${tech.employeeCode})` : ''} -{' '}
                        {tech.specialties?.[0] || 'KTV'}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            {/* Khung giờ: Bắt đầu & Kết thúc */}
            {!isCancelling && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Giờ bắt đầu *</Label>
                    <Input
                      type="datetime-local"
                      value={startsAt}
                      onChange={(e) => setStartsAt(e.target.value)}
                      className="text-xs h-9 font-mono"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Giờ kết thúc *</Label>
                    <Input
                      type="datetime-local"
                      value={endsAt}
                      onChange={(e) => setEndsAt(e.target.value)}
                      className="text-xs h-9 font-mono"
                      required
                    />
                  </div>
                </div>

                {startDate && endDate && (
                  <div className="text-[11px] text-muted-foreground flex items-center justify-between px-1">
                    <span>
                      Thời lượng ca:{' '}
                      <strong className={durationHours > 24 ? 'text-destructive' : 'text-foreground'}>
                        {durationHours.toFixed(1)} giờ
                      </strong>
                    </span>
                    {durationHours > 24 && (
                      <span className="text-destructive font-semibold">Tối đa 24 giờ/ca</span>
                    )}
                    {endDate <= startDate && (
                      <span className="text-destructive font-semibold">Giờ kết thúc phải sau giờ bắt đầu</span>
                    )}
                  </div>
                )}

                {/* Trạng thái ca: AVAILABLE / UNAVAILABLE */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Trạng thái ca *</Label>
                  <Select
                    value={shiftStatus}
                    onValueChange={(val) => setShiftStatus(val as 'AVAILABLE' | 'UNAVAILABLE')}
                  >
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="AVAILABLE" className="text-xs">
                        🟢 AVAILABLE (Làm việc bình thường)
                      </SelectItem>
                      <SelectItem value="UNAVAILABLE" className="text-xs">
                        🟠 UNAVAILABLE (Nghỉ phép / Không thể nhận việc)
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {shiftStatus === 'UNAVAILABLE' && (
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Lý do nghỉ / không sẵn sàng *</Label>
                    <Input
                      placeholder="VD: Nghỉ phép, khám sức khỏe, bận gia đình..."
                      value={statusReason}
                      onChange={(e) => setStatusReason(e.target.value)}
                      className="text-xs h-8"
                      required
                    />
                  </div>
                )}
              </>
            )}

            {/* Chế độ Hủy ca */}
            {isEditing && (
              <div className="pt-2 border-t border-border/80">
                {!isCancelling ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-full text-xs text-destructive border-destructive/30 hover:bg-destructive/10 gap-1.5"
                    onClick={() => setIsCancelling(true)}
                  >
                    <Trash2 className="size-3.5" />
                    Chuyển sang Hủy ca làm việc này
                  </Button>
                ) : (
                  <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/30 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-destructive flex items-center gap-1">
                        <AlertCircle className="size-3.5" />
                        Xác nhận Hủy ca trực
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-6 text-[10px] px-1.5"
                        onClick={() => setIsCancelling(false)}
                      >
                        Quay lại
                      </Button>
                    </div>
                    <Label className="text-xs font-medium">Lý do hủy ca *</Label>
                    <Textarea
                      placeholder="VD: Thay đổi lịch trực, phân công sang ngày khác..."
                      value={cancelReason}
                      onChange={(e) => setCancelReason(e.target.value)}
                      className="text-xs min-h-[60px]"
                      required
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
              className="text-xs"
            >
              Đóng
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={
                isPending ||
                (isCancelling ? !cancelReason.trim() : !isValidTimes || (shiftStatus === 'UNAVAILABLE' && !statusReason.trim()))
              }
              className={`text-xs gap-1.5 font-medium ${
                isCancelling ? 'bg-destructive hover:bg-destructive/90 text-white' : 'bg-primary text-primary-foreground'
              }`}
            >
              {isPending && <Loader2 className="size-3 animate-spin" />}
              {isCancelling ? 'Xác nhận Hủy ca' : isEditing ? 'Lưu thay đổi' : 'Tạo ca làm việc'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
