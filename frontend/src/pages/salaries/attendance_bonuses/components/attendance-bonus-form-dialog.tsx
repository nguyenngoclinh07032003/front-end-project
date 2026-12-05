import { useEffect, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-picker';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  AlertCircle,
  AlertTriangle,
  Info,
  Loader2,
  Lock,
  Plus,
  Save,
  Sparkles,
} from 'lucide-react';
import { extractApiErrorMessage } from '@/lib/api-error';
import { toast } from 'sonner';
import { useCreateAttendanceBonus, useUpdateAttendanceBonus } from '../../api';
import { EmployeeSelect } from '../../common/components/employee-select';
import { QuickMoneyInput } from '../../common/components/quick-money-input';
import { SalaryUser } from '../../common/types';
import { formatSalaryDate, getDefaultNextMonthEffectiveDate } from '../../common/formatters';
import {
  AttendanceBonusItem,
  AttendanceBonusUser,
  UpdateAttendanceBonusDto,
  formatBonusAmount,
} from '../types';
import {
  CreateAttendanceBonusFormData,
  createAttendanceBonusSchema,
  UpdateAttendanceBonusFormData,
  updateAttendanceBonusSchema,
} from '../schemas';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: 'create' | 'new_rate' | 'edit';
  editingItem?: AttendanceBonusItem | null;
  targetUser?: SalaryUser | AttendanceBonusUser | null;
  initialEffectiveDate?: string;
  suggestedPeriodStart?: string;
  currentGeneralBonus?: string;
  onSuccess?: () => void;
}

export function AttendanceBonusFormDialog({
  open,
  onOpenChange,
  mode,
  editingItem,
  targetUser,
  initialEffectiveDate,
  suggestedPeriodStart,
  currentGeneralBonus,
  onSuccess,
}: Props) {
  const createBonus = useCreateAttendanceBonus();
  const updateBonus = useUpdateAttendanceBonus();
  const [selectedUser, setSelectedUser] = useState<SalaryUser | null>(
    targetUser ? ({ ...targetUser } as SalaryUser) : null,
  );

  // Locked error state
  const [lockedErrorInfo, setLockedErrorInfo] = useState<{
    message: string;
    effectiveDate?: string;
  } | null>(null);

  // Form for create / new_rate (POST)
  const createForm = useForm<CreateAttendanceBonusFormData>({
    resolver: zodResolver(createAttendanceBonusSchema),
    defaultValues: {
      userId: targetUser?.id || 0,
      bonusAmount: 0,
      effectiveDate: initialEffectiveDate || suggestedPeriodStart || getDefaultNextMonthEffectiveDate(),
      note: '',
    },
  });

  // Form for edit (PATCH - typo fix only)
  const editForm = useForm<UpdateAttendanceBonusFormData>({
    resolver: zodResolver(updateAttendanceBonusSchema),
    defaultValues: {
      bonusAmount: editingItem ? Number(editingItem.bonusAmount) : 0,
      effectiveDate: editingItem?.effectiveDate || '',
      note: editingItem?.note || '',
    },
  });

  // Reset or fill forms on open/mode change
  useEffect(() => {
    if (!open) {
      setLockedErrorInfo(null);
      return;
    }

    setLockedErrorInfo(null);

    if (mode === 'edit' && editingItem) {
      setSelectedUser({
        id: editingItem.user.id,
        username: editingItem.user.username,
        fullName: editingItem.user.fullName,
      });
      editForm.reset({
        bonusAmount: Number(editingItem.bonusAmount),
        effectiveDate: editingItem.effectiveDate,
        note: editingItem.note || '',
      });
    } else {
      const defaultDate =
        initialEffectiveDate || suggestedPeriodStart || getDefaultNextMonthEffectiveDate();
      const initialUserId = targetUser?.id || 0;

      if (targetUser) {
        setSelectedUser({ ...targetUser } as SalaryUser);
      } else {
        setSelectedUser(null);
      }

      createForm.reset({
        userId: initialUserId,
        bonusAmount: 0,
        effectiveDate: defaultDate,
        note: '',
      });
    }
  }, [open, mode, editingItem, targetUser, initialEffectiveDate, suggestedPeriodStart, createForm, editForm]);

  const isSubmitting =
    mode === 'edit' ? editForm.formState.isSubmitting : createForm.formState.isSubmitting;

  const currentBonusAmount =
    mode === 'edit'
      ? editForm.watch('bonusAmount')
      : createForm.watch('bonusAmount');

  // Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLockedErrorInfo(null);

    if (mode === 'edit') {
      if (!editingItem) return;

      const isValid = await editForm.trigger();
      if (!isValid) return;

      const values = editForm.getValues();

      // Check if anything actually changed to prevent ATTENDANCE_BONUS_NOTHING_TO_UPDATE (422)
      const isAmountChanged = values.bonusAmount !== Number(editingItem.bonusAmount);
      const isDateChanged = values.effectiveDate !== editingItem.effectiveDate;
      const isNoteChanged = (values.note || null) !== (editingItem.note || null);

      if (!isAmountChanged && !isDateChanged && !isNoteChanged) {
        toast.info('Không có thông tin nào thay đổi');
        onOpenChange(false);
        return;
      }

      const patchPayload: UpdateAttendanceBonusDto = {};
      if (isAmountChanged && values.bonusAmount !== undefined) {
        patchPayload.bonusAmount = values.bonusAmount;
      }
      if (isDateChanged && values.effectiveDate) {
        patchPayload.effectiveDate = values.effectiveDate;
      }
      if (isNoteChanged) {
        patchPayload.note = values.note ? values.note.trim() : null;
      }

      try {
        await updateBonus.mutateAsync({ id: editingItem.id, dto: patchPayload });
        toast.success(`Đã cập nhật mức thưởng riêng của ${editingItem.user.fullName}`);
        onSuccess?.();
        onOpenChange(false);
      } catch (err: unknown) {
        handleApiError(err, values.effectiveDate || editingItem.effectiveDate);
      }
    } else {
      // Create / New Rate
      const isValid = await createForm.trigger();
      if (!isValid) return;

      const values = createForm.getValues();
      const payload = {
        userId: values.userId,
        bonusAmount: values.bonusAmount,
        effectiveDate: values.effectiveDate,
        note: values.note ? values.note.trim() : undefined,
      };

      try {
        await createBonus.mutateAsync(payload);
        const userName = selectedUser?.fullName || 'nhân viên';
        toast.success(
          mode === 'new_rate'
            ? `Đã thêm mức thưởng mới cho ${userName} từ ngày ${formatSalaryDate(values.effectiveDate)}`
            : `Đã thiết lập ngoại lệ thưởng chuyên cần cho ${userName}`,
        );
        onSuccess?.();
        onOpenChange(false);
      } catch (err: unknown) {
        handleApiError(err, values.effectiveDate);
      }
    }
  };

  const handleApiError = (err: unknown, effDate?: string) => {
    const errorObj = err as {
      response?: {
        status?: number;
        data?: {
          code?: string;
          errorCode?: string;
          message?: string;
          errors?: Array<{ field?: string; message?: string }>;
        };
      };
    };
    const status = errorObj?.response?.status;
    const respData = errorObj?.response?.data;
    const errCode = respData?.code || respData?.errorCode;

    if (status === 422 && errCode === 'ATTENDANCE_BONUS_LOCKED_BY_PAYROLL') {
      setLockedErrorInfo({
        message: extractApiErrorMessage(errorObj, 'Kỳ lương chứa ngày hiệu lực này đã được chốt.'),
        effectiveDate: effDate,
      });
      return;
    }

    if (status === 409 || errCode === 'ATTENDANCE_BONUS_EXISTS') {
      const errMsg =
        respData?.errors?.[0]?.message ||
        'Nhân viên này đã có mức thưởng riêng vào đúng ngày hiệu lực đã chọn. Vui lòng đổi ngày khác hoặc sửa dòng đã tồn tại.';
      toast.error(errMsg);
      if (mode === 'edit') {
        editForm.setError('effectiveDate', { message: errMsg });
      } else {
        createForm.setError('effectiveDate', { message: errMsg });
      }
      return;
    }

    if (status === 422 && errCode === 'ATTENDANCE_BONUS_BAD_REFERENCE') {
      toast.error('Nhân viên không tồn tại trong hệ thống. Vui lòng chọn lại nhân viên.');
      return;
    }

    if (status === 422 && errCode === 'ATTENDANCE_BONUS_NOTHING_TO_UPDATE') {
      toast.error('Không có thông tin nào thay đổi để cập nhật.');
      return;
    }

    if (status === 403) {
      toast.error('Bạn không có quyền quản lý cấu hình thưởng chuyên cần (attendance_config:manage).');
      return;
    }

    toast.error(extractApiErrorMessage(errorObj, 'Có lỗi xảy ra khi lưu thông tin. Vui lòng thử lại.'));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <div className="flex items-center gap-2.5">
              <div className="size-9 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                {mode === 'edit' ? <Save className="size-4" /> : <Sparkles className="size-4" />}
              </div>
              <div>
                <DialogTitle className="text-base font-semibold text-foreground">
                  {mode === 'edit'
                    ? `Sửa mức thưởng riêng — ${editingItem?.user.fullName}`
                    : mode === 'new_rate'
                      ? `Thêm mức thưởng mới — ${targetUser?.fullName}`
                      : 'Thêm ngoại lệ thưởng chuyên cần'}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  {mode === 'edit'
                    ? 'Chỉ dùng để sửa lỗi gõ hoặc thông tin nhập nhầm của dòng này.'
                    : mode === 'new_rate'
                      ? 'Thiết lập mức thưởng mới cho nhân viên này từ một mốc thời gian tiếp theo.'
                      : 'Thiết lập mức thưởng chuyên cần riêng (ghi đè mức chung của kỳ).'}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <DialogBody className="space-y-4 py-3">
            {/* Locked Error Alert */}
            {lockedErrorInfo && (
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 space-y-2 text-xs text-amber-950 dark:text-amber-200">
                <div className="flex items-start gap-2 font-medium">
                  <Lock className="size-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    Kỳ lương chứa ngày hiệu lực{' '}
                    <strong>{formatSalaryDate(lockedErrorInfo.effectiveDate)}</strong> đã được chốt sổ!
                  </span>
                </div>
                <p className="text-muted-foreground leading-relaxed">
                  Bảng lương đã chốt là dữ liệu lịch sử được bảo vệ nghiêm ngặt. Để tiếp tục, bạn có thể:
                </p>
                <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                  <li>
                    <strong>Đặt ngày hiệu lực vào kỳ lương tiếp theo</strong> (thường là điều bạn muốn thực hiện).
                  </li>
                  <li>
                    Hoặc <strong>huỷ chốt kỳ đó</strong> tại màn hình Bảng lương (yêu cầu quyền{' '}
                    <code>payroll:unlock</code>).
                  </li>
                </ul>
              </div>
            )}

            {/* Note banner when editing: Patch is only for typos */}
            {mode === 'edit' && (
              <div className="rounded-md border border-blue-500/20 bg-blue-500/5 p-2.5 text-xs text-blue-800 dark:text-blue-300 flex items-start gap-2">
                <Info className="size-4 text-blue-500 shrink-0 mt-0.5" />
                <span>
                  <strong>Lưu ý:</strong> Sửa dòng này sẽ thay đổi con số lịch sử. Nếu muốn thay đổi mức thưởng cho kỳ tới, hãy đóng hộp thoại này và bấm <strong>&ldquo;Thêm mức mới&rdquo;</strong> để giữ lại dữ liệu đối soát cho kỳ trước.
                </span>
              </div>
            )}

            {/* Field 1: User Selection */}
            {mode === 'create' ? (
              <div>
                <EmployeeSelect
                  value={createForm.watch('userId')}
                  targetUser={targetUser ? ({ ...targetUser } as SalaryUser) : undefined}
                  onChange={(userId, user) => {
                    createForm.setValue('userId', userId, { shouldValidate: true });
                    setSelectedUser(user || null);
                  }}
                  error={createForm.formState.errors.userId?.message}
                  label="Nhân viên áp dụng ngoại lệ"
                  required
                />
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">Nhân viên áp dụng</Label>
                <div className="flex items-center gap-2 p-2.5 rounded-md border border-border bg-muted/40 text-xs">
                  <div className="size-6 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-[11px]">
                    {selectedUser?.fullName?.charAt(0) || 'U'}
                  </div>
                  <div className="flex flex-col">
                    <span className="font-semibold text-foreground">{selectedUser?.fullName}</span>
                    <span className="text-[11px] text-muted-foreground">
                      @{selectedUser?.username} (ID: {selectedUser?.id})
                    </span>
                  </div>
                  <span className="ml-auto text-[11px] text-muted-foreground italic">
                    (Không thể đổi nhân viên)
                  </span>
                </div>
              </div>
            )}

            {/* Field 2: Bonus Amount */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="bonus-amount-input" className="text-xs font-medium text-foreground">
                  Mức thưởng riêng (VNĐ) <span className="text-destructive">*</span>
                </Label>
                {currentBonusAmount !== undefined && (
                  <span className="text-xs font-mono font-semibold text-primary">
                    {formatBonusAmount(currentBonusAmount?.toString())}
                  </span>
                )}
              </div>

              {mode === 'edit' ? (
                <Controller
                  control={editForm.control}
                  name="bonusAmount"
                  render={({ field }) => (
                    <QuickMoneyInput
                      id="bonus-amount-input"
                      value={field.value}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      placeholder="VD: 500 (hoặc 500.000, 0 là không thưởng)"
                      allowZero={true}
                      error={editForm.formState.errors.bonusAmount?.message}
                    />
                  )}
                />
              ) : (
                <Controller
                  control={createForm.control}
                  name="bonusAmount"
                  render={({ field }) => (
                    <QuickMoneyInput
                      id="bonus-amount-input"
                      value={field.value}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      placeholder="VD: 500 (hoặc 500.000, 0 là không thưởng)"
                      allowZero={true}
                      error={createForm.formState.errors.bonusAmount?.message}
                    />
                  )}
                />
              )}

              {/* Explanations for 0 VND vs normal amount */}
              {currentBonusAmount === 0 ? (
                <div className="rounded-md border border-amber-500/25 bg-amber-500/10 p-2 text-[11px] text-amber-800 dark:text-amber-300 flex items-start gap-1.5">
                  <AlertTriangle className="size-3.5 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Mức 0 ₫:</strong> Nhân viên này được thiết lập <strong>KHÔNG ĐƯỢC THƯỞNG</strong> chuyên cần (kể cả khi làm đủ ca trong kỳ).
                  </span>
                </div>
              ) : (
                <p className="text-[11px] text-muted-foreground">
                  Nhập số tiền thưởng riêng cho nhân sự này. Mức chung hiện tại của công ty:{' '}
                  <strong>{currentGeneralBonus ? formatBonusAmount(currentGeneralBonus) : 'đang tải...'}</strong>.
                </p>
              )}

              {(mode === 'edit'
                ? editForm.formState.errors.bonusAmount?.message
                : createForm.formState.errors.bonusAmount?.message) && (
                <p className="text-xs text-destructive flex items-center gap-1 mt-1">
                  <AlertCircle className="size-3.5" />
                  {mode === 'edit'
                    ? editForm.formState.errors.bonusAmount?.message
                    : createForm.formState.errors.bonusAmount?.message}
                </p>
              )}
            </div>

            {/* Field 3: Effective Date */}
            <div className="space-y-1.5">
              <Label htmlFor="effective-date-input" className="text-xs font-medium text-foreground">
                Ngày bắt đầu hiệu lực <span className="text-destructive">*</span>
              </Label>
              {mode === 'edit' ? (
                <Controller
                  control={editForm.control}
                  name="effectiveDate"
                  render={({ field }) => (
                    <DatePicker
                      id="effective-date-input"
                      value={field.value}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      invalid={!!editForm.formState.errors.effectiveDate}
                    />
                  )}
                />
              ) : (
                <Controller
                  control={createForm.control}
                  name="effectiveDate"
                  render={({ field }) => (
                    <DatePicker
                      id="effective-date-input"
                      value={field.value}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      invalid={!!createForm.formState.errors.effectiveDate}
                    />
                  )}
                />
              )}

              {/* Business Rule Warning */}
              <div className="rounded-md border border-border bg-muted/30 p-2 text-[11px] text-muted-foreground flex items-start gap-1.5">
                <Info className="size-3.5 text-primary shrink-0 mt-0.5" />
                <span>
                  <strong>Quy tắc hiệu lực:</strong> Ngày hiệu lực nên đặt vào <strong>đầu một kỳ lương</strong> (ví dụ: ngày 01 hoặc 26 của tháng tùy chu kỳ). Đặt vào giữa kỳ thì cả kỳ đó sẽ áp dụng mức mới.
                </span>
              </div>

              {(mode === 'edit'
                ? editForm.formState.errors.effectiveDate?.message
                : createForm.formState.errors.effectiveDate?.message) && (
                <p className="text-xs text-destructive flex items-center gap-1 mt-1">
                  <AlertCircle className="size-3.5" />
                  {mode === 'edit'
                    ? editForm.formState.errors.effectiveDate?.message
                    : createForm.formState.errors.effectiveDate?.message}
                </p>
              )}
            </div>

            {/* Field 4: Note */}
            <div className="space-y-1.5">
              <Label htmlFor="note-input" className="text-xs font-medium text-foreground">
                Lý do / Ghi chú <span className="text-muted-foreground font-normal">(tùy chọn)</span>
              </Label>
              <Textarea
                id="note-input"
                rows={2}
                placeholder="Ví dụ: Trưởng nhóm thử việc, chính sách theo hợp đồng riêng..."
                maxLength={1000}
                className="text-xs"
                {...(mode === 'edit'
                  ? editForm.register('note')
                  : createForm.register('note'))}
              />
            </div>
          </DialogBody>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isSubmitting}
              onClick={() => onOpenChange(false)}
            >
              Hủy
            </Button>
            <Button type="submit" size="sm" disabled={isSubmitting} className="gap-1.5">
              {isSubmitting ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Đang lưu...</span>
                </>
              ) : mode === 'edit' ? (
                <>
                  <Save className="size-3.5" />
                  <span>Lưu thay đổi</span>
                </>
              ) : mode === 'new_rate' ? (
                <>
                  <Plus className="size-3.5" />
                  <span>Tạo mức mới</span>
                </>
              ) : (
                <>
                  <Plus className="size-3.5" />
                  <span>Lưu ngoại lệ</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
