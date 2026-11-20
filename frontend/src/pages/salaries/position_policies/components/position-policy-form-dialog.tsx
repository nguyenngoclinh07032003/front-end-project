import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { DatePicker } from '@/components/ui/date-picker';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Briefcase, Loader2, Plus } from 'lucide-react';
import { positionPolicyFormSchema } from '../schemas';
import { useCreatePositionPolicy, useUpdatePositionPolicy } from '../api';
import type { PositionCurrentPolicyRow, PositionPolicy } from '../types';
import { parseApiError } from '@/lib/api-error';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  positionRow: PositionCurrentPolicyRow | null;
  editPolicy?: PositionPolicy | null;
  onSuccess?: () => void;
}

export function PositionPolicyFormDialog({
  open,
  onOpenChange,
  positionRow,
  editPolicy,
  onSuccess,
}: Props) {
  const isEdit = Boolean(editPolicy);
  const createMutation = useCreatePositionPolicy();
  const updateMutation = useUpdatePositionPolicy();
  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const [weekdayRate, setWeekdayRate] = useState<string>('');
  const [sundayRate, setSundayRate] = useState<string>('');
  const [allowance, setAllowance] = useState<string>('');
  const [attendanceBonus, setAttendanceBonus] = useState<string>('');
  const [effectiveDate, setEffectiveDate] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (open) {
      if (editPolicy) {
        setWeekdayRate(String(editPolicy.weekdayRate || 0));
        setSundayRate(String(editPolicy.sundayRate || 0));
        setAllowance(String(editPolicy.allowance || 0));
        setAttendanceBonus(editPolicy.attendanceBonus !== null ? String(editPolicy.attendanceBonus) : '');
        setEffectiveDate(editPolicy.effectiveDate || '');
        setNote(editPolicy.note || '');
      } else if (positionRow?.policy) {
        // Pre-fill existing rates as suggestion
        setWeekdayRate(String(positionRow.policy.weekdayRate || ''));
        setSundayRate(String(positionRow.policy.sundayRate || ''));
        setAllowance(String(positionRow.policy.allowance || ''));
        setAttendanceBonus(positionRow.policy.attendanceBonus !== null ? String(positionRow.policy.attendanceBonus) : '');
        setEffectiveDate(new Date().toISOString().slice(0, 10));
        setNote('');
      } else {
        setWeekdayRate('');
        setSundayRate('');
        setAllowance('0');
        setAttendanceBonus('');
        setEffectiveDate(new Date().toISOString().slice(0, 10));
        setNote('');
      }
      setErrors({});
    }
  }, [open, positionRow, editPolicy]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!positionRow || isSubmitting) return;

    setErrors({});

    const values = {
      positionId: positionRow.position.id,
      weekdayRate: Number(weekdayRate),
      sundayRate: Number(sundayRate),
      allowance: Number(allowance || 0),
      attendanceBonus: attendanceBonus.trim() ? Number(attendanceBonus) : null,
      effectiveDate,
      note: note.trim() || undefined,
    };

    const valResult = positionPolicyFormSchema.safeParse(values);
    if (!valResult.success) {
      const errMap: Record<string, string> = {};
      for (const issue of valResult.error.issues) {
        const field = issue.path[0] as string;
        if (!errMap[field]) errMap[field] = issue.message;
      }
      setErrors(errMap);
      return;
    }

    try {
      if (isEdit && editPolicy) {
        await updateMutation.mutateAsync({
          id: editPolicy.id,
          dto: {
            weekdayRate: values.weekdayRate,
            sundayRate: values.sundayRate,
            allowance: values.allowance,
            attendanceBonus: values.attendanceBonus,
            effectiveDate: values.effectiveDate,
            note: values.note,
          },
        });
        toast.success(`Đã cập nhật chính sách cho chức vụ "${positionRow.position.name}".`);
      } else {
        await createMutation.mutateAsync(values);
        toast.success(`Đã đặt chính sách mới cho chức vụ "${positionRow.position.name}".`);
      }
      onOpenChange(false);
      onSuccess?.();
    } catch (err: unknown) {
      const apiErr = parseApiError(err);
      const code = apiErr.code;

      if (code === 'POSITION_POLICY_EXISTS' || code === 'POSITION_POLICY_DUPLICATE') {
        setErrors((prev) => ({
          ...prev,
          effectiveDate:
            apiErr.errors?.effectiveDate ||
            'Đã có chính sách khác cùng ngày hiệu lực cho chức vụ này.',
        }));
      } else if (apiErr.errors && Object.keys(apiErr.errors).length > 0) {
        setErrors((prev) => ({ ...prev, ...apiErr.errors }));
        toast.error(apiErr.message || 'Dữ liệu không hợp lệ.');
      } else {
        toast.error(apiErr.message || 'Có lỗi xảy ra khi lưu chính sách chức vụ.');
      }
    }
  };

  if (!positionRow) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <div className="size-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Briefcase className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-base font-semibold text-foreground">
                {isEdit ? 'Chỉnh sửa chính sách chức vụ' : 'Đặt mức lương cho chức vụ'}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5">
                <span>Chức vụ: <strong>{positionRow.position.name}</strong></span>
                {positionRow.position.roleCode && (
                  <Badge variant="outline" size="xs">{positionRow.position.roleCode}</Badge>
                )}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3.5 py-2">
          <DialogBody className="space-y-3.5">
            {/* Rates */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="weekdayRate" className="text-xs font-semibold">
                  Đơn giá ngày thường (₫/ca) <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="weekdayRate"
                  type="number"
                  min="0"
                  step="1000"
                  placeholder="VD: 150000"
                  value={weekdayRate}
                  onChange={(e) => setWeekdayRate(e.target.value)}
                  className={`h-9 text-xs font-mono ${errors.weekdayRate ? 'border-destructive' : ''}`}
                />
                {errors.weekdayRate && (
                  <span className="text-destructive text-[11px]">{errors.weekdayRate}</span>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="sundayRate" className="text-xs font-semibold">
                  Đơn giá Chủ nhật (₫/ca) <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="sundayRate"
                  type="number"
                  min="0"
                  step="1000"
                  placeholder="VD: 200000"
                  value={sundayRate}
                  onChange={(e) => setSundayRate(e.target.value)}
                  className={`h-9 text-xs font-mono ${errors.sundayRate ? 'border-destructive' : ''}`}
                />
                {errors.sundayRate && (
                  <span className="text-destructive text-[11px]">{errors.sundayRate}</span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="allowance" className="text-xs font-semibold">
                  Phụ cấp trách nhiệm (₫/tháng)
                </Label>
                <Input
                  id="allowance"
                  type="number"
                  min="0"
                  step="10000"
                  placeholder="VD: 500000"
                  value={allowance}
                  onChange={(e) => setAllowance(e.target.value)}
                  className={`h-9 text-xs font-mono ${errors.allowance ? 'border-destructive' : ''}`}
                />
                {errors.allowance && (
                  <span className="text-destructive text-[11px]">{errors.allowance}</span>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="attendanceBonus" className="text-xs font-semibold flex items-center justify-between">
                  <span>Thưởng chuyên cần (₫)</span>
                  <span className="text-[10px] text-muted-foreground font-normal">Trống = Theo kỳ</span>
                </Label>
                <Input
                  id="attendanceBonus"
                  type="number"
                  min="0"
                  step="10000"
                  placeholder="Theo mức chung của kỳ"
                  value={attendanceBonus}
                  onChange={(e) => setAttendanceBonus(e.target.value)}
                  className={`h-9 text-xs font-mono ${errors.attendanceBonus ? 'border-destructive' : ''}`}
                />
                {errors.attendanceBonus && (
                  <span className="text-destructive text-[11px]">{errors.attendanceBonus}</span>
                )}
              </div>
            </div>

            {/* Effective Date */}
            <div className="space-y-1.5">
              <Label htmlFor="effectiveDate" className="text-xs font-semibold">
                Ngày bắt đầu có hiệu lực <span className="text-destructive">*</span>
              </Label>
              <DatePicker
                value={effectiveDate}
                onChange={setEffectiveDate}
                className="h-9 text-xs"
                invalid={Boolean(errors.effectiveDate)}
              />
              {errors.effectiveDate && (
                <span className="text-destructive text-[11px]">{errors.effectiveDate}</span>
              )}
            </div>

            {/* Note */}
            <div className="space-y-1.5">
              <Label htmlFor="note" className="text-xs font-semibold">
                Ghi chú điều chỉnh
              </Label>
              <Textarea
                id="note"
                placeholder="VD: Quyết định tăng đơn giá năm 2026..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
                maxLength={500}
                className="text-xs resize-none"
              />
            </div>
          </DialogBody>

          <DialogFooter className="flex items-center justify-end gap-2 pt-2 border-t border-border">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Hủy
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isSubmitting}
              className="gap-1.5"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Đang lưu...</span>
                </>
              ) : (
                <>
                  <Plus className="size-3.5" />
                  <span>{isEdit ? 'Lưu thay đổi' : 'Áp dụng chính sách'}</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
