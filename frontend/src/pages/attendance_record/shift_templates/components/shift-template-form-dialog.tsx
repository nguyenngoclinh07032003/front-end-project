import { useState, useEffect } from 'react';
import { ZodError } from 'zod';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { AlertCircle, Moon, Info } from 'lucide-react';
import { parseApiError } from '@/lib/api-error';
import {
  ShiftTemplateCreateSchema,
  ShiftTemplateUpdateSchema,
  type ShiftTemplate,
  type ShiftTemplateCreate,
  type ShiftTemplateUpdate,
} from '@/schemas/attendance.schemas';

const WEEK_DAYS = [
  { value: 1, label: 'Thứ 2' },
  { value: 2, label: 'Thứ 3' },
  { value: 3, label: 'Thứ 4' },
  { value: 4, label: 'Thứ 5' },
  { value: 5, label: 'Thứ 6' },
  { value: 6, label: 'Thứ 7' },
  { value: 7, label: 'Chủ nhật' },
];

interface ShiftTemplateFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  template: ShiftTemplate | null; // null for create, object for edit
  onSubmit: (data: ShiftTemplateCreate | ShiftTemplateUpdate) => Promise<void>;
  isLoading: boolean;
}

export function ShiftTemplateFormDialog({
  open,
  onOpenChange,
  template,
  onSubmit,
  isLoading,
}: ShiftTemplateFormDialogProps) {
  const isEdit = Boolean(template);

  const [templateCode, setTemplateCode] = useState('');
  const [templateName, setTemplateName] = useState('');
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('17:00');
  const [graceMinutes, setGraceMinutes] = useState(10);
  const [workDays, setWorkDays] = useState<number[]>([1, 2, 3, 4, 5, 6]);
  const [isDefault, setIsDefault] = useState(false);
  const [isActive, setIsActive] = useState(true);

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setFormErrors({});
      setServerError(null);
      if (template) {
        setTemplateCode(template.template_code);
        setTemplateName(template.template_name);
        setStartTime(template.start_time);
        setEndTime(template.end_time);
        setGraceMinutes(template.grace_minutes);
        setWorkDays(template.work_days);
        setIsDefault(template.is_default);
        setIsActive(template.is_active);
      } else {
        setTemplateCode('');
        setTemplateName('');
        setStartTime('08:00');
        setEndTime('17:00');
        setGraceMinutes(10);
        setWorkDays([1, 2, 3, 4, 5, 6]);
        setIsDefault(false);
        setIsActive(true);
      }
    }
  }, [open, template]);

  const isOvernight = Boolean(startTime && endTime && endTime <= startTime);

  const toggleDay = (day: number) => {
    setWorkDays((prev) => {
      if (prev.includes(day)) {
        return prev.filter((d) => d !== day);
      } else {
        return [...prev, day].sort((a, b) => a - b);
      }
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormErrors({});
    setServerError(null);

    if (workDays.length === 0) {
      setFormErrors({ work_days: 'Vui lòng chọn ít nhất một ngày làm việc' });
      return;
    }

    try {
      if (isEdit) {
        const payload: ShiftTemplateUpdate = {
          template_name: templateName.trim(),
          start_time: startTime,
          end_time: endTime,
          grace_minutes: Number(graceMinutes),
          work_days: workDays,
          is_default: isDefault,
          is_active: isActive,
        };
        const validated = ShiftTemplateUpdateSchema.parse(payload);
        await onSubmit(validated);
      } else {
        const payload: ShiftTemplateCreate = {
          template_code: templateCode.trim().toUpperCase(),
          template_name: templateName.trim(),
          start_time: startTime,
          end_time: endTime,
          grace_minutes: Number(graceMinutes),
          work_days: workDays,
          is_default: isDefault,
          is_active: isActive,
        };
        const validated = ShiftTemplateCreateSchema.parse(payload);
        await onSubmit(validated);
      }
      onOpenChange(false);
    } catch (err: unknown) {
      if (err instanceof ZodError) {
        const errors: Record<string, string> = {};
        for (const issue of err.issues) {
          const path = issue.path[0];
          if (path) errors[String(path)] = issue.message;
        }
        setFormErrors(errors);
        return;
      }

      const apiErr = parseApiError(err);
      if (apiErr.code === 'TEMPLATE_CODE_EXISTS') {
        setFormErrors({ template_code: 'Mã ca làm việc này đã tồn tại.' });
      } else if (
        apiErr.code === 'DEFAULT_TEMPLATE_REQUIRED' ||
        apiErr.code === 'DEFAULT_TEMPLATE_INACTIVE'
      ) {
        setServerError(apiErr.message);
      } else if (apiErr.errors) {
        setFormErrors(apiErr.errors);
      } else {
        setServerError(apiErr.message || 'Lưu ca mẫu thất bại.');
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? 'Chỉnh sửa ca mẫu văn phòng' : 'Thêm mới ca mẫu văn phòng'}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? 'Cập nhật cấu hình khung giờ và ngày làm việc cho ca này'
              : 'Tạo ca mẫu áp dụng cho nhân viên văn phòng và quản lý'}
          </DialogDescription>
        </DialogHeader>

        {isEdit && (
          <div className="rounded-md bg-amber-500/10 border border-amber-500/30 p-2.5 text-xs text-amber-700 dark:text-amber-400 flex items-start gap-2">
            <Info className="size-4 shrink-0 mt-0.5" />
            <span>Thay đổi chỉ áp dụng cho các lượt chấm sau, không tính lại ngày cũ.</span>
          </div>
        )}

        {serverError && (
          <div className="rounded-md bg-destructive/10 border border-destructive/30 p-2.5 text-xs text-destructive flex items-start gap-2">
            <AlertCircle className="size-4 shrink-0 mt-0.5" />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Template Code */}
          <div className="space-y-1">
            <Label htmlFor="template_code">
              Mã ca <span className="text-destructive">*</span>
            </Label>
            <Input
              id="template_code"
              value={templateCode}
              onChange={(e) => setTemplateCode(e.target.value.toUpperCase())}
              placeholder="VD: HC_SANG, VP_HANHCHINH"
              disabled={isEdit || isLoading}
              className="h-8 font-mono text-xs uppercase"
              maxLength={30}
            />
            {formErrors.template_code ? (
              <p className="text-destructive font-medium">{formErrors.template_code}</p>
            ) : (
              <p className="text-muted-foreground text-[11px]">
                2-30 ký tự (chữ hoa, số, _), bắt đầu bằng chữ. {isEdit ? '(Không thể thay đổi)' : ''}
              </p>
            )}
          </div>

          {/* Template Name */}
          <div className="space-y-1">
            <Label htmlFor="template_name">
              Tên ca <span className="text-destructive">*</span>
            </Label>
            <Input
              id="template_name"
              value={templateName}
              onChange={(e) => setTemplateName(e.target.value)}
              placeholder="VD: Ca hành chính văn phòng"
              disabled={isLoading}
              className="h-8 text-xs"
              maxLength={100}
            />
            {formErrors.template_name && (
              <p className="text-destructive font-medium">{formErrors.template_name}</p>
            )}
          </div>

          {/* Times */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="start_time">
                Giờ bắt đầu <span className="text-destructive">*</span>
              </Label>
              <Input
                id="start_time"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                disabled={isLoading}
                className="h-8 text-xs"
              />
              {formErrors.start_time && (
                <p className="text-destructive font-medium">{formErrors.start_time}</p>
              )}
            </div>

            <div className="space-y-1">
              <Label htmlFor="end_time">
                Giờ kết thúc <span className="text-destructive">*</span>
              </Label>
              <Input
                id="end_time"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                disabled={isLoading}
                className="h-8 text-xs"
              />
              {formErrors.end_time && (
                <p className="text-destructive font-medium">{formErrors.end_time}</p>
              )}
            </div>
          </div>

          {/* Overnight Notice */}
          {isOvernight && (
            <div className="rounded-md bg-indigo-500/10 border border-indigo-500/30 p-2 text-indigo-700 dark:text-indigo-400 flex items-center gap-2">
              <Moon className="size-4 shrink-0" />
              <span className="font-medium">
                Ca qua đêm (kết thúc vào ngày hôm sau)
              </span>
            </div>
          )}

          {/* Grace Minutes */}
          <div className="space-y-1">
            <Label htmlFor="grace_minutes">
              Số phút cho phép đi muộn (0 - 120 phút)
            </Label>
            <Input
              id="grace_minutes"
              type="number"
              min={0}
              max={120}
              value={graceMinutes}
              onChange={(e) => setGraceMinutes(Number(e.target.value))}
              disabled={isLoading}
              className="h-8 text-xs w-32"
            />
            {formErrors.grace_minutes && (
              <p className="text-destructive font-medium">{formErrors.grace_minutes}</p>
            )}
          </div>

          {/* Work Days (7 Checkboxes) */}
          <div className="space-y-2">
            <Label>
              Ngày làm việc trong tuần <span className="text-destructive">*</span>
            </Label>
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
              {WEEK_DAYS.map((day) => {
                const checked = workDays.includes(day.value);
                return (
                  <button
                    key={day.value}
                    type="button"
                    onClick={() => toggleDay(day.value)}
                    disabled={isLoading}
                    className={`flex flex-col items-center justify-center p-2 rounded border text-xs transition-colors ${
                      checked
                        ? 'border-primary bg-primary/10 text-primary font-semibold'
                        : 'border-border text-muted-foreground hover:bg-muted'
                    }`}
                  >
                    <span>{day.label}</span>
                  </button>
                );
              })}
            </div>
            {formErrors.work_days && (
              <p className="text-destructive font-medium">{formErrors.work_days}</p>
            )}
          </div>

          {/* Switches for is_default & is_active */}
          <div className="pt-2 border-t space-y-3">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="is-default" className="cursor-pointer">
                  Ca mặc định
                </Label>
                <p className="text-muted-foreground text-[11px]">
                  Tự động áp dụng cho nhân viên chưa được gán ca riêng
                </p>
              </div>
              <Switch
                id="is-default"
                checked={isDefault}
                onCheckedChange={setIsDefault}
                disabled={isLoading}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="is-active" className="cursor-pointer">
                  Trạng thái hoạt động
                </Label>
                <p className="text-muted-foreground text-[11px]">
                  Bật để ca có hiệu lực trong hệ thống
                </p>
              </div>
              <Switch
                id="is-active"
                checked={isActive}
                onCheckedChange={setIsActive}
                disabled={isLoading}
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-2 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isLoading}
            >
              Hủy
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? 'Đang lưu...' : isEdit ? 'Lưu thay đổi' : 'Tạo ca mẫu'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
