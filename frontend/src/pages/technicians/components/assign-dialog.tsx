import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import {
  AlertTriangle,
  Bell,
  Check,
  Clock,
  ExternalLink,
  Loader2,
  MapPin,
  Sparkles,
  Star,
  UserCheck,
  Users,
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
import { Appointment } from '../types/dispatch.types';
import { CategoryIcon } from '@/pages/services/category-icon';
import { useActiveCategoriesQuery } from '@/pages/services/api/services.queries';
import { parseApiError } from '@/lib/api-error';
import { useCandidateList } from '../api/dispatch.queries';
import { Candidate } from '@/schemas/dispatch.schemas';
import { formatDispatchReason } from '../labels';

interface AssignDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  appointment: Appointment | null;
  onConfirmAssign: (params: {
    appointmentId: string;
    technicianId: string;
    note?: string;
    sendNotification?: boolean;
    supportTechnicians?: Array<{ technician_id: number; category_ids?: number[] }>;
  }) => Promise<void>;
  isLoading?: boolean;
}

const EMPTY_CANDIDATES: Candidate[] = [];

export function AssignDialog({
  open,
  onOpenChange,
  appointment,
  onConfirmAssign,
  isLoading = false,
}: AssignDialogProps) {
  const [selectedTechId, setSelectedTechId] = useState<number | null>(null);
  const [selectedSupportIds, setSelectedSupportIds] = useState<number[]>([]);
  const [isTeamMode, setIsTeamMode] = useState(false);
  const [note, setNote] = useState('');
  const [sendNotification, setSendNotification] = useState(false);

  const { data: activeCategories = [] } = useActiveCategoriesQuery();

  // Lấy danh sách ứng viên đã được backend tính điểm và xếp hạng
  const {
    data: candidates = EMPTY_CANDIDATES,
    isLoading: isLoadingCandidates,
    isError: isCandidatesError,
    refetch: refetchCandidates,
  } = useCandidateList(open && appointment ? appointment.id : null);

  // Reset form khi đóng modal
  useEffect(() => {
    if (!open) {
      setSelectedTechId(null);
      setSelectedSupportIds((prev) => (prev.length > 0 ? [] : prev));
      setIsTeamMode(false);
      setNote('');
    }
  }, [open]);

  // Tự động chọn ứng viên đủ điều kiện đầu tiên khi mở modal
  useEffect(() => {
    if (open && candidates.length > 0) {
      const firstEligible = candidates.find((c) => c.eligible);
      setSelectedTechId((prev) => {
        if (prev != null && candidates.some((c) => c.technician_id === prev)) {
          return prev;
        }
        return firstEligible ? firstEligible.technician_id : null;
      });
    }
  }, [open, candidates]);

  if (!appointment) return null;

  const selectedCandidate = candidates.find((c) => c.technician_id === selectedTechId);

  const handleSubmit = async () => {
    if (!selectedTechId) {
      toast.error('Vui lòng chọn một kỹ thuật viên để phân công.');
      return;
    }

    if (selectedCandidate && !selectedCandidate.eligible) {
      const reasonsText = selectedCandidate.reasons
        .map((r) => formatDispatchReason(r))
        .join(', ');
      toast.error(
        `Không thể phân công: Kỹ thuật viên không đủ điều kiện (${reasonsText || 'Lý do hệ thống'}).`,
      );
      return;
    }

    try {
      // Xác định category_id của đơn dịch vụ để fallback nếu thợ chính và thợ phụ cùng chung chuyên môn
      const matchedCat = activeCategories.find((cat) =>
        appointment?.service?.category
          ? cat.category_name.toLowerCase().includes(appointment.service.category.toLowerCase()) ||
            appointment.service.category.toLowerCase().includes(cat.category_name.toLowerCase())
          : false,
      );
      const fallbackCategoryId = matchedCat ? Number(matchedCat.category_id) : undefined;

      const supportTechniciansPayload =
        isTeamMode && selectedSupportIds.length > 0
          ? selectedSupportIds
              .filter((id) => Number(id) !== Number(selectedTechId))
              .map((id) => {
                const cand = candidates.find((c) => c.technician_id === id);
                let catIds: number[] | undefined =
                  cand?.covered_category_ids && cand.covered_category_ids.length > 0
                    ? cand.covered_category_ids
                    : cand?.category_ids && cand.category_ids.length > 0
                    ? cand.category_ids
                    : undefined;

                // Nếu backend báo NO_CATEGORY_TO_SUPPORT do thợ chính đã giữ danh mục,
                // ta truyền tường minh category_ids của đơn để backend cho phép cùng hỗ trợ
                if (!catIds || catIds.length === 0) {
                  if (selectedCandidate?.covered_category_ids && selectedCandidate.covered_category_ids.length > 0) {
                    catIds = selectedCandidate.covered_category_ids;
                  } else if (selectedCandidate?.category_ids && selectedCandidate.category_ids.length > 0) {
                    catIds = selectedCandidate.category_ids;
                  } else if (fallbackCategoryId) {
                    catIds = [fallbackCategoryId];
                  }
                }

                return {
                  technician_id: Number(id),
                  category_ids: catIds && catIds.length > 0 ? catIds : undefined,
                };
              })
          : undefined;

      await onConfirmAssign({
        appointmentId: appointment.id,
        technicianId: String(selectedTechId),
        note: note.trim() || undefined,
        sendNotification,
        supportTechnicians: supportTechniciansPayload,
      });
      const techName =
        selectedCandidate?.full_name ||
        selectedCandidate?.technician_name ||
        `KTV #${selectedTechId}`;
      const teamSuffix =
        supportTechniciansPayload && supportTechniciansPayload.length > 0
          ? ` cùng ${supportTechniciansPayload.length} thợ phụ`
          : '';
      toast.success(
        `Đã phân công đơn ${appointment.requestCode} cho KTV ${techName}${teamSuffix}!`,
      );
      onOpenChange(false);
      setSelectedTechId(null);
      setSelectedSupportIds([]);
      setIsTeamMode(false);
      setNote('');
    } catch (err: unknown) {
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
            Hệ thống backend đã xếp hạng danh sách thợ phù hợp nhất dựa trên chuyên môn, khoảng cách và lịch trống.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Thông tin tóm tắt lịch hẹn */}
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

          {/* Danh sách ứng viên thợ từ Backend */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold">
                Danh sách Kỹ thuật viên ứng viên ({candidates.length})
              </Label>
              <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                <Sparkles className="size-3 text-amber-500" />
                Xếp hạng bởi Backend
              </span>
            </div>

            {isLoadingCandidates ? (
              <div className="flex flex-col items-center justify-center py-10 text-xs text-muted-foreground gap-2 border rounded-lg border-dashed">
                <Loader2 className="size-5 animate-spin text-primary" />
                <span>Đang tải danh sách KTV ứng viên tối ưu từ máy chủ...</span>
              </div>
            ) : isCandidatesError ? (
              <div className="p-4 rounded-lg border border-destructive/30 bg-destructive/5 text-center text-xs space-y-2">
                <p className="text-destructive font-medium">
                  Không thể tải danh sách ứng viên từ hệ thống.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => refetchCandidates()}
                  className="h-7 text-xs"
                >
                  Thử lại
                </Button>
              </div>
            ) : candidates.length === 0 ? (
              <div className="p-6 text-center border border-dashed rounded-lg text-xs text-muted-foreground">
                Không tìm thấy kỹ thuật viên phù hợp khả dụng.
              </div>
            ) : (
              <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                {candidates.map((cand: Candidate, idx: number) => {
                  const isSelected = selectedTechId === cand.technician_id;
                  const isEligible = cand.eligible;
                  const techName =
                    cand.full_name || cand.technician_name || `KTV #${cand.technician_id}`;
                  const techCode = cand.employee_code || cand.technician_code || '';

                  return (
                    <div
                      key={cand.technician_id}
                      onClick={() => {
                        if (isEligible) {
                          setSelectedTechId(cand.technician_id);
                          // Loại bỏ thợ này khỏi danh sách thợ phụ nếu đã chọn trước đó (để không trùng thợ chính)
                          setSelectedSupportIds((prev) =>
                            prev.filter((id) => Number(id) !== Number(cand.technician_id)),
                          );
                        }
                      }}
                      className={`rounded-lg border p-3 transition-all text-xs space-y-2 ${
                        isSelected
                          ? 'border-primary bg-primary/5 ring-1 ring-primary cursor-pointer'
                          : !isEligible
                          ? 'border-destructive/30 bg-destructive/[0.03] opacity-75 cursor-not-allowed'
                          : 'border-border/70 hover:border-primary/40 bg-card cursor-pointer'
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
                            <div className="flex items-center gap-1.5 font-semibold text-foreground flex-wrap">
                              <span>{techName}</span>
                              {techCode && (
                                <span className="text-muted-foreground text-[11px] font-mono">
                                  ({techCode})
                                </span>
                              )}
                              {cand.preferred && (
                                <Badge className="bg-purple-600 hover:bg-purple-600 text-white text-[10px] py-0 px-1.5 font-semibold">
                                  Khách chỉ định
                                </Badge>
                              )}
                              {idx === 0 && isEligible && (
                                <Badge className="bg-amber-500 hover:bg-amber-500 text-white text-[10px] py-0 px-1.5 gap-0.5 font-semibold">
                                  <Sparkles className="size-2.5" />
                                  Khuyên dùng ({cand.score.toFixed(1)} đ)
                                </Badge>
                              )}
                              {!isEligible && (
                                <Badge
                                  variant="outline"
                                  className="border-destructive/40 text-destructive bg-destructive/10 text-[10px] py-0 px-1.5"
                                >
                                  Không đủ điều kiện
                                </Badge>
                              )}
                            </div>

                            <div className="flex items-center gap-2 text-[11px] text-muted-foreground mt-0.5 flex-wrap">
                              {cand.distance_m != null && (
                                <span className="flex items-center gap-1">
                                  <MapPin className="size-2.5 text-primary" />
                                  ~{Math.round(cand.distance_m)}m
                                </span>
                              )}
                              {cand.rating_average != null && (
                                <>
                                  <span>•</span>
                                  <span className="flex items-center gap-1">
                                    <Star className="size-2.5 fill-amber-500 text-amber-500" />
                                    {cand.rating_average.toFixed(1)}
                                  </span>
                                </>
                              )}
                              <span>•</span>
                              <span>Đang làm: {cand.active_jobs} đơn</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Lý do không đủ điều kiện (nếu có) */}
                      {!isEligible && cand.reasons.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1 pl-6 pt-1 border-t border-destructive/20">
                          <AlertTriangle className="size-3 text-destructive shrink-0" />
                          <span className="text-[11px] text-destructive font-medium">Lý do:</span>
                          {cand.reasons.map((r, i) => (
                            <span
                              key={i}
                              className="inline-flex items-center gap-1 text-[10px] bg-destructive/15 text-destructive px-1.5 py-0.5 rounded font-medium"
                            >
                              <span>{formatDispatchReason(r)}</span>
                              {r === 'NO_SHIFT' && (
                                <Link
                                  to="/admin/schedule"
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e: React.MouseEvent) => e.stopPropagation()}
                                  className="underline font-semibold hover:text-destructive/80 ml-0.5 inline-flex items-center gap-0.5"
                                  title="Mở màn hình Xếp ca trực cho KTV"
                                >
                                  (Xếp ca)
                                  <ExternalLink className="size-2.5 inline" />
                                </Link>
                              )}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Phối hợp Đội thợ (Lead + Support) */}
          <div className="rounded-xl border border-border/80 bg-muted/20 p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="size-4 text-primary" />
                <Label htmlFor="toggle-team" className="text-xs font-semibold cursor-pointer">
                  Ghép đội thợ (Thêm thợ phụ hỗ trợ)
                </Label>
              </div>
              <Checkbox
                id="toggle-team"
                checked={isTeamMode}
                onCheckedChange={(checked) => {
                  setIsTeamMode(Boolean(checked));
                  if (!checked) setSelectedSupportIds([]);
                }}
              />
            </div>

            {isTeamMode && (
              <div className="space-y-2 pt-1 border-t border-border/60">
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>
                    Chọn KTV hỗ trợ (chỉ chọn thợ đủ điều kiện làm việc).
                  </span>
                  <span className="font-mono">
                    Đã chọn: {selectedSupportIds.length}/10
                  </span>
                </div>
                <div className="space-y-1.5 max-h-[160px] overflow-y-auto pr-1">
                  {candidates
                    .filter((c) => c.technician_id !== selectedTechId)
                    .map((cand) => {
                      const isSupportSelected = selectedSupportIds.includes(cand.technician_id);
                      const techName =
                        cand.full_name || cand.technician_name || `KTV #${cand.technician_id}`;
                      const techCode = cand.employee_code || cand.technician_code || '';

                      // Điều kiện thợ phụ: team_eligible = true hoặc thợ không bị các lỗi nghiêm trọng (TIME_CONFLICT, MAX_ACTIVE_JOBS...)
                      const isTeamEligible =
                        cand.team_eligible !== undefined
                          ? Boolean(cand.team_eligible)
                          : cand.eligible ||
                            (cand.reasons.length > 0 &&
                              cand.reasons.every((r) => r.startsWith('SPECIALTY_MISMATCH')));

                      const reasonsText = cand.reasons.map((r) => formatDispatchReason(r)).join(', ');

                      return (
                        <div
                          key={cand.technician_id}
                          onClick={() => {
                            if (!isTeamEligible) {
                              toast.error(
                                `KTV ${techName} không đủ điều kiện ghép đội: ${reasonsText || 'Lý do hệ thống'}.`,
                              );
                              return;
                            }
                            if (!isSupportSelected && selectedSupportIds.length >= 10) {
                              toast.warning('Tối đa 10 thợ phụ trong một đội');
                              return;
                            }
                            setSelectedSupportIds((prev) =>
                              isSupportSelected
                                ? prev.filter((id) => id !== cand.technician_id)
                                : [...prev, cand.technician_id],
                            );
                          }}
                          className={`flex items-center justify-between p-2 rounded-lg border text-xs transition-all ${
                            !isTeamEligible
                              ? 'border-destructive/20 bg-muted/30 opacity-60 cursor-not-allowed'
                              : isSupportSelected
                              ? 'border-primary bg-primary/10 font-medium cursor-pointer'
                              : 'border-border/60 bg-card hover:border-primary/40 cursor-pointer'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <Checkbox
                              checked={isSupportSelected}
                              disabled={!isTeamEligible}
                              onCheckedChange={() => {}}
                              className="pointer-events-none"
                            />
                            <div className="flex flex-col">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span>{techName}</span>
                                {techCode && (
                                  <span className="text-[10px] font-mono text-muted-foreground">
                                    ({techCode})
                                  </span>
                                )}
                                {!isTeamEligible && (
                                  <Badge
                                    variant="outline"
                                    className="text-[9px] py-0 px-1 border-destructive/40 text-destructive bg-destructive/5"
                                  >
                                    Không thể làm thợ phụ
                                  </Badge>
                                )}
                              </div>
                              {!isTeamEligible && reasonsText && (
                                <span className="text-[10px] text-destructive flex items-center gap-1 flex-wrap">
                                  <span>{reasonsText}</span>
                                  {cand.reasons.includes('NO_SHIFT') && (
                                    <Link
                                      to="/admin/schedule"
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      onClick={(e: React.MouseEvent) => e.stopPropagation()}
                                      className="underline font-semibold hover:text-destructive/80 ml-0.5 inline-flex items-center gap-0.5"
                                      title="Mở màn hình Xếp ca trực cho KTV"
                                    >
                                      (Xếp ca)
                                      <ExternalLink className="size-2.5 inline" />
                                    </Link>
                                  )}
                                </span>
                              )}
                            </div>
                          </div>
                          <Badge variant="outline" className="text-[9px] py-0 px-1 shrink-0">
                            {cand.active_jobs} đơn đang làm
                          </Badge>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}
          </div>

          {/* Ghi chú điều phối */}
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

          {/* Tùy chọn thông báo */}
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
            disabled={!selectedTechId || isLoading || (selectedCandidate && !selectedCandidate.eligible)}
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
