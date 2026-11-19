import { useState, useEffect, useMemo } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-picker';
import { Input } from '@/components/ui/input';
import { QuickMoneyInput } from '@/components/ui/quick-money-input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Info,
  Loader2,
  Lock,
  Save,
} from 'lucide-react';
import { useUserOptions, type UserOption } from '@/hooks/use-user-options';
import { isNotFoundError, parseApiError } from '@/lib/api-error';
import { useCreateViolation, useUpdateViolation } from '../api';
import {
  ViolationItem,
  CreateViolationDto,
  UpdateViolationDto,
  formatVndCurrency,
} from '../types';
import { violationFormSchema } from '../schemas';

interface Props {
  violation: ViolationItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Optional side-effect after save. Cache refresh is handled by the mutation hooks. */
  onSuccess?: () => void;
  defaultUserId?: number | null;
}

export function ViolationFormDialog({
  violation,
  open,
  onOpenChange,
  onSuccess,
  defaultUserId,
}: Props) {
  const isEdit = Boolean(violation);

  // Form states
  const [userId, setUserId] = useState<string>('');
  const [violationDate, setViolationDate] = useState<string>(
    new Date().toISOString().slice(0, 10),
  );
  const [fineAmount, setFineAmount] = useState<string>('0');
  const [description, setDescription] = useState<string>('');

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Mutations: cache invalidation (violations + payroll) lives inside the hooks
  const createMutation = useCreateViolation();
  const updateMutation = useUpdateViolation();
  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  // Shared user dropdown list (includes locked/inactive users)
  const { users: usersList, isLoading: isLoadingUsers } = useUserOptions({
    enabled: open && !isEdit,
  });

  // Reset or fill form when open
  useEffect(() => {
    if (!open) return;

    if (violation) {
      setUserId(String(violation.user.id));
      setViolationDate(violation.date?.slice(0, 10) || new Date().toISOString().slice(0, 10));
      setFineAmount(
        violation.fineAmount != null
          ? String(Math.round(Number(violation.fineAmount)))
          : '0',
      );
      setDescription(violation.description || '');
    } else {
      setUserId(defaultUserId ? String(defaultUserId) : '');
      setViolationDate(new Date().toISOString().slice(0, 10));
      setFineAmount('0');
      setDescription('');
    }

    setFieldErrors({});
  }, [open, violation, defaultUserId]);

  // Realtime formatted currency preview
  const finePreview = useMemo(() => {
    const num = Number(fineAmount);
    if (isNaN(num) || num <= 0) return '0 ₫ (Chỉ ghi nhận nhắc nhở)';
    return formatVndCurrency(num);
  }, [fineAmount]);

  // Check dirty status for edit mode
  const isDirty = useMemo(() => {
    if (!isEdit) return true;
    if (!violation) return false;

    const origDate = violation.date?.slice(0, 10);
    const origFine =
      violation.fineAmount != null ? Math.round(Number(violation.fineAmount)) : 0;
    const origDesc = violation.description || '';

    return (
      violationDate !== origDate ||
      Number(fineAmount) !== origFine ||
      description.trim() !== origDesc
    );
  }, [isEdit, violation, violationDate, fineAmount, description]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // 1. Validate with Zod
    const validationResult = violationFormSchema.safeParse({
      userId: isEdit && violation ? violation.user.id : Number(userId),
      violationDate: violationDate.trim(),
      fineAmount: Number(fineAmount),
      description: description.trim(),
    });

    if (!validationResult.success) {
      const errMap: Record<string, string> = {};
      for (const issue of validationResult.error.issues) {
        const field = issue.path[0] as string;
        if (!errMap[field]) {
          errMap[field] = issue.message;
        }
      }
      setFieldErrors(errMap);
      return;
    }

    // 2. In edit mode, prevent empty patch
    if (isEdit && !isDirty) {
      toast.info('Không có thay đổi nào để cập nhật.');
      return;
    }

    setFieldErrors({});

    try {
      if (!isEdit) {
        // POST /violations
        // Note: Do NOT send recordedBy (server gets from token)
        const payload: CreateViolationDto = {
          userId: Number(userId),
          violationDate: violationDate.trim(),
          fineAmount: Number(fineAmount),
          description: description.trim(),
        };

        await createMutation.mutateAsync(payload);
        toast.success('Đã ghi biên bản vi phạm kỷ luật thành công.');
      } else if (violation) {
        // PATCH /violations/:id
        // Note: Do NOT send userId in PATCH (rejected with 400)
        // Only send changed fields to prevent 422 VIOLATION_NOTHING_TO_UPDATE
        const patchBody: UpdateViolationDto = {};

        const origDate = violation.date?.slice(0, 10);
        const origFine =
          violation.fineAmount != null ? Math.round(Number(violation.fineAmount)) : 0;
        const origDesc = violation.description || '';

        if (violationDate.trim() !== origDate) {
          patchBody.violationDate = violationDate.trim();
        }
        if (Number(fineAmount) !== origFine) {
          patchBody.fineAmount = Number(fineAmount);
        }
        if (description.trim() !== origDesc) {
          patchBody.description = description.trim();
        }

        if (Object.keys(patchBody).length === 0) {
          toast.info('Không có thay đổi nào để cập nhật.');
          return;
        }

        await updateMutation.mutateAsync({ id: violation.id, dto: patchBody });
        toast.success('Đã cập nhật bản ghi vi phạm thành công.');
      }

      onOpenChange(false);
      onSuccess?.();
    } catch (err) {
      const error = parseApiError(
        err,
        'Có lỗi xảy ra khi lưu vi phạm. Vui lòng thử lại.',
      );

      if (error.code === 'VIOLATION_LOCKED_BY_PAYROLL') {
        toast.error('Vi phạm thuộc kỳ đã chốt lương, không thể sửa đổi.');
      } else if (error.code === 'VIOLATION_NOT_APPLICABLE') {
        toast.error('Vi phạm chỉ ghi cho MANAGER / OFFICE_STAFF / TECHNICIAN.');
      } else if (isNotFoundError(error)) {
        setFieldErrors((prev) => ({
          ...prev,
          userId: 'Nhân viên hoặc bản ghi không tồn tại trong hệ thống.',
        }));
      } else if (error.code === 'VIOLATION_NOTHING_TO_UPDATE' || error.status === 422) {
        toast.info('Không có thay đổi nào để cập nhật.');
      } else if (error.status === 400 && error.errors) {
        setFieldErrors(error.errors);
      } else {
        toast.error(error.message);
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold text-foreground">
            {isEdit ? 'Chỉnh sửa biên bản vi phạm' : 'Ghi nhận vi phạm & tiền phạt'}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground mt-0.5">
            Ghi nhận lỗi kỷ luật và số tiền phạt để khấu trừ vào bảng lương tháng.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-1">
          <DialogBody className="space-y-3.5">
            {/* 1. Nhân viên vi phạm */}
            <div className="space-y-1.5">
              <Label htmlFor="userId" className="text-xs font-medium">
                Nhân viên vi phạm <span className="text-destructive">*</span>
              </Label>

              {isEdit && violation ? (
                /* Edit Mode: Locked with clear explanation */
                <div className="space-y-1">
                  <div className="relative">
                    <Input
                      id="userId"
                      value={`${violation.user.fullName} (${violation.user.username})`}
                      disabled
                      className="bg-muted/70 cursor-not-allowed font-medium text-xs pr-8"
                    />
                    <Lock className="size-3.5 text-muted-foreground absolute right-2.5 top-1/2 -translate-y-1/2" />
                  </div>
                  <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                    <Info className="size-3 text-primary shrink-0" />
                    <span>
                      Không thể đổi nhân viên khi sửa. Nếu ghi nhầm người, hãy xóa dòng này và ghi lại.
                    </span>
                  </p>
                </div>
              ) : (
                /* Create Mode: Select from all employees (including inactive) */
                <div className="space-y-1">
                  <Select value={userId} onValueChange={setUserId}>
                    <SelectTrigger id="userId" className="text-xs">
                      <SelectValue
                        placeholder={
                          isLoadingUsers ? 'Đang tải danh sách...' : 'Chọn nhân viên vi phạm'
                        }
                      />
                    </SelectTrigger>
                    <SelectContent className="max-h-60">
                      {usersList.map((u: UserOption) => (
                        <SelectItem key={u.id} value={String(u.id)} className="text-xs">
                          <div className="flex items-center gap-2">
                            <span>
                              {u.fullName} ({u.username})
                            </span>
                            {u.isActive === false && (
                              <span className="text-[10px] px-1.5 py-0.2 rounded bg-muted text-muted-foreground border border-border">
                                Đã khóa
                              </span>
                            )}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-[11px] text-muted-foreground">
                    Bao gồm cả nhân sự đã khóa/nghỉ việc (để xử lý trừ vào kỳ lương cuối).
                  </p>
                </div>
              )}
              {fieldErrors.userId && (
                <p className="text-xs text-destructive">{fieldErrors.userId}</p>
              )}
            </div>

            {/* 2. Ngày vi phạm */}
            <div className="space-y-1.5">
              <Label htmlFor="violationDate" className="text-xs font-medium">
                Ngày xảy ra vi phạm <span className="text-destructive">*</span>
              </Label>
              <DatePicker
                id="violationDate"
                value={violationDate}
                onChange={setViolationDate}
                invalid={!!fieldErrors.violationDate}
                className="text-xs"
              />
              {fieldErrors.violationDate && (
                <p className="text-xs text-destructive">{fieldErrors.violationDate}</p>
              )}
            </div>

            {/* 3. Tiền phạt */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="fineAmount" className="text-xs font-medium">
                  Số tiền phạt (VNĐ) <span className="text-destructive">*</span>
                </Label>
                <span className="text-xs font-bold text-destructive font-mono">
                  {finePreview}
                </span>
              </div>
              <QuickMoneyInput
                id="fineAmount"
                value={fineAmount}
                onChange={(val) => setFineAmount(val !== undefined ? String(val) : '')}
                placeholder="VD: 50 (hoặc 50.000, 0 là không phạt)"
                allowZero={true}
                error={fieldErrors.fineAmount}
              />
              <p className="text-[11px] text-muted-foreground">
                Nhập <strong>0 ₫</strong> nếu chỉ ghi nhận vi phạm nhắc nhở không phạt tiền.
              </p>
              {fieldErrors.fineAmount && (
                <p className="text-xs text-destructive">{fieldErrors.fineAmount}</p>
              )}
            </div>

            {/* 4. Lý do / Mô tả vi phạm (Bắt buộc ở FE) */}
            <div className="space-y-1.5">
              <Label htmlFor="description" className="text-xs font-medium">
                Lý do & Mô tả chi tiết <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="description"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="VD: Đi muộn 30 phút ca sáng, không đeo thẻ nhân viên..."
                className="text-xs resize-none"
              />
              <p className="text-[11px] text-muted-foreground">
                Mô tả chi tiết là căn cứ đối chiếu khi nhân viên thắc mắc bảng lương.
              </p>
              {fieldErrors.description && (
                <p className="text-xs text-destructive">{fieldErrors.description}</p>
              )}
            </div>
          </DialogBody>

          <DialogFooter className="gap-2 sm:gap-0 pt-2 border-t border-border">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Hủy
            </Button>

            <Button
              type="submit"
              disabled={isSubmitting || (isEdit && !isDirty)}
              className="gap-1.5 font-medium"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Đang lưu...
                </>
              ) : (
                <>
                  <Save className="size-4" />
                  {isEdit ? 'Lưu thay đổi' : 'Ghi nhận vi phạm'}
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
