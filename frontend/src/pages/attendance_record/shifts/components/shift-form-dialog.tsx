import { useState, useEffect, useMemo } from 'react';
import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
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
  AlertTriangle,
  Clock,
  Loader2,
  Moon,
  Save,
  SunMedium,
} from 'lucide-react';
import { Shift, UpdateShiftDto, formatShiftDuration } from '../types';
import { computeShiftPreview, shiftFormSchema } from '../schemas';
import { useCreateShift, useUpdateShift } from '../api';

interface Props {
  shift: Shift | null; // null for Create, Shift for Edit
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function ShiftFormDialog({ shift, open, onOpenChange, onSuccess }: Props) {
  const isEdit = Boolean(shift);
  const createShift = useCreateShift();
  const updateShift = useUpdateShift();

  // Form states
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('17:00');
  const [sortOrder, setSortOrder] = useState<number>(0);
  const [isActive, setIsActive] = useState<boolean>(true);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Initialize or reset form when modal opens or shift changes
  useEffect(() => {
    if (open) {
      if (shift) {
        setCode(shift.code || '');
        setName(shift.name || '');
        setStartTime(shift.startTime?.slice(0, 5) || '08:00');
        setEndTime(shift.endTime?.slice(0, 5) || '17:00');
        setSortOrder(shift.sortOrder ?? 0);
        setIsActive(shift.isActive ?? true);
      } else {
        setCode('');
        setName('');
        setStartTime('08:00');
        setEndTime('17:00');
        setSortOrder(0);
        setIsActive(true);
      }
      setFieldErrors({});
    }
  }, [open, shift]);

  // Compute realtime preview for duration & overnight
  const preview = useMemo(() => {
    return computeShiftPreview(startTime, endTime);
  }, [startTime, endTime]);

  // Check if hours were modified on a shift that already has attendance records
  const isModifyingHoursWithAttendance = useMemo(() => {
    if (!isEdit || !shift || (shift.attendanceCount || 0) === 0) return false;
    const origStart = shift.startTime?.slice(0, 5);
    const origEnd = shift.endTime?.slice(0, 5);
    return startTime !== origStart || endTime !== origEnd;
  }, [isEdit, shift, startTime, endTime]);

  // Check if form has changed from original (dirty tracking)
  const isDirty = useMemo(() => {
    if (!isEdit) {
      return (
        Boolean(code.trim()) ||
        Boolean(name.trim()) ||
        startTime !== '08:00' ||
        endTime !== '17:00' ||
        sortOrder !== 0
      );
    }

    if (!shift) return false;

    const origCode = shift.code || '';
    const origName = shift.name || '';
    const origStart = shift.startTime?.slice(0, 5) || '';
    const origEnd = shift.endTime?.slice(0, 5) || '';
    const origSort = shift.sortOrder ?? 0;
    const origActive = shift.isActive ?? true;

    return (
      code.trim() !== origCode ||
      name.trim() !== origName ||
      startTime !== origStart ||
      endTime !== origEnd ||
      sortOrder !== origSort ||
      isActive !== origActive
    );
  }, [isEdit, shift, code, name, startTime, endTime, sortOrder, isActive]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isDirty || isSubmitting) return;

    setFieldErrors({});

    // 1. Check startTime === endTime explicitly
    if (startTime === endTime) {
      setFieldErrors({
        endTime: 'Giờ bắt đầu và giờ kết thúc không được trùng nhau (ca 0 phút)',
      });
      return;
    }

    // 2. Validate with Zod
    const validationResult = shiftFormSchema.safeParse({
      code: code.trim(),
      name: name.trim(),
      startTime,
      endTime,
      sortOrder: Number(sortOrder) || 0,
      isActive,
    });

    if (!validationResult.success) {
      const errors: Record<string, string> = {};
      for (const issue of validationResult.error.issues) {
        const fieldName = issue.path[0] as string;
        if (!errors[fieldName]) {
          errors[fieldName] = issue.message;
        }
      }
      setFieldErrors(errors);
      return;
    }

    setIsSubmitting(true);

    try {
      if (!isEdit) {
        // POST /shifts
        const payload = {
          code: code.trim(),
          name: name.trim(),
          startTime,
          endTime,
          sortOrder: Number(sortOrder) || 0,
          isActive,
        };

        await createShift.mutateAsync(payload);
        toast.success(`Đã tạo ca làm việc "${name.trim()}" thành công`);
      } else if (shift) {
        // PATCH /shifts/:id
        // ⚠ CRITICAL: Chỉ gửi khoá thay đổi, tuyệt đối không gửi null
        const patchBody: UpdateShiftDto = {};

        const origCode = shift.code || '';
        const origName = shift.name || '';
        const origStart = shift.startTime?.slice(0, 5) || '';
        const origEnd = shift.endTime?.slice(0, 5) || '';
        const origSort = shift.sortOrder ?? 0;
        const origActive = shift.isActive ?? true;

        if (code.trim() !== origCode) patchBody.code = code.trim();
        if (name.trim() !== origName) patchBody.name = name.trim();
        if (startTime !== origStart) patchBody.startTime = startTime;
        if (endTime !== origEnd) patchBody.endTime = endTime;
        if (sortOrder !== origSort) patchBody.sortOrder = Number(sortOrder) || 0;
        if (isActive !== origActive) patchBody.isActive = isActive;

        if (Object.keys(patchBody).length === 0) {
          toast.info('Không có thay đổi nào để lưu.');
          setIsSubmitting(false);
          return;
        }

        await updateShift.mutateAsync({ id: shift.id, dto: patchBody });
        toast.success(`Đã cập nhật ca làm việc "${name.trim()}" thành công`);
      }

      onOpenChange(false);
      onSuccess?.();
    } catch (error) {
      const {
        code: codeErr,
        status,
        errors,
        message,
      } = parseApiError(error, 'Có lỗi xảy ra khi lưu ca làm việc.');

      if (codeErr === 'DUPLICATE_RESOURCE' || status === 409) {
        setFieldErrors((prev) => ({
          ...prev,
          code: 'Mã ca này đã tồn tại trong hệ thống (không phân biệt chữ hoa/thường).',
        }));
      } else if (codeErr === 'SHIFT_ZERO_LENGTH' || status === 422) {
        setFieldErrors((prev) => ({
          ...prev,
          endTime: 'Giờ bắt đầu và giờ kết thúc không được trùng nhau.',
        }));
      } else if (codeErr === 'SHIFT_NOTHING_TO_UPDATE') {
        toast.warning('Không có thay đổi nào để cập nhật.');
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <div className="size-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Clock className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-base font-semibold text-foreground">
                {isEdit ? `Chỉnh sửa ca làm việc: ${shift?.code}` : 'Thêm ca làm việc mới'}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                {isEdit
                  ? `Cập nhật thông số ca làm việc #${shift?.id} trong danh mục chấm công.`
                  : 'Khai báo ca làm việc mới cho hệ thống phân ca và chấm công.'}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <DialogBody className="space-y-4 py-3">
            {/* Warning when modifying hours of a shift in use */}
            {isModifyingHoursWithAttendance && (
              <div className="p-3.5 rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-200 text-xs flex items-start gap-2.5">
                <AlertTriangle className="size-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  <span className="font-semibold block mb-0.5">
                    Lưu ý quan trọng khi đổi giờ ca!
                  </span>
                  Ca này đã có <strong>{shift?.attendanceCount} dòng chấm công</strong>.
                  Đổi giờ sẽ làm các bản ghi cũ hiển thị theo giờ mới. Nếu giờ làm việc thật
                  sự thay đổi, nên <strong>tạo ca mới và tắt ca cũ</strong> để bảo toàn lịch
                  sử.
                </div>
              </div>
            )}

            {/* Row 1: Code & Name */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Mã ca (code) */}
              <div className="flex flex-col gap-1.5 sm:col-span-1">
                <Label className="text-xs font-semibold">
                  Mã ca <span className="text-destructive">*</span>
                </Label>
                <Input
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value);
                    if (fieldErrors.code) {
                      setFieldErrors((prev) => ({ ...prev, code: '' }));
                    }
                  }}
                  placeholder="VD: CA1"
                  maxLength={5}
                  className={`h-9 text-xs font-mono uppercase-placeholder ${
                    fieldErrors.code
                      ? 'border-destructive focus-visible:ring-destructive/30'
                      : ''
                  }`}
                  disabled={isSubmitting}
                  autoFocus={!isEdit}
                />
                <div className="flex items-center justify-between text-[11px]">
                  {fieldErrors.code ? (
                    <span className="text-destructive text-[10px] leading-tight">
                      {fieldErrors.code}
                    </span>
                  ) : (
                    <span className="text-muted-foreground/60 text-[10px]">Tối đa 5 ký tự</span>
                  )}
                  <span className="text-muted-foreground/60 font-mono text-[10px]">
                    {code.length}/5
                  </span>
                </div>
              </div>

              {/* Tên ca (name) */}
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <Label className="text-xs font-semibold">
                  Tên ca làm việc <span className="text-destructive">*</span>
                </Label>
                <Input
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (fieldErrors.name) {
                      setFieldErrors((prev) => ({ ...prev, name: '' }));
                    }
                  }}
                  placeholder="VD: Ca sáng, Ca chiều, Ca đêm..."
                  maxLength={50}
                  className={`h-9 text-xs ${
                    fieldErrors.name
                      ? 'border-destructive focus-visible:ring-destructive/30'
                      : ''
                  }`}
                  disabled={isSubmitting}
                />
                <div className="flex items-center justify-between text-[11px]">
                  {fieldErrors.name ? (
                    <span className="text-destructive text-[10px]">
                      {fieldErrors.name}
                    </span>
                  ) : (
                    <span className="text-muted-foreground/60 text-[10px]">Tối đa 50 ký tự</span>
                  )}
                  <span className="text-muted-foreground/60 font-mono text-[10px]">
                    {name.length}/50
                  </span>
                </div>
              </div>
            </div>

            {/* Row 2: Start Time & End Time */}
            <div className="p-3.5 rounded-lg border border-border bg-muted/20 space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold flex items-center gap-1.5">
                  <Clock className="size-3.5 text-primary" />
                  <span>Khung giờ làm việc</span>
                </Label>
                <span className="text-[11px] text-muted-foreground">Định dạng 24 giờ (HH:mm)</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {/* Giờ bắt đầu */}
                <div className="flex flex-col gap-1.5">
                  <Label className="text-[11px] text-muted-foreground">
                    Giờ vào ca <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    type="time"
                    value={startTime}
                    onChange={(e) => {
                      setStartTime(e.target.value);
                      if (fieldErrors.startTime || fieldErrors.endTime) {
                        setFieldErrors((prev) => ({
                          ...prev,
                          startTime: '',
                          endTime: '',
                        }));
                      }
                    }}
                    className={`h-9 text-xs font-mono ${
                      fieldErrors.startTime
                        ? 'border-destructive focus-visible:ring-destructive/30'
                        : ''
                    }`}
                    disabled={isSubmitting}
                  />
                  {fieldErrors.startTime && (
                    <span className="text-destructive text-[10px]">
                      {fieldErrors.startTime}
                    </span>
                  )}
                </div>

                {/* Giờ kết thúc */}
                <div className="flex flex-col gap-1.5">
                  <Label className="text-[11px] text-muted-foreground">
                    Giờ tan ca <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    type="time"
                    value={endTime}
                    onChange={(e) => {
                      setEndTime(e.target.value);
                      if (fieldErrors.endTime) {
                        setFieldErrors((prev) => ({ ...prev, endTime: '' }));
                      }
                    }}
                    className={`h-9 text-xs font-mono ${
                      fieldErrors.endTime
                        ? 'border-destructive focus-visible:ring-destructive/30'
                        : ''
                    }`}
                    disabled={isSubmitting}
                  />
                  {fieldErrors.endTime && (
                    <span className="text-destructive text-[10px]">
                      {fieldErrors.endTime}
                    </span>
                  )}
                </div>
              </div>

              {/* Preview calculation badge bar */}
              {preview && (
                <div className="pt-1 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground text-[11px]">Dự kiến:</span>
                    <span className="font-semibold text-foreground font-mono">
                      {startTime} → {endTime}
                    </span>
                    <span className="text-primary font-medium">
                      ({formatShiftDuration(preview.durationMinutes)})
                    </span>
                  </div>

                  {preview.crossesMidnight ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30">
                      <Moon className="size-3 text-indigo-500" />
                      <span>Ca qua đêm (vượt 00:00)</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
                      <SunMedium className="size-3 text-emerald-500" />
                      <span>Ca trong ngày</span>
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Row 3: Sort Order & Active Switch */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center pt-1">
              {/* Thứ tự hiển thị */}
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs font-semibold flex items-center justify-between">
                  <span>Thứ tự hiển thị (sortOrder)</span>
                  <span className="text-[10px] text-muted-foreground font-normal">
                    (Số nhỏ xếp trước)
                  </span>
                </Label>
                <Input
                  type="number"
                  min={0}
                  step={1}
                  value={sortOrder}
                  onChange={(e) => setSortOrder(Number(e.target.value))}
                  placeholder="0"
                  className="h-9 text-xs font-mono"
                  disabled={isSubmitting}
                />
              </div>

              {/* Trạng thái hoạt động */}
              <div className="flex items-center justify-between p-3 rounded-lg border border-border bg-card">
                <div className="flex flex-col gap-0.5">
                  <Label htmlFor="shift-active-switch" className="text-xs font-semibold cursor-pointer">
                    Trạng thái hoạt động
                  </Label>
                  <span className="text-[10px] text-muted-foreground">
                    {isActive ? 'Đang áp dụng chấm công' : 'Đã tắt (không hiện dropdown)'}
                  </span>
                </div>
                <Switch
                  id="shift-active-switch"
                  checked={isActive}
                  onCheckedChange={setIsActive}
                  disabled={isSubmitting}
                />
              </div>
            </div>
          </DialogBody>

          <DialogFooter className="flex items-center justify-end gap-2 pt-2">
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
              disabled={!isDirty || isSubmitting || preview?.isZeroLength}
              className="gap-1.5"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Đang lưu...</span>
                </>
              ) : (
                <>
                  <Save className="size-3.5" />
                  <span>{isEdit ? 'Cập nhật ca' : 'Tạo ca làm việc'}</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
