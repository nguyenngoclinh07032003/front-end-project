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
  Award,
  Loader2,
  Lock,
  MinusCircle,
  Plus,
  Save,
} from 'lucide-react';
import { extractApiErrorMessage } from '@/lib/api-error';
import { toast } from 'sonner';
import { Link } from 'react-router';
import { useCreateAllowance, useUpdateAllowance } from '../../api';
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
import { AllowanceItem } from '../types';
import {
  CreateAllowanceFormData,
  createAllowanceSchema,
  UpdateAllowanceFormData,
  updateAllowanceSchema,
} from '../schemas';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: 'create' | 'stop' | 'edit';
  editingItem?: AllowanceItem | null;
  targetUser?: SalaryUser | null;
  initialEffectiveDate?: string;
  onSuccess?: () => void;
}

export function AllowanceFormDialog({
  open,
  onOpenChange,
  mode,
  editingItem,
  targetUser,
  initialEffectiveDate,
  onSuccess,
}: Props) {
  const createAllowance = useCreateAllowance();
  const updateAllowance = useUpdateAllowance();
  const [payrollLockDetails, setPayrollLockDetails] =
    useState<PayrollLockDetails | null>(null);

  // Form for create / stop
  const createForm = useForm<CreateAllowanceFormData>({
    resolver: zodResolver(createAllowanceSchema),
    defaultValues: {
      userId: targetUser?.id || 0,
      amount: mode === 'stop' ? 0 : 0,
      effectiveDate: initialEffectiveDate || getDefaultNextMonthEffectiveDate(),
      note: mode === 'stop' ? 'Ngừng hưởng phụ cấp trách nhiệm từ ngày này' : '',
    },
  });

  // Form for edit
  const editForm = useForm<UpdateAllowanceFormData>({
    resolver: zodResolver(updateAllowanceSchema),
    defaultValues: {
      amount: editingItem ? Number(editingItem.amount) : 0,
      effectiveDate: editingItem?.effectiveDate || '',
      note: editingItem?.note || '',
    },
  });

  // Sync when props change
  useEffect(() => {
    if (!open) {
      setPayrollLockDetails(null);
      return;
    }

    if (mode === 'create') {
      createForm.reset({
        userId: targetUser?.id || 0,
        amount: 0,
        effectiveDate: initialEffectiveDate || getDefaultNextMonthEffectiveDate(),
        note: '',
      });
    } else if (mode === 'stop') {
      createForm.reset({
        userId: targetUser?.id || 0,
        amount: 0,
        effectiveDate: initialEffectiveDate || getDefaultNextMonthEffectiveDate(),
        note: 'Ngừng hưởng phụ cấp trách nhiệm từ ngày này',
      });
    } else if (mode === 'edit' && editingItem) {
      editForm.reset({
        amount: Number(editingItem.amount),
        effectiveDate: editingItem.effectiveDate,
        note: editingItem.note || '',
      });
    }
  }, [open, mode, editingItem, targetUser, initialEffectiveDate, createForm, editForm]);

  const [isSubmitting, setIsSubmitting] = useState(false);

  // Handle 422 payroll locked error
  const handlePayrollLockError = (err: unknown) => {
    const errorData = (err as { response?: { data?: { code?: string; details?: PayrollLockDetails } } })?.response?.data;
    if (errorData?.code === 'ALLOWANCE_LOCKED_BY_PAYROLL' && errorData?.details) {
      setPayrollLockDetails(errorData.details);
      return true;
    }
    return false;
  };

  // Submit Create or Stop
  const handleCreateSubmit = async (data: CreateAllowanceFormData) => {
    setIsSubmitting(true);
    try {
      await createAllowance.mutateAsync({
        userId: data.userId,
        amount: data.amount,
        effectiveDate: data.effectiveDate,
        note: data.note?.trim() || undefined,
      });

      toast.success(
        mode === 'stop'
          ? 'Đã ghi nhận mốc ngừng phụ cấp thành công!'
          : 'Đã thêm mốc phụ cấp trách nhiệm mới thành công!',
      );
      onOpenChange(false);
      onSuccess?.();
    } catch (err: unknown) {
      if (handlePayrollLockError(err)) {
        return;
      }

      const resData = (err as { response?: { data?: { code?: string; message?: string; errors?: Array<{ field?: string; message?: string }> } } })?.response?.data;
      if (resData?.code === 'DUPLICATE_RESOURCE' || resData?.code === 'ALLOWANCE_EXISTS') {
        const errMsg =
          resData?.errors?.[0]?.message ||
          `Đã tồn tại mức phụ cấp cho ngày ${formatSalaryDate(data.effectiveDate)}. Vui lòng chọn ngày khác hoặc sửa bản ghi hiện có.`;
        toast.error(errMsg);
        createForm.setError('effectiveDate', { message: errMsg });
        return;
      }

      toast.error(extractApiErrorMessage(err, 'Không thể lưu mức phụ cấp mới.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit Edit
  const handleEditSubmit = async (data: UpdateAllowanceFormData) => {
    if (!editingItem) return;

    if (!editForm.formState.isDirty) {
      toast.info('Bạn chưa thay đổi dữ liệu nào.');
      return;
    }

    setIsSubmitting(true);
    try {
      await updateAllowance.mutateAsync({
        id: editingItem.id,
        dto: {
          amount: data.amount,
          effectiveDate: data.effectiveDate,
          note: data.note?.trim() || undefined,
        },
      });

      toast.success('Đã cập nhật sửa lỗi mức phụ cấp thành công!');
      onOpenChange(false);
      onSuccess?.();
    } catch (err: unknown) {
      if (handlePayrollLockError(err)) {
        return;
      }

      const resData = (err as { response?: { data?: { code?: string; message?: string; errors?: Array<{ field?: string; message?: string }> } } })?.response?.data;
      if (resData?.code === 'ALLOWANCE_NOTHING_TO_UPDATE') {
        toast.info('Không có dữ liệu thay đổi để cập nhật.');
        return;
      }
      if (resData?.code === 'DUPLICATE_RESOURCE' || resData?.code === 'ALLOWANCE_EXISTS') {
        const errMsg =
          resData?.errors?.[0]?.message ||
          `Đã tồn tại mức phụ cấp khác cho ngày ${formatSalaryDate(data.effectiveDate)}.`;
        toast.error(errMsg);
        editForm.setError('effectiveDate', { message: errMsg });
        return;
      }

      toast.error(extractApiErrorMessage(err, 'Không thể cập nhật sửa lỗi mức phụ cấp.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-md max-h-[90vh] flex flex-col">
          <DialogHeader className="pb-3 border-b border-border">
            <DialogTitle className="flex items-center gap-2 text-base font-semibold">
              {mode === 'create' && (
                <>
                  <Plus className="size-4 text-primary" />
                  <span>Thêm mức phụ cấp mới từ ngày...</span>
                </>
              )}
              {mode === 'stop' && (
                <>
                  <MinusCircle className="size-4 text-destructive" />
                  <span>Ngừng phụ cấp trách nhiệm từ ngày...</span>
                </>
              )}
              {mode === 'edit' && (
                <>
                  <Lock className="size-4 text-amber-500" />
                  <span>Sửa lỗi nhập phụ cấp</span>
                </>
              )}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {mode === 'create' &&
                'Tạo mốc phụ cấp trách nhiệm mới có hiệu lực từ ngày chọn.'}
              {mode === 'stop' &&
                'Ghi nhận mức 0 ₫ để dừng phụ cấp mà không làm ảnh hưởng đến các kỳ lương cũ.'}
              {mode === 'edit' &&
                'Chỉ dùng để chỉnh sửa lỗi gõ cho bản ghi chưa chốt kỳ lương.'}
            </DialogDescription>
          </DialogHeader>

          <DialogBody className="flex-1 overflow-y-auto py-4 space-y-4">
            {/* Condition Notice Banner */}
            <div className="p-2.5 rounded-md border border-primary/20 bg-primary/5 text-xs text-foreground flex items-start gap-2">
              <Award className="size-4 text-primary shrink-0 mt-0.5" />
              <div className="leading-relaxed">
                <strong>Quy định hưởng:</strong> Đây là mức được hưởng <strong>nếu số lần vi phạm trong kỳ không vượt mức cho phép</strong> (xem cấu hình tại{' '}
                <Link
                  to="/salaries/config/periods"
                  className="text-primary underline font-medium hover:text-primary/80"
                  target="_blank"
                >
                  Kỳ tính lương
                </Link>
                ).
              </div>
            </div>

            {mode === 'create' || mode === 'stop' ? (
              <form
                id="create-allowance-form"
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

                {/* Amount */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="amount" className="text-xs font-semibold">
                      Mức phụ cấp trách nhiệm (₫) <span className="text-destructive">*</span>
                    </Label>
                    {mode === 'stop' && (
                      <span className="text-[11px] text-destructive font-semibold">
                        Khóa sẵn 0 ₫ (Ngừng phụ cấp)
                      </span>
                    )}
                  </div>
                  <Controller
                    control={createForm.control}
                    name="amount"
                    render={({ field }) => (
                      <QuickMoneyInput
                        id="amount"
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        disabled={mode === 'stop'}
                        placeholder="VD: 500 (hoặc 500.000)"
                        error={createForm.formState.errors.amount?.message}
                      />
                    )}
                  />
                  {mode === 'stop' ? (
                    <p className="text-[11px] text-muted-foreground">
                      Ghi nhận mức 0 ₫ từ ngày này giúp nhân viên không còn phụ cấp trong các kỳ tương lai, trong khi các kỳ quá khứ vẫn giữ nguyên số tiền đã tính.
                    </p>
                  ) : (
                    <p className="text-[11px] text-muted-foreground">
                      Mức phụ cấp tháng được hưởng nếu không vi phạm vượt chỉ tiêu trong kỳ (nhập 500 tự hiểu là 500.000 ₫).
                    </p>
                  )}
                  {createForm.formState.errors.amount && (
                    <p className="text-[11px] text-destructive">
                      {createForm.formState.errors.amount.message}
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
                  {createForm.formState.errors.effectiveDate && (
                    <p className="text-[11px] text-destructive">
                      {createForm.formState.errors.effectiveDate.message}
                    </p>
                  )}
                </div>

                {/* Note */}
                <div className="space-y-1.5">
                  <Label htmlFor="note" className="text-xs font-semibold">
                    Lý do {mode === 'stop' ? 'ngừng phụ cấp' : 'điều chỉnh phụ cấp'}
                  </Label>
                  <Textarea
                    id="note"
                    placeholder={
                      mode === 'stop'
                        ? 'VD: Thôi giữ chức vụ Trưởng nhóm từ tháng...'
                        : 'VD: Bổ nhiệm giữ chức vụ quản lý dự án...'
                    }
                    {...createForm.register('note')}
                    className="text-xs resize-none"
                    rows={2}
                  />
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
                id="edit-allowance-form"
                onSubmit={editForm.handleSubmit(handleEditSubmit)}
                className="space-y-4"
              >
                {/* Warning about Edit mode */}
                <div className="p-3 rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-200 text-xs flex items-start gap-2">
                  <AlertCircle className="size-4 text-amber-500 shrink-0 mt-0.5" />
                  <div className="leading-relaxed">
                    <strong>Quy tắc quan trọng:</strong> Chỉ dùng chức năng này khi phát hiện gõ nhầm số tiền hoặc ngày của dòng này. Nếu là thay đổi phụ cấp theo thời gian, vui lòng bấm nút <strong>"Thêm mức mới"</strong> để không làm sai lệch phiếu lương quá khứ!
                  </div>
                </div>

                {/* Locked employee */}
                <div className="p-3 rounded-md border border-border bg-muted/40 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Nhân viên:</span>
                    <span className="font-semibold text-foreground">
                      {editingItem?.user?.fullName || targetUser?.fullName}
                    </span>
                  </div>
                  <div className="pt-1.5 border-t border-border/60 text-[11px] text-muted-foreground flex items-center gap-1.5">
                    <Lock className="size-3 text-muted-foreground shrink-0" />
                    <span>Không thể đổi Nhân viên trên dòng đã có. Nếu nhập nhầm người, hãy Xóa và nhập lại.</span>
                  </div>
                </div>

                {/* Amount input */}
                <div className="space-y-1.5">
                  <Label htmlFor="edit-amount" className="text-xs font-semibold">
                    Mức phụ cấp trách nhiệm (₫) <span className="text-destructive">*</span>
                  </Label>
                  <Controller
                    control={editForm.control}
                    name="amount"
                    render={({ field }) => (
                      <QuickMoneyInput
                        id="edit-amount"
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        placeholder="VD: 500 (hoặc 500.000)"
                        error={editForm.formState.errors.amount?.message}
                      />
                    )}
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Số tiền phụ cấp trách nhiệm hàng tháng (nhập 500 tự hiểu là 500.000 ₫).
                  </p>
                  {editForm.formState.errors.amount && (
                    <p className="text-[11px] text-destructive">
                      {editForm.formState.errors.amount.message}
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
                    placeholder="VD: Sửa lỗi gõ thừa số 0 trong mức phụ cấp..."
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

            {mode === 'create' || mode === 'stop' ? (
              <Button
                type="submit"
                form="create-allowance-form"
                size="sm"
                variant={mode === 'stop' ? 'destructive' : 'primary'}
                disabled={isSubmitting}
                className="gap-1.5 text-xs font-medium"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" />
                    <span>Đang lưu...</span>
                  </>
                ) : mode === 'stop' ? (
                  <>
                    <MinusCircle className="size-3.5" />
                    <span>Xác nhận ngừng phụ cấp</span>
                  </>
                ) : (
                  <>
                    <Plus className="size-3.5" />
                    <span>Lưu mức phụ cấp mới</span>
                  </>
                )}
              </Button>
            ) : (
              <Button
                type="submit"
                form="edit-allowance-form"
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
        actionType={mode === 'create' || mode === 'stop' ? 'create' : 'update'}
        itemTitle="phụ cấp trách nhiệm"
        onAddNewRate={(suggestedDate) => {
          setPayrollLockDetails(null);
          onOpenChange(false);
          setTimeout(() => {
            createForm.setValue('effectiveDate', suggestedDate);
            onOpenChange(true);
          }, 150);
        }}
      />
    </>
  );
}
