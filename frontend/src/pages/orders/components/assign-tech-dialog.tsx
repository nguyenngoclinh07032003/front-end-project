import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Sparkles,
  Star,
  UserCheck,
  UserPlus,
  XCircle,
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
import { useTechnicianCandidates } from '../api/orders.queries';
import { OfficeRequestItem, TechnicianCandidate } from '../types/order.types';

interface AssignTechDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: OfficeRequestItem | null;
  onConfirmAssign: (id: number | string, technicianId: number) => Promise<void>;
  isLoading?: boolean;
}

export function AssignTechDialog({
  open,
  onOpenChange,
  order,
  onConfirmAssign,
  isLoading = false,
}: AssignTechDialogProps) {
  const [selectedTechId, setSelectedTechId] = useState<number | null>(null);

  const { data: candidates = [], isLoading: isCandidatesLoading } =
    useTechnicianCandidates(order?.request_id);

  if (!order) return null;

  const handleSubmit = async () => {
    if (!selectedTechId) {
      toast.error('Vui lòng chọn một kỹ thuật viên để phân công.');
      return;
    }

    try {
      await onConfirmAssign(order.request_id, selectedTechId);
      toast.success(`Đã phân công thợ cho đơn ${order.request_code} thành công!`);
      onOpenChange(false);
      setSelectedTechId(null);
    } catch (err: any) {
      toast.error(err?.message || 'Có lỗi xảy ra khi phân công thợ.');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[90vh] flex flex-col p-0">
        <DialogHeader className="p-4 pb-2 border-b border-border bg-primary/5">
          <DialogTitle className="text-sm font-semibold flex items-center gap-2">
            <UserCheck className="size-4 text-primary" />
            {order.assigned_technician ? 'Đổi Thợ Phụ Trách' : 'Phân Công Kỹ Thuật Viên'}
          </DialogTitle>
          <DialogDescription className="text-xs">
            Hệ thống tự động chấm điểm ứng viên thợ phù hợp nhất cho đơn{' '}
            <span className="font-mono font-bold text-foreground">{order.request_code}</span>.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs">
          {/* Target Info */}
          <div className="rounded-xl border border-border bg-muted/30 p-3 space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-foreground">{order.contact_name}</span>
              <span className="font-mono text-muted-foreground">{order.contact_phone}</span>
            </div>
            <div className="text-muted-foreground flex items-center gap-1">
              <MapPin className="size-3 text-primary shrink-0" />
              <span className="truncate">{order.address_text}</span>
            </div>
            <div className="text-muted-foreground flex items-center gap-1">
              <Clock className="size-3 text-primary shrink-0" />
              <span>Hẹn giờ: {new Date(order.preferred_time).toLocaleString('vi-VN')}</span>
            </div>
          </div>

          {/* Candidates List */}
          <div className="space-y-2">
            <span className="font-semibold text-xs text-foreground flex items-center gap-1.5">
              <Sparkles className="size-3.5 text-amber-500" />
              Danh sách Ứng viên Thợ phù hợp
            </span>

            {isCandidatesLoading ? (
              <div className="flex flex-col items-center justify-center p-8 text-muted-foreground gap-2">
                <Loader2 className="size-5 animate-spin text-primary" />
                Đang tìm kiếm ứng viên thợ...
              </div>
            ) : candidates.length === 0 ? (
              <p className="text-muted-foreground text-center py-4">
                Hiện không có kỹ thuật viên nào khả dụng.
              </p>
            ) : (
              <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                {candidates.map((cand) => {
                  const isSelected = selectedTechId === cand.technician_id;
                  const isEligible = cand.eligible;

                  return (
                    <div
                      key={cand.technician_id}
                      onClick={() => {
                        if (isEligible) setSelectedTechId(cand.technician_id);
                      }}
                      className={`rounded-lg border p-3 transition-all cursor-pointer text-xs space-y-1.5 ${
                        isSelected
                          ? 'border-primary bg-primary/5 ring-1 ring-primary'
                          : !isEligible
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
                            <span className="font-semibold text-foreground">
                              {cand.technician_name}
                            </span>
                            <span className="text-[11px] text-muted-foreground ml-1 font-mono">
                              ({cand.technician_code})
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {isEligible ? (
                            <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-[10px] py-0 px-1.5 font-medium">
                              Điểm phù hợp: {cand.score}/100
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-destructive border-destructive/20 text-[10px] py-0 px-1.5">
                              {cand.reasons.join(', ')}
                            </Badge>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 text-[11px] text-muted-foreground pl-6">
                        <span className="flex items-center gap-1">
                          <MapPin className="size-2.5 text-primary" />
                          Cách ~{cand.distance_m ? `${cand.distance_m}m` : '1.2km'}
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Star className="size-2.5 fill-amber-500 text-amber-500" />
                          {cand.rating_average || 4.8}
                        </span>
                        <span>•</span>
                        <span>SĐT: {cand.phone}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="p-3 border-t border-border bg-muted/10 gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
            className="text-xs"
          >
            Hủy
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleSubmit}
            disabled={isLoading || !selectedTechId}
            className="text-xs gap-1 bg-primary text-primary-foreground"
          >
            {isLoading && <Loader2 className="size-3.5 animate-spin" />}
            Xác nhận Phân công
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

