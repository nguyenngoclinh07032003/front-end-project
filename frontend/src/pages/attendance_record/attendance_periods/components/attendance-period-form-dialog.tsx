import { useState, useEffect, useMemo } from 'react';
import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-picker';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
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
  Calendar,
  Coins,
  Copy,
  Info,
  Loader2,
  Lock,
  Save,
  ShieldAlert,
} from 'lucide-react';
import {
  AttendancePeriod,
  CreateAttendancePeriodDto,
  UpdateAttendancePeriodDto,
  formatVndCurrency,
} from '../types';
import {
  attendancePeriodFormSchema,
  getDefaultPeriodDates,
} from '../schemas';
import { AttendancePeriodWarningDialog } from './attendance-period-warning-dialog';
import { QuickMoneyInput } from '@/pages/salaries/common/components/quick-money-input';
import {
  useCreateAttendancePeriod,
  useUpdateAttendancePeriod,
} from '../api';

interface Props {
  period: AttendancePeriod | null; // null for Create, AttendancePeriod for Edit
  cloneSource?: AttendancePeriod | null; // When copying from an existing period
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
  latestPeriod?: AttendancePeriod | null; // For "Sao chép từ kỳ trước" button
}

export function AttendancePeriodFormDialog({
  period,
  cloneSource,
  open,
  onOpenChange,
  onSuccess,
  latestPeriod,
}: Props) {
  const isEdit = Boolean(period);
  const createPeriod = useCreateAttendancePeriod();
  const updatePeriod = useUpdateAttendancePeriod();

  // Form states
  const [payMonth, setPayMonth] = useState<number>(new Date().getMonth() + 1);
  const [payYear, setPayYear] = useState<number>(new Date().getFullYear());
  const [periodStart, setPeriodStart] = useState<string>('');
  const [periodEnd, setPeriodEnd] = useState<string>('');
  const [minShiftsForBonus, setMinShiftsForBonus] = useState<string>('40');
  const [bonusAmount, setBonusAmount] = useState<string>('500000');
  const [maxErrorsForAllowance, setMaxErrorsForAllowance] = useState<string>('2');
  const [countSundayInBonus, setCountSundayInBonus] = useState<boolean>(true);
  const [note, setNote] = useState<string>('');

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // State for high-risk warning dialog (when editing locked payroll)
  const [isWarningOpen, setIsWarningOpen] = useState(false);

  // Reset or fill form values
  useEffect(() => {
    if (!open) return;

    if (period) {
      // Edit mode: Fill from existing period
      setPayMonth(period.payMonth);
      setPayYear(period.payYear);
      setPeriodStart(period.periodStart?.slice(0, 10) || '');
      setPeriodEnd(period.periodEnd?.slice(0, 10) || '');
      setMinShiftsForBonus(String(period.minShiftsForBonus ?? 40));
      setBonusAmount(
        period.bonusAmount != null
          ? String(Math.round(Number(period.bonusAmount)))
          : '500000',
      );
      setMaxErrorsForAllowance(String(period.maxErrorsForAllowance ?? 2));
      setCountSundayInBonus(period.countSundayInBonus ?? true);
      setNote(period.note || '');
    } else if (cloneSource) {
      // Clone mode from specific period
      let nextMonth = cloneSource.payMonth + 1;
      let nextYear = cloneSource.payYear;
      if (nextMonth > 12) {
        nextMonth = 1;
        nextYear += 1;
      }
      setPayMonth(nextMonth);
      setPayYear(nextYear);
      const defaults = getDefaultPeriodDates(nextMonth, nextYear);
      setPeriodStart(defaults.periodStart);
      setPeriodEnd(defaults.periodEnd);
      setMinShiftsForBonus(String(cloneSource.minShiftsForBonus ?? 40));
      setBonusAmount(
        cloneSource.bonusAmount != null
          ? String(Math.round(Number(cloneSource.bonusAmount)))
          : '500000',
      );
      setMaxErrorsForAllowance(String(cloneSource.maxErrorsForAllowance ?? 2));
      setCountSundayInBonus(cloneSource.countSundayInBonus ?? true);
      setNote(cloneSource.note || '');
    } else {
      // New period: Suggest default dates based on current or latest period
      const currentMonth = new Date().getMonth() + 1;
      const currentYear = new Date().getFullYear();
      setPayMonth(currentMonth);
      setPayYear(currentYear);
      const defaults = getDefaultPeriodDates(currentMonth, currentYear);
      setPeriodStart(defaults.periodStart);
      setPeriodEnd(defaults.periodEnd);
      setMinShiftsForBonus('40');
      setBonusAmount('500000');
      setMaxErrorsForAllowance('2');
      setCountSundayInBonus(true);
      setNote('');
    }

    setFieldErrors({});
    setIsWarningOpen(false);
  }, [open, period, cloneSource]);

  // Handler: "Sao chép từ kỳ trước"
  const handleCopyFromPrevious = () => {
    const source = latestPeriod || cloneSource;
    if (!source) {
      toast.info('Chưa có kỳ trước đó trong hệ thống để sao chép.');
      return;
    }

    let nextMonth = source.payMonth + 1;
    let nextYear = source.payYear;
    if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    }

    setPayMonth(nextMonth);
    setPayYear(nextYear);
    const defaults = getDefaultPeriodDates(nextMonth, nextYear);
    setPeriodStart(defaults.periodStart);
    setPeriodEnd(defaults.periodEnd);
    setMinShiftsForBonus(String(source.minShiftsForBonus ?? 40));
    setBonusAmount(
      source.bonusAmount != null
        ? String(Math.round(Number(source.bonusAmount)))
        : '500000',
    );
    setMaxErrorsForAllowance(String(source.maxErrorsForAllowance ?? 2));
    setCountSundayInBonus(source.countSundayInBonus ?? true);
    setNote(source.note || '');

    toast.success(
      `Đã sao chép tham số từ kỳ Tháng ${source.payMonth}/${source.payYear}`,
    );
  };

  // Preview formatted bonus amount
  const bonusPreview = useMemo(() => {
    const num = Number(bonusAmount);
    return isNaN(num) ? '0 ₫' : formatVndCurrency(num);
  }, [bonusAmount]);

  // Validation function
  const validateForm = () => {
    const parsed = attendancePeriodFormSchema.safeParse({
      payMonth: Number(payMonth),
      payYear: Number(payYear),
      periodStart: periodStart.trim(),
      periodEnd: periodEnd.trim(),
      minShiftsForBonus: Number(minShiftsForBonus),
      bonusAmount: Number(bonusAmount),
      maxErrorsForAllowance: Number(maxErrorsForAllowance),
      countSundayInBonus,
      note: note.trim() || null,
    });

    if (!parsed.success) {
      const errMap: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0] as string;
        if (!errMap[field]) {
          errMap[field] = issue.message;
        }
      }
      setFieldErrors(errMap);
      return null;
    }

    setFieldErrors({});
    return parsed.data;
  };

  // Trigger form submit
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const validatedData = validateForm();
    if (!validatedData) return;

    // ⚠ CRITICAL REQUIREMENT #4:
    // If editing a period that has payrollCount > 0, BLOCK and show the warning dialog!
    if (isEdit && period && period.payrollCount > 0) {
      setIsWarningOpen(true);
      return;
    }

    // Otherwise proceed with direct save
    void executeSave(validatedData);
  };

  // Actual API call after validation & confirmation
  const executeSave = async (validatedData?: ReturnType<typeof validateForm>) => {
    const data = validatedData || validateForm();
    if (!data) return;

    setIsSubmitting(true);

    try {
      if (!isEdit) {
        // POST /attendance/periods
        const payload: CreateAttendancePeriodDto = {
          payMonth: data.payMonth,
          payYear: data.payYear,
          periodStart: data.periodStart,
          periodEnd: data.periodEnd,
          minShiftsForBonus: data.minShiftsForBonus,
          bonusAmount: data.bonusAmount,
          maxErrorsForAllowance: data.maxErrorsForAllowance,
          countSundayInBonus: data.countSundayInBonus,
          note: data.note || null,
        };

        await createPeriod.mutateAsync(payload);
        toast.success(
          `Đã tạo kỳ tính lương Tháng ${data.payMonth}/${data.payYear} thành công.`,
        );
      } else if (period) {
        // PATCH /attendance/periods/:id
        // ⚠ CRITICAL: DO NOT send payMonth or payYear in PATCH (rejected with 400).
        // ⚠ CRITICAL: Only send changed fields. Do not send empty {} (causes 422).
        const patchBody: UpdateAttendancePeriodDto = {};

        const origStart = period.periodStart?.slice(0, 10);
        const origEnd = period.periodEnd?.slice(0, 10);
        const origMinShifts = period.minShiftsForBonus;
        const origBonus =
          period.bonusAmount != null ? Number(period.bonusAmount) : 0;
        const origMaxErrors = period.maxErrorsForAllowance;
        const origCountSunday = period.countSundayInBonus;
        const origNote = period.note || '';

        if (data.periodStart !== origStart) patchBody.periodStart = data.periodStart;
        if (data.periodEnd !== origEnd) patchBody.periodEnd = data.periodEnd;
        if (data.minShiftsForBonus !== origMinShifts)
          patchBody.minShiftsForBonus = data.minShiftsForBonus;
        if (data.bonusAmount !== origBonus)
          patchBody.bonusAmount = data.bonusAmount;
        if (data.maxErrorsForAllowance !== origMaxErrors)
          patchBody.maxErrorsForAllowance = data.maxErrorsForAllowance;
        if (data.countSundayInBonus !== origCountSunday)
          patchBody.countSundayInBonus = data.countSundayInBonus;
        if ((data.note || '') !== origNote)
          patchBody.note = data.note || null;

        if (Object.keys(patchBody).length === 0) {
          toast.info('Không có thay đổi nào để cập nhật.');
          setIsSubmitting(false);
          setIsWarningOpen(false);
          return;
        }

        await updatePeriod.mutateAsync({ id: period.id, dto: patchBody });
        toast.success(
          `Đã cập nhật kỳ tính lương Tháng ${period.payMonth}/${period.payYear} thành công.`,
        );
      }

      setIsWarningOpen(false);
      onOpenChange(false);
      onSuccess?.();
    } catch (error) {
      const { code, status, errors, message } = parseApiError(
        error,
        'Có lỗi xảy ra khi lưu kỳ tính lương. Vui lòng thử lại.',
      );

      if (code === 'DUPLICATE_RESOURCE' || status === 409) {
        setFieldErrors((prev) => ({
          ...prev,
          payMonth: `Kỳ tính lương Tháng ${data.payMonth}/${data.payYear} đã tồn tại trong hệ thống.`,
        }));
        toast.error(`Kỳ tính lương Tháng ${data.payMonth}/${data.payYear} đã tồn tại.`);
      } else if (code === 'PERIOD_RANGE_INVALID' || status === 422) {
        setFieldErrors((prev) => ({
          ...prev,
          periodEnd: 'Ngày kết thúc kỳ lương phải cùng hoặc sau ngày bắt đầu.',
        }));
      } else if (code === 'PERIOD_NOTHING_TO_UPDATE') {
        toast.info('Không có thay đổi nào để cập nhật.');
      } else if (status === 400 && errors) {
        setFieldErrors(errors);
      } else {
        toast.error(message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center justify-between w-full pr-4">
              <div>
                <DialogTitle className="text-lg font-semibold text-foreground">
                  {isEdit
                    ? `Sửa kỳ tính lương — Tháng ${period?.payMonth}/${period?.payYear}`
                    : 'Tạo kỳ tính lương mới'}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-1">
                  Thiết lập tham số thưởng chuyên cần và quy định tính lương cho toàn công ty.
                </DialogDescription>
              </div>

              {!isEdit && (latestPeriod || cloneSource) && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleCopyFromPrevious}
                  className="gap-1.5 text-xs text-primary border-primary/30 hover:bg-primary/5 shrink-0"
                >
                  <Copy className="size-3.5" />
                  Sao chép từ kỳ trước
                </Button>
              )}
            </div>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 py-2">
            <DialogBody className="space-y-4">
              {/* Permission & Scope Notice */}
              <div className="rounded-md border border-primary/20 bg-primary/5 p-3 text-xs text-primary flex items-start gap-2">
                <ShieldAlert className="size-4 shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  <span className="font-semibold">Lưu ý quản trị cấp cao:</span> Đây là tham số tính tiền cho toàn bộ nhân sự trong tháng. Mọi thay đổi sẽ ảnh hưởng trực tiếp đến kết quả tính thưởng chuyên cần và phụ cấp.
                </div>
              </div>

              {/* SECTION 1: Kỳ lương & Mốc thời gian */}
              <div className="rounded-lg border border-border p-4 space-y-3 bg-muted/20">
                <div className="flex items-center gap-2 pb-1 border-b border-border/60">
                  <Calendar className="size-4 text-primary" />
                  <h4 className="text-xs font-semibold text-foreground uppercase tracking-wider">
                    1. Kỳ lương & Mốc thời gian
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* payMonth */}
                  <div className="space-y-1.5">
                    <Label htmlFor="payMonth" className="text-xs font-medium">
                      Tháng tính lương <span className="text-destructive">*</span>
                    </Label>
                    {isEdit ? (
                      <div className="relative">
                        <Input
                          id="payMonth"
                          value={`Tháng ${payMonth}`}
                          disabled
                          className="bg-muted/70 cursor-not-allowed font-medium text-xs pr-8"
                        />
                        <Lock className="size-3.5 text-muted-foreground absolute right-2.5 top-1/2 -translate-y-1/2" />
                      </div>
                    ) : (
                      <Select
                        value={String(payMonth)}
                        onValueChange={(val) => {
                          const m = Number(val);
                          setPayMonth(m);
                          const defaults = getDefaultPeriodDates(m, payYear);
                          setPeriodStart(defaults.periodStart);
                          setPeriodEnd(defaults.periodEnd);
                        }}
                      >
                        <SelectTrigger id="payMonth" className="text-xs">
                          <SelectValue placeholder="Chọn tháng" />
                        </SelectTrigger>
                        <SelectContent>
                          {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                            <SelectItem key={m} value={String(m)} className="text-xs">
                              Tháng {m}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                    {isEdit && (
                      <p className="text-[11px] text-muted-foreground">
                        Cố định, không thể thay đổi khi sửa kỳ.
                      </p>
                    )}
                    {fieldErrors.payMonth && (
                      <p className="text-xs text-destructive">{fieldErrors.payMonth}</p>
                    )}
                  </div>

                  {/* payYear */}
                  <div className="space-y-1.5">
                    <Label htmlFor="payYear" className="text-xs font-medium">
                      Năm tính lương <span className="text-destructive">*</span>
                    </Label>
                    {isEdit ? (
                      <div className="relative">
                        <Input
                          id="payYear"
                          value={payYear}
                          disabled
                          className="bg-muted/70 cursor-not-allowed font-medium text-xs pr-8"
                        />
                        <Lock className="size-3.5 text-muted-foreground absolute right-2.5 top-1/2 -translate-y-1/2" />
                      </div>
                    ) : (
                      <Input
                        id="payYear"
                        type="number"
                        min={2020}
                        max={2035}
                        value={payYear}
                        onChange={(e) => {
                          const y = Number(e.target.value);
                          setPayYear(y);
                          const defaults = getDefaultPeriodDates(payMonth, y);
                          setPeriodStart(defaults.periodStart);
                          setPeriodEnd(defaults.periodEnd);
                        }}
                        className="text-xs"
                      />
                    )}
                    {fieldErrors.payYear && (
                      <p className="text-xs text-destructive">{fieldErrors.payYear}</p>
                    )}
                  </div>
                </div>

                {/* Period Start & End Dates */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {/* periodStart */}
                  <div className="space-y-1.5">
                    <Label htmlFor="periodStart" className="text-xs font-medium">
                      Ngày bắt đầu kỳ <span className="text-destructive">*</span>
                    </Label>
                    <DatePicker
                      id="periodStart"
                      value={periodStart}
                      onChange={setPeriodStart}
                      max={periodEnd || undefined}
                      invalid={!!fieldErrors.periodStart}
                      className="text-xs"
                    />
                    <p className="text-[11px] text-muted-foreground">
                      Không bắt buộc là ngày 1. Có thể chọn tự do (VD: 26/08).
                    </p>
                    {fieldErrors.periodStart && (
                      <p className="text-xs text-destructive">{fieldErrors.periodStart}</p>
                    )}
                  </div>

                  {/* periodEnd */}
                  <div className="space-y-1.5">
                    <Label htmlFor="periodEnd" className="text-xs font-medium">
                      Ngày kết thúc kỳ <span className="text-destructive">*</span>
                    </Label>
                    <DatePicker
                      id="periodEnd"
                      value={periodEnd}
                      onChange={setPeriodEnd}
                      min={periodStart || undefined}
                      invalid={!!fieldErrors.periodEnd}
                      className="text-xs"
                    />
                    <p className="text-[11px] text-muted-foreground">
                      Ngày chốt công của kỳ (VD: 25/09).
                    </p>
                    {fieldErrors.periodEnd && (
                      <p className="text-xs text-destructive">{fieldErrors.periodEnd}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* SECTION 2: Tham số Thưởng Chuyên Cần & Phụ Cấp */}
              <div className="rounded-lg border border-border p-4 space-y-3 bg-muted/20">
                <div className="flex items-center gap-2 pb-1 border-b border-border/60">
                  <Coins className="size-4 text-emerald-600 dark:text-emerald-400" />
                  <h4 className="text-xs font-semibold text-foreground uppercase tracking-wider">
                    2. Tham số Thưởng & Phụ cấp
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* minShiftsForBonus */}
                  <div className="space-y-1.5">
                    <Label htmlFor="minShiftsForBonus" className="text-xs font-medium">
                      Số <span className="font-bold underline text-primary">CA</span> tối thiểu để được thưởng{' '}
                      <span className="text-destructive">*</span>
                    </Label>
                    <div className="relative">
                      <Input
                        id="minShiftsForBonus"
                        type="number"
                        min={0}
                        step={1}
                        value={minShiftsForBonus}
                        onChange={(e) => setMinShiftsForBonus(e.target.value)}
                        className="text-xs pr-12"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                        ca
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                      <Info className="size-3 text-primary shrink-0" />
                      <span>
                        Đếm theo <strong>CA được duyệt</strong>, không phải ngày (1 ngày làm 2 ca tính 2).
                      </span>
                    </p>
                    {fieldErrors.minShiftsForBonus && (
                      <p className="text-xs text-destructive">{fieldErrors.minShiftsForBonus}</p>
                    )}
                  </div>

                  {/* bonusAmount */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="bonusAmount" className="text-xs font-medium">
                        Mức thưởng chuyên cần <span className="text-destructive">*</span>
                      </Label>
                      <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                        {bonusPreview}
                      </span>
                    </div>
                    <QuickMoneyInput
                      id="bonusAmount"
                      value={bonusAmount}
                      onChange={(val) => setBonusAmount(val !== undefined ? String(val) : '')}
                      placeholder="VD: 500 (hoặc 500.000)"
                      error={fieldErrors.bonusAmount}
                    />
                    <p className="text-[11px] text-muted-foreground">
                      Số tiền trả cho mỗi nhân viên đủ điều kiện chuyên cần.
                    </p>
                    {fieldErrors.bonusAmount && (
                      <p className="text-xs text-destructive">{fieldErrors.bonusAmount}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {/* maxErrorsForAllowance */}
                  <div className="space-y-1.5">
                    <Label htmlFor="maxErrorsForAllowance" className="text-xs font-medium">
                      Số <span className="font-bold underline text-amber-600 dark:text-amber-400">LẦN</span> vi phạm tối đa còn giữ phụ cấp{' '}
                      <span className="text-destructive">*</span>
                    </Label>
                    <div className="relative">
                      <Input
                        id="maxErrorsForAllowance"
                        type="number"
                        min={0}
                        step={1}
                        value={maxErrorsForAllowance}
                        onChange={(e) => setMaxErrorsForAllowance(e.target.value)}
                        className="text-xs pr-12"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                        lần
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                      <Info className="size-3 text-amber-600 shrink-0" />
                      <span>
                        Đếm <strong>SỐ LẦN</strong> vi phạm (summary.count), không tính theo số tiền phạt.
                      </span>
                    </p>
                    {fieldErrors.maxErrorsForAllowance && (
                      <p className="text-xs text-destructive">{fieldErrors.maxErrorsForAllowance}</p>
                    )}
                  </div>

                  {/* countSundayInBonus Switch */}
                  <div className="space-y-2 flex flex-col justify-end">
                    <div className="flex items-center justify-between p-2.5 rounded-md border border-border bg-card">
                      <div className="space-y-0.5 pr-2">
                        <Label
                          htmlFor="countSundayInBonus"
                          className="text-xs font-medium cursor-pointer"
                        >
                          Tính ca Chủ Nhật vào thưởng
                        </Label>
                        <p className="text-[11px] text-muted-foreground">
                          Bao gồm ca làm ngày Chủ Nhật vào số ca tối thiểu xét thưởng.
                        </p>
                      </div>
                      <Switch
                        id="countSundayInBonus"
                        checked={countSundayInBonus}
                        onCheckedChange={setCountSundayInBonus}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* SECTION 3: Ghi chú */}
              <div className="space-y-1.5">
                <Label htmlFor="note" className="text-xs font-medium">
                  Ghi chú nội bộ
                </Label>
                <Textarea
                  id="note"
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="VD: Kỳ lương tháng Tết dương lịch được nghỉ 1 ngày..."
                  className="text-xs resize-none"
                />
                {fieldErrors.note && (
                  <p className="text-xs text-destructive">{fieldErrors.note}</p>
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
                disabled={isSubmitting}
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
                    {isEdit ? 'Lưu thay đổi' : 'Tạo kỳ tính lương'}
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Warning confirmation modal if modifying a locked period with payrollCount > 0 */}
      <AttendancePeriodWarningDialog
        open={isWarningOpen}
        onOpenChange={setIsWarningOpen}
        period={period}
        onConfirm={() => void executeSave()}
        isSubmitting={isSubmitting}
      />
    </>
  );
}
