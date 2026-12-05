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
import { Checkbox } from '@/components/ui/checkbox';
import {
  AlertCircle,
  Coins,
  Loader2,
  Lock,
  Plus,
  Save,
  Sun,
} from 'lucide-react';
import { extractApiErrorMessage } from '@/lib/api-error';
import { toast } from 'sonner';
import { useCreateShiftRates, useUpdateShiftRate } from '../../api';
import { EmployeeSelect } from '../../common/components/employee-select';
import { QuickMoneyInput } from '../../common/components/quick-money-input';
import {
  PayrollLockDetails,
  SalaryUser,
} from '../../common/types';
import {
  formatSalaryDate,
  getDefaultNextMonthEffectiveDate,
} from '../../common/formatters';
import { PayrollLockedDialog } from '../../common/components/payroll-locked-dialog';
import { CreateShiftRateDto, ShiftRateDayType, ShiftRateItem } from '../types';
import {
  CreateShiftRatesFormData,
  createShiftRatesSchema,
  UpdateShiftRateFormData,
  updateShiftRateSchema,
} from '../schemas';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: 'create' | 'edit';
  editingItem?: ShiftRateItem | null;
  targetUser?: SalaryUser | null;
  defaultDayType?: ShiftRateDayType;
  initialEffectiveDate?: string;
  onSuccess?: () => void;
}

export function ShiftRateFormDialog({
  open,
  onOpenChange,
  mode,
  editingItem,
  targetUser,
  defaultDayType,
  initialEffectiveDate,
  onSuccess,
}: Props) {
  const createShiftRates = useCreateShiftRates();
  const updateShiftRate = useUpdateShiftRate();
  const [payrollLockDetails, setPayrollLockDetails] =
    useState<PayrollLockDetails | null>(null);

  // 2. Form state for Create Mode
  const createForm = useForm<CreateShiftRatesFormData>({
    resolver: zodResolver(createShiftRatesSchema),
    defaultValues: {
      userId: targetUser?.id || 0,
      effectiveDate: initialEffectiveDate || getDefaultNextMonthEffectiveDate(),
      hasWeekday: defaultDayType ? defaultDayType === 'weekday' : true,
      weekdayRate: undefined,
      hasSunday: defaultDayType ? defaultDayType === 'sunday' : true,
      sundayRate: undefined,
      note: '',
    },
  });

  // 3. Form state for Edit Mode
  const editForm = useForm<UpdateShiftRateFormData>({
    resolver: zodResolver(updateShiftRateSchema),
    defaultValues: {
      ratePerCa: editingItem ? Number(editingItem.ratePerCa) : 0,
      effectiveDate: editingItem?.effectiveDate || '',
      note: editingItem?.note || '',
    },
  });

  // Sync values on open or mode switch
  useEffect(() => {
    if (!open) {
      setPayrollLockDetails(null);
      return;
    }

    if (mode === 'create') {
      createForm.reset({
        userId: targetUser?.id || 0,
        effectiveDate: initialEffectiveDate || getDefaultNextMonthEffectiveDate(),
        hasWeekday: defaultDayType ? defaultDayType === 'weekday' : true,
        weekdayRate: undefined,
        hasSunday: defaultDayType ? defaultDayType === 'sunday' : true,
        sundayRate: undefined,
        note: '',
      });
    } else if (mode === 'edit' && editingItem) {
      editForm.reset({
        ratePerCa: Number(editingItem.ratePerCa),
        effectiveDate: editingItem.effectiveDate,
        note: editingItem.note || '',
      });
    }
  }, [open, mode, editingItem, targetUser, defaultDayType, initialEffectiveDate, createForm, editForm]);

  const [isSubmitting, setIsSubmitting] = useState(false);

  // Handle 422 payroll locked error
  const handlePayrollLockError = (err: unknown) => {
    const errorData = (err as { response?: { data?: { code?: string; details?: PayrollLockDetails } } })?.response?.data;
    if (errorData?.code === 'SHIFT_RATE_LOCKED_BY_PAYROLL' && errorData?.details) {
      setPayrollLockDetails(errorData.details);
      return true;
    }
    return false;
  };

  // Submit Handler for Create
  const handleCreateSubmit = async (data: CreateShiftRatesFormData) => {
    let successCount = 0;
    let failedDayType: string | null = null;
    setIsSubmitting(true);

    const note = data.note?.trim() || undefined;
    const dtos: CreateShiftRateDto[] = [];
    // 1. Weekday rate if selected
    if (data.hasWeekday && data.weekdayRate !== undefined) {
      dtos.push({
        userId: data.userId,
        ratePerCa: data.weekdayRate,
        dayType: 'weekday',
        effectiveDate: data.effectiveDate,
        note,
      });
    }
    // 2. Sunday rate if selected
    if (data.hasSunday && data.sundayRate !== undefined) {
      dtos.push({
        userId: data.userId,
        ratePerCa: data.sundayRate,
        dayType: 'sunday',
        effectiveDate: data.effectiveDate,
        note,
      });
    }

    try {
      successCount = await createShiftRates.mutateAsync(dtos);

      toast.success(
        successCount > 1
          ? 'Đã thêm thành công cả hai đơn giá ca Ngày thường và Chủ nhật!'
          : 'Đã thêm đơn giá ca mới thành công!',
      );
      onOpenChange(false);
      onSuccess?.();
    } catch (err: unknown) {
      const errorObj = err as {
        createdCount?: number;
        failedDto?: { dayType?: string };
        response?: {
          data?: {
            code?: string;
            message?: string;
            errors?: Array<{ field?: string; message?: string }>;
          };
        };
      };
      successCount = errorObj?.createdCount ?? 0;
      if (errorObj?.failedDto?.dayType === 'sunday') {
        failedDayType = 'Chủ nhật';
      }

      if (handlePayrollLockError(err)) {
        return;
      }

      const resData = errorObj?.response?.data;
      if (resData?.code === 'DUPLICATE_RESOURCE' || resData?.code === 'SHIFT_RATE_EXISTS') {
        const errMsg =
          resData?.errors?.[0]?.message ||
          `Đã tồn tại đơn giá ca cho ngày ${formatSalaryDate(data.effectiveDate)}. Vui lòng chọn ngày hiệu lực khác hoặc sửa bản ghi hiện có.`;
        toast.error(errMsg);
        createForm.setError('effectiveDate', { message: errMsg });
        return;
      }

      if (successCount > 0 && failedDayType) {
        toast.warning(
          `Đã lưu đơn giá Ngày thường, nhưng đơn giá ${failedDayType} bị lỗi: ${extractApiErrorMessage(err, 'Lỗi không xác định')}.`,
        );
        onOpenChange(false);
        onSuccess?.();
        return;
      }

      toast.error(extractApiErrorMessage(err, 'Có lỗi xảy ra khi tạo đơn giá ca mới.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit Handler for Edit
  const handleEditSubmit = async (data: UpdateShiftRateFormData) => {
    if (!editingItem) return;

    if (!editForm.formState.isDirty) {
      toast.info('Bạn chưa thay đổi dữ liệu nào.');
      return;
    }

    setIsSubmitting(true);
    try {
      await updateShiftRate.mutateAsync({
        id: editingItem.id,
        dto: {
          ratePerCa: data.ratePerCa,
          effectiveDate: data.effectiveDate,
          note: data.note?.trim() || undefined,
        },
      });

      toast.success('Đã cập nhật sửa lỗi đơn giá ca thành công!');
      onOpenChange(false);
      onSuccess?.();
    } catch (err: unknown) {
      if (handlePayrollLockError(err)) {
        return;
      }

      const resData = (err as { response?: { data?: { code?: string; message?: string; errors?: Array<{ field?: string; message?: string }> } } })?.response?.data;
      if (resData?.code === 'SHIFT_RATE_NOTHING_TO_UPDATE') {
        toast.info('Không có dữ liệu thay đổi để cập nhật.');
        return;
      }
      if (resData?.code === 'DUPLICATE_RESOURCE' || resData?.code === 'SHIFT_RATE_EXISTS') {
        const errMsg =
          resData?.errors?.[0]?.message ||
          `Đã có đơn giá ca khác cùng loại ngày hiệu lực từ ${formatSalaryDate(data.effectiveDate)}.`;
        toast.error(errMsg);
        editForm.setError('effectiveDate', { message: errMsg });
        return;
      }

      toast.error(extractApiErrorMessage(err, 'Không thể cập nhật sửa lỗi đơn giá ca.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const watchedHasWeekday = createForm.watch('hasWeekday');
  const watchedHasSunday = createForm.watch('hasSunday');

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-lg max-h-[90vh] flex flex-col">
          <DialogHeader className="pb-3 border-b border-border">
            <DialogTitle className="flex items-center gap-2 text-base font-semibold">
              {mode === 'create' ? (
                <>
                  <Plus className="size-4 text-primary" />
                  <span>Thêm đơn giá ca mới từ ngày...</span>
                </>
              ) : (
                <>
                  <Lock className="size-4 text-amber-500" />
                  <span>Sửa lỗi nhập đơn giá ca</span>
                </>
              )}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {mode === 'create'
                ? 'Tạo mốc đơn giá ca mới bắt đầu có hiệu lực từ ngày chọn. Người làm 2 ca/ngày sẽ nhận gấp đôi đơn giá này.'
                : 'Chỉ dùng để chỉnh sửa lỗi gõ cho bản ghi chưa chốt kỳ lương. Tuyệt đối không dùng để tăng/giảm đơn giá theo thời gian.'}
            </DialogDescription>
          </DialogHeader>

          <DialogBody className="flex-1 overflow-y-auto py-4 space-y-4">
            {mode === 'create' ? (
              <form
                id="create-shift-rate-form"
                onSubmit={createForm.handleSubmit(handleCreateSubmit)}
                className="space-y-4"
              >
                {/* Employee selector */}
                <EmployeeSelect
                  value={createForm.watch('userId')}
                  onChange={(userId) =>
                    createForm.setValue('userId', userId, { shouldValidate: true })
                  }
                  targetUser={targetUser}
                  error={createForm.formState.errors.userId?.message}
                />

                {/* Notice on Per-Shift */}
                <div className="p-2.5 rounded-md border border-blue-500/20 bg-blue-500/5 text-blue-700 dark:text-blue-300 text-xs flex items-start gap-2">
                  <Coins className="size-4 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">
                    <strong>Lưu ý:</strong> Đơn giá tính cho <strong>MỘT CA</strong> làm việc (không phải ngày công). Nếu nhân viên làm 2 ca trong ngày thì sẽ được tính gấp đôi đơn giá này.
                  </span>
                </div>

                {/* Day types and Rates */}
                <div className="space-y-3 p-3 rounded-lg border border-border bg-muted/20">
                  <div className="text-xs font-semibold text-foreground flex items-center justify-between">
                    <span>Cấu hình đơn giá theo loại ngày</span>
                    <span className="text-[11px] font-normal text-muted-foreground">
                      (Nên nhập cả 2 loại)
                    </span>
                  </div>

                  {/* Weekday Rate */}
                  <div className="space-y-2 p-2.5 rounded border border-border bg-card">
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <Checkbox
                          checked={watchedHasWeekday}
                          onCheckedChange={(c) =>
                            createForm.setValue('hasWeekday', Boolean(c), { shouldValidate: true })
                          }
                          className="size-4"
                        />
                        <span className="text-xs font-medium">Đơn giá ca Ngày thường</span>
                      </label>
                      <span className="text-[10px] text-muted-foreground font-mono">weekday</span>
                    </div>

                    {watchedHasWeekday && (
                      <div className="space-y-1 pl-6 pt-1">
                        <Controller
                          control={createForm.control}
                          name="weekdayRate"
                          render={({ field }) => (
                            <QuickMoneyInput
                              value={field.value}
                              onChange={field.onChange}
                              onBlur={field.onBlur}
                              placeholder="VD: 200 (hoặc 200.000)"
                              error={createForm.formState.errors.weekdayRate?.message}
                            />
                          )}
                        />
                        {createForm.formState.errors.weekdayRate && (
                          <p className="text-[11px] text-destructive">
                            {createForm.formState.errors.weekdayRate.message}
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Sunday Rate */}
                  <div className="space-y-2 p-2.5 rounded border border-border bg-card">
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <Checkbox
                          checked={watchedHasSunday}
                          onCheckedChange={(c) =>
                            createForm.setValue('hasSunday', Boolean(c), { shouldValidate: true })
                          }
                          className="size-4"
                        />
                        <span className="text-xs font-medium flex items-center gap-1 text-amber-600 dark:text-amber-400">
                          <Sun className="size-3.5" />
                          Đơn giá ca Chủ nhật
                        </span>
                      </label>
                      <span className="text-[10px] text-muted-foreground font-mono">sunday</span>
                    </div>

                    {watchedHasSunday && (
                      <div className="space-y-1 pl-6 pt-1">
                        <Controller
                          control={createForm.control}
                          name="sundayRate"
                          render={({ field }) => (
                            <QuickMoneyInput
                              value={field.value}
                              onChange={field.onChange}
                              onBlur={field.onBlur}
                              placeholder="VD: 300 (hoặc 300.000)"
                              error={createForm.formState.errors.sundayRate?.message}
                            />
                          )}
                        />
                        {createForm.formState.errors.sundayRate && (
                          <p className="text-[11px] text-destructive">
                            {createForm.formState.errors.sundayRate.message}
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  {createForm.formState.errors.hasWeekday && (
                    <p className="text-[11px] text-destructive">
                      {createForm.formState.errors.hasWeekday.message}
                    </p>
                  )}
                </div>

                {/* Effective Date */}
                <div className="space-y-1.5">
                  <Label htmlFor="effectiveDate" className="text-xs font-semibold">
                    Ngày bắt đầu có hiệu lực <span className="text-destructive">*</span>
                  </Label>
                  <Controller
                    control={createForm.control}
                    name="effectiveDate"
                    render={({ field }) => (
                      <DatePicker
                        id="effectiveDate"
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        invalid={!!createForm.formState.errors.effectiveDate}
                        className="text-xs"
                      />
                    )}
                  />
                  <p className="text-[11px] text-amber-800 dark:text-amber-300 bg-amber-500/10 p-2 rounded border border-amber-500/20 leading-relaxed">
                    <strong>Lưu ý quan trọng:</strong> Đơn giá dùng để tính lương là mức có hiệu lực tại <strong>ngày cuối kỳ</strong>, và nó áp cho <strong>mọi ca trong kỳ</strong> (kể cả ca làm trước ngày tăng giá). Do đó, ngày hiệu lực của một đơn giá mới nên đặt vào <strong>ngày đầu của kỳ lương</strong> (tránh đặt giữa kỳ).
                  </p>
                  {createForm.formState.errors.effectiveDate && (
                    <p className="text-[11px] text-destructive">
                      {createForm.formState.errors.effectiveDate.message}
                    </p>
                  )}
                </div>

                {/* Note */}
                <div className="space-y-1.5">
                  <Label htmlFor="note" className="text-xs font-semibold">
                    Lý do điều chỉnh đơn giá ca
                  </Label>
                  <Textarea
                    id="note"
                    placeholder="VD: Điều chỉnh đơn giá ca theo quyết định số... hoặc cập nhật đầu năm"
                    {...createForm.register('note')}
                    className="text-xs resize-none"
                    rows={2}
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Nên ghi rõ lý do để dễ dàng giải trình khi kiểm tra lịch sử tính lương sau này.
                  </p>
                  {createForm.formState.errors.note && (
                    <p className="text-[11px] text-destructive">
                      {createForm.formState.errors.note.message}
                    </p>
                  )}
                </div>
              </form>
            ) : (
              /* EDIT FORM (Sửa lỗi nhập) */
              <form
                id="edit-shift-rate-form"
                onSubmit={editForm.handleSubmit(handleEditSubmit)}
                className="space-y-4"
              >
                {/* Warning about Edit mode */}
                <div className="p-3 rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-200 text-xs flex items-start gap-2">
                  <AlertCircle className="size-4 text-amber-500 shrink-0 mt-0.5" />
                  <div className="leading-relaxed">
                    <strong>Quy tắc quan trọng:</strong> Chỉ dùng chức năng này khi phát hiện gõ nhầm số tiền hoặc ngày của dòng này. Nếu là điều chỉnh tăng/giảm đơn giá theo thời gian, vui lòng bấm nút <strong>"Thêm mức mới"</strong> để bảo toàn phiếu lương kỳ trước!
                  </div>
                </div>

                {/* Locked employee and dayType */}
                <div className="p-3 rounded-md border border-border bg-muted/40 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Nhân viên:</span>
                    <span className="font-semibold text-foreground">
                      {editingItem?.user?.fullName || targetUser?.fullName}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Loại ngày áp dụng:</span>
                    <span className="font-semibold text-foreground">
                      {editingItem?.dayType === 'sunday' ? 'Chủ nhật (sunday)' : 'Ngày thường (weekday)'}
                    </span>
                  </div>
                  <div className="pt-1.5 border-t border-border/60 text-[11px] text-muted-foreground flex items-center gap-1.5">
                    <Lock className="size-3 text-muted-foreground shrink-0" />
                    <span>Không thể đổi Nhân viên và Loại ngày trên dòng đã có. Nếu nhập nhầm, hãy Xóa và nhập lại.</span>
                  </div>
                </div>

                {/* Rate per ca input */}
                <div className="space-y-1.5">
                  <Label htmlFor="edit-rate" className="text-xs font-semibold">
                    Đơn giá một ca (₫) <span className="text-destructive">*</span>
                  </Label>
                  <Controller
                    control={editForm.control}
                    name="ratePerCa"
                    render={({ field }) => (
                      <QuickMoneyInput
                        id="edit-rate"
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        placeholder="VD: 200 (hoặc 200.000)"
                        error={editForm.formState.errors.ratePerCa?.message}
                      />
                    )}
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Đơn giá tính cho một ca làm việc (nhập 200 tự hiểu là 200.000 ₫).
                  </p>
                  {editForm.formState.errors.ratePerCa && (
                    <p className="text-[11px] text-destructive">
                      {editForm.formState.errors.ratePerCa.message}
                    </p>
                  )}
                </div>

                {/* Effective Date input */}
                <div className="space-y-1.5">
                  <Label htmlFor="edit-effectiveDate" className="text-xs font-semibold">
                    Ngày bắt đầu có hiệu lực <span className="text-destructive">*</span>
                  </Label>
                  <Controller
                    control={editForm.control}
                    name="effectiveDate"
                    render={({ field }) => (
                      <DatePicker
                        id="edit-effectiveDate"
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        invalid={!!editForm.formState.errors.effectiveDate}
                        className="text-xs"
                      />
                    )}
                  />
                  {editForm.formState.errors.effectiveDate && (
                    <p className="text-[11px] text-destructive">
                      {editForm.formState.errors.effectiveDate.message}
                    </p>
                  )}
                </div>

                {/* Note input */}
                <div className="space-y-1.5">
                  <Label htmlFor="edit-note" className="text-xs font-semibold">
                    Lý do chỉnh sửa lỗi gõ
                  </Label>
                  <Textarea
                    id="edit-note"
                    {...editForm.register('note')}
                    placeholder="VD: Sửa lỗi gõ thiếu số 0 trong đơn giá ca..."
                    className="text-xs resize-none"
                    rows={2}
                  />
                </div>
              </form>
            )}
          </DialogBody>

          <DialogFooter className="pt-3 border-t border-border flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
              className="text-xs"
            >
              Hủy
            </Button>

            {mode === 'create' ? (
              <Button
                type="submit"
                form="create-shift-rate-form"
                size="sm"
                disabled={isSubmitting}
                className="gap-1.5 text-xs font-medium"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" />
                    <span>Đang lưu...</span>
                  </>
                ) : (
                  <>
                    <Plus className="size-3.5" />
                    <span>Lưu đơn giá mới</span>
                  </>
                )}
              </Button>
            ) : (
              <Button
                type="submit"
                form="edit-shift-rate-form"
                size="sm"
                disabled={isSubmitting || !editForm.formState.isDirty}
                className="gap-1.5 text-xs font-medium"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" />
                    <span>Đang lưu...</span>
                  </>
                ) : (
                  <>
                    <Save className="size-3.5" />
                    <span>Lưu sửa lỗi</span>
                  </>
                )}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 422 Payroll Lock Interception Dialog */}
      <PayrollLockedDialog
        open={Boolean(payrollLockDetails)}
        onOpenChange={(v) => {
          if (!v) setPayrollLockDetails(null);
        }}
        details={payrollLockDetails}
        actionType={mode === 'create' ? 'create' : 'update'}
        itemTitle="đơn giá ca"
        onAddNewRate={(suggestedDate) => {
          setPayrollLockDetails(null);
          // Open create form with suggested date
          onOpenChange(false);
          setTimeout(() => {
            // Re-open in create mode
            createForm.setValue('effectiveDate', suggestedDate);
            onOpenChange(true);
          }, 150);
        }}
      />
    </>
  );
}
